/** Sanad's own signs. A closed link: this statement hangs on a source. An open one: nothing holds it. */

interface Sign {
  size?: number;
  className?: string;
}

export function ClosedLink({ size = 16, className }: Sign) {
  return (
    <svg
      className={className}
      width={size}
      height={size}
      viewBox="0 0 20 20"
      fill="none"
      aria-hidden="true"
    >
      <rect
        x="1.9"
        y="6.4"
        width="10.2"
        height="7.2"
        rx="3.6"
        stroke="currentColor"
        strokeWidth="1.8"
      />
      <path
        d="M10.4 6.4h4.1a3.6 3.6 0 0 1 0 7.2h-3a3.6 3.6 0 0 1-3.5-2.8"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function OpenLink({ size = 16, className }: Sign) {
  return (
    <svg
      className={className}
      width={size}
      height={size}
      viewBox="0 0 20 20"
      fill="none"
      aria-hidden="true"
    >
      <path
        d="M7.6 6.4H5.1a3.6 3.6 0 0 0 0 7.2h2.5M12.4 6.4h2.5a3.6 3.6 0 0 1 0 7.2h-2.5"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
      <path d="M10 2.6v2M10 15.4v2" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
}
