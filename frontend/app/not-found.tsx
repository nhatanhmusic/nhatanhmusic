import Link from 'next/link';
import { SiteFrame } from '@/components/ui/SiteChrome';

export default function NotFound() {
  return (
    <SiteFrame>
      <div className="container info">
        <h1>Không có trang này</h1>
        <div>
          <p>Có thể cây đàn đã bán và trang bị gỡ, hoặc đường dẫn gõ sai.</p>
          <div className="btn-row">
            <Link href="/dan" className="btn">
              Xem đàn đang có
            </Link>
          </div>
        </div>
      </div>
    </SiteFrame>
  );
}
