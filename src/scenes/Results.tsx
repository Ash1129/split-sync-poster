import { motion } from 'framer-motion';
import { useEffect, useRef, useState } from 'react';
import { CountUp } from '../components/CountUp';
import { Splint } from '../components/Splint';
import { type Results as Data, type SceneProps, asset, fix, meanOf, usd, usdSigned } from '../data';

const pFmt = (p: number) => (p < 0.001 ? 'p < 0.001' : `p = ${p.toFixed(3)}`);
const sign = (v: number, nd = 1) => (v >= 0 ? '+' : '-') + Math.abs(v).toFixed(nd);

export function StatTiles({ data, reduced }: { data: Data; reduced: boolean }) {
  const ref = data.reference_splint;
  const dip = meanOf(data, 'dip', ref), slip = meanOf(data, 'slip', ref), comfort = meanOf(data, 'comfort', ref);
  const c = data.cost.per100;
  const tile = { boxSizing: 'border-box', padding: '18px 28px', borderRadius: 'var(--r-l)', background: 'var(--bg-2)', border: '1px solid var(--line)', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' } as const;
  const big = { fontSize: 128, color: 'var(--accent)' } as const;
  const unit = { fontFamily: 'var(--font-display)', fontWeight: 500, fontSize: 52, color: 'var(--fg-2)' } as const;
  const top = { display: 'flex', alignItems: 'center', justifyContent: 'space-between' } as const;
  const lab = { fontSize: 24, fontWeight: 500 } as const;
  const ci = { fontSize: 20, color: 'var(--fg-2)' } as const;
  const filled = Math.floor(comfort.mean);
  return (
    <div style={{ position: 'absolute', left: 64, top: 708, width: 1792, height: 248, display: 'grid', gridTemplateColumns: 'repeat(4, minmax(0, 1fr))', gap: 16 }}>
      <div style={tile}>
        <div style={top}>
          <span className="num" style={big}><CountUp value={dip.mean} format={(v) => fix(v) + '°'} reduced={reduced} /></span>
          <svg aria-hidden width="80" height="80" viewBox="0 0 80 80" style={{ fill: 'none', stroke: 'var(--accent)', strokeWidth: 9, strokeLinecap: 'round', strokeLinejoin: 'round' }}><path d="M8 40 H42 L72 44" /><path d="M60 26 A20 20 0 0 1 62 58" style={{ stroke: 'var(--fg-3)', strokeWidth: 4 }} /></svg>
        </div>
        <span style={lab}>of motion allowed</span>
        <span style={ci}>95% CI {fix(dip.ci_low)} to {fix(dip.ci_high)}</span>
      </div>
      <div style={tile}>
        <div style={top}>
          <span style={{ display: 'flex', alignItems: 'baseline', gap: 10 }}><span className="num" style={big}><CountUp value={slip.mean} format={(v) => fix(v)} reduced={reduced} /></span><span style={unit}>mm</span></span>
          <svg aria-hidden width="80" height="80" viewBox="0 0 80 80" style={{ fill: 'none', stroke: 'var(--fg-3)', strokeWidth: 5, strokeLinecap: 'round', strokeLinejoin: 'round' }}><rect x="4" y="24" width="50" height="24" rx="12" /><rect x="30" y="18" width="36" height="36" rx="10" style={{ stroke: 'var(--accent)', strokeWidth: 8 }} /><path d="M30 70 H66 M30 64 V76 M66 64 V76" /></svg>
        </div>
        <span style={lab}>slippage</span>
        <span style={ci}>95% CI {fix(slip.ci_low)} to {fix(slip.ci_high)}</span>
      </div>
      <div style={tile}>
        <div style={top}>
          <span style={{ display: 'flex', alignItems: 'baseline', gap: 10 }}><span className="num" style={big}><CountUp value={comfort.mean} format={(v) => fix(v)} reduced={reduced} /></span><span style={unit}>/ 5</span></span>
          <svg aria-hidden width="24" height="96" viewBox="0 0 24 96">
            {[0, 1, 2, 3, 4].map((i) => i < filled
              ? <circle key={i} cx="12" cy={86 - i * 19} r="8" style={{ fill: 'var(--accent)' }} />
              : i === filled && comfort.mean > filled
                ? <circle key={i} cx="12" cy={86 - i * 19} r="8" style={{ fill: 'var(--accent)', opacity: 0.6 }} />
                : <circle key={i} cx="12" cy={86 - i * 19} r="7" style={{ fill: 'none', stroke: 'var(--fg-3)', strokeWidth: 2 }} />)}
          </svg>
        </div>
        <span style={lab}>comfort</span>
        <span style={ci}>95% CI {fix(comfort.ci_low)} to {fix(comfort.ci_high)}</span>
      </div>
      <div style={tile}>
        <div style={top}>
          <span className="num" style={{ ...big, ...(c.saving_usd < 0 ? { fontSize: 104, color: 'var(--fg)' } : {}) }}><CountUp value={c.saving_usd} format={(v) => usd(v)} reduced={reduced} /></span>
          <svg aria-hidden width="80" height="80" viewBox="0 0 80 80">{[62, 44, 26].map((y) => <g key={y}><ellipse cx="40" cy={y} rx="32" ry="10" style={{ fill: 'var(--accent-rim)' }} /><ellipse cx="40" cy={y - 6} rx="32" ry="10" style={{ fill: 'var(--accent)' }} /></g>)}</svg>
        </div>
        <span style={lab}>{c.saving_usd < 0 ? 'savings per 100 patients: a loss' : 'saved per 100 patients'}</span>
        <span style={ci}>95% CI {usdSigned(c.saving_at_cp_low_usd)} to {usdSigned(c.saving_at_cp_high_usd)}</span>
      </div>
    </div>
  );
}

export default function Results({ data, auto, reduced, light, onTouch }: SceneProps) {
  const ours = data.splints.findIndex((s) => s.ours);
  const [sel, setSel] = useState(ours);
  const [loaded, setLoaded] = useState(reduced);
  const st = useRef({ hold: 0, cycles: 0, seq: 0, auto });
  st.current.auto = auto;

  useEffect(() => {
    if (reduced) { setLoaded(true); return; }
    const tour = [ours, 3, 4];
    const t = setInterval(() => {
      setLoaded((was) => {
        const now = !was;
        if (!now) {
          const s = st.current;
          s.cycles += 1;
          if (s.auto && Date.now() - s.hold > 10000 && s.cycles % 2 === 0) {
            s.seq = (s.seq + 1) % tour.length;
            setSel(tour[s.seq]);
          }
        }
        return now;
      });
    }, 1700);
    return () => clearInterval(t);
  }, [reduced, ours]);

  const pick = (i: number) => { st.current.hold = Date.now(); st.current.cycles = 0; onTouch(); setSel(i); if (!reduced) setLoaded(false); };

  const cur = data.splints[sel];
  const ang = meanOf(data, 'dip', cur.id).mean;
  const slip = Math.max(0, meanOf(data, 'slip', cur.id).mean);
  const col = cur.ours ? 'var(--accent)' : 'var(--gray)';
  const numCol = cur.ours ? 'var(--accent)' : 'var(--fg)';
  // Ours is drawn as the open sleeve: square ends, front window, base notch.
  const rx = cur.ours ? 8 : 24;
  const rad = (ang * Math.PI) / 180;
  const arc = `M 490 152 A 200 200 0 0 1 ${(290 + 200 * Math.cos(rad)).toFixed(1)} ${(152 + 200 * Math.sin(rad)).toFixed(1)}`;
  const card = { width: 550, boxSizing: 'border-box', padding: '24px 28px', borderRadius: 'var(--r-l)', background: 'var(--bg-2)', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' } as const;

  const f1 = data.figures.fig1;
  const FW = 596, FH = FW / f1.aspect;
  const A = data.outcomes.dip.anova;
  const con = (o: 'dip' | 'slip') => data.outcomes[o].contrasts_vs_ours.find((c) => c.splint === cur.id);
  const cd = con('dip'), cs = con('slip');
  // Plain-text quantities of interest: the largest and smallest DIP differences versus ours.
  const dc = [...data.outcomes.dip.contrasts_vs_ours].sort((a, b) => b.estimate - a.estimate);
  const worst = dc[0], best = dc[dc.length - 1];
  const nm = (id: number) => data.splints.find((x) => x.id === id)!.label;
  const same = best.ci_low <= 0 && best.ci_high >= 0;

  return (
    <div className="scene">
      <div style={{ position: 'absolute', left: 64, top: 28, width: 1792, height: 100, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <div><div className="eyebrow">Results</div><h2 className="h2" style={{ fontSize: 56 }}>Held as still as the best</h2></div>
        <div role="group" aria-label="Choose a splint" style={{ display: 'flex', gap: 8 }}>
          {data.splints.map((s, i) => {
            const on = i === sel;
            return (
              <button key={s.id} className="ss-chip" onClick={() => pick(i)} aria-pressed={on} aria-label={s.name}
                style={{ width: 132, height: 64, padding: 0, boxSizing: 'border-box', borderRadius: 12, border: `2px solid ${on ? (s.ours ? 'var(--accent)' : 'var(--fg)') : 'var(--line)'}`, background: on ? 'var(--bg-3)' : 'transparent', color: on ? 'var(--fg)' : 'var(--fg-2)', font: '500 18px var(--font-body)', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10 }}>
                <Splint kind={s.id} size={30} decorative /><span>{s.short}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div style={{ position: 'absolute', left: 64, top: 136, width: 1792, height: 560, display: 'flex', gap: 16 }}>
        <div style={card}>
          <span style={{ fontSize: 22, fontWeight: 500, color: 'var(--fg-2)' }}>Bend under load</span>
          <svg role="img" aria-label={`Side view of a finger. Under load the fingertip bends ${fix(ang)} degrees in this splint.`} viewBox="0 0 520 300" width="494" height="285">
            <path d="M290 152 H506" style={{ fill: 'none', stroke: 'var(--fg-3)', strokeWidth: 2, strokeDasharray: '6 8' }} />
            <path d="M495 170 L507 171 M493 188 L505 190 M489 205 L501 208 M484 222 L495 227 M477 239 L488 244" style={{ fill: 'none', stroke: 'var(--fg-3)', strokeWidth: 3, strokeLinecap: 'round' }} />
            <path d={arc} style={{ fill: 'none', stroke: col, strokeWidth: 7, strokeLinecap: 'round' }} />
            <rect x="-60" y="110" width="370" height="84" rx="42" style={{ fill: 'var(--skin)', stroke: 'var(--skin-edge)', strokeWidth: 3 }} />
            <g style={{ transform: `rotate(${loaded ? ang : 0}deg)`, transformOrigin: '290px 152px', transition: 'transform var(--t-slow) var(--ease)' }}>
              <rect x="250" y="112" width="210" height="80" rx="40" style={{ fill: 'var(--skin)', stroke: 'var(--skin-edge)', strokeWidth: 3 }} />
              <rect x="394" y="106" width="60" height="16" rx="8" style={{ fill: 'var(--skin-edge)' }} />
            </g>
            <rect x="150" y="100" width="150" height="104" rx={rx} style={{ fill: col, transition: 'fill var(--t-med)' }} />
            {cur.ours && <path d="M150 124 a28 28 0 0 1 0 56 Z" style={{ fill: 'var(--skin)' }} />}
            <g style={{ transform: `rotate(${loaded ? ang : 0}deg)`, transformOrigin: '290px 152px', transition: 'transform var(--t-slow) var(--ease)' }}>
              <rect x="240" y="100" width="172" height="104" rx={rx} style={{ fill: col, transition: 'fill var(--t-med)' }} />
              {cur.ours
                ? <rect x="306" y="98" width="84" height="36" rx="8" style={{ fill: 'var(--skin)', stroke: 'var(--accent-rim)', strokeWidth: 3 }} />
                : <path d="M310 152 H384" style={{ fill: 'none', stroke: 'var(--bg-2)', strokeWidth: 10, strokeLinecap: 'round', opacity: 0.45 }} />}
            </g>
            <circle cx="290" cy="152" r="6" style={{ fill: 'var(--fg)' }} />
            <path d="M436 22 V76 M422 62 L436 78 L450 62" style={{ fill: 'none', stroke: 'var(--fg)', strokeWidth: 6, strokeLinecap: 'round', strokeLinejoin: 'round', opacity: loaded ? 1 : 0.25, transition: 'opacity var(--t-med)' }} />
          </svg>
          <div style={{ display: 'flex', alignItems: 'baseline', gap: 16 }}>
            <span className="num" style={{ fontSize: 128, color: numCol }}><CountUp value={ang} format={(v) => fix(v) + '°'} reduced={reduced} duration={0.6} /></span>
            <span style={{ fontSize: 22, color: 'var(--fg-2)' }}>of fingertip bend</span>
          </div>
        </div>

        <div style={card}>
          <span style={{ fontSize: 22, fontWeight: 500, color: 'var(--fg-2)' }}>Slip along the finger</span>
          <svg role="img" aria-label={`Side view of a finger. This splint slides ${fix(slip)} millimetres toward the fingertip.`} viewBox="0 0 560 300" width="494" height="265">
            <rect x="-60" y="96" width="396" height="84" rx="42" style={{ fill: 'var(--skin)', stroke: 'var(--skin-edge)', strokeWidth: 3 }} />
            <rect x="272" y="90" width="56" height="16" rx="8" style={{ fill: 'var(--skin-edge)' }} />
            <rect x="160" y="86" width="152" height="104" rx={rx} style={{ fill: 'none', stroke: 'var(--fg-3)', strokeWidth: 2, strokeDasharray: '6 8' }} />
            <g style={{ transform: `translateX(${loaded ? Math.round(slip * 3.5) : 0}px)`, transition: 'transform var(--t-slow) var(--ease)' }}>
              <rect x="160" y="86" width="152" height="104" rx={rx} style={{ fill: col, stroke: col, strokeWidth: 4, transition: 'fill var(--t-med)' }} />
              {cur.ours
                ? <><path d="M158 110 a28 28 0 0 1 0 56 Z" style={{ fill: 'var(--skin)' }} /><rect x="208" y="84" width="84" height="36" rx="8" style={{ fill: 'var(--skin)', stroke: 'var(--accent-rim)', strokeWidth: 3 }} /></>
                : <path d="M196 138 H276" style={{ fill: 'none', stroke: 'var(--bg-2)', strokeWidth: 10, strokeLinecap: 'round', opacity: 0.45 }} />}
            </g>
            <path d="M312 236 H557 M312 226 V246 M347 230 V242 M382 226 V246 M417 230 V242 M452 226 V246 M487 230 V242 M522 226 V246 M557 230 V242" style={{ fill: 'none', stroke: 'var(--fg-3)', strokeWidth: 2, strokeLinecap: 'round' }} />
            <rect x="312" y="230" width="245" height="12" rx="3" style={{ fill: col, transform: `scaleX(${loaded ? Math.min(1, slip / 70) : 0})`, transformOrigin: '312px 236px', transition: 'transform var(--t-slow) var(--ease)' }} />
            <g style={{ fill: 'var(--fg-2)', fontFamily: 'var(--font-body)', fontSize: 18, textAnchor: 'middle' }}>
              <text x="312" y="274">0</text><text x="382" y="274">20</text><text x="452" y="274">40</text><text x="522" y="274">60</text>
            </g>
          </svg>
          <div style={{ display: 'flex', alignItems: 'baseline', gap: 16 }}>
            <span className="num" style={{ fontSize: 128, color: numCol }}><CountUp value={slip} format={(v) => fix(v)} reduced={reduced} duration={0.6} /></span>
            <span style={{ fontFamily: 'var(--font-display)', fontWeight: 500, fontSize: 56, color: 'var(--fg-2)' }}>mm</span>
            <span style={{ fontSize: 22, color: 'var(--fg-2)' }}>of slip</span>
          </div>
        </div>

        <div style={{ flex: 1, boxSizing: 'border-box', padding: '16px 20px', borderRadius: 'var(--r-m)', background: 'var(--bg-2)', border: '1px solid var(--line)', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ position: 'relative', width: FW, height: FH }}>
            <img src={asset(light ? f1.light : f1.dark)} width={FW} height={FH} style={{ display: 'block' }} alt={`Figure 1. Coefficient plot of each commercial splint versus Split Sync for DIP angle change in degrees and slippage in millimetres, with 95 percent confidence intervals and a zero line. DIP: F(${A.splint.df_num},${A.df_resid}) = ${A.splint.F.toFixed(1)}.`} />
            {(['dip', 'slip'] as const).map((o) => {
              const m = f1.marks[o][String(cur.id)];
              return <motion.span key={o} aria-hidden initial={false} animate={{ left: m.x * FW - 15, top: m.y * FH - 15 }} transition={reduced ? { duration: 0 } : { type: 'spring', stiffness: 170, damping: 20 }}
                style={{ position: 'absolute', width: 30, height: 30, boxSizing: 'border-box', borderRadius: '50%', border: `3px solid ${cur.ours ? 'var(--accent-soft)' : 'var(--fg)'}`, boxShadow: `0 0 0 6px ${cur.ours ? 'var(--accent-wash)' : 'color-mix(in srgb, var(--fg) 14%, transparent)'}` }} />;
            })}
          </div>
          <div aria-live="polite" style={{ width: '100%', fontSize: 16, lineHeight: 1.35, color: 'var(--fg-2)', textAlign: 'center' }}>
            {cd && cs
              ? <><b style={{ color: 'var(--fg)' }}>{cur.short} vs ours:</b> {sign(cd.estimate)}° ({pFmt(cd.p_bonferroni)}), {sign(cs.estimate)} mm ({pFmt(cs.p_bonferroni)})</>
              : <><b style={{ color: 'var(--accent)' }}>Ours</b> is the zero line. DIP F({A.splint.df_num},{A.df_resid}) = {A.splint.F.toFixed(1)}</>}
            <span style={{ color: 'var(--fg-3)' }}>. Bonferroni, {data.n_comparisons} tests.</span>
          </div>
        </div>
      </div>

      <StatTiles data={data} reduced={reduced} />
      <p style={{ position: 'absolute', left: 64, top: 964, width: 1792, margin: 0, fontSize: 19, lineHeight: 1.4, color: 'var(--fg-2)' }}>
        <b style={{ color: 'var(--fg)' }}>For a clinic:</b> Split Sync allowed {fix(worst.estimate)}° less fingertip motion than the {nm(worst.splint)} splint (95% CI {fix(worst.ci_low)} to {fix(worst.ci_high)}) and {same ? 'was not detectably different from' : 'differed from'} the {nm(best.splint)} splint ({sign(best.estimate)}°, 95% CI {fix(best.ci_low)} to {fix(best.ci_high)}).
      </p>
    </div>
  );
}
