import type { Metadata } from 'next';
import { InfoPage } from '@/components/ui/InfoPage';
import { getSettings } from '@/lib/server/public';

/** Chữ trên nút ở menu và nội dung trang này nằm chung khối "Cộng tác viên" trong /admin/noi-dung. */
export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getSettings()).collaborator.title };
}

export default async function Page() {
  return <InfoPage page={(await getSettings()).collaborator} />;
}
