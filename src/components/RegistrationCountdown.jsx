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
 * Editorial, backend-driven registration countdown (Blueprint §5).
 * Always reflects actual status & deadline from getPublicEventStatus() — never hardcoded.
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
      <div className="inline-flex items-center gap-2.5 text-[0.9rem] font-medium text-[#912018]">
        <span aria-hidden="true" className="h-2 w-2 rounded-full bg-[#B42318] shrink-0" />
        <span>
          Registration full · {status.occupiedSeats}/{status.seatCapacity} seats filled
        </span>
      </div>
    );
  }

  if (state === 'closed_manual' || state === 'closed_deadline' || (state === 'open' && rem && rem.diff === 0)) {
    return (
      <div className="inline-flex items-center gap-2.5 text-[0.9rem] font-medium text-[#912018]">
        <span aria-hidden="true" className="h-2 w-2 rounded-full bg-[#B42318] shrink-0" />
        <span>{status.closedReason || 'Registration closed'}</span>
      </div>
    );
  }

  if (!rem) return null;

  const pad = (n) => String(n).padStart(2, '0');
  const label = state === 'scheduled' ? 'Registration opens in' : 'Registration closes in';

  const units = [
    { value: pad(rem.days), label: 'days', accent: false },
    { value: pad(rem.hours), label: 'hours', accent: false },
    { value: pad(rem.minutes), label: 'min', accent: false },
    { value: pad(rem.seconds), label: 'sec', accent: true },
  ];

  return (
    <div className="inline-flex flex-col gap-3 max-w-full" aria-live="off">
      {/* Quiet metadata line: live pulse + plain label + exact IST deadline */}
      <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[0.8rem] sm:text-[0.84rem]">
        <span className="inline-flex items-center gap-2 font-medium text-[#5A2982]">
          <span aria-hidden="true" className="relative flex h-2 w-2 shrink-0">
            <span className="countdown-live-dot absolute inset-0 rounded-full bg-[#7138A3]" />
            <span className="relative h-2 w-2 rounded-full bg-[#5A2982]" />
          </span>
          {label}
        </span>
        <span aria-hidden="true" className="text-[#120F1A]/25 hidden min-[400px]:inline">
          ·
        </span>
        <span className="text-[#5A5368]">{formatDateTimeIST(targetIso)} IST</span>
      </div>

      {/* Architectural optical numeral readout — zero box clutter, hairline vertical rules */}
      <div className="inline-flex items-stretch">
        {units.map((unit, idx) => (
          <div key={unit.label} className="flex items-stretch">
            <div
              className={`flex flex-col min-w-[3.1rem] sm:min-w-[3.85rem] ${
                idx === 0 ? 'pr-4 sm:pr-5' : idx === units.length - 1 ? 'pl-4 sm:pl-5' : 'px-4 sm:px-5'
              }`}
            >
              <span
                key={unit.accent ? unit.value : undefined}
                className={`font-display text-[clamp(1.75rem,3.1vw,2.35rem)] font-semibold leading-none tracking-[-0.045em] tabular-nums ${
                  unit.accent ? 'text-[#5A2982] countdown-digit-tick' : 'text-[#120F1A]'
                }`}
              >
                {unit.value}
              </span>
              <span className="mt-1.5 text-[0.72rem] sm:text-[0.75rem] font-medium text-[#5A5368] leading-none">
                {unit.label}
              </span>
            </div>
            {idx < units.length - 1 && (
              <span aria-hidden="true" className="w-px self-stretch my-0.5 bg-[#120F1A]/12" />
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
