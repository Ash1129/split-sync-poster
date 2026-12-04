import { motion } from 'framer-motion';
import { useEffect, useRef, useState } from 'react';
import { CountUp } from '../components/CountUp';
import { Splint } from '../components/Splint';
import { type SceneProps, fix, meanOf, usd } from '../data';

export default function Lineup({ data, auto, reduced, light, onTouch }: SceneProps) {
  const [active, setActive] = useState(5);
  const hold = useRef(0);
  const rest = useRef(0);
  const autoRef = useRef(auto);
  autoRef.current = auto;

  useEffect(() => {
    if (reduced) return;
    const t = setInterval(() => {
      if (!autoRef.current || Date.now() - hold.current < 8000) return;
      setActive((a) => {
        if (a < 5) { rest.current = 0; return a + 1; }
        if (++rest.current >= 4) { rest.current = 0; return 0; }
        return a;
      });
    }, 1900);
    return () => clearInterval(t);
  }, [reduced]);

  const pick = (i: number) => { hold.current = Date.now(); onTouch(); setActive(i); };
  const cur = data.splints[active];
  const mass = meanOf(data, 'mass', cur.id).mean;
  const col = cur.ours ? 'var(--accent)' : 'var(--fg)';
  const nCoins = cur.price_usd == null ? 3 : Math.max(1, Math.round(cur.price_usd));

  return (
    <div className="scene">
      <div className="eyebrow" style={{ position: 'absolute', left: 96, top: 44 }}>Question</div>
      <h2 className="h2" style={{ position: 'absolute', left: 96, top: 72, fontSize: 72 }}>Which one holds a finger still?</h2>
      <div aria-hidden style={{ position: 'absolute', left: 64, top: 640, width: 1792, height: 10, borderRadius: 3, background: 'var(--bg-3)', borderTop: '1px solid var(--line)' }} />

      <div style={{ position: 'absolute', left: 96, top: 190, width: 1728, height: 510, display: 'flex', justifyContent: 'space-between' }}>
        {data.splints.map((s, i) => {
          const on = i === active;
          return (
            <button key={s.id} className="ss-lift" onMouseEnter={() => pick(i)} onFocus={() => pick(i)} onClick={() => pick(i)} aria-label={s.name} aria-pressed={on}
              style={{ width: 270, height: 510, padding: 0, border: 0, background: 'none', color: 'inherit', font: 'inherit', cursor: 'pointer', display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
              <span style={{ height: 450, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'flex-end' }}>
                <motion.span style={{ display: 'block', transformOrigin: '50% 100%' }} animate={{ y: on ? -44 : 0, scale: on ? 1.06 : 1 }} transition={{ type: 'spring', stiffness: 260, damping: 22 }}>
                  <Splint kind={s.id} size={220} decorative />
                </motion.span>
                <motion.span aria-hidden style={{ display: 'block', height: 8, marginTop: -4, borderRadius: '50%', background: '#000', opacity: light ? 0.16 : 0.7 }} animate={{ width: on ? 90 : 150 }} transition={{ duration: 0.4 }} />
              </span>
              <span style={{ marginTop: 30, fontSize: 22, fontWeight: 500, color: on ? (s.ours ? 'var(--accent)' : 'var(--fg)') : 'var(--fg-3)', transition: 'color var(--t-fast)' }}>{s.label}</span>
            </button>
          );
        })}
      </div>

      <motion.div aria-hidden style={{ position: 'absolute', top: 718, width: 28, height: 28, background: 'var(--bg-2)', rotate: 45 }} animate={{ left: Math.round(96 + active * 291.6 + 135 - 14) }} transition={{ type: 'spring', stiffness: 220, damping: 26 }} />
      <div aria-live="polite" style={{ position: 'absolute', left: 96, top: 730, width: 1728, height: 250, boxSizing: 'border-box', padding: '0 56px', borderRadius: 'var(--r-l)', background: 'var(--bg-2)', display: 'flex', alignItems: 'center', gap: 56 }}>
        <div style={{ width: 440, display: 'flex', flexDirection: 'column', gap: 12 }}>
          <span style={{ fontSize: 18, fontWeight: 600, letterSpacing: '.14em', textTransform: 'uppercase', color: cur.ours ? 'var(--accent)' : 'var(--fg-3)' }}>{cur.ours ? 'Ours' : 'Store-bought'}</span>
          <span style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: 40, lineHeight: 1.1 }}>{cur.name}</span>
        </div>
        <div style={{ width: 520, display: 'flex', alignItems: 'center', gap: 24 }}>
          <svg aria-hidden width="120" height="120" viewBox="0 0 120 120">
            <rect x="30" y="4" width="60" height="8" rx="4" style={{ fill: 'var(--fg-3)' }} />
            <path d="M60 12 V20" style={{ stroke: 'var(--fg-3)', strokeWidth: 6 }} />
            <circle cx="60" cy="66" r="46" style={{ fill: 'none', stroke: 'var(--line)', strokeWidth: 6 }} />
            <path d="M27 85 L33 81.5 M22 66 H29 M27 47 L33 50.5 M41 33 L44.5 39 M60 28 V35 M79 33 L75.5 39 M93 47 L87 50.5 M98 66 H91 M93 85 L87 81.5" style={{ fill: 'none', stroke: 'var(--fg-3)', strokeWidth: 3, strokeLinecap: 'round' }} />
            <g style={{ transform: `rotate(${Math.round(-120 + (mass / 16) * 240)}deg)`, transformOrigin: '60px 66px', transition: 'transform var(--t-slow) var(--ease)' }}><path d="M60 66 V30" style={{ fill: 'none', stroke: col, strokeWidth: 7, strokeLinecap: 'round' }} /></g>
            <circle cx="60" cy="66" r="7" style={{ fill: 'var(--fg)' }} />
          </svg>
          <div style={{ display: 'flex', alignItems: 'baseline', gap: 12 }}>
            <span className="num" style={{ fontSize: 128, color: col }}><CountUp value={mass} format={(v) => fix(v)} reduced={reduced} duration={0.6} /></span>
            <span style={{ fontFamily: 'var(--font-display)', fontWeight: 500, fontSize: 56, color: 'var(--fg-2)' }}>g</span>
          </div>
        </div>
        <div style={{ flex: 1, display: 'flex', alignItems: 'center', gap: 24 }}>
          <div aria-hidden style={{ width: 100, height: 120, display: 'flex', flexDirection: 'column-reverse', alignItems: 'center', paddingBottom: 8, boxSizing: 'border-box' }}>
            {Array.from({ length: nCoins }, (_, i) => (
              <motion.span key={`${active}-${i}`} initial={reduced ? false : { y: -40, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: i * 0.07, type: 'spring', stiffness: 300, damping: 20 }}
                style={{ display: 'block', width: 84, height: 22, marginTop: -12, boxSizing: 'border-box', borderRadius: '50%', ...(cur.price_usd == null ? { border: '2px dashed var(--fg-3)' } : cur.ours ? { background: 'var(--accent)', boxShadow: '0 5px 0 var(--accent-rim)' } : { background: 'var(--gray-hi)', boxShadow: '0 5px 0 var(--gray)' }) }} />
            ))}
          </div>
          {cur.price_usd != null
            ? <span style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                <span className="num" style={{ fontSize: 128, color: col }}>{usd(cur.price_usd, 2)}</span>
                <span style={{ fontSize: 18, color: 'var(--fg-2)' }}>{cur.ours ? 'to print one' : data.price_basis === 'pack' ? `per patient: ${data.price_source?.store ?? 'retail'} pack of ${cur.pack_count}` : `each: ${usd(cur.pack_price_usd ?? 0, 2)} for ${cur.pack_count} on ${data.price_source?.store ?? 'the listing'}`}</span>
              </span>
            : <span style={{ fontFamily: 'var(--font-display)', fontWeight: 500, fontSize: 40, lineHeight: 1.1, color: 'var(--fg-3)' }}>Price not<br />recorded</span>}
        </div>
      </div>
    </div>
  );
}
