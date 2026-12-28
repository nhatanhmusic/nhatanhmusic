# Nhật Anh Music Gear & Service

Web trưng bày đàn + xưởng setup. Khách xem đàn đang có rồi **nhắn Zalo cho shop để mua**;
web không nhận đặt hàng hay thanh toán. Chủ shop tự thêm đàn, ảnh và sửa nội dung ở `/admin`.

Màu, cỡ chữ, khoảng cách nằm ở `frontend/styles/tokens.css`; trang khách ở `site.css`, khu admin ở `admin.css`.

---

## Đưa lên mạng

Xem [DEPLOY.md](DEPLOY.md) — Cloudflare Workers + R2 + Neon.

## Chạy trên máy

Cần sẵn **Node 22.2 trở lên**. Không cần Docker, không cần cài PostgreSQL.

```
cd frontend
npm install
npm run dev        → http://localhost:3000
```

Hoặc bấm đúp `chay-web.cmd` ở thư mục gốc.

Lệnh này tự bật một PostgreSQL 16 thật, tạo bảng, nạp 14 cây đàn mẫu rồi mở web.
Trang quản trị: <http://localhost:3000/admin> — `admin@nhatanh.vn` / `admin123`.

Dữ liệu nằm ở `%USERPROFILE%\.nhatanh\localdb`. Muốn làm lại từ đầu thì tắt web rồi xóa
thư mục đó. Muốn dùng database khác thì đặt `DATABASE_URL` trong `frontend/.env.local`.

---

## Cấu trúc

```
nhatanh/
├── frontend/                    Next.js 15 · TypeScript — toàn bộ web nằm ở đây
│   ├── app/                     trang khách, /admin, và API ở app/api/v1
│   ├── components/              ui · catalog · admin
│   ├── lib/                     kiểu dữ liệu, định dạng tiền/cân nặng, link Zalo
│   ├── lib/server/              đọc ghi database, đăng nhập, ký URL ảnh R2
│   ├── db/migration/            cấu trúc database, chạy theo thứ tự V1, V2…
│   ├── scripts/                 chạy ở máy, chạy migration
│   ├── styles/tokens.css        bản gốc từ thiết kế — mọi màu, cỡ chữ lấy từ đây
│   └── design/                  bản thiết kế HTML đầu tiên, giữ để tham khảo
├── chay-web.cmd
└── backend/                     bản Spring Boot cũ, xóa sau khi bản mới chạy ổn trên mạng
```

Chia theo **nghiệp vụ**, không chia theo `controllers/` `services/` `entities/`.

---

## Những quyết định đã ép vào code

| Việc | Ở đâu |
|---|---|
| Một cây đàn = một dòng `items`, tách khỏi `product_models` | `V1__catalog.sql` |
| Tiền là `BIGINT` đơn vị đồng, không bao giờ dùng số thực | `items.price_vnd`, `formatVnd()` |
| Đổi trạng thái chỉ qua một cửa duy nhất | `statusChange` trong `lib/server/admin-items.ts` |
| Sáu mức tình trạng, không thêm bớt; chưa xếp mức thì không hiện | `tokens.css`, `types.ts` |
| Khuyết điểm ghi thành bảng riêng để giữ được cam kết hoàn tiền | `item_flaws`, `FlawList.tsx` |
| Xóa mềm bằng `deleted_at`, không `DELETE` thật | `deleteItem` trong `lib/server/admin-items.ts` |
| Chặn `/admin` ở cả middleware lẫn API | `middleware.ts`, `requireStaff` trong `lib/server/auth.ts` |
| Trang chi tiết render ở server, `og:image` là ảnh thật của cây đó | `app/dan/[slug]/generateMetadata` |
| `schema.org/Product` + sitemap tự sinh | `app/dan/[slug]/page.tsx`, `app/sitemap.ts` |

Thử luồng trạng thái sai sẽ bị chặn thật:

```
PUT /api/v1/admin/items/11/status  {"status":"DRAFT"}
→ 409 {"code":"ILLEGAL_STATE_TRANSITION","message":"Không chuyển được từ \"Đã bán\" sang \"Nháp\"."}
```

---

## Sửa nội dung ở đâu

| Thứ cần sửa | Sửa ở đâu |
|---|---|
| Thêm sản phẩm: ảnh, tên, hãng, giá, loại, mô tả. Phần còn lại nằm trong "Thêm chi tiết", để trống thì trang khách ẩn đi | `/admin/dan` |
| Phiếu kiểm tra 32 điểm của từng cây | `/admin/dan/{id}` — khối dưới cùng |
| Thông số kỹ thuật theo model (hiếm khi cần, không có trong menu; model tự tạo khi thêm sản phẩm) | `/admin/model` |
| Hãng và danh mục (quyết định menu trên web) | `/admin/danh-muc` |
| Hotline, địa chỉ, giờ mở cửa, tiêu đề trang chủ, giá dịch vụ, khóa học, đánh giá, dải cam kết | `/admin/noi-dung` |

Nội dung ở `/admin/noi-dung` lưu trong bảng `site_settings`, trang khách làm mới sau **30 giây**. Có 14 khối: thông tin shop, dải cam kết,
hero, 6 mức tình trạng, gói dịch vụ, bước bán đàn, khóa học, đánh giá, cam kết hộp
mua, **tiêu đề các khối trang chủ, trang danh sách, trang chi tiết, chân trang, 6
trang phụ**.

Mọi ô văn bản có thanh công cụ: **đậm**, _nghiêng_, link, gạch đầu dòng, xem trước
(Ctrl+B / Ctrl+I / Ctrl+K). Bên dưới lưu là chữ thuần với cú pháp `**đậm**`
`_nghiêng_` `[chữ](đường-dẫn)`, không phải HTML — xem `lib/richtext.tsx`.

Cỡ chữ và màu **không cho chỉnh**: chúng đi theo vị trí trên trang (tiêu đề, đoạn
dẫn, chú thích) để cả web nhìn như một thể. Đây là quyết định có chủ ý.

Còn nằm trong code (chữ của giao diện, không phải nội dung): nhãn menu trên cùng
(`lib/nav.ts`), các nút "Nhắn Zalo", nhãn trong bộ lọc, và toàn bộ trang quản trị.

## Ảnh

Hiện chưa nối Cloudflare R2 nên ảnh là **ô chờ ảnh** do
`app/media/[...path]/route.ts` vẽ ra. Database đã lưu đúng `r2_key` theo quy ước
`items/{id}/{góc}-1.webp`, nên khi có R2 thật chỉ cần:

1. Tạo bucket (DEPLOY.md, bước 2), điền `R2_ACCOUNT_ID` / `R2_ACCESS_KEY` / `R2_SECRET_KEY` / `R2_BUCKET`
2. Đổi `MEDIA_PUBLIC_BASE_URL` sang domain R2

Từ đó ảnh đi thẳng từ CDN, không qua Next.js.

---

## API

Chỉ trang quản trị dùng API; trang khách đọc thẳng database. Danh sách đầy đủ các đường
nằm ở bảng `ROUTES` trong `frontend/app/api/v1/[...path]/route.ts`. Mọi đường `/admin/*`
đòi token của tài khoản `STAFF` hoặc `ADMIN`.

---

## Việc tiếp theo

Mấy việc chỉ chủ shop làm được:

- [ ] Ảnh thật 5 góc từng cây, cộng ảnh cận mọi khuyết điểm
- [ ] Cân từng cây, ghi số vào
- [ ] Bảng giá dịch vụ đúng giá đang lấy
- [ ] Hotline, số Zalo, địa chỉ, giờ mở cửa → `/admin/noi-dung`
