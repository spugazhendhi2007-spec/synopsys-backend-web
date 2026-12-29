export function InstagramIcon({ className = 'w-4 h-4' }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={className}>
      <rect x="2.5" y="2.5" width="19" height="19" rx="5.5" />
      <circle cx="12" cy="12" r="4.2" />
      <circle cx="17.6" cy="6.4" r="1" fill="currentColor" stroke="none" />
    </svg>
  );
}

export function LinkedInIcon({ className = 'w-4 h-4' }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className={className}>
      <path d="M19 3A2 2 0 0 1 21 5v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h14ZM8.34 17.34V10.1H5.93v7.24h2.41ZM7.14 9.11a1.4 1.4 0 1 0 0-2.8 1.4 1.4 0 0 0 0 2.8Zm10.2 8.23v-3.97c0-2.13-1.14-3.12-2.66-3.12-1.22 0-1.77.67-2.08 1.15v-.98H10.2c.03.65 0 6.92 0 6.92h2.41v-3.87c0-.21.02-.42.08-.57.17-.42.55-.85 1.19-.85.84 0 1.18.64 1.18 1.58v3.71h2.28Z" />
    </svg>
  );
}
