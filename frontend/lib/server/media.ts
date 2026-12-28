import { AwsClient } from 'aws4fetch';
import { ApiError } from './errors';

/**
 * Ảnh KHÔNG đi qua Next.js. Ở đây chỉ ký URL, trình duyệt PUT thẳng lên R2 và
 * tải về thẳng từ domain công khai của bucket.
 */

const EXPIRES_SECONDS = 600;

function r2Config() {
  const { R2_ACCOUNT_ID, R2_ACCESS_KEY, R2_SECRET_KEY, R2_BUCKET } = process.env;
  if (!R2_ACCOUNT_ID || !R2_ACCESS_KEY || !R2_SECRET_KEY || !R2_BUCKET) return null;
  return { accountId: R2_ACCOUNT_ID, accessKey: R2_ACCESS_KEY, secretKey: R2_SECRET_KEY, bucket: R2_BUCKET };
}

/** Chưa có R2 thì trỏ về route /media, nơi vẽ ô chờ ảnh. */
function publicBaseUrl(): string {
  return (process.env.MEDIA_PUBLIC_BASE_URL || '/media').replace(/\/+$/, '');
}

export function mediaStatus() {
  return { configured: r2Config() !== null, publicBaseUrl: publicBaseUrl() };
}

/** Đổi r2_key trong database thành URL trình duyệt tải được. */
export function mediaUrl(key: string): string {
  return `${publicBaseUrl()}/${key}`;
}

export interface PresignInput {
  kind?: unknown;
  index?: unknown;
  variant?: unknown;
  contentType?: unknown;
  extension?: unknown;
}

const clean = (value: unknown) => String(value ?? '').toLowerCase().replace(/[^a-z0-9]/g, '');

export async function presignPhoto(itemId: number, input: PresignInput) {
  const config = r2Config();
  if (!config) {
    throw new ApiError(
      503,
      'R2_NOT_CONFIGURED',
      'Chưa cấu hình kho ảnh Cloudflare R2. Điền R2_ACCOUNT_ID / R2_ACCESS_KEY / R2_SECRET_KEY / R2_BUCKET ' +
        'rồi khởi động lại. Khi chạy ở máy có thể dán thẳng đường dẫn ảnh trong trang quản trị.',
    );
  }

  const kind = clean(input.kind) || 'other';
  const index = Math.max(1, Math.trunc(Number(input.index)) || 1);
  let key: string;
  // Safari không xuất được WebP nên gửi JPEG.
  const jpeg = input.contentType === 'image/jpeg';
  let contentType = jpeg ? 'image/jpeg' : 'image/webp';
  if (input.variant === 'original') {
    // Bản gốc giữ nguyên, không bao giờ xóa.
    key = `items/${itemId}/original/${crypto.randomUUID()}.${clean(input.extension) || 'jpg'}`;
    contentType = typeof input.contentType === 'string' ? input.contentType : 'image/jpeg';
  } else {
    key = `items/${itemId}/${input.variant === 'thumb' ? 'thumb/' : ''}${kind}-${index}.${jpeg ? 'jpg' : 'webp'}`;
  }

  const url = new URL(`https://${config.accountId}.r2.cloudflarestorage.com/${config.bucket}/${key}`);
  url.searchParams.set('X-Amz-Expires', String(EXPIRES_SECONDS));

  const signer = new AwsClient({
    accessKeyId: config.accessKey,
    secretAccessKey: config.secretKey,
    service: 's3',
    region: 'auto',
  });
  // Các header này nằm trong chữ ký, nên trình duyệt phải gửi lại đúng y vậy.
  const headers = {
    'Content-Type': contentType,
    'Cache-Control': 'public, max-age=31536000, immutable',
  };
  const signed = await signer.sign(url.toString(), {
    method: 'PUT',
    headers,
    aws: { signQuery: true, allHeaders: true },
  });

  return { uploadUrl: signed.url, headers, key, publicUrl: mediaUrl(key), expiresInSeconds: EXPIRES_SECONDS };
}
