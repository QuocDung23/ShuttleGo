import { randomUUID } from 'node:crypto';
import { mkdir, unlink, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { badRequest } from '@/common/http-error.js';

/**
 * Images are stored as files on the server's disk and served by Express at
 * `/uploads/<uuid>.<ext>`. The database keeps only that relative path, so the
 * same row works whichever host the client reaches the API on (localhost,
 * 10.0.2.2, a LAN IP...). Clients resolve it against the API origin.
 */
export const UPLOADS_PUBLIC_PATH = '/uploads';

/** Defaults to backend/uploads (from both src/common and dist/common). */
export const UPLOAD_DIR = resolve(
  process.env.UPLOAD_DIR ?? join(import.meta.dirname, '..', '..', 'uploads'),
);

export const MAX_IMAGE_BYTES = 5 * 1024 * 1024;

const DATA_URL = /^data:image\/(?:jpeg|jpg|png|webp);base64,([A-Za-z0-9+/=\s]+)$/;
const STORED_PATH = /^\/uploads\/([0-9a-f-]{36}\.(?:jpg|png|webp))$/;

export const isDataUrl = (value: string) => value.startsWith('data:');

/** File name of an image this server stored, or null for anything else. */
export function storedImageName(url: string | null | undefined) {
  return url ? (STORED_PATH.exec(url)?.[1] ?? null) : null;
}

/** Accepted values for an image URL field before it is stored. */
export function isAcceptableImageUrl(value: string) {
  return isDataUrl(value) || storedImageName(value) !== null || /^https?:\/\/\S+$/i.test(value);
}

/** Trusts the bytes, not the declared MIME type. */
function detectExtension(bytes: Buffer): 'jpg' | 'png' | 'webp' | null {
  if (bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return 'jpg';
  if (bytes.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) {
    return 'png';
  }
  if (
    bytes.length >= 12 &&
    bytes.subarray(0, 4).toString('ascii') === 'RIFF' &&
    bytes.subarray(8, 12).toString('ascii') === 'WEBP'
  ) {
    return 'webp';
  }
  return null;
}

/** Decodes a `data:image/...;base64,` URL, writes it to disk and returns its public path. */
export async function saveDataUrlImage(dataUrl: string): Promise<string> {
  const match = DATA_URL.exec(dataUrl);
  if (!match) throw badRequest('Ảnh không hợp lệ. Chỉ hỗ trợ JPEG, PNG hoặc WebP.');

  const bytes = Buffer.from(match[1], 'base64');
  if (bytes.length === 0) throw badRequest('Ảnh không hợp lệ.');
  if (bytes.length > MAX_IMAGE_BYTES) {
    throw badRequest(`Ảnh quá lớn (tối đa ${MAX_IMAGE_BYTES / 1024 / 1024} MB).`);
  }
  const extension = detectExtension(bytes);
  if (!extension) throw badRequest('Ảnh không hợp lệ. Chỉ hỗ trợ JPEG, PNG hoặc WebP.');

  await mkdir(UPLOAD_DIR, { recursive: true });
  const name = `${randomUUID()}.${extension}`;
  await writeFile(join(UPLOAD_DIR, name), bytes, { flag: 'wx' });
  return `${UPLOADS_PUBLIC_PATH}/${name}`;
}

/** Best-effort removal of an image this server stored; other URLs are ignored. */
export async function removeStoredImage(url: string | null | undefined) {
  const name = storedImageName(url);
  if (!name) return;
  await unlink(join(UPLOAD_DIR, name)).catch(() => undefined);
}
