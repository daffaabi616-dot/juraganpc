import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  ForbiddenException,
  Get,
  NotFoundException,
  Param,
  Patch,
  Post,
  Req,
  UnauthorizedException,
} from '@nestjs/common';
import type { Request } from 'express';
import {
  ALL_BRANDS,
  CATEGORIES,
  COMPONENTS,
  PRESETS,
  quote,
  presetItems,
  type Component,
} from '@juraganpc/catalog';
import { StoreService } from './store.ts';
import { readSession, requireOwner, requireSession } from './session.ts';

function pickComponents(ids: string[]): Component[] {
  const unique = [...new Set(ids)];
  return unique
    .map((id) => COMPONENTS.find((c) => c.id === id))
    .filter((c): c is Component => Boolean(c));
}

@Controller('catalog')
export class CatalogController {
  constructor(private readonly store: StoreService) {}

  @Get()
  all() {
    return {
      components: this.store.allComponents().map((c) => ({
        ...c,
        stock: this.store.stockOf(c.id),
        price: this.store.priceOf(c.id),
        image: this.store.db.images[c.id],
      })),
      categories: CATEGORIES,
      brands: ALL_BRANDS,
      presets: PRESETS.map((preset) => {
        const items = presetItems(preset).map((c) => ({ ...c, stock: this.store.stockOf(c.id) }));
        return { ...preset, items, total: quote(items).total };
      }),
      updatedAt: new Date().toISOString(),
    };
  }
}

@Controller('price-history')
export class PriceHistoryController {
  constructor(private readonly store: StoreService) {}

  @Get()
  list() {
    const items = this.store.allComponents().map((component) => {
      const current = this.store.priceOf(component.id);
      const history = this.store.db.priceHistory
        .filter((point) => point.id === component.id)
        .sort((a, b) => a.at.localeCompare(b.at));
      const distinct = history.filter((point, index) => index === 0 || point.price !== history[index - 1].price);
      const previous = distinct.length > 1 ? distinct[distinct.length - 2] : null;
      const change = previous ? current - previous.price : 0;
      return {
        id: component.id,
        name: `${component.brand} ${component.model}`,
        category: component.category,
        current,
        previous: previous?.price ?? null,
        previousAt: previous?.at ?? null,
        change,
        percent: previous?.price ? Math.round((change / previous.price) * 1000) / 10 : 0,
        points: history.length,
      };
    });
    const changed = items.filter((item) => item.change !== 0);
    return {
      updatedAt: new Date().toISOString(),
      summary: {
        tracked: items.length,
        up: changed.filter((item) => item.change > 0).length,
        down: changed.filter((item) => item.change < 0).length,
        flat: items.length - changed.length,
      },
      changes: changed.sort((a, b) => Math.abs(b.percent) - Math.abs(a.percent)).slice(0, 40),
    };
  }
}

@Controller('presets')
export class PresetsController {
  constructor(private readonly store: StoreService) {}

  private totalOf(items: { id: string }[]) {
    const picked = items
      .map((item) => this.store.allComponents().find((c) => c.id === item.id))
      .filter((c): c is Component => Boolean(c));
    return { picked, total: quote(picked).total };
  }

  @Get()
  published() {
    return this.store.db.presets
      .filter((preset) => preset.published)
      .map((preset) => ({ ...preset, ...this.totalOf(preset.items) }));
  }

  @Get('all')
  all(@Req() req: Request) {
    requireOwner(req);
    return this.store.db.presets.map((preset) => ({ ...preset, ...this.totalOf(preset.items) }));
  }

  @Post()
  create(
    @Req() req: Request,
    @Body()
    body: {
      name?: string;
      tagline?: string;
      tier?: string;
      items?: { category?: string; id?: string }[];
      published?: boolean;
      priceMode?: string;
      fixedTotal?: number;
    },
  ) {
    const session = requireOwner(req);
    const name = (body.name ?? '').trim();
    if (!name) throw new BadRequestException('Nama preset wajib diisi.');
    const tier = body.tier ?? 'mid';
    if (!['low', 'mid', 'high', 'sultan'].includes(tier)) throw new BadRequestException('Tier tidak valid.');
    const categories = new Set(CATEGORIES.map((c) => c.key as string));
    const items = (body.items ?? [])
      .filter((item) => item.id && item.category && categories.has(item.category))
      .filter((item) => this.store.allComponents().some((c) => c.id === item.id))
      .map((item) => ({ category: item.category as string, id: item.id as string }));
    if (items.length < 3) throw new BadRequestException('Pilih minimal 3 komponen.');
    const base = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'preset';
    let slug = base;
    let n = 2;
    while (this.store.db.presets.some((p) => p.slug === slug) || PRESETS.some((p) => p.slug === slug)) {
      slug = `${base}-${n++}`;
    }
    const now = new Date().toISOString();
    const preset = {
      slug,
      name,
      tagline: (body.tagline ?? '').trim(),
      tier: tier as 'low' | 'mid' | 'high' | 'sultan',
      items,
      published: Boolean(body.published),
      priceMode: (body.priceMode === 'fixed' ? 'fixed' : 'dynamic') as 'dynamic' | 'fixed',
      fixedTotal: body.priceMode === 'fixed' ? Math.max(0, Math.round(Number(body.fixedTotal ?? 0))) : undefined,
      versions: [] as { at: string; total: number; itemCount: number; by: string }[],
      createdAt: now,
      updatedAt: now,
    };
    this.store.db.presets.push(preset);
    this.store.audit(session.name, 'tambah-preset', `${name} (${items.length} komponen)`);
    this.store.save();
    return { ...preset, ...this.totalOf(items) };
  }

