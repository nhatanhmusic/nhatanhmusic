/** SVG lấy nguyên từ design/screens — giữ đúng nét và tỉ lệ của bản thiết kế. */

type IconProps = { size?: number; color?: string; className?: string };

export function IconCheck({ size = 16, color = 'var(--color-green-mid)' }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={2} aria-hidden>
      <path d="M5 12.5l4.5 4.5L19 7" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function IconCross({ size = 12, color = 'var(--color-muted)' }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={2.4} aria-hidden>
      <path d="M6 6l12 12M18 6L6 18" strokeLinecap="round" />
    </svg>
  );
}

export function IconStar({ size = 16, color = 'var(--color-brass)' }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill={color} aria-hidden>
      <path d="M12 3l2.6 5.6 6 .8-4.4 4.2 1.1 6L12 16.8 6.7 19.6l1.1-6L3.4 9.4l6-.8z" />
    </svg>
  );
}

export function IconSearch({ size = 17, color = 'var(--color-muted)' }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={1.7} aria-hidden>
      <circle cx="11" cy="11" r="7" />
      <path d="M20 20l-3.5-3.5" strokeLinecap="round" />
    </svg>
  );
}

export function IconCamera({ size = 15, color = '#D4B784' }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={1.8} aria-hidden>
      <rect x="3" y="6.5" width="18" height="13" rx="2.5" />
      <circle cx="12" cy="13" r="3.6" />
      <path d="M8.5 6.5l1.4-2.3h4.2l1.4 2.3" strokeLinejoin="round" />
    </svg>
  );
}

export function IconArrowRight({ size = 17, color = 'currentColor' }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={2} aria-hidden>
      <path d="M5 12h13M13 6.5l5.5 5.5-5.5 5.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function IconWrench({ size = 21, color = 'var(--color-brass)' }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={1.6} aria-hidden>
      <path d="M14.5 5.5a3.8 3.8 0 004.9 4.9L21 12l-9 9-3-3 9-9-1.6-1.6z" strokeLinejoin="round" />
      <path d="M6.5 3.5l3 3-2 2-3-3z" strokeLinejoin="round" />
    </svg>
  );
}

export function IconTruck({ size = 19, color = 'var(--color-green-mid)' }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={1.6} aria-hidden>
      <rect x="2.5" y="7" width="12" height="9" rx="1.5" />
      <path d="M14.5 10h3.5l3 3v3h-6.5z" strokeLinejoin="round" />
      <circle cx="7" cy="17.5" r="1.8" />
      <circle cx="17.5" cy="17.5" r="1.8" />
    </svg>
  );
}

export function IconShield({ size = 19, color = 'var(--color-green-mid)' }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={1.6} aria-hidden>
      <path d="M12 3l7.5 3v5.5c0 4.3-3 7.8-7.5 9.5-4.5-1.7-7.5-5.2-7.5-9.5V6z" strokeLinejoin="round" />
      <path d="M9 12l2.2 2.2L15.5 10" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function IconGift({ size = 19, color = 'var(--color-green-mid)' }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={1.6} aria-hidden>
      <path d="M4 11h16v9H4zM3 7.5h18V11H3zM12 7.5V20" strokeLinejoin="round" />
      <path d="M12 7.5C10.5 3 6 3.5 7 6c.5 1.2 2.5 1.5 5 1.5zM12 7.5C13.5 3 18 3.5 17 6c-.5 1.2-2.5 1.5-5 1.5z" strokeLinejoin="round" />
    </svg>
  );
}

export function IconChat({ size = 19, color = 'var(--color-green-mid)' }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={1.6} aria-hidden>
      <path d="M4 5h16v11H11l-4.5 3.5V16H4z" strokeLinejoin="round" />
      <path d="M8 9h8M8 12h5" strokeLinecap="round" />
    </svg>
  );
}

export function IconPin({ size = 19, color = 'var(--color-green-mid)' }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={1.6} aria-hidden>
      <path d="M12 21c4.5-4.8 6.5-8 6.5-11a6.5 6.5 0 10-13 0c0 3 2 6.2 6.5 11z" strokeLinejoin="round" />
      <circle cx="12" cy="10" r="2.3" />
    </svg>
  );
}

export function IconChevronDown({ size = 12, color = 'currentColor' }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={2.2} aria-hidden>
      <path d="M6 9.5l6 6 6-6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
