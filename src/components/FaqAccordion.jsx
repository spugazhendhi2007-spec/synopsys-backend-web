import { useState } from 'react';
import { Plus } from 'lucide-react';

export function FaqAccordion({ items }) {
  const [openIndex, setOpenIndex] = useState(0);

  return (
    <div className="divide-y divide-[#14121B]/10 border-t border-b border-[#14121B]/10">
      {items.map((item, idx) => {
        const isOpen = openIndex === idx;
        return (
          <div key={item.q} className="py-1">
            <button
              type="button"
              onClick={() => setOpenIndex(isOpen ? -1 : idx)}
              aria-expanded={isOpen}
              className="w-full py-5 sm:py-6 flex items-center justify-between gap-6 text-left group focus-visible:outline-2 focus-visible:outline-[#5A2982] focus-visible:outline-offset-2 rounded-lg"
            >
              <span className="font-display text-[1.06rem] sm:text-[1.15rem] font-semibold tracking-[-0.02em] text-[#120F1A] group-hover:text-[#5A2982] transition-colors">
                {item.q}
              </span>
              <span
                aria-hidden="true"
                className={`shrink-0 flex h-8 w-8 items-center justify-center rounded-full border border-[#14121B]/12 text-[#5A2982] transition-transform duration-300 ${
                  isOpen ? 'rotate-45 bg-[#5A2982] text-white border-[#5A2982]' : 'bg-white'
                }`}
                style={{ transitionTimingFunction: 'cubic-bezier(0.22, 1, 0.36, 1)' }}
              >
                <Plus className="w-4 h-4" />
              </span>
            </button>

            <div className="accordion-body" data-open={isOpen}>
              <div className="accordion-inner">
                <p className="pb-6 pr-8 sm:pr-16 text-[0.97rem] leading-relaxed text-[#4A4557] max-w-[68ch]">
                  {item.a}
                </p>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
