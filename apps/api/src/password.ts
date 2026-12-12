import { randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';

/**
 * Hash kata sandi dengan scrypt bersalt.
 * Format simpanan: `scrypt$<N>$<salt>$<hash>`.
 * Format lama `salt:hash` (biaya bawaan Node) tetap bisa dibaca.
 */
const N = 32_768;
const R = 8;
const P = 1;
const KEY_LENGTH = 64;
const MAX_MEM = 96 * 1024 * 1024;
const LEGACY_N = 16_384;

function derive(password: string, salt: string, cost: number): Buffer {
  return scryptSync(password, salt, KEY_LENGTH, { N: cost, r: R, p: P, maxmem: MAX_MEM });
}

export function hashPassword(password: string): string {
  const salt = randomBytes(16).toString('hex');
  return `scrypt$${N}$${salt}$${derive(password, salt, N).toString('hex')}`;
}

/** True bila hash masih memakai format lama, jadi bisa di-hash ulang saat login. */
export function isLegacyHash(stored: string): boolean {
  return Boolean(stored) && !stored.startsWith('scrypt$');
}

export function verifyPassword(stored: string, password: string): boolean {
  if (!stored) return false;
  try {
    if (stored.startsWith('scrypt$')) {
      const [scheme, cost, salt, hash] = stored.split('$');
      if (scheme !== 'scrypt' || !cost || !salt || !hash) return false;
      const expected = Buffer.from(hash, 'hex');
      const calc = derive(password, salt, Number(cost));
      return expected.length === calc.length && timingSafeEqual(expected, calc);
    }
    const [salt, hash] = stored.split(':');
    if (!salt || !hash) return false;
    const expected = Buffer.from(hash, 'hex');
    const calc = derive(password, salt, LEGACY_N);
    return expected.length === calc.length && timingSafeEqual(expected, calc);
  } catch {
    return false;
  }
}
