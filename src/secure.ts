/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

// تشفير كلمات مرور الحسابات: AES-256-GCM بمفتاح مشتق من رمز PIN (PBKDF2).
// الرمز نفسه لا يُخزَّن أبداً، بل بصمته (hash) فقط. ضياع الرمز = ضياع كلمات المرور.

import { PasswordAccount } from './types';

const te = new TextEncoder();
const td = new TextDecoder();
const ITERATIONS = 150000;
export const ENC_PREFIX = 'enc1:';

export const isEncrypted = (s?: string): boolean => !!s && s.startsWith(ENC_PREFIX);
export const cryptoAvailable = (): boolean => typeof crypto !== 'undefined' && !!crypto.subtle;

const toB64 = (buf: ArrayBuffer | Uint8Array): string => {
  const bytes = buf instanceof Uint8Array ? buf : new Uint8Array(buf);
  let bin = '';
  for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
  return btoa(bin);
};
const fromB64 = (s: string): Uint8Array => Uint8Array.from(atob(s), c => c.charCodeAt(0));

export const randomSalt = (): string => toB64(crypto.getRandomValues(new Uint8Array(16)));

const baseKey = (pin: string) => crypto.subtle.importKey('raw', te.encode(pin), 'PBKDF2', false, ['deriveKey', 'deriveBits']);

export async function hashPin(pin: string, salt: string): Promise<string> {
  const bits = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', salt: fromB64(salt) as BufferSource, iterations: ITERATIONS, hash: 'SHA-256' }, await baseKey(pin), 256
  );
  return toB64(bits);
}

export async function deriveKey(pin: string, salt: string): Promise<CryptoKey> {
  return crypto.subtle.deriveKey(
    { name: 'PBKDF2', salt: fromB64(salt) as BufferSource, iterations: ITERATIONS, hash: 'SHA-256' },
    await baseKey(pin), { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']
  );
}

export async function encryptText(text: string, key: CryptoKey): Promise<string> {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const ct = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, te.encode(text));
  return ENC_PREFIX + toB64(iv) + '.' + toB64(ct);
}

export async function decryptText(value: string, key: CryptoKey): Promise<string> {
  if (!isEncrypted(value)) return value;
  const [iv, ct] = value.slice(ENC_PREFIX.length).split('.');
  const buf = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: fromB64(iv) as BufferSource }, key, fromB64(ct) as BufferSource);
  return td.decode(buf);
}

// إنشاء/تغيير الرمز: يعيد تشفير كل كلمات المرور (القديمة النصية أو المشفّرة بالمفتاح السابق)
export async function setupPin(pin: string, accounts: PasswordAccount[], oldKey?: CryptoKey | null) {
  const pinSalt = randomSalt();
  const keySalt = randomSalt();
  const pinHash = await hashPin(pin, pinSalt);
  const key = await deriveKey(pin, keySalt);
  const out: PasswordAccount[] = [];
  for (const a of accounts) {
    if (!a.password) { out.push(a); continue; }
    let plain = a.password;
    if (isEncrypted(plain)) {
      if (!oldKey) throw new Error('missing-old-key');
      plain = await decryptText(plain, oldKey);
    }
    out.push({ ...a, password: await encryptText(plain, key) });
  }
  return { pinHash, pinSalt, keySalt, key, accounts: out };
}

// إلغاء القفل: فك تشفير كل كلمات المرور إلى نص (يلزم المفتاح الحالي)
export async function removeEncryption(accounts: PasswordAccount[], key: CryptoKey | null): Promise<PasswordAccount[]> {
  const out: PasswordAccount[] = [];
  for (const a of accounts) {
    if (a.password && isEncrypted(a.password)) {
      if (!key) throw new Error('missing-key');
      out.push({ ...a, password: await decryptText(a.password, key) });
    } else out.push(a);
  }
  return out;
}

export function generatePassword(length = 16): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789!@#$%&*';
  const r = crypto.getRandomValues(new Uint32Array(length));
  return Array.from(r, v => chars[v % chars.length]).join('');
}
