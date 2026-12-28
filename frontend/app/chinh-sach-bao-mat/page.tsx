import type { Metadata } from 'next';
import { PolicyPage, policyTitle } from '@/components/ui/InfoPage';

const SLUG = 'chinh-sach-bao-mat';

export async function generateMetadata(): Promise<Metadata> {
  return { title: await policyTitle(SLUG) };
}

export default function Page() {
  return <PolicyPage slug={SLUG} />;
}
