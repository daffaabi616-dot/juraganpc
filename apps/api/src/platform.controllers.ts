import {
  BadRequestException,
  Body,
  Controller,
  ForbiddenException,
  Get,
  HttpException,
  Post,
  Req,
  Res,
  UnauthorizedException,
} from '@nestjs/common';
import type { Request, Response } from 'express';
import { randomBytes, randomInt } from 'node:crypto';
import { hashPassword, isLegacyHash, verifyPassword } from './password.ts';
import {
  BRAND_LIMITS,
  BRANDS,
  CATEGORIES,
  COMPONENTS,
  FEATURES,
  FEATURE_SUMMARY,
  PRESETS,
  featuresByModule,
} from '@juraganpc/catalog';
import { StoreService, type Role, type User } from './store.ts';
import {
  clearSessionCookie,
  createSessionCookie,
  readSession,
} from './session.ts';
import { generateSecret, otpauthUrl, verifyCode } from './totp.ts';

const WEB_URL = process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3000';
const GOOGLE_CALLBACK = `${WEB_URL}/svc/auth/google/callback`;

function emailValid(email: string): boolean {
  return /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email);
}


type PublicUser = {
  id: string;
  name: string;
  email: string;
  role: Role;
  active?: boolean;
  createdAt: string;
};

/** Buang hash kata sandi dan kunci 2FA sebelum data dikirim ke klien. */
function publicUser(user: User): PublicUser {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    active: user.active,
    createdAt: user.createdAt,
  };
}

const VERIFY_TTL = 15 * 60 * 1000;
const LOGIN_WINDOW = 15 * 60 * 1000;
const LOGIN_MAX_FAILURES = 8;

/** Rate limit OTP sederhana: maksimal 5 permintaan per email dalam 10 menit. */
const otpRequests = new Map<string, number[]>();

/** Catat waktu gagal masuk per email untuk membatasi tebak kata sandi. */
const loginFailures = new Map<string, number[]>();

function recentFailures(email: string): number[] {
  const now = Date.now();
  const recent = (loginFailures.get(email) ?? []).filter((time) => now - time < LOGIN_WINDOW);
  loginFailures.set(email, recent);
  return recent;
}

function loginAllowed(email: string): boolean {
  return recentFailures(email).length < LOGIN_MAX_FAILURES;
}

function noteLoginFailure(email: string) {
  if (loginFailures.size > 5000) loginFailures.clear();
  recentFailures(email).push(Date.now());
}

function clearLoginFailures(email: string) {
  loginFailures.delete(email);
}

function otpAllowed(email: string): boolean {
  const now = Date.now();
  const recent = (otpRequests.get(email) ?? []).filter((time) => now - time < 10 * 60 * 1000);
  if (recent.length >= 5) {
    otpRequests.set(email, recent);
    return false;
  }
  recent.push(now);
  otpRequests.set(email, recent);
  return true;
}

@Controller()
export class RootController {
  @Get()
  root() {
    return {
      name: 'JuraganPC API',
      status: 'ok',
      frontend: process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3000',
      endpoints: ['/catalog', '/report', '/auth/me', '/settings', '/orders', '/health'],
    };
  }

  @Get('health')
  health() {
    return { ok: true };
  }
}

@Controller('auth')
export class AuthController {
  constructor(private readonly store: StoreService) {}

  @Get('me')
  me(@Req() req: Request) {
    const session = readSession(req);
    if (!session) return { user: null };
    const user = this.store.userById(session.id);
    return { user: user ? publicUser(user) : session };
  }

