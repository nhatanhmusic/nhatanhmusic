# Website Nhật Anh Music — chi phí vận hành & kế hoạch phát triển

*Tài liệu dành cho chủ shop. Cập nhật tháng 12/2026. Giá tính theo USD, quy đổi tham
khảo 1 $ ≈ 26.000 ₫.*

---

## Tổng chi phí một năm

| | Năm đầu | Mỗi năm sau |
|---|---|---|
| Hạ tầng chạy web (Cloudflare + Neon) | 5 $ × 12 tháng = 60 $ ≈ **1.560.000 ₫** | ≈ 1.560.000 ₫ |
| Tên miền `.vn` tại PA Việt Nam | **450.000 ₫** | 512.000 ₫ |
| **Tổng** | **≈ 2.010.000 ₫** | **≈ 2.072.000 ₫** |

Tính ra khoảng **170.000 ₫ mỗi tháng**.

Hạ tầng trả theo tháng bằng thẻ, hủy lúc nào cũng được, không phí cài đặt. Tên miền
trả theo năm. Toàn bộ dữ liệu (đàn, giá, ảnh, nội dung) thuộc về shop và chuyển đi
nơi khác được.

---

## Tên miền — mua ở PA Việt Nam

Bảng giá tại pavietnam.vn, tra ngày 22/9/2026, **chưa gồm VAT** trừ chỗ ghi rõ:

| Đuôi | Đăng ký năm đầu | Gia hạn mỗi năm | Ghi chú |
|---|---|---|---|
| **`.vn`** — đề xuất | **450.000 ₫** (lệ phí 100.000 + phí duy trì 350.000, VAT 0) | **512.000 ₫** (duy trì 350.000 + quản trị 150.000 + VAT 12.000) | Đuôi quốc gia, do Bộ KH&CN quản lý |
| `.com.vn` | 350.000 ₫ | 412.000 ₫ | Rẻ hơn `.vn` 100.000/năm, ít "sang" hơn |
| `.com` | 25.000 ₫ **nhưng phải đăng ký 3 năm một lần** | 429.000 ₫ + VAT ≈ 472.000 ₫ | Đuôi quốc tế |

**Vì sao đề xuất `.vn`:** khách Việt Nam tin đuôi `.vn` hơn — biết chắc là doanh nghiệp
trong nước, có đăng ký thật. Google cũng ưu tiên `.vn` khi người dùng ở Việt Nam tìm
kiếm. Tranh chấp tên miền (nếu có) xử lý trong nước. Chênh với `.com.vn` chỉ 100.000 ₫
một năm.

**Trong giá tên miền đã có:** quản lý DNS (trỏ tên miền về web), bảo vệ thông tin chủ
sở hữu năm đầu, tài khoản quản trị tên miền. **Không cần** mua thêm hosting, email hay
SSL của PA Việt Nam — web đã có hạ tầng riêng, SSL (ổ khóa `https`) được Cloudflare
cấp miễn phí, tự gia hạn.

**Tên miền đứng tên ai:** đăng ký bằng thông tin của chủ shop (CMND/CCCD hoặc giấy ĐKKD
với `.vn`). Người kỹ thuật chỉ cần quyền vào phần DNS để trỏ. Tên miền là tài sản của
shop, đổi người làm web không mất.

**Sau khi mua, người kỹ thuật cần ~1 giờ để:**

1. Thêm `nhatanhmusic.vn` vào Cloudflare, rồi đổi máy chủ tên miền ở PA Việt Nam sang Cloudflare
2. Gắn tên miền vào web, cập nhật địa chỉ web trong cấu hình
3. Chờ 15 phút – vài giờ để tên miền lan ra toàn cầu, SSL tự bật

Chưa mua tên miền thì web vẫn chạy ở địa chỉ miễn phí `nhatanhmusic.<tài-khoản>.workers.dev`.

Đề xuất mua **2 năm một lần** để khỏi quên gia hạn — tên miền hết hạn là web tắt và
sau 30–60 ngày người khác mua mất.

---

## Website gồm ba phần

| Phần | Làm gì | Ví dụ đời thường | Thuê ở |
|---|---|---|---|
| **Web** | Trang khách xem đàn, trang quản trị, tìm kiếm, đăng nhập | Cửa hàng và nhân viên đứng quầy | Cloudflare Workers |
| **Cơ sở dữ liệu** | Nơi lưu từng cây đàn, giá, khuyết điểm, phiếu kiểm tra, nội dung web | Sổ sách kho | Neon |
| **Kho ảnh** | Toàn bộ ảnh đàn, mỗi cây 5–6 tấm cộng ảnh cận khuyết điểm | Album ảnh | Cloudflare R2 |

