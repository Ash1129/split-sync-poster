import { AnimatePresence, MotionConfig, motion, useReducedMotion } from 'framer-motion';
import { useCallback, useEffect, useRef, useState } from 'react';
import PrintSheet from './PrintSheet';
import { type Results, type SceneProps, loadResults } from './data';
import { references } from './references';
import Doe from './scenes/Doe';
import Hero from './scenes/Hero';
import Lineup from './scenes/Lineup';
import Method from './scenes/Method';
import ResultsScene from './scenes/Results';
import SoWhat from './scenes/SoWhat';

const SCENES: { name: string; section: string; C: (p: SceneProps) => JSX.Element; dur: number }[] = [
  { name: 'Split Sync', section: 'Title', C: Hero, dur: 9000 },
  { name: 'Question', section: 'Question', C: Lineup, dur: 13000 },
  { name: 'Data and method', section: 'Data and method', C: Method, dur: 13000 },
  { name: 'Results', section: 'Results', C: ResultsScene, dur: 21000 },
  { name: 'Discussion', section: 'Discussion', C: SoWhat, dur: 15000 },
  { name: 'Design experiment', section: 'Design experiment', C: Doe, dur: 17000 },
];
const IDLE_MS = 30000;
const N = SCENES.length;

const round = { width: 48, height: 48, borderRadius: '50%', border: '1px solid var(--line)', background: 'var(--bg-2)', color: 'var(--fg)', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', padding: 0, flex: 'none' } as const;

export default function App() {
  const [data, setData] = useState<Results | null>(null);
  const [err, setErr] = useState('');
  const [scene, setScene] = useState(0);
  const [auto, setAuto] = useState(false);
  const [info, setInfo] = useState(false);
  const [scale, setScale] = useState(1);
  const reduced = !!useReducedMotion();
  const [light, setLight] = useState(() => { try { return localStorage.getItem('ss-theme-v2') !== 'dark'; } catch { return true; } });
  const toggleTheme = useCallback(() => setLight((v) => { try { localStorage.setItem('ss-theme-v2', v ? 'dark' : 'light'); } catch { /* storage unavailable */ } return !v; }), []);
  const s = useRef({ elapsed: 0, last: Date.now(), scene: 0, auto: false, info: false });
  s.current.scene = scene; s.current.auto = auto; s.current.info = info;
  const infoBtn = useRef<HTMLButtonElement>(null);
  const closeBtn = useRef<HTMLButtonElement>(null);
  const swipe = useRef<{ x: number; y: number } | null>(null);

  useEffect(() => { loadResults().then(setData).catch((e) => setErr(String(e.message ?? e))); }, []);

  useEffect(() => {
    const fit = () => setScale(Math.min(window.innerWidth / 1920, window.innerHeight / 1080));
    fit();
    window.addEventListener('resize', fit);
    return () => window.removeEventListener('resize', fit);
  }, []);

  // Idle auto-play: after 30 s without input the loop starts from the scene on screen.
  useEffect(() => {
    const t = setInterval(() => {
      const c = s.current;
      if (c.info) { c.last = Date.now(); return; }
      if (c.auto) {
        c.elapsed += 250;
        if (c.elapsed >= SCENES[c.scene].dur) { c.elapsed = 0; setScene((x) => (x + 1) % N); }
      } else if (Date.now() - c.last > IDLE_MS) { c.elapsed = 0; setAuto(true); }
    }, 250);
    return () => clearInterval(t);
  }, []);

  const touch = useCallback(() => { s.current.last = Date.now(); if (s.current.auto) setAuto(false); }, []);
  const go = useCallback((i: number) => { s.current.elapsed = 0; s.current.last = Date.now(); setAuto(false); setScene(((i % N) + N) % N); }, []);
  const toggle = () => { if (auto) touch(); else { s.current.elapsed = 0; setAuto(true); } };
  const openInfo = () => { touch(); setInfo(true); };
  const closeInfo = useCallback(() => { setInfo(false); s.current.last = Date.now(); infoBtn.current?.focus(); }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (s.current.info) { if (e.key === 'Escape') closeInfo(); return; }
      const el = e.target as HTMLElement | null;
      const inRange = el instanceof HTMLInputElement;
      if ((e.key === 'ArrowRight' && !inRange) || e.key === 'PageDown') { e.preventDefault(); go(s.current.scene + 1); }
      else if ((e.key === 'ArrowLeft' && !inRange) || e.key === 'PageUp') { e.preventDefault(); go(s.current.scene - 1); }
      else if (e.key === 't' || e.key === 'T') toggleTheme();
      else if (e.key === 'Home') go(0);
      else if (e.key === 'End') go(N - 1);
      else touch();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [go, touch, closeInfo, toggleTheme]);

  useEffect(() => { if (info) closeBtn.current?.focus(); }, [info]);

  if (err) return <p style={{ padding: 40, fontSize: 24 }}>{err}</p>;
  if (!data) return null;
  const Scene = SCENES[scene].C;

  return (
    <MotionConfig reducedMotion="user">
      <div className={'viewport' + (light ? ' paper' : '')}>
        <div className="stage" style={{ transform: `translate(-50%, -50%) scale(${scale})` }}
          onPointerDown={(e) => { touch(); swipe.current = (e.target as HTMLElement).closest('input, button, .modal') ? null : { x: e.clientX, y: e.clientY }; }}
          onPointerUp={(e) => {
            const a = swipe.current; swipe.current = null;
            if (!a) return;
            const dx = e.clientX - a.x, dy = e.clientY - a.y;
            if (Math.abs(dx) > 70 && Math.abs(dx) > Math.abs(dy) * 1.5) go(scene + (dx < 0 ? 1 : -1));
          }}
          onWheel={touch}>
          <h1 className="sr-only">Split Sync poster. Section: {SCENES[scene].section}</h1>
          <AnimatePresence mode="wait" initial={false}>
            <motion.main key={scene} aria-label={SCENES[scene].section} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.35, ease: [0.2, 0.7, 0.2, 1] }} style={{ position: 'absolute', inset: 0 }}>
              <Scene data={data} auto={auto} reduced={reduced} light={light} onTouch={touch} />
            </motion.main>
          </AnimatePresence>

          <nav aria-label="Scene navigation" style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: 76, boxSizing: 'border-box', padding: '0 64px 12px', display: 'flex', alignItems: 'center', gap: 20 }}>
            <button className="ss-btn" onClick={toggle} aria-label={auto ? 'Pause auto-play' : 'Start auto-play'} style={round}>
              {auto
                ? <svg aria-hidden width="20" height="20" viewBox="0 0 20 20" fill="currentColor"><rect x="4" y="3" width="4" height="14" rx="1" /><rect x="12" y="3" width="4" height="14" rx="1" /></svg>
                : <svg aria-hidden width="20" height="20" viewBox="0 0 20 20" fill="currentColor"><path d="M6 3 L17 10 L6 17 Z" /></svg>}
            </button>
            <div style={{ width: 130, display: 'flex', alignItems: 'center', gap: 10, fontSize: 16, color: 'var(--fg-2)' }}>
              {auto && <span className="ss-pulse" style={{ width: 10, height: 10, borderRadius: '50%', background: 'var(--accent)' }} />}
              <span>{auto ? 'Auto-play' : 'Paused'}</span>
            </div>
            <div style={{ flex: 1, display: 'flex', justifyContent: 'center', gap: 12 }}>
              {SCENES.map((sc, i) => (
                <button key={sc.name} className="ss-seg" onClick={() => go(i)} aria-label={`Scene ${i + 1}, ${sc.name}`} aria-current={i === scene ? 'step' : undefined}
                  style={{ width: 174, height: 48, padding: 0, border: 0, background: 'none', cursor: 'pointer', display: 'flex', flexDirection: 'column', justifyContent: 'flex-end', gap: 10, textAlign: 'left', font: '500 16px var(--font-body)' }}>
                  <span style={{ color: i === scene ? 'var(--fg)' : 'var(--fg-3)', transition: 'color var(--t-fast)' }}>{sc.name}</span>
                  <span style={{ display: 'block', height: 6, borderRadius: 3, background: 'var(--line)', overflow: 'hidden' }}>
                    {i < scene && <span style={{ display: 'block', height: '100%', background: 'var(--fg-3)' }} />}
                    {i === scene && auto && <span key={`run-${scene}`} className="ss-fill" style={{ display: 'block', height: '100%', background: 'var(--accent)', animationDuration: `${sc.dur}ms` }} />}
                    {i === scene && !auto && <span style={{ display: 'block', height: '100%', background: 'var(--accent)' }} />}
                  </span>
                </button>
              ))}
            </div>
            <span style={{ width: 80, textAlign: 'right', font: '500 18px var(--font-display)', color: 'var(--fg-2)' }}>0{scene + 1} / 0{N}</span>
            <button className="ss-btn" onClick={() => { touch(); toggleTheme(); }} aria-label={light ? 'Switch to dark theme' : 'Switch to light theme'} aria-pressed={light} style={round}>
              {light
                ? <svg aria-hidden width="20" height="20" viewBox="0 0 20 20" fill="currentColor"><path d="M16.5 12.2A7 7 0 0 1 7.8 3.5a7 7 0 1 0 8.7 8.7Z" /></svg>
                : <svg aria-hidden width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><circle cx="10" cy="10" r="3.6" fill="currentColor" /><path d="M10 1.8v2M10 16.2v2M1.8 10h2M16.2 10h2M4.2 4.2l1.4 1.4M14.4 14.4l1.4 1.4M4.2 15.8l1.4-1.4M14.4 5.6l1.4-1.4" /></svg>}
            </button>
            <button ref={infoBtn} className="ss-btn" onClick={openInfo} aria-label="References and sources" aria-haspopup="dialog" style={{ ...round, font: '700 20px var(--font-display)' }}>i</button>
            <button className="ss-btn" onClick={() => go(scene - 1)} aria-label="Previous scene" style={round}><svg aria-hidden width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M12 4 L6 10 L12 16" /></svg></button>
            <button className="ss-btn" onClick={() => go(scene + 1)} aria-label="Next scene" style={round}><svg aria-hidden width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M8 4 L14 10 L8 16" /></svg></button>
          </nav>

          {info && (
            <div className="modal-back" onClick={(e) => { if (e.target === e.currentTarget) closeInfo(); }}>
              <div className="modal" role="dialog" aria-modal="true" aria-labelledby="ref-title">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                  <h2 id="ref-title">References and sources</h2>
                  <button ref={closeBtn} className="ss-btn" onClick={closeInfo} aria-label="Close" style={round}
                    onKeyDown={(e) => { if (e.key === 'Tab') e.preventDefault(); }}>
                    <svg aria-hidden width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"><path d="M5 5 L15 15 M15 5 L5 15" /></svg>
                  </button>
                </div>
                <ol>{references(data).map((r) => <li key={r}>{r}</li>)}</ol>
                <h3>How the numbers were made</h3>
                <p>Two-way ANOVA per outcome in statsmodels: splint as treatment (reference: Split Sync), tester as block, {data.n_observations} fittings. Bonferroni adjustment over {data.n_comparisons} comparisons.</p>
                <p>Cost model: everyone gets a printed splint. Anyone failing the fit screen (comfort at least {data.cost.screen.comfort_min}, DIP change at most {data.cost.screen.dip_max_deg} degrees, slippage at most {data.cost.screen.slip_max_mm} mm) also gets a purchased one. Figure 2 draws the pass rate {data.cost.monte_carlo.draws.toLocaleString('en-US')} times from {data.cost.monte_carlo.pass_rate_distribution}.</p>
                <p>Use the browser print command for the one-page PDF.</p>
              </div>
            </div>
          )}
        </div>
      </div>
      <PrintSheet data={data} />
    </MotionConfig>
  );
}