  @Post('demo-login')
  demoLogin(
    @Body() body: { role?: Role; code?: string },
    @Res({ passthrough: true }) res: Response,
  ) {
    const map: Record<string, string> = { customer: 'u-customer', staff: 'u-staff', owner: 'u-owner' };
    const id = map[body.role ?? 'customer'];
    const user = this.store.userById(id);
    if (!user) throw new UnauthorizedException('Akun demo tidak tersedia.');
    if (user.active === false) throw new UnauthorizedException('Akun ini dinonaktifkan owner.');
    if (user.twoFactorEnabled && !verifyCode(user.twoFactorSecret ?? '', body.code)) {
      throw new UnauthorizedException('Kode 2FA diperlukan atau salah. Buka aplikasi authenticator.');
    }
    res.setHeader(
      'Set-Cookie',
      createSessionCookie({ id: user.id, name: user.name, email: user.email, role: user.role }),
    );
    return { user: publicUser(user) };
  }

  @Post('logout')
  logout(@Res({ passthrough: true }) res: Response) {
    res.setHeader('Set-Cookie', clearSessionCookie());
    return { ok: true };
  }

  @Get('google')
  google(@Res() res: Response) {
    const clientId = process.env.GOOGLE_CLIENT_ID;
    if (!clientId) return res.redirect(`${WEB_URL}/login?error=google-belum-siap`);
    const state = randomBytes(16).toString('hex');
    const url = new URL('https://accounts.google.com/o/oauth2/v2/auth');
    url.searchParams.set('client_id', clientId);
    url.searchParams.set('redirect_uri', GOOGLE_CALLBACK);
    url.searchParams.set('response_type', 'code');
    url.searchParams.set('scope', 'openid email profile');
    url.searchParams.set('state', state);
    url.searchParams.set('prompt', 'select_account');
    res.setHeader('Set-Cookie', `jp_oauth_state=${state}; Path=/; HttpOnly; SameSite=Lax; Max-Age=600`);
    return res.redirect(url.toString());
  }