  @Patch(':slug')
  update(
    @Req() req: Request,
    @Param('slug') slug: string,
    @Body()
    body: { name?: string; tagline?: string; tier?: string; published?: boolean; items?: { category?: string; id?: string }[] },
  ) {
    const session = requireOwner(req);
    const preset = this.store.db.presets.find((p) => p.slug === slug);
    if (!preset) throw new NotFoundException('Preset tidak ditemukan.');
    if (body.name?.trim()) preset.name = body.name.trim();
    if (typeof body.tagline === 'string') preset.tagline = body.tagline.trim();
    if (body.tier && ['low', 'mid', 'high', 'sultan'].includes(body.tier)) {
      preset.tier = body.tier as 'low' | 'mid' | 'high' | 'sultan';
    }
    if (Array.isArray(body.items)) {
      const items = body.items
        .filter((item) => item.id && item.category)
        .filter((item) => this.store.allComponents().some((c) => c.id === item.id))
        .map((item) => ({ category: item.category as string, id: item.id as string }));
      if (items.length < 3) throw new BadRequestException('Pilih minimal 3 komponen.');
      preset.items = items;
    }
    if (typeof body.published === 'boolean') preset.published = body.published;
    preset.updatedAt = new Date().toISOString();
    const snapshot = this.totalOf(preset.items);
    preset.versions = [
      { at: preset.updatedAt, total: snapshot.total, itemCount: snapshot.picked.length, by: session.name },
      ...preset.versions,
    ].slice(0, 10);
    this.store.audit(session.name, 'ubah-preset', preset.name);
    this.store.save();
    return { ...preset, ...this.totalOf(preset.items) };
  }

  @Delete(':slug')
  remove(@Req() req: Request, @Param('slug') slug: string) {
    const session = requireSession(req);
    if (session.role !== 'owner') throw new ForbiddenException('Hanya owner yang bisa menghapus preset.');
    const exists = this.store.db.presets.some((p) => p.slug === slug);
    if (!exists) throw new NotFoundException('Preset tidak ditemukan.');
    this.store.db.presets = this.store.db.presets.filter((p) => p.slug !== slug);
    this.store.audit(session.name, 'hapus-preset', slug);
    this.store.save();
    return { deleted: true };
  }
}

@Controller('builds')
export class BuildsController {
  constructor(private readonly store: StoreService) {}

  @Post('quote')
  quote(@Body() body: { ids?: string[]; qty?: Record<string, number> }) {
    const items = pickComponents(body.ids ?? []);
    const result = quote(items, body.qty ?? {});
    return { ...result, itemIds: items.map((i) => i.id) };
  }

  @Get()
  mine(@Req() req: Request) {
    const session = requireSession(req);
    return this.store.db.builds
      .filter((b) => b.userId === session.id)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }

  @Post()
  create(@Req() req: Request, @Body() body: { name?: string; ids?: string[] }) {
    const session = readSession(req);
    if (!session) throw new UnauthorizedException('Masuk dulu untuk menyimpan rakitan.');
    const items = pickComponents(body.ids ?? []);
    if (!items.length) throw new UnauthorizedException('Rakitan kosong.');
    const build = {
      id: `build-${Date.now()}`,
      userId: session.id,
      name: body.name?.trim() || `Rakitan ${new Date().toLocaleDateString('id-ID')}`,
      itemIds: items.map((i) => i.id),
      total: quote(items).total,
      createdAt: new Date().toISOString(),
    };
    this.store.db.builds.push(build);
    this.store.save();
    return build;
  }

  @Patch(':id')
  rename(@Req() req: Request, @Param('id') id: string, @Body() body: { name?: string }) {
    const session = requireSession(req);
    const build = this.store.db.builds.find((b) => b.id === id && b.userId === session.id);
    if (!build) throw new NotFoundException('Rakitan tidak ditemukan.');
    const name = (body.name ?? '').trim().slice(0, 80);
    if (!name) throw new UnauthorizedException('Nama rakitan wajib diisi.');
    build.name = name;
    this.store.save();
    return build;
  }

  @Post(':id/duplicate')
  duplicate(@Req() req: Request, @Param('id') id: string) {
    const session = requireSession(req);
    const build = this.store.db.builds.find((b) => b.id === id && b.userId === session.id);
    if (!build) throw new NotFoundException('Rakitan tidak ditemukan.');
    const copy = {
      ...build,
      id: `build-${Date.now()}`,
      name: `${build.name} (salinan)`,
      createdAt: new Date().toISOString(),
    };
    this.store.db.builds.push(copy);
    this.store.save();
    return copy;
  }

  @Delete(':id')
  remove(@Req() req: Request, @Param('id') id: string) {
    const session = requireSession(req);
    const before = this.store.db.builds.length;
    this.store.db.builds = this.store.db.builds.filter((b) => !(b.id === id && b.userId === session.id));
    this.store.save();
    return { deleted: before !== this.store.db.builds.length };
  }
}
