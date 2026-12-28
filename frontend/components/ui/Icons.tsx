type IconProps = { size?: number; color?: string };

function Stroke({ size, color, width = 2, children }: Required<Pick<IconProps, 'size' | 'color'>> & { width?: number; children: React.ReactNode }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke={color}
      strokeWidth={width}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
      style={{ flexShrink: 0 }}
    >
      {children}
    </svg>
  );
}

export function IconCheck({ size = 18, color = 'currentColor' }: IconProps) {
  return (
    <Stroke size={size} color={color} width={2.4}>
      <path d="M5 12.5l4.5 4.5L19 7" />
    </Stroke>
  );
}

export function IconCross({ size = 12, color = 'currentColor' }: IconProps) {
  return (
    <Stroke size={size} color={color} width={2.4}>
      <path d="M6 6l12 12M18 6L6 18" />
    </Stroke>
  );
}

export function IconSearch({ size = 18, color = 'currentColor' }: IconProps) {
  return (
    <Stroke size={size} color={color}>
      <circle cx="11" cy="11" r="7" />
      <path d="M20 20l-3.5-3.5" />
    </Stroke>
  );
}

export function IconArrowRight({ size = 18, color = 'currentColor' }: IconProps) {
  return (
    <Stroke size={size} color={color}>
      <path d="M5 12h13M13 6.5l5.5 5.5-5.5 5.5" />
    </Stroke>
  );
}

export function IconChevronDown({ size = 13, color = 'currentColor' }: IconProps) {
  return (
    <Stroke size={size} color={color} width={2.2}>
      <path d="M6 9.5l6 6 6-6" />
    </Stroke>
  );
}

export function IconTruck({ size = 22, color = 'currentColor' }: IconProps) {
  return (
    <Stroke size={size} color={color} width={1.7}>
      <rect x="2.5" y="7" width="12" height="9" rx="1.5" />
      <path d="M14.5 10h3.5l3 3v3h-6.5z" />
      <circle cx="7" cy="17.5" r="1.8" />
      <circle cx="17.5" cy="17.5" r="1.8" />
    </Stroke>
  );
}

export function IconShield({ size = 22, color = 'currentColor' }: IconProps) {
  return (
    <Stroke size={size} color={color} width={1.7}>
      <path d="M12 3l7.5 3v5.5c0 4.3-3 7.8-7.5 9.5-4.5-1.7-7.5-5.2-7.5-9.5V6z" />
      <path d="M9 12l2.2 2.2L15.5 10" />
    </Stroke>
  );
}

export function IconReturn({ size = 22, color = 'currentColor' }: IconProps) {
  return (
    <Stroke size={size} color={color} width={1.7}>
      <path d="M3.5 8.5h13M6.5 5.5l-3 3 3 3" />
      <path d="M20.5 15.5h-13M17.5 12.5l3 3-3 3" />
    </Stroke>
  );
}