  @Get('google/callback')
  async googleCallback(@Req() req: Request, @Res() res: Response) {
    const code = String(req.query.code ?? '');
    const state = String(req.query.state ?? '');
    const cookies = Object.fromEntries(
      (req.headers.cookie ?? '').split(';').map((p) => {
        const i = p.indexOf('=');
        return [p.slice(0, i).trim(), decodeURIComponent(p.slice(i + 1))];
      }),
    );
    if (!code || !state || state !== cookies.jp_oauth_state) {
      return res.redirect(`${WEB_URL}/login?error=google-state`);
    }
    const clientId = process.env.GOOGLE_CLIENT_ID;
    const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
    if (!clientId || !clientSecret) return res.redirect(`${WEB_URL}/login?error=google-belum-siap`);
    try {
      const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({
          code,
          client_id: clientId,
          client_secret: clientSecret,
          redirect_uri: GOOGLE_CALLBACK,
          grant_type: 'authorization_code',
        }),
      });
      if (!tokenRes.ok) throw new Error('token exchange gagal');
      const tokens = (await tokenRes.json()) as { access_token: string };
      const infoRes = await fetch('https://www.googleapis.com/oauth2/v2/userinfo', {
        headers: { Authorization: `Bearer ${tokens.access_token}` },
      });
      if (!infoRes.ok) throw new Error('userinfo gagal');
      const info = (await infoRes.json()) as { email: string; name?: string };
      const user = this.store.upsertUser(info.email, info.name ?? info.email.split('@')[0]);
      res.setHeader('Set-Cookie', [
        createSessionCookie({ id: user.id, name: user.name, email: user.email, role: user.role }),
        'jp_oauth_state=; Path=/; Max-Age=0',
      ]);
      return res.redirect(user.role === 'customer' ? `${WEB_URL}/akun` : `${WEB_URL}/admin`);
    } catch {
      return res.redirect(`${WEB_URL}/login?error=google-gagal`);
    }
  }

  private async issueOtp(email: string, subject: string) {
    if (!otpAllowed(email)) {
      throw new BadRequestException('Terlalu banyak permintaan kode. Coba lagi dalam 10 menit.');
    }
    const code = String(randomInt(100000, 999999));
    this.store.db.otps[email] = { code, expiresAt: Date.now() + 5 * 60 * 1000, attempts: 0 };
    this.store.save();

    const apiKey = process.env.RESEND_API_KEY;
    if (!apiKey) {
      throw new BadRequestException('Email belum dikonfigurasi. Hubungi admin toko.');
    }
    const response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        from: process.env.RESEND_FROM ?? 'JuraganPC <otp@juraganpc.id>',
        to: email,
        subject: `${subject}: ${code}`,
        html: `<div style="font-family:Arial,sans-serif;background:#0b0f17;color:#f8fafc;padding:32px;border-radius:16px">
          <h2 style="color:#f97316;margin:0 0 12px">JuraganPC</h2>
          <p>Kode Anda:</p>
          <p style="font-size:34px;letter-spacing:8px;font-weight:bold;margin:16px 0">${code}</p>
          <p style="color:#94a3b8">Kode berlaku 5 menit. Abaikan email ini jika Anda tidak meminta kode.</p>
        </div>`,
      }),
    });
    if (!response.ok) {
      const text = await response.text();
      throw new BadRequestException(`Resend gagal mengirim email: ${text.slice(0, 160)}`);
    }
    return { sent: true, message: `Kode dikirim ke ${email}.` };
  }

  /** Validasi kode OTP dan catat percobaan gagal. */
  private checkOtp(email: string, code?: string) {
    const entry = this.store.db.otps[email];
    if (!entry) throw new BadRequestException('Minta kode baru terlebih dahulu.');
    if (Date.now() > entry.expiresAt) {
      delete this.store.db.otps[email];
      this.store.save();
      throw new BadRequestException('Kode sudah kedaluwarsa.');
    }
    if (entry.attempts >= 5) throw new BadRequestException('Terlalu banyak percobaan. Minta kode baru.');
    if (entry.code !== code) {
      entry.attempts += 1;
      this.store.save();
      throw new BadRequestException('Kode salah.');
    }
    return entry;
  }

  @Post('2fa/setup')
  setup2fa(@Req() req: Request) {
    const session = readSession(req);
    if (!session) throw new UnauthorizedException('Silakan masuk terlebih dahulu.');
    if (session.role === 'customer') throw new ForbiddenException('2FA hanya untuk staff dan owner.');
    const user = this.store.userById(session.id);
    if (!user) throw new UnauthorizedException('Akun tidak ditemukan.');
    const secret = generateSecret();
    user.twoFactorPending = secret;
    this.store.save();
    return {
      secret,
      otpauth: otpauthUrl(user.email, secret),
      message: 'Pindai atau masukkan kunci ini di aplikasi authenticator, lalu masukkan kode 6 digit.',
    };
  }

  @Post('2fa/enable')
  enable2fa(@Req() req: Request, @Body() body: { code?: string }) {
    const session = readSession(req);
    if (!session) throw new UnauthorizedException('Silakan masuk terlebih dahulu.');
    const user = this.store.userById(session.id);
    const secret = user?.twoFactorPending ?? user?.twoFactorSecret;
    if (!user || !secret) throw new BadRequestException('Mulai pengaturan 2FA terlebih dahulu.');
    if (!verifyCode(secret, body.code)) throw new BadRequestException('Kode 2FA salah. Coba lagi.');
    user.twoFactorSecret = secret;
    user.twoFactorEnabled = true;
    delete user.twoFactorPending;
    const backupCodes = Array.from({ length: 5 }, () => randomBytes(4).toString('hex').toUpperCase());
    this.store.audit(user.name, '2fa-aktif', user.email);
    this.store.save();
    return { enabled: true, backupCodes };
  }

  @Post('2fa/disable')
  disable2fa(@Req() req: Request, @Body() body: { code?: string }) {
    const session = readSession(req);
    if (!session) throw new UnauthorizedException('Silakan masuk terlebih dahulu.');
    const user = this.store.userById(session.id);
    if (!user) throw new UnauthorizedException('Akun tidak ditemukan.');
    if (!user.twoFactorEnabled) return { enabled: false };
    if (!verifyCode(user.twoFactorSecret ?? '', body.code)) throw new BadRequestException('Kode 2FA salah.');
    user.twoFactorEnabled = false;
    delete user.twoFactorSecret;
    delete user.twoFactorPending;
    this.store.audit(user.name, '2fa-nonaktif', user.email);
    this.store.save();
    return { enabled: false };
  }

  @Post('otp/request')
  async requestOtp(@Body() body: { email?: string }) {
    const email = (body.email ?? '').trim().toLowerCase();
    if (!emailValid(email)) throw new BadRequestException('Alamat email tidak valid.');
    return this.issueOtp(email, 'Kode verifikasi pendaftaran JuraganPC');
  }

  @Post('otp/verify-register')
  verifyRegisterOtp(@Body() body: { email?: string; code?: string }) {
    const email = (body.email ?? '').trim().toLowerCase();
    if (!emailValid(email)) throw new BadRequestException('Alamat email tidak valid.');
    const entry = this.checkOtp(email, body.code);
    entry.verifiedAt = Date.now();
    entry.attempts = 0;
    this.store.save();
    return { verified: true, message: 'Email terverifikasi. Buat kata sandi untuk menyelesaikan pendaftaran.' };
  }

  @Post('password/request')
  async requestPasswordReset(@Body() body: { email?: string }) {
    const email = (body.email ?? '').trim().toLowerCase();
    if (!emailValid(email)) throw new BadRequestException('Alamat email tidak valid.');
    const user = this.store.db.users.find((u) => u.email.toLowerCase() === email);
    if (!user || user.role !== 'customer') {
      throw new BadRequestException('Email belum terdaftar sebagai akun customer.');
    }
    return this.issueOtp(email, 'Kode atur ulang kata sandi JuraganPC');
  }

  @Post('password/change')
  changePassword(
    @Req() req: Request,
    @Body() body: { current?: string; password?: string },
  ) {
    const session = readSession(req);
    if (!session) throw new UnauthorizedException('Silakan masuk terlebih dahulu.');
    const user = this.store.userById(session.id);
    if (!user) throw new UnauthorizedException('Akun tidak ditemukan.');
    if (!user.passwordHash) throw new BadRequestException('Akun ini memakai Google. Atur kata sandi lewat lupa kata sandi.');
    if (!verifyPassword(user.passwordHash, body.current ?? '')) {
      throw new BadRequestException('Kata sandi saat ini salah.');
    }
    const password = body.password ?? '';
    if (password.length < 6 || password.length > 100) {
      throw new BadRequestException('Kata sandi harus 6 sampai 100 karakter.');
    }
    user.passwordHash = hashPassword(password);
    this.store.audit(user.name, 'ubah-sandi', user.email);
    this.store.save();
    return { ok: true, message: 'Kata sandi diperbarui.' };
  }

  @Post('password/reset')
  resetPassword(@Body() body: { email?: string; code?: string; password?: string }) {
    const email = (body.email ?? '').trim().toLowerCase();
    const password = body.password ?? '';
    if (!emailValid(email)) throw new BadRequestException('Alamat email tidak valid.');
    if (password.length < 6 || password.length > 100) {
      throw new BadRequestException('Kata sandi harus 6 sampai 100 karakter.');
    }
    const user = this.store.db.users.find((u) => u.email.toLowerCase() === email);
    if (!user || user.role !== 'customer') {
      throw new BadRequestException('Email belum terdaftar sebagai akun customer.');
    }
    this.checkOtp(email, body.code);
    user.passwordHash = hashPassword(password);
    delete this.store.db.otps[email];
    clearLoginFailures(email);
    this.store.audit(user.name, 'reset-sandi', user.email);
    this.store.save();
    return { ok: true, message: 'Kata sandi baru tersimpan. Silakan masuk.' };
  }


  @Post('register')
  register(
    @Body() body: { email?: string; name?: string; password?: string },
    @Res({ passthrough: true }) res: Response,
  ) {
    const email = (body.email ?? '').trim().toLowerCase();
    const name = (body.name ?? '').trim().slice(0, 80);
    const password = body.password ?? '';
    if (!emailValid(email)) throw new BadRequestException('Alamat email tidak valid.');
    if (password.length < 6 || password.length > 100) {
      throw new BadRequestException('Kata sandi harus 6 sampai 100 karakter.');
    }
    const entry = this.store.db.otps[email];
    if (!entry?.verifiedAt || Date.now() - entry.verifiedAt > VERIFY_TTL) {
      throw new BadRequestException('Verifikasi email kedaluwarsa. Minta kode baru.');
    }
    let user;
    try {
      user = this.store.registerUser(email, name, hashPassword(password));
    } catch (e) {
      throw new BadRequestException(e instanceof Error ? e.message : 'Pendaftaran gagal.');
    }
    delete this.store.db.otps[email];
    this.store.save();
    res.setHeader('Set-Cookie', createSessionCookie({ id: user.id, name: user.name, email: user.email, role: user.role }));
    return { user: publicUser(user) };
  }

  @Post('login')
  login(
    @Body() body: { email?: string; password?: string },
    @Res({ passthrough: true }) res: Response,
  ) {
    const email = (body.email ?? '').trim().toLowerCase();
    const password = body.password ?? '';
    if (!emailValid(email)) throw new BadRequestException('Alamat email tidak valid.');
    if (!loginAllowed(email)) {
      throw new HttpException('Terlalu banyak percobaan masuk. Coba lagi dalam 15 menit.', 429);
    }
    if (password.length > 100) throw new UnauthorizedException('Email atau kata sandi salah.');
    const user = this.store.loginUser(email, password, verifyPassword);
    if (!user) {
      noteLoginFailure(email);
      throw new UnauthorizedException('Email atau kata sandi salah.');
    }
    clearLoginFailures(email);
    // Hash lama dinaikkan ke format terbaru tanpa mengubah kata sandi pengguna.
    if (isLegacyHash(user.passwordHash ?? '')) {
      user.passwordHash = hashPassword(password);
      this.store.save();
    }
    res.setHeader('Set-Cookie', createSessionCookie({ id: user.id, name: user.name, email: user.email, role: user.role }));
    return { user: publicUser(user) };
  }
}

