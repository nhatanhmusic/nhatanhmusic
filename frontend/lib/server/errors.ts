/** Lỗi nghiệp vụ, trả về trình duyệt dạng { code, message, fields? }. */
export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
    readonly fields?: Record<string, string>,
  ) {
    super(message);
  }
}

export const notFound = (what: string) => new ApiError(404, 'NOT_FOUND', `Không tìm thấy ${what}.`);
export const badRequest = (code: string, message: string) => new ApiError(400, code, message);
export const conflict = (code: string, message: string) => new ApiError(409, code, message);

/** Đổi lỗi ràng buộc của Postgres thành câu người nhập liệu hiểu được. */
export function fromDatabase(err: unknown): ApiError | null {
  const { code, constraint } = (err ?? {}) as { code?: string; constraint?: string };
  switch (code) {
    case '23505':
      return constraint?.includes('serial')
        ? conflict('SERIAL_TAKEN', 'Số serial này đã có cây khác dùng rồi.')
        : conflict('DUPLICATE', 'Thông tin này bị trùng với một mục đã có.');
    case '23503':
      return conflict('IN_USE', 'Còn dữ liệu khác đang dùng mục này nên chưa xóa được.');
    case '22001':
      return badRequest('TOO_LONG', 'Có ô nhập quá dài.');
    default:
      return null;
  }
}
