import { AnimatePresence, motion } from 'framer-motion';
import { useEffect, useRef, useState } from 'react';
import { CountUp } from '../components/CountUp';
import { type SceneProps, asset, usd, usdSigned } from '../data';

const ARC = 188.5;

function Dial({ id, label, text, frac, cool, min, max, step, value, onChange }: { id: string; label: string; text: string; frac: number; cool?: boolean; min: number; max: number; step: number; value: number; onChange: (v: number) => void }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 22 }}>
        <svg aria-hidden width="112" height="64" viewBox="0 0 140 80" style={{ fill: 'none', strokeWidth: 12, strokeLinecap: 'round' }}>
          <path d="M10 72 A60 60 0 0 1 130 72" style={{ stroke: 'var(--line)' }} />
          <path d="M10 72 A60 60 0 0 1 130 72" style={{ stroke: cool ? 'var(--gray-hi)' : 'var(--accent)', strokeDasharray: `${(Math.max(0, Math.min(1, frac)) * ARC).toFixed(1)} 400` }} />
        </svg>
        <div style={{ display: 'flex', flexDirection: 'column' }}>
          <span className="num" style={{ fontSize: 52, letterSpacing: '-.02em' }}>{text}</span>
          <label htmlFor={id} style={{ fontSize: 20, color: 'var(--fg-2)' }}>{label}</label>
        </div>
      </div>
      <input id={id} className={'ss-range' + (cool ? ' cool' : '')} type="range" min={min} max={max} step={step} value={value} onChange={(e) => onChange(Number(e.target.value))} />
    </div>
  );
}

