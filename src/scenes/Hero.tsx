import { type SceneProps, TEAM, usd } from '../data';

const skin = { fill: 'var(--skin)', stroke: 'var(--skin-edge)', strokeWidth: 3 } as const;
const curl = (ox: number, oy: number, delay: number) => ({ transformOrigin: `${ox}px ${oy}px`, animationDelay: `${delay}s` });

export default function Hero({ data }: SceneProps) {
  const price = usd(data.cost.printed_unit_usd, 2);
  return (
    <div className="scene">
      <div aria-hidden style={{ position: 'absolute', left: 980, top: 40, width: 900, height: 900, borderRadius: '50%', background: 'radial-gradient(closest-side, rgba(255,107,26,.20), rgba(255,107,26,0))' }} />
      <div className="ss-turn" style={{ position: 'absolute', left: 1010, top: 30, width: 830, height: 965 }}>
        <svg role="img" aria-label="A hand with the orange Split Sync splint on the index finger. The other fingers flex while the splinted finger stays still." viewBox="0 0 860 1000" width="830" height="965">
          <ellipse cx="337" cy="320" rx="150" ry="210" style={{ fill: 'var(--accent)', opacity: 0.22, filter: 'blur(60px)' }} />
          <g style={skin}>
            <rect x="180" y="560" width="96" height="330" rx="48" transform="rotate(-26 290 860)" />
            <rect x="296" y="200" width="82" height="440" rx="41" />
            <g className="ss-curl" style={curl(432, 640, -1)}><rect x="390" y="140" width="84" height="500" rx="42" /><path d="M404 330 H460 M404 480 H460" style={{ fill: 'none', strokeWidth: 2 }} /></g>
            <g className="ss-curl" style={curl(526, 640, -2.4)}><rect x="486" y="190" width="80" height="450" rx="40" /><path d="M500 360 H552 M500 496 H552" style={{ fill: 'none', strokeWidth: 2 }} /></g>
            <g className="ss-curl" style={curl(613, 650, -3.6)}><rect x="578" y="300" width="70" height="350" rx="35" /><path d="M590 430 H636 M590 540 H636" style={{ fill: 'none', strokeWidth: 2 }} /></g>
            <rect x="350" y="880" width="250" height="200" rx="40" />
            <rect x="282" y="540" width="372" height="410" rx="120" />
          </g>
          <path d="M310 596 q27 16 54 0 M405 590 q27 16 54 0 M499 596 q27 16 54 0 M590 606 q23 14 46 0" style={{ fill: 'none', stroke: 'var(--skin-edge)', strokeWidth: 3, strokeLinecap: 'round' }} />
          <rect x="198" y="574" width="60" height="70" rx="24" transform="rotate(-26 290 860)" style={{ fill: 'var(--skin-edge)' }} />
          <g className="ss-curl" style={{ ...curl(432, 640, -1), fill: 'var(--skin-edge)' }}><rect x="406" y="154" width="52" height="62" rx="22" /></g>
          <g className="ss-curl" style={{ ...curl(526, 640, -2.4), fill: 'var(--skin-edge)' }}><rect x="501" y="204" width="50" height="58" rx="21" /></g>
          <g className="ss-curl" style={{ ...curl(613, 650, -3.6), fill: 'var(--skin-edge)' }}><rect x="592" y="313" width="42" height="50" rx="18" /></g>
          <rect x="312" y="214" width="50" height="60" rx="21" style={{ fill: 'var(--skin-edge)' }} />
          <path d="M284 268 A53 13 0 0 0 390 268 V430 A53 13 0 0 1 284 430 Z" style={{ fill: 'var(--accent)' }} />
          <rect x="306" y="300" width="62" height="72" rx="12" style={{ fill: 'var(--skin)', stroke: 'var(--accent-rim)', strokeWidth: 4 }} />
          <path d="M313 444 V420 a24 24 0 0 1 48 0 V444 Z" style={{ fill: 'var(--skin)' }} />
          <path d="M284 268 A53 13 0 0 0 390 268" style={{ fill: 'none', stroke: 'var(--accent-soft)', strokeWidth: 5, strokeLinecap: 'round' }} />
          <path d="M296 424 V286" style={{ fill: 'none', stroke: 'var(--accent-soft)', strokeWidth: 4, strokeLinecap: 'round', opacity: 0.8 }} />
        </svg>
      </div>

      <div style={{ position: 'absolute', left: 112, top: 232, width: 900, display: 'flex', flexDirection: 'column', gap: 36 }}>
        <div style={{ fontSize: 24, fontWeight: 500, letterSpacing: '.14em', textTransform: 'uppercase', color: 'var(--fg-2)' }}>3D-printed finger splint</div>
        <h1 style={{ margin: 0, fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: 220, lineHeight: 0.9, letterSpacing: '-.04em' }}>Split<br />Sync</h1>
        <p style={{ margin: 0, maxWidth: 820, fontSize: 46, lineHeight: 1.22, fontWeight: 500, textWrap: 'balance' }}>
          A <span style={{ color: 'var(--accent)', fontFamily: 'var(--font-display)', fontWeight: 700 }}>{price}</span> printed splint held the finger as still as the best store-bought one.
        </p>
      </div>

      <div style={{ position: 'absolute', left: 112, top: 900, width: 880, display: 'flex', flexWrap: 'wrap', gap: '8px 32px', fontSize: 22, color: 'var(--fg-2)' }}>
        {TEAM.map((m) => <span key={m.netid}>{m.name} <span style={{ color: 'var(--fg-3)' }}>{m.netid}</span></span>)}<span style={{ color: 'var(--fg)' }}>Cornell</span>
      </div>
    </div>
  );
}
