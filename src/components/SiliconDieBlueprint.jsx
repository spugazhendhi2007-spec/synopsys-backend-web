/**
 * Architectural SVG silicon die blueprint representing the active dc_shell / icc2_shell stage.
 * Renders clean geometric macro blocks, standard-cell rows, PG mesh stripes, H-tree clock,
 * and orthogonal signal routing — responsive, crisp at any DPI, and reactive to `activeStage`.
 */
export function SiliconDieBlueprint({ stageIndex = 4, className = '' }) {
  const showSetup = stageIndex >= 0;
  const showSynth = stageIndex >= 1;
  const showFloorplan = stageIndex >= 2;
  const showPlaceCts = stageIndex >= 3;
  const showRoute = stageIndex >= 4;

  const cellRows = [0, 1, 2, 3, 4, 5, 6, 7];
  const pgStripesX = [120, 185, 250, 315, 380];

  return (
    <div
      className={`relative overflow-hidden rounded-[26px] border border-[#14121B]/10 bg-[#180E25] ${className}`}
      aria-label="Interactive architectural visualization of silicon physical design layout stages"
    >
      {/* Top status bar */}
      <div className="flex items-center justify-between px-5 py-3 border-b border-white/10 text-[0.76rem] text-white/70 font-mono-code">
        <span>die_view :: chip_top</span>
        <span className="text-[#D4B6F7]">
          {stageIndex <= 1 ? 'dc_shell · netlist' : `icc2_shell · stage ${stageIndex + 1}/5`}
        </span>
      </div>

      <svg viewBox="0 0 500 320" className="w-full h-auto block" role="img" aria-label="Chip floorplan and routing layers">
        <defs>
          <pattern id="dieGrid" width="20" height="20" patternUnits="userSpaceOnUse">
            <path d="M 20 0 L 0 0 0 20" fill="none" stroke="rgba(255,255,255,0.05)" strokeWidth="0.6" />
          </pattern>
          <linearGradient id="violetWash" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#854EB6" stopOpacity="0.34" />
            <stop offset="100%" stopColor="#5A2982" stopOpacity="0.12" />
          </linearGradient>
          <linearGradient id="macroGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#6D369C" stopOpacity="0.9" />
            <stop offset="100%" stopColor="#3B1A59" stopOpacity="0.95" />
          </linearGradient>
        </defs>

        <rect width="500" height="320" fill="#180E25" />
        <rect width="500" height="320" fill="url(#dieGrid)" />

        {/* Die boundary */}
        <rect
          x="44"
          y="28"
          width="412"
          height="264"
          rx="12"
          fill={showFloorplan ? 'rgba(90,41,130,0.08)' : 'rgba(255,255,255,0.02)'}
          stroke={showSetup ? 'rgba(212,182,247,0.42)' : 'rgba(255,255,255,0.12)'}
          strokeWidth="1.2"
          style={{ transition: 'all 420ms cubic-bezier(0.22,1,0.36,1)' }}
        />

        {/* Core boundary */}
        <rect
          x="66"
          y="48"
          width="368"
          height="224"
          rx="4"
          fill="url(#violetWash)"
          fillOpacity={showFloorplan ? 1 : 0.25}
          stroke={showFloorplan ? '#A87CE0' : 'rgba(255,255,255,0.18)'}
          strokeDasharray={showFloorplan ? 'none' : '5 5'}
          strokeWidth={showFloorplan ? 1.5 : 1}
          style={{ transition: 'all 450ms cubic-bezier(0.22,1,0.36,1)' }}
        />

        {/* I/O Pin pads around die ring */}
        {[86, 136, 186, 236, 286, 336, 386].map((x) => (
          <g key={`pin-${x}`} opacity={showFloorplan ? 0.9 : 0.28} style={{ transition: 'opacity 380ms ease' }}>
            <rect x={x} y="30" width="14" height="6" rx="1" fill="#C7B2E3" />
            <rect x={x} y="284" width="14" height="6" rx="1" fill="#C7B2E3" />
          </g>
        ))}

        {/* Logic synthesis abstract gate graph (prominent in stages 0-1) */}
        <g
          opacity={showFloorplan ? 0.14 : showSynth ? 1 : 0.45}
          style={{ transition: 'opacity 420ms ease' }}
        >
          <path
            d="M110 112 H180 V146 H250 M110 198 H180 V168 H250 M250 157 H325 V118 H385 M325 157 V204 H385"
            fill="none"
            stroke="#C7A1F2"
            strokeWidth="1.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          {[
            [110, 112],
            [110, 198],
            [180, 157],
            [250, 157],
            [325, 157],
            [385, 118],
            [385, 204],
          ].map(([cx, cy], idx) => (
            <g key={`gate-${idx}`}>
              <circle cx={cx} cy={cy} r={idx === 3 ? 13 : 9} fill="#2B1540" stroke="#D4B6F7" strokeWidth="1.5" />
              <circle cx={cx} cy={cy} r="3" fill="#D4B6F7" />
            </g>
          ))}
        </g>

        {/* Power Grid rings & vertical stripes (stage 2+) */}
        <g opacity={showFloorplan ? 0.72 : 0} style={{ transition: 'opacity 480ms ease' }}>
          <rect x="60" y="42" width="380" height="236" rx="6" fill="none" stroke="#E0CCF7" strokeOpacity="0.45" strokeWidth="2.5" />
          {pgStripesX.map((x) => (
            <line key={`pg-${x}`} x1={x} y1="48" x2={x} y2="272" stroke="#D4B6F7" strokeOpacity="0.22" strokeWidth="2" />
          ))}
          {[100, 160, 220].map((y) => (
            <line key={`pgh-${y}`} x1="66" y1={y} x2="434" y2={y} stroke="#D4B6F7" strokeOpacity="0.16" strokeWidth="1.5" />
          ))}
        </g>

        {/* Hard Macros (SRAM / analog blocks) */}
        <g opacity={showFloorplan ? 1 : 0} style={{ transition: 'opacity 450ms ease' }}>
          <rect x="78" y="60" width="94" height="72" rx="4" fill="url(#macroGrad)" stroke="#C7A1F2" strokeWidth="1.1" />
          <text x="90" y="100" fill="rgba(255,255,255,0.82)" fontSize="10" fontFamily="JetBrains Mono, monospace">
            SRAM_0
          </text>
          <rect x="328" y="186" width="94" height="74" rx="4" fill="url(#macroGrad)" stroke="#C7A1F2" strokeWidth="1.1" />
          <text x="340" y="227" fill="rgba(255,255,255,0.82)" fontSize="10" fontFamily="JetBrains Mono, monospace">
            SRAM_1
          </text>
        </g>

        {/* Standard-cell placed rows (stage 3+) */}
        <g opacity={showPlaceCts ? 0.92 : 0} style={{ transition: 'opacity 420ms ease' }}>
          {cellRows.map((row) => {
            const y = 66 + row * 25;
            const startX = row < 3 ? 186 : 80;
            const endX = row > 4 ? 314 : 420;
            const blocks = [];
            let cursor = startX;
            let k = 0;
            while (cursor < endX - 18) {
              const bw = 12 + ((row * 17 + k * 23) % 24);
              const clamped = Math.min(bw, endX - cursor);
              const highlight = (row + k) % 4 === 0;
              blocks.push(
                <rect
                  key={`c-${row}-${k}`}
                  x={cursor}
                  y={y}
                  width={Math.max(6, clamped - 3)}
                  height="11"
                  rx="1.5"
                  fill={highlight ? '#A975E6' : 'rgba(255,255,255,0.22)'}
                  fillOpacity={highlight ? 0.72 : 0.4}
                />
              );
              cursor += bw + 3;
              k++;
            }
            return <g key={`row-${row}`}>{blocks}</g>;
          })}
        </g>

        {/* Balanced H-tree clock network (stage 3+) */}
        <g
          opacity={showPlaceCts ? 1 : 0}
          style={{ transition: 'opacity 500ms cubic-bezier(0.22,1,0.36,1)' }}
          stroke="#F0E4FF"
          strokeWidth="1.6"
          fill="none"
          strokeLinecap="round"
        >
          <path d="M250 272 V160 M142 160 H358 M142 108 V212 M358 108 V212 M116 108 H168 M116 212 H168 M332 108 H384 M332 212 H384" />
          {[
            [250, 160],
            [142, 160],
            [358, 160],
            [142, 108],
            [142, 212],
            [358, 108],
            [358, 212],
          ].map(([cx, cy], idx) => (
            <circle key={`cts-${idx}`} cx={cx} cy={cy} r={idx === 0 ? 4.5 : 3} fill="#5A2982" stroke="#FFFFFF" strokeWidth="1.2" />
          ))}
        </g>

        {/* Detail orthogonal signal routing (stage 4) */}
        <g
          opacity={showRoute ? 0.92 : 0}
          style={{ transition: 'opacity 520ms ease' }}
          fill="none"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M172 96 H224 V74 H296 V132 H390" stroke="#C08BFF" strokeWidth="1.25" />
          <path d="M104 148 H208 V196 H274 V238 H328" stroke="#9EC4FF" strokeWidth="1.2" strokeOpacity="0.82" />
          <path d="M150 250 V184 H238 V92 H368 V142" stroke="#D8BDF8" strokeWidth="1.15" />
          <path d="M276 62 V146 H318 V206" stroke="#9EC4FF" strokeWidth="1.1" strokeOpacity="0.7" />
          <path d="M188 118 H302 V174 H410" stroke="#C08BFF" strokeWidth="1.1" strokeOpacity="0.85" />
        </g>
      </svg>

      {/* Bottom legend */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-5 py-3 border-t border-white/10 text-[0.74rem] text-white/65">
        <div className="flex items-center gap-4">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-[#A975E6]" />
            Cells / Macros
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-white" />
            Clock Tree
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-[#9EC4FF]" />
            Signal Routes
          </span>
        </div>
        <span className="text-white/50">Illustrative layout diagram</span>
      </div>
    </div>
  );
}