@Controller('report')
export class ReportController {
  @Get()
  report() {
    return {
      generatedAt: new Date().toISOString(),
      summary: FEATURE_SUMMARY,
      customerModules: featuresByModule('customer'),
      staffModules: featuresByModule('owner-staff'),
      features: FEATURES,
      catalog: {
        components: COMPONENTS.length,
        brands: BRANDS.length,
        categories: CATEGORIES.length,
        presets: PRESETS.length,
        brandLimits: BRAND_LIMITS,
        maxBrandsPerCategory: 20,
      },
      integrations: [
        { name: 'Next.js 16.4.6', status: 'aktif' },
        { name: 'NestJS 12', status: 'aktif' },
        { name: 'Supabase', status: process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY ? 'aktif' : 'butuh kunci' },
        { name: 'Postgres 18', status: 'skema Prisma tersedia' },
        { name: 'Foto produk', status: 'foto asli berlisensi per kategori' },
        { name: 'Resend OTP', status: process.env.RESEND_API_KEY ? 'aktif' : 'butuh kunci' },
        { name: 'Midtrans Sandbox', status: process.env.MIDTRANS_SERVER_KEY ? 'aktif' : 'butuh kunci' },
        { name: 'Google Login', status: process.env.GOOGLE_CLIENT_ID ? 'aktif' : 'butuh kredensial' },
      ],
    };
  }
}
