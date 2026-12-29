import { useEffect, useState } from 'react';
import { formatDateTimeIST } from '../lib/accommodation';

function splitRemaining(targetMs) {
  const diff = Math.max(0, targetMs - Date.now());
  const totalSec = Math.floor(diff / 1000);
  const days = Math.floor(totalSec / 86400);
  const hours = Math.floor((totalSec % 86400) / 3600);
  const minutes = Math.floor((totalSec % 3600) / 60);
  const seconds = totalSec % 60;
  return { diff, days, hours, minutes, seconds };
}

/**
 * Compact editorial registration countdown (Blueprint §5).
 * Fits cleanly across narrow 320px phones through 1440px+ desktops with zero wrap or overflow.
 */
export function RegistrationCountdown({ status }) {
  const [tick, setTick] = useState(0);

  useEffect(() => {
    const id = window.setInterval(() => setTick((t) => t + 1), 1000);
    return () => window.clearInterval(id);
  }, []);

  if (!status) return null;

  const state = status.effectiveState;
  const targetIso = state === 'scheduled' ? status.opensAt : status.closesAt;
  const targetMs = targetIso ? new Date(targetIso).getTime() : NaN;
  const hasValidTarget = Number.isFinite(targetMs);

  void tick;
  const rem = hasValidTarget ? splitRemaining(targetMs) : null;

  if (state === 'full') {
    return (
      <div className="inline-flex items-center gap-2 text-[0.88rem] font-medium text-[#912018]">
        <span aria-hidden="true" className="h-2 w-2 rounded-full bg-[#B42318] shrink-0" />
        <span>
          Registration full · {status.occupiedSeats}/{status.seatCapacity} seats filled
        </span>
      </div>
    );
  }

  if (state === 'closed_manual' || state === 'closed_deadline' || (state === 'open' && rem && rem.diff === 0)) {
    return (
      <div className="inline-flex items-center gap-2 text-[0.88rem] font-medium text-[#912018]">
        <span aria-hidden="true" className="h-2 w-2 rounded-full bg-[#B42318] shrink-0" />
        <span>{status.closedReason || 'Registration closed'}</span>
      </div>
    );
  }

  if (!rem) return null;

  const pad = (n) => String(n).padStart(2, '0');
  const label = state === 'scheduled' ? 'Registration opens in' : 'Closes in';

  const units = [
    { value: pad(rem.days), label: 'days', accent: false },
    { value: pad(rem.hours), label: 'hrs', accent: false },
    { value: pad(rem.minutes), label: 'min', accent: false },
    { value: pad(rem.seconds), label: 'sec', accent: true },
  ];

  return (
    <div className="w-full max-w-[20.5rem] sm:max-w-[23rem] flex flex-col gap-2.5" aria-live="off">
      {/* Compact single-row metadata */}
      <div className="flex items-center justify-between gap-2 text-[0.76rem] sm:text-[0.8rem]">
        <span className="inline-flex items-center gap-1.5 font-medium text-[#5A2982] whitespace-nowrap">
          <span aria-hidden="true" className="relative flex h-1.5 w-1.5 shrink-0">
            <span className="countdown-live-dot absolute inset-0 rounded-full bg-[#7138A3]" />
            <span className="relative h-1.5 w-1.5 rounded-full bg-[#5A2982]" />
          </span>
          {label}
        </span>
        <span className="text-[#5A5368] truncate">{formatDateTimeIST(targetIso)} IST</span>
      </div>

      {/* Tight balanced 4-column optical numeral strip */}
      <div className="grid grid-cols-4 divide-x divide-[#120F1A]/12 border border-[#120F1A]/10 rounded-2xl bg-white/62 py-2.5 sm:py-3 px-1">
        {units.map((unit) => (
          <div key={unit.label} className="flex flex-col items-center justify-center px-1">
            <span
              key={unit.accent ? unit.value : undefined}
              className={`font-display text-[clamp(1.38rem,2.4vw,1.9rem)] font-semibold leading-none tracking-[-0.045em] tabular-nums ${
                unit.accent ? 'text-[#5A2982] countdown-digit-tick' : 'text-[#120F1A]'
              }`}
            >
              {unit.value}
            </span>
            <span className="mt-1 text-[0.68rem] sm:text-[0.7rem] font-medium text-[#5A5368] leading-none">
              {unit.label}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
