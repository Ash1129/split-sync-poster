import { useEffect, useRef, useState } from 'react';
import { CountUp } from '../components/CountUp';
import { type Doe as DoeData, type DoeOutcome, type SceneProps, fix } from '../data';

type Tab = 'fail' | DoeOutcome;
const TABS: { key: Tab; label: string }[] = [
  { key: 'fail', label: 'Failures' }, { key: 'dip', label: 'Motion' }, { key: 'slip', label: 'Slip' }, { key: 'comfort', label: 'Comfort' }, { key: 'mass', label: 'Mass' },
];
const sign = (v: number, nd = 1) => (v >= 0 ? '+' : '-') + Math.abs(v).toFixed(nd);
const niceMax = (v: number) => { const s = [0.5, 1, 2, 3, 5, 10, 15, 20, 25, 30, 40, 50]; return s.find((x) => x >= v) ?? Math.ceil(v / 10) * 10; };
const ease = 'transform var(--t-slow) var(--ease), fill var(--t-med), stroke var(--t-med)';

/** Plain-text findings, built from the analysis output. */
export function doeFindings(d: DoeData): string[] {
  const name = (k: string) => d.factors.find((f) => f.key === k)!;
  const out: string[] = [];
  const f = [...d.failure].sort((a, b) => a.fisher_p - b.fisher_p)[0];
  const F = name(f.factor);
  out.push(`${F.label}: ${f.low.failed} of ${f.low.n} failed at ${F.low} ${F.unit}, ${f.high.failed} of ${f.high.n} at ${F.high} ${F.unit}.`);
  (['dip', 'slip', 'comfort'] as const).forEach((o) => d.effects[o].factors.filter((e) => e.p_bonferroni < 0.05).forEach((e) => {
    const X = name(e.factor), E = d.effects[o];
    const a = Math.abs(e.ci_low), b = Math.abs(e.ci_high);
    const noun = { dip: 'fingertip motion', slip: 'slippage', comfort: 'comfort' }[o];
    out.push(`Wider ${X.label.toLowerCase()}: ${fix(Math.abs(e.effect))} ${E.unit === 'deg' ? 'degrees' : E.unit} ${e.effect < 0 ? 'less' : 'more'} ${noun} (95% CI ${fix(Math.min(a, b))} to ${fix(Math.max(a, b))}).`);
  }));
  return out;
}

/** Remarks typed in the workbook, with that tester's failure count when the remark names a tester ID. */
export function doeRemark(d: DoeData): string {
  return (d.remarks ?? []).map((r) => {
    const id = Number(/ID\s*(\d+)/i.exec(r)?.[1]);
    const t = d.failed_by_tester?.find((x) => x.tester === id);
    return ` ${r.replace(/\.$/, '')}${t ? `; tester ${id} had ${t.failed} of ${t.n} fail` : ''}.`;
  }).join('');
}

