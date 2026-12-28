# Đưa web lên mạng

Web là **một ứng dụng Next.js duy nhất** chạy trên Cloudflare Workers: trang khách,
trang quản trị và API nằm chung. Chỉ có database ở nơi khác.

| Phần | Dịch vụ | Tiền |
|---|---|---|
| Web + quản trị + API | **Cloudflare Workers** | Free: 100.000 request/ngày, 10 ms CPU mỗi request. Nhiều khả năng cần Workers Paid 5 $/tháng, xem "Giới hạn gói Free" |
| Ảnh | **Cloudflare R2** | Free 10 GB |
| Database | **Neon** | Free 0,5 GB (kho 128 cây dùng chừng 5 MB) |

Địa chỉ web là `nhatanhmusic.<tài-khoản>.workers.dev`, miễn phí. Có tên miền riêng thì
gắn vào sau, không phải làm lại gì.

---

## Bước 1 — Neon: lấy chuỗi kết nối

Đã có database từ bản cũ thì **dùng tiếp đúng database đó**: đàn, nội dung, tài khoản
và mật khẩu quản trị giữ nguyên.

1. console.neon.tech → project `nhatanh` → **Connect** → chọn dạng **Connection string**
   (không phải JDBC). Có dạng:
   ```
   postgresql://<user>:<mật-khẩu>@ep-xxxx-pooler.ap-southeast-1.aws.neon.tech/neondb?sslmode=require
   ```
2. Đây là `DATABASE_URL`. Coi nó như mật khẩu: chỉ dán vào Cloudflare, không gửi qua chat,
   không ghi vào file trong repo.

Chưa có database thì New project → tên `nhatanh`, region **Singapore**. Không cần tạo
bảng, bước 3 tự làm. Kho đàn trên mạng khởi đầu là trống.

## Bước 2 — Cloudflare R2: tạo hai kho

dash.cloudflare.com → **R2** → bật R2. Cloudflare đòi thẻ, trong hạn mức free thì không
trừ tiền.

**Kho 1: `nhatanh-next-cache`**, chỗ nhớ tạm các trang. Tạo xong để nguyên, **không** mở
công khai.

**Kho 2: `nhatanh-media`**, kho ảnh đàn (location **APAC**):

1. Settings → **Public access** → bật. Ghi lại URL dạng `https://pub-xxxx.r2.dev`
2. Settings → **CORS policy** (thay domain sau khi có ở bước 3):
   ```json
   [{
     "AllowedOrigins": ["https://nhatanhmusic.<tài-khoản>.workers.dev"],
     "AllowedMethods": ["PUT", "GET"],
     "AllowedHeaders": ["Content-Type", "Cache-Control"],
     "MaxAgeSeconds": 3600
   }]
   ```
   Thiếu bước này thì nút Chọn ảnh báo "R2 từ chối"
3. R2 → **Manage R2 API Tokens** → Create token, quyền *Object Read & Write*, giới hạn vào
   bucket này. Ghi lại Access Key ID và Secret

Chưa làm kho 2 thì web vẫn chạy: nút **Chọn ảnh** bị ẩn, trang hiện ô chờ ảnh.

## Bước 3 — Cloudflare Workers: chạy web

1. **Workers & Pages** → Create → **Import a repository** → GitHub → chọn repo
2. Điền:
   ```
   Tên Worker       nhatanhmusic          ← phải trùng "name" trong wrangler.jsonc
   Nhánh            gop-mot-cuc           ← chạy thử; ổn rồi mới gộp vào main và đổi lại
   Root directory   frontend
   Build command    npm run db:migrate && npm run cf:build
   Deploy command   npm run cf:deploy
   ```
3. **Biến lúc build** (Settings → Build → Variables and secrets):

   | Biến | Giá trị |
   |---|---|
   | `DATABASE_URL` | chuỗi ở bước 1, chọn kiểu **Secret** |
   | `NEXT_PUBLIC_SITE_URL` | `https://nhatanhmusic.<tài-khoản>.workers.dev` (link này nằm trong tin nhắn Zalo khách gửi) |
   | `NEXT_PUBLIC_NOINDEX` | `true`: chặn Google khi chưa có ảnh thật, xóa lúc mở bán |
   | `MEDIA_PUBLIC_BASE_URL` | URL công khai của `nhatanh-media` |
   | `ADMIN_EMAIL`, `ADMIN_PASSWORD` | **chỉ khi database mới tinh**: tạo tài khoản quản trị đầu tiên |

