const icon = (path: string, stroke = 1.7) =>
  function Icon({ size = 18 }: { size?: number }) {
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        stroke-width={stroke}
        stroke-linecap="round"
        stroke-linejoin="round"
        aria-hidden="true"
      >
        <path d={path} />
      </svg>
    );
  };

export const Send = icon('M5 12h13.5M12.5 5.5 19 12l-6.5 6.5');
export const Close = icon('M6 6l12 12M18 6 6 18');
export const Back = icon('M19 12H5.5M11.5 5.5 5 12l6.5 6.5');
export const Dots = icon('M5 12h.01M12 12h.01M19 12h.01', 2.8);
export const Outside = icon('M10 6H6v12h12v-4M13 5h6v6M19 5l-8.5 8.5');
export const Human = icon(
  'M12 11.5a3.7 3.7 0 1 0 0-7.4 3.7 3.7 0 0 0 0 7.4ZM4.800 20c.6-3.900 3.5-6 7.200-6s6.600 2.100 7.200 6',
);
export const Plus = icon('M12 5v14M5 12h14');