export default function SoWhat({ data, auto, reduced, light, onTouch }: SceneProps) {
  const c = data.cost;
  const base = { pass: c.pass.rate * 100, labor: c.inputs.labor_min, wage: c.inputs.wage_usd_per_hr, price: c.bought_unit_usd };
  const [v, setV] = useState(base);
  const [basis, setBasis] = useState<'pack' | 'unit'>(c.comparator?.basis ?? 'unit');
  const [cmp, setCmp] = useState(c.comparator?.splint ?? 0);
  const priceOf = (s: { pack_price_usd?: number; pack_count?: number }, b: 'pack' | 'unit') => (b === 'pack' ? s.pack_price_usd ?? 0 : (s.pack_price_usd ?? 0) / (s.pack_count ?? 1));
  const st = useRef({ hold: 0, phase: 0, auto });
  st.current.auto = auto;

  useEffect(() => {
    if (reduced) return;
    const t = setInterval(() => {
      const s = st.current;
      if (!s.auto || Date.now() - s.hold < 10000) return;
      s.phase += 0.05;
      setV((p) => ({ ...p, pass: Math.round(base.pass + 25 * Math.sin(s.phase)), price: Math.round((base.price * (1 + 0.5 * Math.sin(s.phase * 0.6))) * 100) / 100 }));
    }, 120);
    return () => clearInterval(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reduced]);

  const set = (k: keyof typeof base) => (x: number) => { st.current.hold = Date.now(); onTouch(); setV((p) => ({ ...p, [k]: x })); };
  const reset = () => { st.current.hold = Date.now(); st.current.phase = 0; onTouch(); setV(base); setBasis(c.comparator?.basis ?? 'unit'); setCmp(c.comparator?.splint ?? 0); };

  // Same model as analysis/run_analysis.py: everyone gets a print, anyone failing the screen also gets a purchased splint.
  const each = c.inputs.filament_usd + (v.labor / 60) * v.wage + c.inputs.overhead_usd;
  const buy100 = 100 * v.price;
  const save = (p: number) => buy100 - 100 * (each + (1 - p) * v.price);
  const print100 = buy100 - save(v.pass / 100);
  const sav = save(v.pass / 100);
  const lo = save(c.pass.cp_low), hi = save(c.pass.cp_high);
  const R = Math.max(800, Math.ceil(Math.max(Math.abs(lo), Math.abs(hi), Math.abs(sav)) / 200) * 200);
  const BW = 640;
  const x = (val: number) => Math.max(0, Math.min(BW, ((val + R) / (2 * R)) * BW));
  const coins = (val: number) => Math.max(1, Math.min(48, Math.round(val / 20)));
  const f2 = data.figures.fig2;
  const FW = 664, FH = FW / f2.aspect;
  const atPaper = Math.abs(v.pass - base.pass) < 0.5 && v.labor === base.labor && v.wage === base.wage && Math.abs(v.price - base.price) < 0.005;

  const stack = (n: number, bg: string, rim: string, key: string) => (
    <div style={{ height: 440, display: 'flex', flexDirection: 'column-reverse', alignItems: 'center', paddingBottom: 6 }}>
      <AnimatePresence initial={false}>
        {Array.from({ length: n }, (_, i) => (
          <motion.span key={key + i} initial={reduced ? false : { opacity: 0, y: -60 }} animate={{ opacity: 1, y: 0 }} exit={reduced ? undefined : { opacity: 0, y: -40 }} transition={{ type: 'spring', stiffness: 380, damping: 26 }}
            style={{ display: 'block', flex: 'none', width: 150, height: 24, marginTop: -16, borderRadius: '50%', background: bg, boxShadow: `inset 0 -3px 0 ${rim}, 0 6px 0 ${rim}` }} />
        ))}
      </AnimatePresence>
    </div>
  );
  const factor = { display: 'flex', alignItems: 'center', gap: 14, fontSize: 22 } as const;
  const fi = { fill: 'none', stroke: 'var(--fg)', strokeWidth: 4, strokeLinecap: 'round', strokeLinejoin: 'round' } as const;
  const acc = { stroke: 'var(--accent)' };

  return (
    <div className="scene">
      <div className="eyebrow" style={{ position: 'absolute', left: 64, top: 30 }}>Discussion</div>
      <h2 className="h2" style={{ position: 'absolute', left: 64, top: 56, fontSize: 72 }}>Print or buy?</h2>
      <div style={{ position: 'absolute', right: 64, top: 92, display: 'flex', alignItems: 'center', gap: 8 }}>
        <div role="group" aria-label="Price basis" style={{ display: 'flex', marginRight: 14, borderRadius: 12, border: '2px solid var(--line)', overflow: 'hidden' }}>
          {(['pack', 'unit'] as const).map((b) => (
            <button key={b} aria-pressed={basis === b} onClick={() => { setBasis(b); const s = data.splints.find((x) => x.id === cmp); if (s) set('price')(priceOf(s, b)); }}
              style={{ height: 48, padding: '0 14px', border: 0, background: basis === b ? 'var(--bg-3)' : 'transparent', color: basis === b ? 'var(--fg)' : 'var(--fg-2)', font: '500 17px var(--font-body)', cursor: 'pointer' }}>{b === 'pack' ? 'Per patient' : 'Per splint'}</button>
          ))}
        </div>
        <div role="group" aria-label="Store splint to compare with" style={{ display: 'flex', gap: 8 }}>
          {data.splints.filter((s) => !s.ours && s.pack_price_usd != null).map((s) => {
            const pr = priceOf(s, basis);
            const on = cmp === s.id && Math.abs(v.price - pr) < 0.005;
            return <button key={s.id} className="ss-chip" aria-pressed={on} onClick={() => { setCmp(s.id); set('price')(pr); }} style={{ height: 52, padding: '0 14px', borderRadius: 12, border: `2px solid ${on ? 'var(--fg)' : 'var(--line)'}`, background: on ? 'var(--bg-3)' : 'transparent', color: on ? 'var(--fg)' : 'var(--fg-2)', font: '500 17px var(--font-body)', cursor: 'pointer' }}>{s.label} {usd(pr, 2)}</button>;
          })}
        </div>
      </div>
      <button className="ss-btn" onClick={reset} disabled={atPaper} style={{ position: 'absolute', left: 384, top: 150, height: 40, padding: '0 18px', borderRadius: 999, border: '1px solid var(--line)', background: 'var(--bg-2)', color: atPaper ? 'var(--fg-3)' : 'var(--fg)', fontSize: 16, fontWeight: 500, cursor: atPaper ? 'default' : 'pointer' }}>Reset to measured</button>

      <div style={{ position: 'absolute', left: 64, top: 196, width: 1792, height: 610, display: 'flex', gap: 32 }}>
        <div style={{ width: 500, display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
          <Dial id="ss-pass" label={`Print pass rate (measured ${c.pass.k} of ${c.pass.n})`} text={Math.round(v.pass) + '%'} frac={v.pass / 100} min={0} max={100} step={1} value={v.pass} onChange={set('pass')} />
          <Dial id="ss-labor" label="Labor per splint" text={v.labor + ' min'} frac={v.labor / c.inputs.attended_print_min} min={0} max={c.inputs.attended_print_min} step={0.5} value={v.labor} onChange={set('labor')} />
          <Dial id="ss-wage" label="Wage per hour" text={usd(v.wage, 2)} frac={(v.wage - 7.25) / (60 - 7.25)} min={7.25} max={60} step={0.01} value={v.wage} onChange={set('wage')} />
          <Dial id="ss-price" label={basis === 'pack' ? 'Store price per patient' : 'Store price each'} text={usd(v.price, 2)} frac={(v.price - 0.5) / 14.5} cool min={0.5} max={15} step={0.01} value={v.price} onChange={set('price')} />
        </div>

        <div style={{ width: 520, boxSizing: 'border-box', padding: '20px 32px 22px', borderRadius: 'var(--r-l)', background: 'var(--bg-2)', display: 'flex', flexDirection: 'column', gap: 8 }}>
          <span style={{ fontSize: 18, color: 'var(--fg-2)' }}>Cost per 100 patients. One coin is $20.</span>
          <div role="img" aria-label={`Two coin stacks. Printing first costs ${Math.round(print100)} dollars per 100 patients. Buying for everyone costs ${Math.round(buy100)} dollars.`} style={{ flex: 1, display: 'flex', justifyContent: 'space-around', alignItems: 'flex-end' }}>
            <div style={{ width: 200, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8 }}>
              {stack(coins(print100), 'var(--accent)', 'var(--accent-rim)', 'p')}
              <span className="num" style={{ fontSize: 56, color: 'var(--accent)' }}>{usd(print100)}</span>
              <span style={{ fontSize: 22, fontWeight: 500 }}>Print first</span>
              <span style={{ fontSize: 16, color: 'var(--fg-2)' }}>{usd(each, 2)} a print</span>
            </div>
            <div style={{ width: 200, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8 }}>
              {stack(coins(buy100), 'var(--gray)', 'var(--gray-lo)', 'b')}
              <span className="num" style={{ fontSize: 56 }}>{usd(buy100)}</span>
              <span style={{ fontSize: 22, fontWeight: 500, color: 'var(--fg-2)' }}>Buy for all</span>
              <span style={{ fontSize: 16, color: 'var(--fg-2)' }}>{usd(v.price, 2)} {basis === 'pack' ? 'a pack' : 'each'}</span>
            </div>
          </div>
        </div>

        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', alignItems: 'baseline', gap: 20 }}>
            <span className="num" aria-live="polite" style={{ fontSize: 150, lineHeight: 0.9, letterSpacing: '-.04em', color: sav >= 0 ? 'var(--accent)' : 'var(--gray-hi)' }}><CountUp value={Math.abs(sav)} format={(n) => usd(Math.round(n))} reduced={reduced} duration={0.35} /></span>
            <span style={{ fontSize: 24, fontWeight: 500, lineHeight: 1.2 }}>{sav >= 0 ? 'saved per' : 'extra cost per'}<br />100 patients</span>
          </div>
          <div role="img" aria-label={`Savings of ${Math.round(sav)} dollars per 100 patients. 95 percent interval from ${Math.round(lo)} to ${Math.round(hi)} dollars.`} style={{ position: 'relative', width: BW, height: 112 }}>
            <div style={{ position: 'absolute', left: 0, top: 26, width: BW, height: 4, borderRadius: 2, background: 'var(--line)' }} />
            <div style={{ position: 'absolute', left: Math.round(x(lo)), top: 8, width: Math.max(8, Math.round(x(hi) - x(lo))), height: 40, borderRadius: 8, background: 'var(--accent-wash)', border: '2px solid var(--accent)', boxSizing: 'border-box', transition: 'left var(--t-fast), width var(--t-fast)' }} />
            <div style={{ position: 'absolute', left: Math.round(x(sav)), top: 0, width: 6, height: 56, marginLeft: -3, borderRadius: 3, background: 'var(--fg)', transition: 'left var(--t-fast)' }} />
            <div style={{ position: 'absolute', left: BW / 2 - 1, top: 14, width: 2, height: 28, background: 'var(--fg-2)' }} />
            <span style={{ position: 'absolute', left: BW / 2 - 30, top: 64, width: 60, textAlign: 'center', fontSize: 20, color: 'var(--fg-2)' }}>$0</span>
            <span style={{ position: 'absolute', left: 0, top: 64, fontSize: 20, color: 'var(--fg-2)' }}>{usdSigned(lo)}</span>
            <span style={{ position: 'absolute', right: 0, top: 64, fontSize: 20, color: 'var(--fg-2)' }}>{usdSigned(hi)}</span>
            <span style={{ position: 'absolute', left: 0, top: 90, fontSize: 17, color: 'var(--fg-3)' }}>Band: 95% interval on the measured pass rate</span>
          </div>
          <div style={{ boxSizing: 'border-box', padding: '10px 12px 6px', borderRadius: 'var(--r-m)', background: 'var(--bg-2)', border: '1px solid var(--line)' }}>
            <img src={asset(light ? f2.light : f2.dark)} width={FW} height={FH} style={{ display: 'block' }} alt={`Figure 2. Histogram of simulated savings per 100 patients in US dollars from ${c.monte_carlo.draws} draws over the pass rate. Break-even is marked at zero. The 95 percent interval runs from ${Math.round(c.monte_carlo.ci_low_usd)} to ${Math.round(c.monte_carlo.ci_high_usd)} dollars.`} />
          </div>
        </div>
      </div>

      <div style={{ position: 'absolute', left: 64, top: 824, width: 1792, height: 100, boxSizing: 'border-box', borderTop: '1px solid var(--line)', display: 'flex', alignItems: 'center', gap: 44 }}>
        <span style={{ padding: '8px 22px', borderRadius: 999, background: 'var(--accent)', color: 'var(--accent-ink)', fontSize: 22, fontWeight: 600 }}>{data.doe ? 'Tested' : 'Next'}</span>
        <span style={{ width: 330, fontSize: 26, lineHeight: 1.25, fontWeight: 500 }}>One factorial experiment, four design factors</span>
        {(data.doe?.factors.map((f) => f.label) ?? ['Shell wall', 'Rail width', 'Center band', 'Length']).map((label, i) => (
          <div key={label} style={factor}>
            <svg aria-hidden width="56" height="56" viewBox="0 0 56 56" style={fi}>
              {i === 0 && <><rect x="6" y="6" width="44" height="44" rx="12" /><rect x="18" y="18" width="20" height="20" rx="5" style={acc} /></>}
              {i === 1 && <><rect x="12" y="4" width="32" height="48" rx="14" /><path d="M16 12 V44 M40 12 V44" style={{ ...acc, strokeWidth: 7 }} /></>}
              {i === 2 && <><rect x="12" y="4" width="32" height="48" rx="14" /><path d="M14 28 H42" style={{ ...acc, strokeWidth: 9 }} /></>}
              {i === 3 && <><rect x="10" y="6" width="20" height="44" rx="10" /><path d="M44 8 V48 M38 14 L44 8 L50 14 M38 42 L44 48 L50 42" style={acc} /></>}
            </svg>{label}
          </div>
        ))}
        <span style={{ marginLeft: 'auto', fontSize: 20, color: 'var(--fg-3)' }}>{data.doe ? 'Results on the next scene.' : 'Planned. No results yet.'}</span>
      </div>
      <p style={{ position: 'absolute', left: 64, top: 932, width: 1792, margin: 0, fontSize: 19, lineHeight: 1.4, color: 'var(--fg-2)' }}>
        <b style={{ color: 'var(--fg)' }}>Method:</b> everyone gets a print; anyone failing the fit screen also buys a store {basis === 'pack' ? 'pack' : 'splint'}. <b style={{ color: 'var(--fg)' }}>Limitations:</b> healthy testers, short wear, thresholds not clinically validated. {c.breakeven_store_price_usd != null && <>Printing first pays off when the store purchase costs more than {usd(c.breakeven_store_price_usd, 2)}.</>}
      </p>
    </div>
  );
}