Khách mua hàng qua Zalo, web không giữ tiền và không nhận đặt hàng.

---

## Hạ tầng chạy web — tối đa 5 $/tháng

| Dịch vụ | Gói | Giá/tháng | Gói này cho được gì | Đủ tới mức nào |
|---|---|---|---|---|
| **Cloudflare Workers** — web | Paid | **5 $** | Web chạy 24/24, không ngủ | 10 triệu lượt gọi/tháng |
| **Neon** — cơ sở dữ liệu | Free | 0 $ | 0,5 GB dữ liệu, tự sao lưu, khôi phục về 6 giờ trước | Kho 128 cây dùng ~5 MB, tức **1 %**. Vài nghìn cây vẫn chưa hết |
| **Cloudflare R2** — kho ảnh | Free | 0 $ | 10 GB ảnh, **không tính phí tải ảnh ra** | ≈ **3.000 cây đàn** với 6 ảnh mỗi cây |
| **Tổng** | | **5 $** | | |

Có thể bắt đầu bằng gói **Workers Free, 0 $** (100.000 lượt gọi/ngày). Gói này giới hạn
thời gian xử lý mỗi lượt khá chặt, việc đăng nhập trang quản trị có thể bị từ chối. Gặp
lỗi đó thì mới nâng lên 5 $.

---

## Sau này nếu khách đông hơn

Không cần làm gì bây giờ. Ghi ra để biết trước chỗ nào có thể phát sinh và bao nhiêu:

| Khi nào | Dịch vụ | Thêm bao nhiêu |
|---|---|---|
| Trên 10 triệu lượt gọi một tháng | Cloudflare Workers | +0,3 $ cho mỗi 1 triệu lượt thêm |
| Trên 3.000 cây đàn có ảnh | Cloudflare R2 | ~4.000 ₫/tháng cho mỗi 10 GB thêm |
| Trên 0,5 GB dữ liệu (hàng chục nghìn cây) | Neon | +19 $/tháng |

Các gói Free dừng lại khi hết hạn mức chứ không tự tính tiền. Riêng Cloudflare đã bật
thẻ (R2, Workers Paid) thì **có** tính thêm phần vượt hạn mức; đặt cảnh báo chi phí trong
phần Billing để biết sớm.

---

## Khoản không nằm trong bảng trên

- **Thẻ thanh toán**: Cloudflare thu bằng thẻ Visa/Mastercard. Nên dùng thẻ
  đứng tên shop hoặc chủ shop.
- **Công phát triển tính năng mới** — thỏa thuận riêng, không thuộc chi phí vận hành.

---

## Vận hành hằng ngày — ai làm gì

**Chủ shop tự làm, không cần người kỹ thuật:**

- Thêm cây đàn mới, chụp 5 góc ảnh và tải lên, ghi khuyết điểm, cân và ghi số cân
- Lập phiếu kiểm tra 32 điểm cho từng cây
- Đổi giá, đánh dấu đã giữ chỗ / đã bán
- Sửa mọi chữ trên web: hotline, giờ mở cửa, giá dịch vụ, học phí, đánh giá khách,
  tiêu đề các mục — có trình soạn thảo in đậm, nghiêng, link, gạch đầu dòng
- Thêm hãng đàn, danh mục mới (menu trên web tự cập nhật theo)
- Đổi mật khẩu quản trị

**Người kỹ thuật làm khi có yêu cầu:**

- Thêm tính năng mới, sửa giao diện — đẩy code lên, web tự cập nhật trong 2–3 phút,
  không gián đoạn
- Nâng gói khi tới ngưỡng ở bảng trên
- Trỏ tên miền khi mua xong

---

## Dữ liệu của shop được giữ thế nào

- **Cơ sở dữ liệu** (Neon): tự sao lưu liên tục, khôi phục được về bất kỳ thời điểm
  nào trong **6 giờ** gần nhất. Ngoài ra, theo kế hoạch vận hành, mỗi tuần sao lưu
  thêm một bản ra kho ảnh, giữ 8 bản gần nhất — lỡ tay xóa nhầm cả tuần vẫn lấy lại
  được.
- **Ảnh** (Cloudflare R2): mỗi ảnh tải lên được giữ **cả bản gốc**, không bao giờ
  xóa. Sau này đổi cách hiển thị hay cần in ấn thì vẫn còn ảnh gốc để làm lại.
- **Mã nguồn** (GitHub, kho riêng tư): toàn bộ code của web, có lịch sử từng thay đổi.

Ba tài khoản Cloudflare, Neon và GitHub **nên đứng tên chủ shop**
(email của shop), người kỹ thuật được mời vào làm việc. Như vậy đổi người làm kỹ
thuật về sau không ảnh hưởng gì tới web.
