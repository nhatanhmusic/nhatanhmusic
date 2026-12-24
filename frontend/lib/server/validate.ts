import { ApiError } from './errors';

/**
 * Đọc từng trường của body JSON và gom lỗi theo tên trường, để form quản trị tô
 * đỏ đúng ô. Gọi `done()` sau khi đọc hết: có lỗi nào thì ném một lần.
 */
export class BodyReader {
  private readonly fields: Record<string, string> = {};
  private readonly body: Record<string, unknown>;

  constructor(body: unknown) {
    if (body === null || typeof body !== 'object' || Array.isArray(body)) {
      throw new ApiError(400, 'BAD_BODY', 'Dữ liệu gửi lên chưa đúng dạng.');
    }
    this.body = body as Record<string, unknown>;
  }

  fail(key: string, message: string) {
    this.fields[key] ??= message;
  }

  /** Chuỗi đã cắt khoảng trắng; để trống thì là null. */
  text(key: string): string | null {
    const value = this.body[key];
    if (value === undefined || value === null) return null;
    if (typeof value !== 'string') {
      this.fail(key, 'Phải là chữ.');
      return null;
    }
    return value.trim() || null;
  }

  requiredText(key: string, message: string): string {
    const value = this.text(key);
    if (value === null) this.fail(key, message);
    return value ?? '';
  }

  /** Mật khẩu: giữ nguyên khoảng trắng. */
  secret(key: string, message: string): string {
    const value = this.body[key];
    if (typeof value !== 'string' || value.trim() === '') {
      this.fail(key, message);
      return '';
    }
    return value;
  }

  integer(key: string, min: number, message: string, max = Number.MAX_SAFE_INTEGER): number | null {
    const raw = this.body[key];
    if (raw === undefined || raw === null || raw === '') return null;
    const value = typeof raw === 'string' ? Number(raw) : raw;
    if (typeof value !== 'number' || !Number.isSafeInteger(value) || value < min || value > max) {
      this.fail(key, message);
      return null;
    }
    return value;
  }

  requiredInteger(key: string, min: number, missing: string, invalid = missing): number {
    const value = this.integer(key, min, invalid);
    if (value === null) this.fail(key, missing); // không đè lỗi `invalid` đã ghi
    return value ?? 0;
  }

  boolean(key: string): boolean {
    return this.body[key] === true;
  }

  oneOf<T extends string>(key: string, allowed: readonly T[], message: string): T {
    const value = this.body[key];
    if (typeof value === 'string' && (allowed as readonly string[]).includes(value)) return value as T;
    this.fail(key, message);
    return allowed[0];
  }

  list(key: string): Record<string, unknown>[] {
    const value = this.body[key];
    if (value === undefined || value === null) return [];
    if (!Array.isArray(value) || value.some((v) => v === null || typeof v !== 'object')) {
      this.fail(key, 'Phải là danh sách.');
      return [];
    }
    return value as Record<string, unknown>[];
  }

  /** Bảng tên → giá trị, ví dụ thông số kỹ thuật. */
  stringMap(key: string): Record<string, string> {
    const value = this.body[key];
    if (value === undefined || value === null) return {};
    if (typeof value !== 'object' || Array.isArray(value)) {
      this.fail(key, 'Phải là bảng tên và giá trị.');
      return {};
    }
    return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, String(v ?? '')]));
  }

  done() {
    if (Object.keys(this.fields).length > 0) {
      throw new ApiError(400, 'VALIDATION_FAILED', 'Dữ liệu gửi lên chưa hợp lệ.', this.fields);
    }
  }
}
