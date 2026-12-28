import type { Metadata } from 'next';
import { InfoPage, infoTitle } from '@/components/site/InfoPage';
import { ServicesSection } from '@/components/site/Sections';

const SLUG = 'dich-vu';

export async function generateMetadata(): Promise<Metadata> {
  return { title: await infoTitle(SLUG) };
}

export default function Page() {
  return <InfoPage slug={SLUG} Section={ServicesSection} />;
}
