import { WORKSHOP } from '../data/workshop';

/**
 * Clean geometric silicon-die mark representing dual physical design shells (dc_shell / icc2_shell).
 * Supports dropping in an official SIET logo via WORKSHOP.brand.sietLogoUrl.
 */
export function BrandMark({ size = 28, light = false }) {
  if (WORKSHOP.brand.sietLogoUrl) {
    return (
      <img
        src={WORKSHOP.brand.sietLogoUrl}
        alt={`${WORKSHOP.brand.institutionShort} logo`}
        style={{ width: size, height: size }}
        className="object-contain rounded-md"
      />
    );
  }

  const stroke = light ? '#FFFFFF' : '#5A2982';
  const fill = light ? 'rgba(255,255,255,0.14)' : '#F2ECF8';
  const accent = light ? '#C8A5F0' : '#5A2982';

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      aria-hidden="true"
      className="shrink-0"
    >
      <rect x="3" y="3" width="26" height="26" rx="7" fill={fill} stroke={stroke} strokeWidth="1.5" />
      <rect x="8.5" y="8.5" width="6.5" height="6.5" rx="1.2" fill={accent} />
      <rect x="17" y="8.5" width="6.5" height="6.5" rx="1.2" fill={stroke} fillOpacity="0.26" />
      <rect x="8.5" y="17" width="6.5" height="6.5" rx="1.2" fill={stroke} fillOpacity="0.26" />
      <rect x="17" y="17" width="6.5" height="6.5" rx="1.2" fill={accent} fillOpacity="0.82" />
      <path d="M15 11.75H17M11.75 15V17M20.25 15V17M15 20.25H17" stroke={stroke} strokeWidth="1.4" strokeLinecap="round" />
    </svg>
  );
}
