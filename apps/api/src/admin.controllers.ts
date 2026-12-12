import {
  BadRequestException,
  Body,
  Controller,
  Get,
  NotFoundException,
  Param,
  Patch,
  Post,
  Req,
  Res,
} from '@nestjs/common';
import type { Request, Response } from 'express';
import { requireSession, requireStaff } from './session.ts';
import { StoreService, type Role, type Settings } from './store.ts';
import { sendEmail } from './email.ts';
import { hashPassword } from './password.ts';
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';

@Controller('settings')
export class SettingsController {
  constructor(private readonly store: StoreService) {}

  @Get()
  get() {
    return this.store.db.settings;
  }

  @Get('integrations')
  integrations(@Req() req: Request) {
    requireStaff(req);
    return {
      midtrans: Boolean(process.env.MIDTRANS_SERVER_KEY),
      resend: Boolean(process.env.RESEND_API_KEY),
      supabase: Boolean(process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY),
      google: Boolean(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET),
      resendFrom: process.env.RESEND_FROM ?? '',
    };
  }

  @Get('backup')
  backup(@Req() req: Request, @Res() res: Response) {
    const session = requireSession(req);
    if (session.role !== 'owner') throw new BadRequestException('Hanya owner yang bisa mencadangkan data.');
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="juraganpc-backup-${new Date().toISOString().slice(0, 10)}.json"`);
    res.end(JSON.stringify(this.store.db, null, 2));
  }

  @Post('retention')
  retention(@Req() req: Request) {
    const session = requireSession(req);
    if (session.role !== 'owner') throw new BadRequestException('Hanya owner yang bisa membersihkan data.');
    const days = Math.max(1, Math.round(Number(this.store.db.settings.retentionDays || 365)));
    const cutoff = Date.now() - days * 86_400_000;
    const beforeAudit = this.store.db.audit.length;
    const beforeNewsletter = this.store.db.newsletter.length;
    const beforePrices = this.store.db.priceHistory.length;
    this.store.db.audit = this.store.db.audit.filter((entry) => new Date(entry.at).getTime() >= cutoff);
    this.store.db.newsletter = this.store.db.newsletter.filter((row) => new Date(row.at).getTime() >= cutoff);
    this.store.db.priceHistory = this.store.db.priceHistory.filter((point) => new Date(point.at).getTime() >= cutoff);
    for (const email of Object.keys(this.store.db.otps)) {
      if (this.store.db.otps[email].expiresAt < Date.now()) delete this.store.db.otps[email];
    }
    const removed = {
      audit: beforeAudit - this.store.db.audit.length,
      newsletter: beforeNewsletter - this.store.db.newsletter.length,
      priceHistory: beforePrices - this.store.db.priceHistory.length,
    };
    this.store.audit(session.name, 'retensi-data', JSON.stringify(removed));
    this.store.save();
    return { ok: true, days, removed };
  }

  @Patch()
  update(@Req() req: Request, @Body() body: Partial<Settings>) {
    const session = requireSession(req);
    if (session.role !== 'owner') throw new BadRequestException('Hanya owner yang bisa mengubah pengaturan.');
    const settings = this.store.db.settings;
    const next: Settings = {
      ...settings,
      ...body,
      taxPercent: body.taxPercent !== undefined ? Math.max(0, Math.min(100, Number(body.taxPercent))) : settings.taxPercent,
      shippingFlat: body.shippingFlat !== undefined ? Math.max(0, Math.round(Number(body.shippingFlat))) : settings.shippingFlat,
    };
    this.store.db.settings = next;
    this.store.audit(session.name, 'pengaturan', 'Profil toko diperbarui.');
    this.store.save();
    return next;
  }
}

@Controller('staff')
export class StaffController {
  constructor(private readonly store: StoreService) {}

  @Get()
  list(@Req() req: Request) {
    requireStaff(req);
    return this.store.db.users
      .filter((u) => u.role !== 'customer')
      .map((u) => ({
        id: u.id,
        name: u.name,
        email: u.email,
        role: u.role,
        active: u.active !== false,
        twoFactorEnabled: Boolean(u.twoFactorEnabled),
        createdAt: u.createdAt,
      }));
  }

  @Post()
  create(@Req() req: Request, @Body() body: { name?: string; email?: string; role?: Role }) {
    const session = requireSession(req);
    if (session.role !== 'owner') throw new BadRequestException('Hanya owner yang bisa menambah staff.');
    const email = (body.email ?? '').trim().toLowerCase();
    if (!body.name?.trim() || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) {
      throw new BadRequestException('Nama dan email yang valid wajib diisi.');
    }
    if (this.store.db.users.some((u) => u.email === email)) {
      throw new BadRequestException('Email sudah terdaftar.');
    }
    const role: Role = body.role === 'owner' ? 'owner' : 'staff';
    const user = {
      id: `u-staff-${Date.now()}`,
      name: body.name.trim(),
      email,
      role,
      active: true,
      createdAt: new Date().toISOString(),
    };
    this.store.db.users.push(user);
    this.store.audit(session.name, 'tambah-staff', `${user.name} <${email}> sebagai ${role}`);
    this.store.save();
    void sendEmail(
      email,
      `Akun ${role} JuraganPC`,
      `<div style="font-family:Arial,sans-serif"><h2>Akun panel JuraganPC</h2><p>Halo ${user.name}, akun ${role} Anda sudah aktif.</p><p>Masuk di halaman panel dengan email ini.</p></div>`,
    );
    return { ...user, invited: true };
  }

  @Patch(':id')
  update(
    @Req() req: Request,
    @Param('id') id: string,
    @Body() body: { role?: Role; active?: boolean; password?: string },
  ) {
    const session = requireSession(req);
    if (session.role !== 'owner') throw new BadRequestException('Hanya owner yang bisa mengubah staff.');
    const user = this.store.db.users.find((u) => u.id === id);
    if (!user || user.role === 'customer') throw new NotFoundException('Staff tidak ditemukan.');
    if (user.id === session.id && body.active === false) {
      throw new BadRequestException('Tidak bisa menonaktifkan akun sendiri.');
    }
    if (body.role) user.role = body.role === 'owner' ? 'owner' : 'staff';
    if (body.active !== undefined) user.active = body.active;
    if (body.password !== undefined) {
      if (body.password.length < 6 || body.password.length > 100) {
        throw new BadRequestException('Kata sandi harus 6 sampai 100 karakter.');
      }
      user.passwordHash = hashPassword(body.password);
      this.store.audit(session.name, 'reset-sandi-staff', user.email);
    }
    this.store.audit(session.name, 'ubah-staff', `${user.email} role=${user.role} active=${user.active !== false}`);
    this.store.save();
    return { id: user.id, role: user.role, active: user.active !== false };
  }

  @Get('audit')
  audit(@Req() req: Request) {
    const session = requireSession(req);
    if (session.role !== 'owner') throw new BadRequestException('Hanya owner yang bisa melihat audit log.');
    return this.store.db.audit;
  }
}
