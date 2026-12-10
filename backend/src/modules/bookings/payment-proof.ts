import { badRequest, HttpError } from '@/common/http-error.js';

export const MAX_PROOF_BYTES = 10 * 1024 * 1024;

export function paymentProofType(image: Buffer) {
  if (image.length >= 45 &&
      image.subarray(0, 16).equals(Buffer.from('89504e470d0a1a0a0000000d49484452', 'hex')) &&
      image.subarray(-12).equals(Buffer.from('0000000049454e44ae426082', 'hex'))) return 'image/png';
  if (image.length > 16 && image[0] === 0xff && image[1] === 0xd8 && image[2] === 0xff &&
      image.readUInt16BE(image.length - 2) === 0xffd9) return 'image/jpeg';
  throw badRequest('Chỉ nhận ảnh JPG hoặc PNG hợp lệ.');
}

export async function parsePaymentProof(contentType: string, body: Buffer) {
  if (!contentType.startsWith('multipart/form-data;') || !Buffer.isBuffer(body)) {
    throw badRequest('Vui lòng chọn một ảnh biên lai.');
  }
  const form = await new Response(new Uint8Array(body), { headers: { 'content-type': contentType } })
    .formData().catch(() => { throw badRequest('Không đọc được ảnh tải lên.'); });
  const image = form.get('image');
  if ([...form].length !== 1 || !image || typeof image === 'string') {
    throw badRequest('Vui lòng chọn một ảnh biên lai.');
  }
  if (image.size > MAX_PROOF_BYTES) throw new HttpError(413, 'Ảnh vượt quá 10 MB.');
  const bytes = Buffer.from(await image.arrayBuffer());
  if (paymentProofType(bytes) !== image.type) throw badRequest('Định dạng ảnh không hợp lệ.');
  return bytes;
}
