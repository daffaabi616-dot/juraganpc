import { createHmac, randomBytes } from 'node:crypto';

/** TOTP RFC 6238: kode 6 digit, periode 30 detik, SHA-1. */

const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';

export function generateSecret(bytes = 20): string {
  const buf = randomBytes(bytes);
  let bits = '';
  for (const byte of buf) bits += byte.toString(2).padStart(8, '0');
  let out = '';
  for (let i = 0; i < bits.length; i += 5) {
    const chunk = bits.slice(i, i + 5).padEnd(5, '0');
    out += ALPHABET[parseInt(chunk, 2)];
  }
  return out;
}

function base32Decode(input: string): Buffer {
  const clean = input.replace(/=+$/, '').toUpperCase().replace(/\s/g, '');
  let bits = '';
  for (const char of clean) {
    const index = ALPHABET.indexOf(char);
    if (index < 0) continue;
    bits += index.toString(2).padStart(5, '0');
  }
  const bytes: number[] = [];
  for (let i = 0; i + 8 <= bits.length; i += 8) {
    bytes.push(parseInt(bits.slice(i, i + 8), 2));
  }
  return Buffer.from(bytes);
}

function hotp(secret: string, counter: number): string {
  const key = base32Decode(secret);
  const buf = Buffer.alloc(8);
  buf.writeBigUInt64BE(BigInt(counter));
  const digest = createHmac('sha1', key).update(buf).digest();
  const offset = digest[digest.length - 1] & 0x0f;
  const code =
    ((digest[offset] & 0x7f) << 24) |
    ((digest[offset + 1] & 0xff) << 16) |
    ((digest[offset + 2] & 0xff) << 8) |
    (digest[offset + 3] & 0xff);
  return String(code % 1_000_000).padStart(6, '0');
}

export function currentCode(secret: string, at = Date.now()): string {
  return hotp(secret, Math.floor(at / 30_000));
}

/** Terima kode sekarang, 30 detik sebelumnya, atau 30 detik sesudahnya. */
export function verifyCode(secret: string, code: string | undefined): boolean {
  if (!secret || !code) return false;
  const clean = String(code).replace(/\D/g, '');
  if (clean.length !== 6) return false;
  const step = Math.floor(Date.now() / 30_000);
  return [step - 1, step, step + 1].some((counter) => hotp(secret, counter) === clean);
}

export function otpauthUrl(email: string, secret: string): string {
  const label = encodeURIComponent(`JuraganPC:${email}`);
  return `otpauth://totp/${label}?secret=${secret}&issuer=JuraganPC&digits=6&period=30`;
}
