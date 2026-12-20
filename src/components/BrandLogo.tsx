interface BrandLogoProps {
  logoDataUrl?: string;
  size?: number;
  className?: string;
}

export function BrandLogo({ logoDataUrl, size = 36, className = '' }: BrandLogoProps) {
  if (logoDataUrl) {
    return (
      <img
        src={logoDataUrl}
        alt="IDRISI Bank Studio logo"
        referrerPolicy="no-referrer"
        style={{ width: size, height: size }}
        className={`rounded-lg object-cover shrink-0 bg-white/10 ${className}`}
      />
    );
  }

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 40 40"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`shrink-0 ${className}`}
      aria-label="IDRISI emblem"
    >
      <rect
        x="1"
        y="1"
        width="38"
        height="38"
        rx="9"
        fill="var(--idrisi-primary, #0F2547)"
        stroke="var(--idrisi-accent, #B8933A)"
        strokeWidth="1.5"
      />
      <path
        d="M20 7.5L31 14V25.5L20 32.5L9 25.5V14L20 7.5Z"
        stroke="var(--idrisi-accent, #B8933A)"
        strokeWidth="1.5"
        fill="none"
      />
      <rect x="18.25" y="13.5" width="3.5" height="13" rx="0.75" fill="#FFFFFF" />
      <rect x="14" y="13.5" width="12" height="2.2" rx="0.6" fill="var(--idrisi-accent, #B8933A)" />
      <rect x="14" y="24.3" width="12" height="2.2" rx="0.6" fill="var(--idrisi-accent, #B8933A)" />
    </svg>
  );
}
