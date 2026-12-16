import Link from "next/link";

export function LogoMark({ className = "size-8" }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
      <rect width="32" height="32" rx="10" className="fill-accent" />
      <circle cx="16" cy="16" r="8.5" fill="none" strokeWidth="2.4" className="stroke-accent-contrast" />
      <path d="M16 11.5V16l3.4 2.2" fill="none" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" className="stroke-accent-contrast" />
      <circle cx="25.5" cy="6.5" r="3" className="fill-now" />
    </svg>
  );
}

export function Logo({ href = "/" }: { href?: string }) {
  return (
    <Link href={href} className="flex items-center gap-2.5 text-lg font-semibold tracking-tight">
      <LogoMark />
      NeverLate
    </Link>
  );
}
