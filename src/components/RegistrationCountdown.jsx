import { useEffect, useState } from 'react';
import { Clock } from 'lucide-react';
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
 * Backend-driven registration countdown (Blueprint §5).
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

  // Force recompute using tick
  void tick;
  const rem = hasValidTarget ? splitRemaining(targetMs) : null;

  if (state === 'full') {
    return (
      <div className="inline-flex items-center gap-2.5 rounded-2xl bg-[#FEF3F2] border border-[#FECDCA] px-4 py-2.5 text-[0.86rem] font-semibold text-[#912018]">
        Registration Full · {status.occupiedSeats}/{status.seatCapacity} seats filled
      </div>
    );
  }

  if (state === 'closed_manual' || state === 'closed_deadline' || (state === 'open' && rem && rem.diff === 0)) {
    return (
      <div className="inline-flex items-center gap-2.5 rounded-2xl bg-[#FEF3F2] border border-[#FECDCA] px-4 py-2.5 text-[0.86rem] font-semibold text-[#912018]">
        {status.closedReason || 'Registration Closed'}
      </div>
    );
  }

  if (!rem) return null;

  const pad = (n) => String(n).padStart(2, '0');
  const label = state === 'scheduled' ? 'Registration opens in' : 'Registration closes in';

  return (
    <div className="inline-flex flex-col sm:flex-row sm:items-center gap-2.5 sm:gap-4 rounded-2xl bg-white/88 border border-[#120F1A]/10 px-4 py-3 shadow-[0_6px_18px_rgba(20,10,36,0.06)]">
      <div className="flex items-center gap-2 text-[0.78rem] font-medium text-[#5A2982]">
        <Clock className="w-4 h-4 shrink-0" />
        <span>{label}</span>
      </div>
      <div className="flex items-center gap-1.5 font-mono-code text-[#120F1A] tabular-nums" aria-live="off">
        {[
          { v: pad(rem.days), u: 'd' },
          { v: pad(rem.hours), u: 'h' },
          { v: pad(rem.minutes), u: 'm' },
          { v: pad(rem.seconds), u: 's' },
        ].map((unit, idx) => (
          <span key={unit.u} className="inline-flex items-baseline gap-0.5">
            <span className="rounded-lg bg-[#F2ECF8] text-[#3A1959] px-2 py-1 text-[0.88rem] font-semibold leading-none">
              {unit.v}
            </span>
            <span className="text-[0.7rem] text-[#686178] mr-0.5">{unit.u}</span>
            {idx < 3 && <span className="text-[#9A91AB] text-[0.8rem] mr-0.5">:</span>}
          </span>
        ))}
      </div>
      <span className="text-[0.74rem] text-[#5A5368] sm:border-l sm:border-[#120F1A]/10 sm:pl-3">
        {formatDateTimeIST(targetIso)} IST
      </span>
    </div>
  );
}
