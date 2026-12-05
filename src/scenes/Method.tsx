import { useEffect, useState } from 'react';
import { DiagramFaultTree, DiagramSipoc, DiagramVoc } from '../components/Diagrams';
import { Splint } from '../components/Splint';
import { type SceneProps, cap, word } from '../data';

const person = <svg aria-hidden width="28" height="28" viewBox="0 0 28 28" style={{ fill: 'var(--fg-3)' }}><circle cx="14" cy="8" r="6" /><path d="M3 28 a11 11 0 0 1 22 0 Z" /></svg>;
const ico = { fill: 'none', stroke: 'var(--fg)', strokeWidth: 6, strokeLinecap: 'round', strokeLinejoin: 'round' } as const;
const acc = { stroke: 'var(--accent)' };

export default function Method({ data, auto, reduced, onTouch }: SceneProps) {
  const [lower, setLower] = useState<'sipoc' | 'fault'>('sipoc');
  useEffect(() => {
    if (reduced || !auto) return;
    const t = setInterval(() => setLower((v) => (v === 'sipoc' ? 'fault' : 'sipoc')), 6000);
    return () => clearInterval(t);
  }, [reduced, auto]);
  const lvl = (k: string) => { const f = data.doe?.factors.find((x) => x.key === k); return f ? `${f.low} ${f.unit}` : undefined; };
  const total = data.n_observations;
  const [step, setStep] = useState(reduced ? total : 0);
  useEffect(() => {
    if (reduced) { setStep(total); return; }
    // Fittings light up tester by tester, hold, then replay.
    const t = setInterval(() => setStep((s) => (s >= total + 9 ? 0 : s + 1)), 380);
    return () => clearInterval(t);
  }, [reduced, total]);

  const obs = (k: number, t: number) => data.observations.find((o) => o.splint === k && o.tester === t)!;
  const measures = [
    ['Angle, degrees', <><path d="M14 76 H86 M14 76 L72 30" /><path d="M56 76 A42 42 0 0 0 47 50" style={acc} /></>],
    ['Slip, mm', <><rect x="6" y="30" width="58" height="26" rx="13" /><rect x="40" y="24" width="38" height="38" rx="11" style={acc} /><path d="M52 82 H90 M80 73 L90 82 L80 91" style={acc} /></>],
    ['Comfort, 1 to 5', <><circle cx="48" cy="48" r="38" /><path d="M35 38 V42 M61 38 V42" /><path d="M32 56 q16 16 32 0" style={acc} /></>],
    ['Mass, grams', <><path d="M18 86 H78 L68 38 H28 Z" /><circle cx="48" cy="24" r="12" style={acc} /><path d="M38 62 H58" /></>],
  ] as const;
  const card = { height: 400, boxSizing: 'border-box', padding: '16px 20px', borderRadius: 'var(--r-m)', background: 'var(--bg-2)', border: '1px solid var(--line)', display: 'flex', flexDirection: 'column', gap: 8 } as const;

  return (
    <div className="scene">
      <div className="eyebrow" style={{ position: 'absolute', left: 80, top: 36 }}>Data and method</div>
      <h2 className="h2" style={{ position: 'absolute', left: 80, top: 64, fontSize: 60 }}>{cap(word(data.splints.length))} splints, {word(data.testers.length)} testers, <span style={{ color: 'var(--accent)' }}>{word(Object.keys(data.outcomes).length)} measures</span></h2>

      <div style={{ position: 'absolute', left: 80, top: 170, width: 1760, height: 820, display: 'flex', gap: 40 }}>
        <div style={{ width: 640, display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div role="img" aria-label={`Grid of six splints by three testers. Each cell lights up as its test runs, ${total} fittings in all.`} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div style={{ height: 44, display: 'flex', gap: 16, paddingLeft: 112 }}>
              {data.testers.map((t) => <span key={t} style={{ width: 160, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10, fontSize: 20, color: 'var(--fg-2)' }}>{person}Tester {t}</span>)}
            </div>
            {data.splints.map((s) => (
              <div key={s.id} style={{ height: 100, display: 'flex', alignItems: 'center', gap: 16 }}>
                <span style={{ width: 96, display: 'flex', justifyContent: 'center' }}><Splint kind={s.id} size={66} decorative /></span>
                {data.testers.map((t, ti) => {
                  const idx = ti * 6 + (s.id - 1);
                  const o = obs(s.id, t);
                  const c = idx < step
                    ? { bd: s.ours ? 'var(--accent)' : 'var(--gray)', bg: s.ours ? 'var(--accent-wash)' : 'var(--bg-3)', dot: s.ours ? 'var(--accent)' : 'var(--gray-hi)' }
                    : idx === step ? { bd: 'var(--fg)', bg: 'var(--bg-2)', dot: 'var(--fg-3)' } : { bd: 'var(--line)', bg: 'transparent', dot: 'var(--line)' };
                  return (
                    <span key={t} title={`${o.dip} deg, ${o.slip} mm, comfort ${o.comfort}, ${o.mass} g`} style={{ width: 160, height: 100, boxSizing: 'border-box', borderRadius: 14, border: `2px solid ${c.bd}`, background: c.bg, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10, transition: 'background var(--t-med), border-color var(--t-med)' }}>
                      {[0, 1, 2, 3].map((d) => <span key={d} style={{ width: 18, height: 18, borderRadius: 5, background: c.dot, transition: `background var(--t-med) ${d * 0.08}s` }} />)}
                    </span>
                  );
                })}
              </div>
            ))}
          </div>
          <p style={{ margin: 0, paddingLeft: 112, fontSize: 20, lineHeight: 1.35, color: 'var(--fg-2)' }}>
            <b style={{ color: 'var(--accent)' }}>Data:</b> {total} fittings. Each tester wore every splint once.<br />
            <b style={{ color: 'var(--accent)' }}>Method:</b> two-way ANOVA with tester as block.
          </p>
        </div>

        <div style={{ width: 200, display: 'flex', flexDirection: 'column', justifyContent: 'space-between', padding: '56px 0 24px', boxSizing: 'border-box' }}>
          {measures.map(([label, icon]) => (
            <div key={label} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10 }}>
              <svg aria-hidden width="96" height="96" viewBox="0 0 96 96" style={ico}>{icon}</svg>
              <span style={{ fontSize: 22, fontWeight: 500 }}>{label}</span>
            </div>
          ))}
        </div>

        <div style={{ width: 840, display: 'flex', flexDirection: 'column', gap: 20 }}>
          <div style={card}>
            <span style={{ height: 24, fontSize: 18, fontWeight: 600, color: 'var(--fg-2)' }}>Voice of the customer</span>
            <div style={{ width: 696, height: 331, alignSelf: 'center' }}><DiagramVoc still={reduced} /></div>
          </div>
          <div style={card}>
            <div role="group" aria-label="Lower diagram" style={{ height: 24, display: 'flex', alignItems: 'center', gap: 18 }}>
              {([['sipoc', 'SIPOC'], ['fault', 'Fault tree']] as const).map(([k, label]) => (
                <button key={k} aria-pressed={lower === k} onClick={() => { onTouch(); setLower(k); }} style={{ padding: '0 0 2px', border: 0, borderBottom: `2px solid ${lower === k ? 'var(--accent)' : 'transparent'}`, background: 'none', cursor: 'pointer', font: '600 18px var(--font-body)', color: lower === k ? 'var(--fg)' : 'var(--fg-3)' }}>{label}</button>
              ))}
            </div>
            <div style={{ width: 696, height: 331, alignSelf: 'center' }}>{lower === 'sipoc' ? <DiagramSipoc key="s" still={reduced} /> : <DiagramFaultTree key="f" still={reduced} rail={lvl('rail')} band={lvl('band')} />}</div>
          </div>
        </div>
      </div>
    </div>
  );
}
