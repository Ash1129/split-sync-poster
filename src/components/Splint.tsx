/** Splint glyphs, ported from the design. kind 1 to 5 are the commercial splints, 6 is Split Sync. */
const LABELS = ['Metal splint with white straps', 'Clear ring-style splint', 'White shell splint with lining', 'Black fabric splint', 'Beige perforated splint', 'Split Sync 3D-printed splint'];

export function Splint({ kind, size = 200, decorative = false }: { kind: number; size?: number; decorative?: boolean }) {
  const a = decorative ? { 'aria-hidden': true } : { role: 'img', 'aria-label': LABELS[kind - 1] };
  const dots = [112, 146, 180, 214, 248].flatMap((cy) => [78, 100, 122].map((cx) => <circle key={`${cx}-${cy}`} cx={cx} cy={cy} r={6} />));
  return (
    <svg {...a} viewBox="0 0 200 280" width={size} height={Math.round(size * 1.4)} style={{ display: 'block', flex: 'none' }}>
      {kind === 1 && (<>
        <rect x="78" y="14" width="44" height="256" rx="20" fill="var(--gray)" />
        <rect x="87" y="24" width="26" height="236" rx="12" fill="var(--gray-lo)" />
        <rect x="56" y="92" width="88" height="34" rx="8" fill="var(--gray-hi)" />
        <rect x="56" y="186" width="88" height="34" rx="8" fill="var(--gray-hi)" />
      </>)}
      {kind === 2 && (<>
        <ellipse cx="100" cy="108" rx="50" ry="60" fill="none" stroke="var(--gray-hi)" strokeWidth="12" opacity=".8" />
        <ellipse cx="100" cy="214" rx="42" ry="50" fill="none" stroke="var(--gray-hi)" strokeWidth="12" opacity=".8" />
        <path d="M64 86 q10 -26 34 -30" fill="none" stroke="var(--fg)" strokeWidth="4" strokeLinecap="round" opacity=".7" />
      </>)}
      {kind === 3 && (<>
        <path d="M52 270 V104 a48 48 0 0 1 96 0 V270 Z" fill="var(--gray-hi)" />
        <path d="M66 270 V106 a34 34 0 0 1 68 0 V270" fill="none" stroke="var(--gray)" strokeWidth="7" />
        <rect x="80" y="86" width="40" height="56" rx="20" fill="var(--bg)" />
      </>)}
      {kind === 4 && (<>
        <path d="M56 270 V98 q0 -46 44 -46 q44 0 44 46 V270 Z" fill="var(--gray-lo)" />
        <path d="M70 258 V102 q0 -34 30 -34 q30 0 30 34 V258" fill="none" stroke="var(--gray)" strokeWidth="2" strokeDasharray="6 6" />
        <rect x="46" y="172" width="108" height="42" rx="8" fill="var(--gray)" />
        <rect x="120" y="181" width="26" height="24" rx="4" fill="var(--gray-lo)" />
      </>)}
      {kind === 5 && (<>
        <path d="M52 270 V104 a48 48 0 0 1 96 0 V270 Z" fill="var(--gray)" />
        <g fill="var(--bg)">{dots}</g>
      </>)}
      {kind === 6 && (<>
        {/* Open-ended sleeve: front window, notch at the base. */}
        <path d="M45 104 V256 A55 14 0 0 0 155 256 V104 Z" fill="var(--accent)" />
        <rect x="66" y="128" width="68" height="74" rx="12" fill="var(--accent-rim)" />
        <path d="M72 272 V244 a28 28 0 0 1 56 0 V272 Z" fill="var(--bg)" />
        <ellipse cx="100" cy="104" rx="55" ry="14" fill="var(--accent-soft)" />
        <ellipse cx="100" cy="104" rx="43" ry="9" fill="var(--accent-rim)" />
        <path d="M56 246 V120" fill="none" stroke="var(--accent-soft)" strokeWidth="4" strokeLinecap="round" opacity=".8" />
      </>)}
    </svg>
  );
}
