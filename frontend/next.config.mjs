/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  eslint: { ignoreDuringBuilds: true },

  async redirects() {
    return [
      // Truoc day dang nhap quan tri o duong dan rieng. Gio chung mot trang.
      { source: '/admin/dang-nhap', destination: '/dang-nhap', permanent: true },
      // Web khong ban online nua: mua hang chot qua Zalo.
      { source: '/gio-hang', destination: '/dan', permanent: false },
      // Shop chi ban dan: bo dich vu, khoa hoc; trang ban dan cho shop thanh Cong tac vien.
      { source: '/dich-vu', destination: '/dan', permanent: false },
      { source: '/khoa-hoc', destination: '/dan', permanent: false },
      { source: '/ban-dan', destination: '/cong-tac-vien', permanent: false },
      { source: '/thang-tinh-trang', destination: '/dan', permanent: false },
      { source: '/chinh-sach-bao-mat', destination: '/', permanent: false },
      { source: '/theo-doi', destination: '/dan', permanent: false },
    ];
  },
};

export default nextConfig;
