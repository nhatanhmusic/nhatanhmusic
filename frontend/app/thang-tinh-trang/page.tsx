import type { Metadata } from 'next';
import { PolicyPage, policyTitle } from '@/components/ui/InfoPage';
import { GradesSection } from '@/components/ui/Sections';

const SLUG = 'thang-tinh-trang';

export async function generateMetadata(): Promise<Metadata> {
  return { title: await policyTitle(SLUG) };
}

export default function Page() {
  return <PolicyPage slug={SLUG} Section={GradesSection} />;
}
