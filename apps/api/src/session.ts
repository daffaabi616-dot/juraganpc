import { createHmac, timingSafeEqual } from 'node:crypto';
import type { Request } from 'express';
import { ForbiddenException, UnauthorizedException } from '@nestjs/common';
import type { Role } from './store.ts';

export interface Session {
  id: string;
  name: string;
  email: string;
  role: Role;
}

const SECRET = process.env.SESSION_SECRET ?? 'juraganpc-dev-secret-change-me';
export const COOKIE_NAME = 'jp_session';

function sign(payload: string): string {
  return createHmac('sha256', SECRET).update(payload).digest('base64url');
}

export function createSessionCookie(session: Session): string {
  const payload = Buffer.from(JSON.stringify(session)).toString('base64url');
  const token = `${payload}.${sign(payload)}`;
  return `${COOKIE_NAME}=${token}; Path=/; HttpOnly; SameSite=Lax; Max-Age=604800`;
}

export function clearSessionCookie(): string {
  return `${COOKIE_NAME}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0`;
}

function parseCookies(header?: string): Record<string, string> {
  if (!header) return {};
  return Object.fromEntries(
    header.split(';').map((pair) => {
      const index = pair.indexOf('=');
      return [pair.slice(0, index).trim(), decodeURIComponent(pair.slice(index + 1))];
    }),
  );
}

export function readSession(req: Request): Session | null {
  const token = parseCookies(req.headers.cookie)[COOKIE_NAME];
  if (!token) return null;
  const [payload, signature] = token.split('.');
  if (!payload || !signature) return null;
  const expected = sign(payload);
  const a = Buffer.from(signature);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
  try {
    return JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')) as Session;
  } catch {
    return null;
  }
}

export function requireSession(req: Request): Session {
  const session = readSession(req);
  if (!session) throw new UnauthorizedException('Silakan masuk terlebih dahulu.');
  return session;
}

export function requireStaff(req: Request): Session {
  const session = requireSession(req);
  if (session.role !== 'staff' && session.role !== 'owner') {
    throw new ForbiddenException('Halaman ini hanya untuk owner dan staff.');
  }
  return session;
}

export function requireOwner(req: Request): Session {
  const session = requireSession(req);
  if (session.role !== 'owner') {
    throw new ForbiddenException('Halaman ini hanya untuk owner.');
  }
  return session;
}
