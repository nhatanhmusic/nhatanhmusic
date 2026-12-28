import Link from 'next/link';
import { IconArrowRight, IconInfo } from '@/components/ui/Icons';
import { RichText } from '@/lib/richtext';
import type { SiteSettings } from '@/lib/settings';
import { GRADE_LABEL, GRADE_ORDER } from '@/lib/types';

/** Khối dùng chung cho trang chủ và trang riêng. `link`: có link sang trang riêng hay không. */
type Props = { settings: SiteSettings; link?: boolean };

/** Thang 6 mức tình trạng */
export function GradesSection({ settings, link }: Props) {
  const sec = settings.home_sections;

  return (
    <section className="band-green">
      <div className="container" style={{ padding: '58px var(--container-pad)' }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10, paddingBottom: 26 }}>
          <span className="eyebrow eyebrow-light">{sec.grades.eyebrow}</span>
          <h2 style={{ fontSize: 'var(--h2)', fontWeight: 700 }}>{sec.grades.title}</h2>
          {sec.grades.body && (
            <p style={{ fontSize: 15.5, maxWidth: 720 }}>
              <RichText text={sec.grades.body} />
            </p>
          )}
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 14 }}>
          {GRADE_ORDER.map((grade) => (
            <div key={grade} className="band-card">
              <span className={`grade g-${grade}`} style={{ alignSelf: 'flex-start' }}>
                {GRADE_LABEL[grade]}
              </span>
              <p style={{ fontSize: 'var(--text-sm)', color: 'var(--color-ink-2)' }}>
                {settings.grade_meanings[grade] ?? ''}
              </p>
            </div>
          ))}
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 14, paddingTop: 'var(--sp-6)', flexWrap: 'wrap' }}>
          <IconInfo />
          <span style={{ fontSize: 'var(--text-base)', color: '#B9C7BC' }}>
            <RichText text={sec.grades.footnote ?? ''} />
          </span>
          {link && sec.grades.linkLabel && (
            <Link
              href="/thang-tinh-trang"
              style={{ color: '#D4B784', fontWeight: 600, fontSize: 'var(--text-base)', marginLeft: 'auto' }}
            >
              {sec.grades.linkLabel} <IconArrowRight size={14} />
            </Link>
          )}
        </div>
      </div>
    </section>
  );
}