4. **Biến lúc chạy** (Settings → Variables and Secrets), tất cả chọn kiểu **Secret** để
   lần deploy sau không bị xóa:

   | Biến | Giá trị |
   |---|---|
   | `DATABASE_URL` | như trên |
   | `JWT_SECRET` | chuỗi ngẫu nhiên từ 32 ký tự |
   | `MEDIA_PUBLIC_BASE_URL` | như trên |
   | `R2_ACCOUNT_ID` | Cloudflare dashboard, góc phải trang R2 |
   | `R2_ACCESS_KEY`, `R2_SECRET_KEY` | token ở bước 2 |
   | `R2_BUCKET` | `nhatanh-media` |

   Sinh `JWT_SECRET` bằng PowerShell:
   ```powershell
   -join ((48..57)+(65..90)+(97..122) | Get-Random -Count 48 | % {[char]$_})
   ```
5. Deploy. Bước build tự cập nhật bảng trong database rồi mới dựng web. Không đọc được
   database thì build **dừng lại**, bản đang chạy giữ nguyên.

Lúc tạo dự án Cloudflare chưa cho chọn nhánh, nên lần build đầu chạy trên `main`. Đổi nhánh
trong Settings → Builds → Production branch rồi **push một commit** lên nhánh đó. Nút
"Retry build" vẫn build lại nhánh cũ. `DATABASE_URL` phải có ở cả hai chỗ: Runtime và Builds.

**Đừng deploy từ máy lập trình viên:** `next build` ở máy đọc `.env.local`. Để Cloudflare
tự build từ GitHub.

## Bước 4 — Kiểm tra

- [ ] Trang chủ hiện đúng hotline, không có chữ trong `[ngoặc vuông]`
- [ ] `/dan` lọc và tìm được
- [ ] Mở một cây đàn, bấm **Nhắn Zalo hỏi cây này**: Zalo mở đúng shop, dán ra đúng tên
      cây, SKU và link
- [ ] `/admin` đăng nhập được, sửa giá một cây, sau khoảng một phút trang khách đổi theo
- [ ] Tải thử một ảnh trong `/admin/dan`

## Bước 5 — Tắt bản cũ

Bản cũ (Netlify + Render) dùng chung database nên hai bản chạy song song được. Bản mới
chạy ổn rồi thì:

1. Xóa site trên Netlify và service trên Render
2. Xóa khỏi repo: `backend/`, `render.yaml`, `netlify.toml`, `docker-compose.yml`,
   `chay-backend.cmd`, `build-lai-backend.cmd`

Cần quay lại thì bật bản cũ lên là dùng được ngay, không phải đổi gì trong database.

---

## Giới hạn gói Free

Gói Free cho 10 ms CPU mỗi request. Kiểm mật khẩu lúc **đăng nhập quản trị** tốn chừng
60 ms (cố ý chậm để chống dò mật khẩu), nên đăng nhập có thể báo lỗi **1102**. Gặp lỗi đó
thì nâng Workers Paid 5 $/tháng. Trang khách phần lớn lấy từ cache nên nhẹ hơn nhiều.

## Bàn giao cho chủ shop

- Link `https://<domain>/admin`, email và mật khẩu
- Vào **Tài khoản & mật khẩu** đổi mật khẩu
- Vào **Nội dung web** kiểm tra hotline, địa chỉ, và ô **Số Zalo nhận tin nhắn** (để trống
  thì dùng số hotline)

## Khi sửa code về sau

Push lên `main` là Cloudflare tự build và deploy. Muốn đổi cấu trúc database thì thêm file
`frontend/db/migration/V9__ten_ngan.sql`. **Không bao giờ sửa file migration đã chạy**:
build sẽ báo lỗi và dừng.

## Trước khi mở bán thật

- [ ] Ảnh thật cho từng cây
- [ ] Xóa biến build `NEXT_PUBLIC_NOINDEX` rồi build lại
- [ ] Hotline, Zalo, địa chỉ, ĐKKD điền thật trong Nội dung web
- [ ] Tên miền riêng: thêm vào Worker (Settings → Domains & Routes), đổi
      `NEXT_PUBLIC_SITE_URL` và CORS của `nhatanh-media`
- [ ] Backup: Neon free chỉ khôi phục 6 giờ, đặt lịch `pg_dump` hằng tuần
- [ ] Xem CPU và số request trong Workers → Metrics trước khi chạy quảng cáo
