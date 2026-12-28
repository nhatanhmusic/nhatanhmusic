import Link from 'next/link';
import { SectionHeading } from '@/components/ui/SiteChrome';
import { IconCheck } from '@/components/ui/Icons';
import { formatVnd } from '@/lib/format';
import { RichBlock, RichText } from '@/lib/richtext';
import type { Review, SiteSettings } from '@/lib/settings';
import { GradeStrings } from './GradeStrings';

/** Các khối nội dung dùng chung cho trang chủ và trang riêng của từng mục. */

type Props = { settings: SiteSettings; /** Trang riêng đã có tiêu đề và link thì ẩn bớt. */ own?: boolean };

export function GradesSection({ settings, own }: Props) {
  const text = settings.home_sections.grades;
  return (
    <section className="band-green on-green">
      <div className="container">
        <div className="lead-split">
          <h2>{text.title}</h2>
          {text.body && (
            <p>
              <RichText text={text.body} />
            </p>
          )}
        </div>
        <GradeStrings meanings={settings.grade_meanings} />
        <div className="strings-foot">
          <p>
            <RichText text={text.footnote ?? ''} />
          </p>
          {!own && text.linkLabel && (
            <Link href="/thang-tinh-trang" className="link">
              {text.linkLabel}
            </Link>
          )}
        </div>
      </div>
    </section>
  );
}

export function ServicesSection({ settings, own }: Props) {
  const text = settings.home_sections.services;
  const tiers = settings.service_tiers;
  if (tiers.length === 0) return null;
  const main = tiers.find((t) => t.featured) ?? tiers[0];
  const ordered = [main, ...tiers.filter((t) => t !== main)];

  return (
    <section className="container section">
      <SectionHeading title={text.title} href={own ? undefined : '/dich-vu'} linkLabel={text.linkLabel} />
      <div className="tiers">
        {ordered.map((tier) => (
          <article key={tier.name} className={tier === main ? 'tier tier-main on-green' : 'tier'}>
            <h3>{tier.name}</h3>
            <p className="tier-price">
              {tier.priceFrom ? 'từ ' : ''}
              {formatVnd(tier.priceVnd)}
            </p>
            <p className="tier-time">
              {tier.duration}
              {tier.featured && text.featuredTag && <> · {text.featuredTag.toLowerCase()}</>}
            </p>
            <ul>
              {tier.includes.map((line) => (
                <li key={line}>
                  <IconCheck />
                  {line}
                </li>
              ))}
            </ul>
            {tier.note && <p className="tier-note">{tier.note}</p>}
          </article>
        ))}
      </div>
      {(text.trustLines ?? []).length > 0 && (
        <ul className="plain-lines">
          {text.trustLines!.map((line) => (
            <li key={line}>{line}</li>
          ))}
        </ul>
      )}
    </section>
  );
}

export function SellSection({ settings, own }: Props) {
  const text = settings.home_sections.sell;
  if (settings.sell_steps.length === 0) return null;

  return (
    <section className="band-tone">
      <div className="container sell">
        <div className="sell-lead">
          <h2>{text.title}</h2>
          {text.body && (
            <p>
              <RichText text={text.body} />
            </p>
          )}
          {!own && (
            <Link href="/ban-dan" className="btn">
              {text.primaryLabel}
            </Link>
          )}
        </div>
        <ol className="sell-steps">
          {settings.sell_steps.map((step) => (
            <li key={step.title}>
              <h3>{step.title}</h3>
              <p>
                <RichText text={step.body} />
              </p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

export function CoursesSection({ settings, own }: Props) {
  const text = settings.home_sections.courses;
  if (settings.courses.length === 0) return null;

  return (
    <section className="container section">
      <SectionHeading title={text.title} href={own ? undefined : '/khoa-hoc'} linkLabel={text.linkLabel} />
      <div className="courses">
        {settings.courses.map((course) => (
          <article key={course.name}>
            <h3>{course.name}</h3>
            <div>
              <p>
                <RichText text={course.body} />
              </p>
              <p className="muted">{[course.tag, course.meta].filter(Boolean).join(' · ')}</p>
            </div>
            <p className="course-price">{formatVnd(course.priceVnd)}</p>
          </article>
        ))}
      </div>
    </section>
  );
}

/** Mẫu điền chỗ trống [trong ngoặc vuông] thì chưa phải đánh giá thật, không đưa cho khách xem. */
const isReal = (r: Review) => r.body.trim() !== '' && !/\[[^\]]*\](?!\()/.test(`${r.body} ${r.name} ${r.meta}`);

export function ReviewsSection({ settings }: Props) {
  const reviews = settings.reviews.filter(isReal);
  if (reviews.length === 0) return null;

  return (
    <section className="container section">
      <SectionHeading title={settings.home_sections.reviews.title} />
      <div className="reviews">
        {reviews.map((review, i) => (
          <figure key={i}>
            <blockquote>
              <RichBlock text={review.body} />
            </blockquote>
            <figcaption>
              <b>{review.name}</b>
              <span className="muted">
                {[review.rating > 0 && `${Math.min(5, review.rating)}/5 sao`, review.meta].filter(Boolean).join(' · ')}
              </span>
            </figcaption>
          </figure>
        ))}
      </div>
    </section>
  );
}