export default function Doe({ data, auto, reduced, onTouch }: SceneProps) {
  const d = data.doe;
  const [tab, setTab] = useState<Tab>('fail');
  const [lv, setLv] = useState<Record<string, 'low' | 'high'>>({ wall: 'high', rail: 'high', band: 'high', length: 'low' });
  const st = useRef({ hold: 0, auto, i: 0 });
  st.current.auto = auto;

  useEffect(() => {
    if (reduced || !d) return;
    const t = setInterval(() => {
      const s = st.current;
      if (!s.auto || Date.now() - s.hold < 10000) return;
      s.i += 1;
      setTab(TABS[s.i % 3].key);
      setLv((p) => ({ ...p, rail: s.i % 2 ? 'low' : 'high' }));
    }, 3200);
    return () => clearInterval(t);
  }, [reduced, d]);

  if (!d) return <div className="scene"><h2 className="h2" style={{ position: 'absolute', left: 64, top: 56, fontSize: 72 }}>Design experiment: planned</h2></div>;

  const touch = () => { st.current.hold = Date.now(); onTouch(); };
  const cur = d.settings.find((s) => d.factors.every((f) => s[f.key] === f[lv[f.key]]))!;
  const val = (k: string) => d.factors.find((f) => f.key === k)![lv[k]];
  const allFailed = cur.failed === cur.n;

  // Effect chart geometry (SVG user units).
  const X0 = 250, X1 = 800, MID = (X0 + X1) / 2, ROW = 92, TOP = 58;
  const eff = tab === 'fail' ? null : d.effects[tab];
  const R = eff ? niceMax(Math.max(...eff.factors.flatMap((e) => [Math.abs(e.ci_low), Math.abs(e.ci_high)]))) : 1;
  const px = (v: number) => MID + (v / R) * (X1 - MID);
  const good = (e: { effect: number }) => !!eff && (eff.better === 'lower' ? e.effect < 0 : e.effect > 0);

  const seg = (on: boolean) => ({ flex: 1, height: 52, borderRadius: 10, border: `2px solid ${on ? 'var(--accent)' : 'var(--line)'}`, background: on ? 'var(--accent-wash)' : 'transparent', color: on ? 'var(--fg)' : 'var(--fg-2)', font: '600 20px var(--font-body)', cursor: 'pointer' } as const);
  const stat = (label: string, v: number | null, unit: string, nd = 1) => (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
      <span className="num" style={{ fontSize: 56, color: v == null ? 'var(--fg-3)' : 'var(--fg)' }}>{v == null ? 'n/a' : <CountUp value={v} format={(x) => fix(x, nd)} reduced={reduced} duration={0.5} />}<span style={{ fontSize: 24, fontWeight: 500, color: 'var(--fg-2)' }}> {unit}</span></span>
      <span style={{ fontSize: 18, color: 'var(--fg-2)' }}>{label}</span>
    </div>
  );
  // Schematic only: sizes scale with the chosen levels.
  const wall = val('wall') * 3.2, rail = val('rail') * 4.2, band = val('band') * 4.2, len = val('length') * 6.4;

  return (
    <div className="scene">
      <div className="eyebrow" style={{ position: 'absolute', left: 64, top: 30 }}>Design experiment</div>
      <h2 className="h2" style={{ position: 'absolute', left: 64, top: 56, fontSize: 64 }}>What makes a better splint?</h2>
      <span style={{ position: 'absolute', right: 64, top: 84, fontSize: 20, color: 'var(--fg-2)' }}>{d.settings.length - 1} designs, {d.n_testers} testers, {d.n_runs} fittings</span>

      <div style={{ position: 'absolute', left: 64, top: 160, width: 1792, height: 700, display: 'flex', gap: 24 }}>
        <div style={{ width: 640, boxSizing: 'border-box', padding: '24px 28px', borderRadius: 'var(--r-l)', background: 'var(--bg-2)', display: 'flex', flexDirection: 'column', gap: 14 }}>
          <span style={{ fontSize: 20, fontWeight: 500, color: 'var(--fg-2)' }}>Pick a design</span>
          {d.factors.map((f) => (
            <div key={f.key} role="group" aria-label={f.label} style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <span style={{ width: 150, fontSize: 21, fontWeight: 500 }}>{f.label}</span>
              {(['low', 'high'] as const).map((side) => (
                <button key={side} className="ss-chip" aria-pressed={lv[f.key] === side} onClick={() => { touch(); setLv((p) => ({ ...p, [f.key]: side })); }} style={seg(lv[f.key] === side)}>{f[side]} {f.unit}</button>
              ))}
            </div>
          ))}
          <div aria-live="polite" style={{ flex: 1, display: 'flex', alignItems: 'center', gap: 28, marginTop: 6, paddingTop: 16, borderTop: '1px solid var(--line)' }}>
            <svg role="img" aria-label={`Schematic of design ${cur.setting}: shell wall ${val('wall')} mm, rail width ${val('rail')} mm, center band ${val('band')} mm, length ${val('length')} mm.`} viewBox="0 0 150 260" width="196" height="340" style={{ flex: 'none' }}>
              <g style={{ transform: `translate(75px, ${250 - len}px)`, transition: ease }}>
                <rect x={-46} y={0} width={92} height={1} rx={0} style={{ fill: 'none', stroke: allFailed ? 'var(--gray)' : 'var(--accent)', strokeWidth: wall, transform: `scaleY(${len})`, transformOrigin: '0 0', vectorEffect: 'non-scaling-stroke', transition: ease }} />
              </g>
              <rect x={75 - 46} y={250 - len} width={1} height={len} style={{ fill: allFailed ? 'var(--gray)' : 'var(--accent)', transform: `scaleX(${rail})`, transformOrigin: `${75 - 46}px 0`, transition: ease }} />
              <rect x={75 + 46 - 1} y={250 - len} width={1} height={len} style={{ fill: allFailed ? 'var(--gray)' : 'var(--accent)', transform: `scaleX(${rail})`, transformOrigin: `${75 + 46}px 0`, transition: ease }} />
              <rect x={75 - 46} y={250 - len / 2} width={92} height={1} style={{ fill: 'var(--accent-rim)', transform: `scaleY(${band})`, transformOrigin: `0 ${250 - len / 2}px`, transition: ease }} />
            </svg>
            <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                {cur.runs.map((r) => (
                  <span key={r.tester} title={`Tester ${r.tester}`} style={{ width: 30, height: 30, flex: 'none', boxSizing: 'border-box', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', font: '700 18px var(--font-display)', ...(r.failed ? { border: '2px dashed var(--fg-3)', color: 'var(--fg-3)' } : { background: 'var(--accent)', color: 'var(--accent-ink)' }) }}>{r.failed ? 'x' : ''}</span>
                ))}
                <span style={{ fontSize: 22, fontWeight: 500, color: cur.failed ? 'var(--fg)' : 'var(--fg-2)' }}>{cur.failed} of {cur.n} failed</span>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px 20px' }}>
                {stat('mean motion', cur.dip, '°')}
                {stat('mean slip', cur.slip, 'mm')}
                {stat('mean comfort', cur.comfort, '/ 5')}
                {stat('mass', cur.mass_g, 'g', 2)}
              </div>
            </div>
          </div>
        </div>

        <div style={{ flex: 1, boxSizing: 'border-box', padding: '24px 28px', borderRadius: 'var(--r-l)', background: 'var(--bg-2)', border: '1px solid var(--line)', display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <div role="group" aria-label="Choose an outcome" style={{ display: 'flex', gap: 8 }}>
              {TABS.map((t) => <button key={t.key} className="ss-chip" aria-pressed={tab === t.key} onClick={() => { touch(); setTab(t.key); }} style={{ ...seg(tab === t.key), flex: 'none', width: 128, height: 48, fontSize: 18 }}>{t.label}</button>)}
            </div>
            <span style={{ fontSize: 18, color: 'var(--fg-2)' }}>{eff ? `Change from low to high, 95% CI (${eff.unit})` : 'Share of fittings that failed'}</span>
          </div>
          <svg role="img" aria-label={eff
            ? `Effect of each design factor on ${eff.label.toLowerCase()}, low to high level, with 95 percent confidence intervals. ${eff.factors.map((e) => `${d.factors.find((f) => f.key === e.factor)!.label} ${sign(e.effect)} ${eff.unit}`).join(', ')}.`
            : `Failures by design factor. ${d.failure.map((f) => `${d.factors.find((x) => x.key === f.factor)!.label}: ${f.low.failed} of ${f.low.n} at the low level, ${f.high.failed} of ${f.high.n} at the high level`).join('. ')}.`}
            viewBox="0 0 1090 470" width="1090" height="470" style={{ display: 'block', fontFamily: 'var(--font-body)' }}>
            {eff && <>
              {[-1, -0.5, 0.5, 1].map((t) => <path key={t} d={`M${px(t * R)} ${TOP - 30} V${TOP + ROW * 4 - 30}`} stroke="var(--line)" />)}
              <path d={`M${MID} ${TOP - 34} V${TOP + ROW * 4 - 26}`} stroke="var(--fg)" strokeWidth={2} strokeDasharray="6 6" />
              {[-1, -0.5, 0, 0.5, 1].map((t) => <text key={t} x={px(t * R)} y={TOP + ROW * 4} textAnchor="middle" style={{ fontSize: 17, fill: 'var(--fg-2)' }}>{t * R > 0 ? '+' : ''}{t * R}</text>)}
            </>}
            {!eff && <>
              {[0, 0.25, 0.5, 0.75, 1].map((t) => <g key={t}><path d={`M${X0 + t * (X1 - X0)} ${TOP - 30} V${TOP + ROW * 4 - 30}`} stroke="var(--line)" /><text x={X0 + t * (X1 - X0)} y={TOP + ROW * 4} textAnchor="middle" style={{ fontSize: 17, fill: 'var(--fg-2)' }}>{t * 100}%</text></g>)}
            </>}
            {d.factors.map((f, i) => {
              const y = TOP + i * ROW;
              const e = eff?.factors.find((x) => x.factor === f.key);
              const fl = d.failure.find((x) => x.factor === f.key)!;
              const hot = e ? e.p_bonferroni < 0.05 : fl.fisher_p * d.factors.length < 0.05;
              const col = hot ? 'var(--accent)' : 'var(--gray-hi)';
              return (
                <g key={f.key}>
                  <text x={0} y={y + 8} style={{ fontSize: 24, fontWeight: 600, fill: hot ? 'var(--fg)' : 'var(--fg-2)' }}>{f.label}</text>
                  {e && <>
                    <rect x={0} y={y - 3} width={1} height={6} rx={0} style={{ fill: col, transform: `translateX(${px(e.ci_low)}px) scaleX(${px(e.ci_high) - px(e.ci_low)})`, transition: ease }} />
                    <g style={{ transform: `translateX(${px(e.ci_low)}px)`, transition: ease }}><path d={`M0 ${y - 12} V${y + 12}`} style={{ stroke: col, strokeWidth: 4, strokeLinecap: 'round', transition: ease }} /></g>
                    <g style={{ transform: `translateX(${px(e.ci_high)}px)`, transition: ease }}><path d={`M0 ${y - 12} V${y + 12}`} style={{ stroke: col, strokeWidth: 4, strokeLinecap: 'round', transition: ease }} /></g>
                    <g style={{ transform: `translateX(${px(e.effect)}px)`, transition: ease }}><circle cx={0} cy={y} r={hot ? 12 : 9} style={{ fill: col, transition: ease }} /></g>
                    <text x={830} y={y + 6} style={{ fontSize: 26, fontWeight: 700, fontFamily: 'var(--font-display)', fill: hot ? (good(e) ? 'var(--accent)' : 'var(--fg)') : 'var(--fg-2)' }}>{sign(e.effect, tab === 'mass' ? 2 : 1)} {eff!.unit === '1 to 5' ? 'pts' : eff!.unit}</text>
                    <text x={830} y={y + 30} style={{ fontSize: 16, fill: 'var(--fg-3)' }}>95% CI {sign(e.ci_low, tab === 'mass' ? 2 : 1)} to {sign(e.ci_high, tab === 'mass' ? 2 : 1)}</text>
                  </>}
                  {!e && <>
                    {(['low', 'high'] as const).map((side, j) => (
                      <g key={side}>
                        <rect x={X0} y={y - 20 + j * 24} width={X1 - X0} height={16} rx={4} fill="var(--bg-3)" />
                        <rect x={X0} y={y - 20 + j * 24} width={1} height={16} style={{ fill: side === 'low' ? col : 'var(--gray)', transform: `scaleX(${Math.max(0.001, fl[side].rate) * (X1 - X0)})`, transformOrigin: `${X0}px 0`, transition: ease }} />
                        <text x={830} y={y - 6 + j * 24} style={{ fontSize: 19, fontWeight: j === 0 && hot ? 700 : 500, fill: j === 0 && hot ? 'var(--accent)' : 'var(--fg-2)' }}>{f[side]} {f.unit}: {fl[side].failed} of {fl[side].n}</text>
                      </g>
                    ))}
                  </>}
                </g>
              );
            })}
          </svg>
          <span style={{ fontSize: 17, color: 'var(--fg-3)' }}>{eff ? 'Orange: clear after Bonferroni correction.' : 'Top bar: low level. Bottom: high.'}</span>
        </div>
      </div>

      <p style={{ position: 'absolute', left: 64, top: 880, width: 1792, margin: 0, fontSize: 22, lineHeight: 1.45, color: 'var(--fg-2)' }}>
        <b style={{ color: 'var(--accent)' }}>Found:</b> <span style={{ color: 'var(--fg)' }}>{doeFindings(d).join(' ')}</span><br />
        <b style={{ color: 'var(--fg)' }}>Limits:</b> only designs that survived have measurements. New testers, so not comparable with the benchmark.{doeRemark(d)}
      </p>
    </div>
  );
}
