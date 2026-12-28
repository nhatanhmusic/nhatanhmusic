import type { Metadata } from 'next';
import { InfoPage, infoTitle } from '@/components/site/InfoPage';

const SLUG = 'chinh-sach-bao-mat';

export async function generateMetadata(): Promise<Metadata> {
  return { title: await infoTitle(SLUG) };
}

export default function Page() {
  return <InfoPage slug={SLUG} />;
}
