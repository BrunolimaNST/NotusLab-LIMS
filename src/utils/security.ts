import crypto from 'crypto';

/**
 * Utilitários de segurança do NotusLab LIMS (sem dependências externas).
 * - Hash de senha: scrypt (node:crypto) com salt aleatório por usuário.
 * - Token de sessão: JWT HS256 assinado com JWT_SECRET.
 */

const SCRYPT_KEYLEN = 64;

export function hashPassword(plain: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(plain, salt, SCRYPT_KEYLEN).toString('hex');
  return `${salt}:${hash}`;
}

export function verifyPassword(plain: string, stored: string): boolean {
  const [salt, hash] = stored.split(':');
  if (!salt || !hash) return false;
  const expected = Buffer.from(hash, 'hex');
  const actual = crypto.scryptSync(plain, salt, expected.length);
  return expected.length === actual.length && crypto.timingSafeEqual(expected, actual);
}

const DEV_FALLBACK_SECRET = 'notuslab_dev_only_secret_change_me';

function getJwtSecret(): string {
  const secret = process.env.JWT_SECRET;
  if (secret && secret.length >= 16) return secret;
  if (process.env.NODE_ENV === 'production') {
    throw new Error('JWT_SECRET ausente ou fraco (mínimo 16 caracteres) em produção.');
  }
  return DEV_FALLBACK_SECRET;
}

const base64url = (input: Buffer | string): string =>
  Buffer.from(input).toString('base64').replace(/=/g, '').replace(/\+/g, '-').replace(/\//g, '_');

export interface SessionTokenPayload {
  sub: string; // id do funcionário
  tenant: string; // slug do laboratório
  setor: 'RECEPCAO' | 'LABORATORIO' | 'ADMIN';
  categoria: string | null;
  iat?: number;
  exp?: number;
}

export function signSessionToken(payload: SessionTokenPayload, expiresInSeconds = 60 * 60 * 8): string {
  const now = Math.floor(Date.now() / 1000);
  const header = base64url(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
  const body = base64url(JSON.stringify({ ...payload, iat: now, exp: now + expiresInSeconds }));
  const signature = base64url(crypto.createHmac('sha256', getJwtSecret()).update(`${header}.${body}`).digest());
  return `${header}.${body}.${signature}`;
}

export function verifySessionToken(token: string): SessionTokenPayload | null {
  const parts = token.split('.');
  if (parts.length !== 3) return null;
  const [header, body, signature] = parts;

  const expected = base64url(crypto.createHmac('sha256', getJwtSecret()).update(`${header}.${body}`).digest());
  const a = Buffer.from(signature);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;

  try {
    const payload = JSON.parse(Buffer.from(body, 'base64').toString('utf8')) as SessionTokenPayload;
    if (!payload.exp || payload.exp < Math.floor(Date.now() / 1000)) return null;
    return payload;
  } catch {
    return null;
  }
}
