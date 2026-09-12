import {
  createHmac,
  randomBytes,
  randomUUID,
  scryptSync,
  timingSafeEqual,
} from 'node:crypto';

/**
 * Authentification maison volontairement minimale : scrypt pour les mots de
 * passe, JWT HS256 signé avec `node:crypto`. Aucune dépendance — la surface est
 * assez petite pour être lue en entier, ce qui vaut mieux qu'une bibliothèque
 * de plus pour deux fonctions.
 */

const SCRYPT_KEYLEN = 64;

export const newId = (): string => randomUUID();

export function hashPassword(password: string): string {
  const salt = randomBytes(16).toString('hex');
  const hash = scryptSync(password, salt, SCRYPT_KEYLEN).toString('hex');
  return `${salt}:${hash}`;
}

export function verifyPassword(password: string, stored: string): boolean {
  const [salt, hash] = stored.split(':');
  if (!salt || !hash) return false;
  const expected = Buffer.from(hash, 'hex');
  const actual = scryptSync(password, salt, SCRYPT_KEYLEN);
  // Longueurs égales garanties par SCRYPT_KEYLEN, mais un hash tronqué en base
  // ferait lever timingSafeEqual : on compare d'abord la taille.
  if (expected.length !== actual.length) return false;
  return timingSafeEqual(expected, actual);
}

const b64url = (input: Buffer | string): string =>
  Buffer.from(input).toString('base64url');

export interface TokenPayload {
  sub: string;
  exp: number;
}

export function signToken(userId: string, secret: string, ttlSeconds = 60 * 60 * 24 * 30): string {
  const header = b64url(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
  const payload = b64url(
    JSON.stringify({
      sub: userId,
      exp: Math.floor(Date.now() / 1000) + ttlSeconds,
    } satisfies TokenPayload),
  );
  const body = `${header}.${payload}`;
  const sig = createHmac('sha256', secret).update(body).digest('base64url');
  return `${body}.${sig}`;
}

export function verifyToken(token: string, secret: string): TokenPayload | null {
  const parts = token.split('.');
  if (parts.length !== 3) return null;
  const [header, payload, sig] = parts as [string, string, string];

  const expected = createHmac('sha256', secret)
    .update(`${header}.${payload}`)
    .digest('base64url');
  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;

  try {
    const decoded = JSON.parse(
      Buffer.from(payload, 'base64url').toString('utf8'),
    ) as TokenPayload;
    if (typeof decoded.sub !== 'string' || typeof decoded.exp !== 'number') {
      return null;
    }
    if (decoded.exp * 1000 < Date.now()) return null;
    return decoded;
  } catch {
    return null;
  }
}
