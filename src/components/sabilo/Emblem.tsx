/**
 * TEMPORARY ORIGINAL ASSET — not a finalised brand logo.
 * Eight-point star from two squares, with an open path rising through it ("sabil": a way).
 */
export function Emblem({ size = 36, className, title }: { size?: number; className?: string; title?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" className={className} role={title ? 'img' : undefined} aria-hidden={title ? undefined : true} aria-label={title}>
      <rect x="12" y="12" width="40" height="40" rx="4" fill="#173D32" />
      <rect x="12" y="12" width="40" height="40" rx="4" fill="#173D32" transform="rotate(45 32 32)" />
      <path d="M32 46 C 32 38, 25 35, 25 28 a7 7 0 0 1 14 0" fill="none" stroke="#B17B32" strokeWidth="3.2" strokeLinecap="round" />
      <circle cx="32" cy="46" r="2.4" fill="#F8F5ED" />
    </svg>
  );
}
