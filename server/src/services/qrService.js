import { createHmac, timingSafeEqual } from 'node:crypto';

const windowMs = 180_000;
const bucketAt = (now) => Math.floor(now / windowMs);

export function generateToken(qrSecret, now = Date.now()) {
  return createHmac('sha256', qrSecret).update(String(bucketAt(now))).digest('hex');
}

export function verifyToken(qrSecret, token) {
  if (typeof token !== 'string' || !/^[a-f0-9]{64}$/.test(token)) return false;
  const now = Date.now();
  const received = Buffer.from(token, 'hex');
  return [now, now - windowMs].some((time) =>
    timingSafeEqual(received, Buffer.from(generateToken(qrSecret, time), 'hex')));
}

export function getExpiresAt(now = Date.now()) {
  return new Date((bucketAt(now) + 1) * windowMs);
}
