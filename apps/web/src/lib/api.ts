import { cookies } from 'next/headers';

export const API_URL = process.env.API_URL ?? 'http://127.0.0.1:4000';

export interface SessionUser {
  id: string;
  name: string;
  email: string;
  role: 'customer' | 'staff' | 'owner';
}

export async function getSession(): Promise<SessionUser | null> {
  try {
    const jar = await cookies();
    const res = await fetch(`${API_URL}/auth/me`, {
      headers: { cookie: jar.toString() },
      cache: 'no-store',
    });
    if (!res.ok) return null;
    const data = (await res.json()) as { user: SessionUser | null };
    return data.user;
  } catch {
    return null;
  }
}

export async function serverApi<T>(path: string): Promise<T | null> {
  try {
    const jar = await cookies();
    const res = await fetch(`${API_URL}${path}`, {
      headers: { cookie: jar.toString() },
      cache: 'no-store',
    });
    if (!res.ok) return null;
    return (await res.json()) as T;
  } catch {
    return null;
  }
}
