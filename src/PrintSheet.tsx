import { DiagramSipoc, DiagramVoc } from './components/Diagrams';
import { Splint } from './components/Splint';
import { doeFindings, doeRemark } from './scenes/Doe';
import { type Results, TEAM, asset, fix, meanOf, usd, usdSigned, word } from './data';

/** One landscape page (17 x 11 in) for the Canvas PDF. Hidden on screen, shown by the print stylesheet. */
export default function PrintSheet({ data }: { data: Results }) {
  const ref = data.reference_splint;
  const c = data.cost;
  const A = data.outcomes.dip.anova;
  const m = (o: 'dip' | 'slip' | 'comfort' | 'mass') => meanOf(data, o, ref);
  const sec = { boxSizing: 'border-box', padding: '12px 14px', border: '1px solid var(--line)', borderRadius: 8, display: 'flex', flexDirection: 'column', gap: 8 } as const;
  const h2 = { margin: 0, fontSize: 13, letterSpacing: '.08em', textTransform: 'uppercase' } as const;
  const n = { color: 'var(--accent)' };
  const tile = { boxSizing: 'border-box', padding: '8px 12px', border: '1px solid var(--line)', borderRadius: 8, display: 'flex', flexDirection: 'column', justifyContent: 'center' } as const;
  const big = { fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: 34, lineHeight: 1.05, color: 'var(--accent)' } as const;
  const tiles = [
    [fix(m('dip').mean) + '°', 'of motion allowed', `95% CI ${fix(m('dip').ci_low)} to ${fix(m('dip').ci_high)}`],
    [fix(m('slip').mean) + ' mm', 'slippage', `95% CI ${fix(m('slip').ci_low)} to ${fix(m('slip').ci_high)}`],
    [fix(m('comfort').mean) + ' / 5', 'comfort', `95% CI ${fix(m('comfort').ci_low)} to ${fix(m('comfort').ci_high)}`],
    [fix(m('mass').mean) + ' g', 'mass', `SD ${fix(m('mass').sd)}`],
    [usd(c.per100.saving_usd), c.per100.saving_usd < 0 ? 'savings per 100: a loss' : 'saved per 100 patients', `95% CI ${usdSigned(c.per100.saving_at_cp_low_usd)} to ${usdSigned(c.per100.saving_at_cp_high_usd)}`],
    [`${c.pass.k} of ${c.pass.n}`, 'passed the fit screen', `95% CI ${(c.pass.cp_low * 100).toFixed(1)}% to ${(c.pass.cp_high * 100).toFixed(1)}%`],
  ];
  const f1 = data.figures.fig1, f2 = data.figures.fig2;
  const barMax = Math.max(c.per100.buy_usd, c.per100.print_expected_usd);
  const fi = { fill: 'none', stroke: 'var(--fg)', strokeWidth: 5, strokeLinecap: 'round', strokeLinejoin: 'round' } as const;

  return (
    <div className="print-sheet paper" aria-hidden style={{ width: 1632, height: 1056, boxSizing: 'border-box', padding: 48, background: 'var(--bg)', color: 'var(--fg)', fontFamily: 'var(--font-body)', flexDirection: 'column', gap: 16 }}>
      <header style={{ height: 92, boxSizing: 'border-box', paddingBottom: 12, borderBottom: '2px solid var(--fg)', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end' }}>
        <div style={{ display: 'flex', alignItems: 'baseline', gap: 28 }}>
          <h1 style={{ margin: 0, fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: 60, lineHeight: 1, letterSpacing: '-.03em' }}>Split Sync</h1>
          <p style={{ margin: 0, fontSize: 22, fontWeight: 500 }}>A <b style={n}>{usd(c.printed_unit_usd, 2)}</b> printed splint held the finger as still as the best store-bought one.</p>
        </div>
        <p style={{ margin: 0, flex: 'none', fontSize: 12.5, lineHeight: 1.35, textAlign: 'right', color: 'var(--fg-2)' }}>{TEAM.slice(0, 2).map((m) => `${m.name} (${m.netid})`).join(', ')},<br />{TEAM.slice(2).map((m) => `${m.name} (${m.netid})`).join(', ')}<br />Cornell</p>
      </header>

      <div style={{ height: 852, display: 'flex', gap: 18 }}>
        <div style={{ width: 1298, display: 'flex', flexDirection: 'column', gap: 18 }}>
          <div style={{ height: 196, display: 'flex', gap: 18 }}>
            <section style={{ ...sec, width: 250 }}>
              <h2 style={h2}><span style={n}>1</span> The splint</h2>
              <div style={{ flex: 1, display: 'flex', alignItems: 'center', gap: 14 }}>
                <Splint kind={6} size={88} decorative />
                <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                  <span style={{ ...big, fontSize: 44 }}>{usd(c.printed_unit_usd, 2)}</span>
                  <span style={{ fontSize: 13 }}>to print one</span>
                  <span style={{ fontSize: 13, color: 'var(--fg-2)' }}>3D printed, {fix(m('mass').mean)} g</span>
                </div>
              </div>
            </section>
            <section style={{ ...sec, width: 520 }}>
              <h2 style={h2}><span style={n}>2</span> Question: which of {word(data.splints.length)} holds a finger still?</h2>
              <span style={{ fontSize: 11, color: 'var(--fg-2)', marginTop: -4 }}>Mass, then price{data.price_basis === 'pack' ? ' per patient (one retail pack; ours, one print)' : ' per splint'}.</span>
              <div style={{ flex: 1, display: 'flex', alignItems: 'flex-end', gap: 6 }}>
                {data.splints.map((s) => (
                  <div key={s.id} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4, textAlign: 'center' }}>
                    <Splint kind={s.id} size={46} decorative />
                    <span style={{ height: 16, fontSize: 12, lineHeight: '15px', whiteSpace: 'nowrap', color: s.ours ? 'var(--accent)' : 'var(--fg-2)' }}>{s.label}</span>
                    <span style={{ fontSize: 14, fontWeight: 600 }}>{fix(meanOf(data, 'mass', s.id).mean)} g</span>
                    <span style={{ fontSize: 12, color: 'var(--fg-2)' }}>{s.price_usd != null ? usd(s.price_usd, 2) : ''}</span>
                  </div>
                ))}
              </div>
            </section>
            <section style={{ ...sec, flex: 1 }}>
              <h2 style={h2}><span style={n}>3</span> Data and method</h2>
              <div style={{ flex: 1, display: 'flex', alignItems: 'center', gap: 22 }}>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
                  <div style={{ display: 'flex', gap: 4, paddingLeft: 24, fontSize: 12, color: 'var(--fg-2)' }}>{data.testers.map((t) => <span key={t} style={{ width: 40, textAlign: 'center' }}>T{t}</span>)}</div>
                  {data.splints.map((s) => (
                    <div key={s.id} style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                      <span style={{ width: 20, fontSize: 12, color: 'var(--fg-2)' }}>{s.id}</span>
                      {data.testers.map((t) => <span key={t} style={{ width: 40, height: 16, borderRadius: 4, background: s.ours ? 'var(--accent)' : 'var(--gray-lo)' }} />)}
                    </div>
                  ))}
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 5, fontSize: 13, lineHeight: 1.3 }}>
                  <span style={{ color: 'var(--fg-2)' }}>{data.n_observations} fittings, {word(Object.keys(data.outcomes).length)} measures each:</span>
                  <span><b>DIP angle</b> change (deg), <b>slip</b> (mm),</span>
                  <span><b>comfort</b> (1 to 5), <b>mass</b> (g)</span>
                  <span>Two-way ANOVA: splint as treatment (reference: ours), tester as block. Bonferroni, {data.n_comparisons} comparisons.</span>
                </div>
              </div>
            </section>
          </div>

          <div style={{ height: 296, display: 'flex', gap: 18 }}>
            {[['Voice of the customer', <DiagramVoc still />], ['SIPOC: how each splint gets made', <DiagramSipoc still />]].map(([t, d], i) => (
              <div key={i} style={{ width: 640, display: 'flex', flexDirection: 'column', gap: 8 }}>
                <span style={{ fontSize: 13, fontWeight: 600, letterSpacing: '.08em', textTransform: 'uppercase' }}>{t}</span>
                <div style={{ width: 568, height: 270 }}>{d}</div>
              </div>
            ))}
          </div>

          <div style={{ height: 324, display: 'flex', gap: 18 }}>
            <section style={{ width: 310, display: 'flex', flexDirection: 'column', gap: 8 }}>
              <h2 style={h2}><span style={n}>4</span> Results: Split Sync</h2>
              <div style={{ flex: 1, display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 8 }}>
                {tiles.map(([v, l, ci]) => (
                  <div key={l} style={tile}><span style={{ ...big, fontSize: 30 }}>{v}</span><span style={{ fontSize: 12, fontWeight: 600 }}>{l}</span><span style={{ fontSize: 11, color: 'var(--fg-2)' }}>{ci}</span></div>
                ))}
              </div>
              <span style={{ fontSize: 11, color: 'var(--fg-2)' }}>DIP: F({A.splint.df_num},{A.df_resid}) = {A.splint.F.toFixed(1)}</span>
            </section>
            <img src={asset(f1.light)} alt="" style={{ height: 324, width: 324 * f1.aspect }} />
            <img src={asset(f2.light)} alt="" style={{ width: 1298 - 310 - 36 - 324 * f1.aspect, height: (1298 - 310 - 36 - 324 * f1.aspect) / f2.aspect, alignSelf: 'center' }} />
          </div>
        </div>

        <section style={{ ...sec, flex: 1, minWidth: 0, gap: 7, overflow: 'hidden' }}>
          <h2 style={h2}><span style={n}>5</span> Discussion: print or buy?</h2>
          <span style={{ fontSize: 13, color: 'var(--fg-2)' }}>Cost per 100 patients</span>
          <div style={{ height: 112, flex: 'none', display: 'flex', justifyContent: 'space-around', alignItems: 'flex-end', borderBottom: '1px solid var(--fg-3)' }}>
            {[[c.per100.print_expected_usd, 'var(--accent)'], [c.per100.buy_usd, 'var(--gray)']].map(([val, bg]) => (
              <div key={String(bg)} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4 }}><span style={{ fontSize: 14, fontWeight: 600 }}>{usd(val as number, 2)}</span><span style={{ display: 'block', width: 64, height: ((val as number) / barMax) * 86, background: bg as string }} /></div>
            ))}
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-around', fontSize: 13 }}><span>Print first</span><span>Buy for all</span></div>
          <span style={{ ...big, fontSize: 40 }}>{usd(Math.abs(c.per100.saving_usd), 2)}</span>
          <span style={{ fontSize: 13, fontWeight: 600 }}>{c.per100.saving_usd < 0 ? 'extra cost per 100 patients when printing first' : `saved per 100 patients (${c.per100.saving_pct.toFixed(1)}%)`}</span>
          <span style={{ fontSize: 12, color: 'var(--fg-2)' }}>95% CI {usdSigned(c.per100.saving_at_cp_low_usd)} to {usdSigned(c.per100.saving_at_cp_high_usd)}, from the Clopper-Pearson interval on the pass rate.</span>
          <span style={{ fontSize: 12, color: 'var(--fg-2)' }}>Print: {usd(c.printed_unit_usd, 2)} ({usd(c.inputs.filament_usd, 2)} filament, {c.inputs.labor_min} min labor at {usd(c.inputs.wage_usd_per_hr, 2)}/h, {usd(c.inputs.overhead_usd, 2)} assumed overhead). Store: {usd(c.bought_unit_usd, 2)}{c.comparator ? (c.comparator.basis === 'pack' ? ` per patient (${c.comparator.label}, one retail pack of ${c.comparator.pack_count})` : ` (${c.comparator.label}, ${usd(c.comparator.pack_price_usd, 2)} for ${c.comparator.pack_count})`) : ''}.{c.breakeven_store_price_usd != null ? ` Printing first pays off when the store purchase costs more than ${usd(c.breakeven_store_price_usd, 2)}.` : ''}</span>
          <span style={{ fontSize: 12 }}><b>Limitations:</b> healthy testers, short wear, thresholds not clinically validated.</span>
          <div style={{ marginTop: 'auto', paddingTop: 8, borderTop: '1px solid var(--line)', display: 'flex', flexDirection: 'column', gap: 5, fontSize: 12.5, lineHeight: 1.3 }}>
            {data.doe ? <>
              <span style={{ fontWeight: 600 }}>Design experiment: {data.doe.settings.length - 1} designs and a center point, {data.doe.n_testers} testers</span>
              <span style={{ fontSize: 12, color: 'var(--fg-2)' }}>Factors: {data.doe.factors.map((f) => `${f.label.toLowerCase()} (${f.low} or ${f.high} ${f.unit})`).join(', ')}. {data.doe.n_failed} of {data.doe.n_runs} fittings failed.</span>
              {doeFindings(data.doe).map((t) => <span key={t} style={{ fontSize: 12 }}>{t}</span>)}
              <span style={{ fontSize: 11, color: 'var(--fg-3)' }}>Effects are for designs that survived. Different testers than the benchmark.{doeRemark(data.doe)}</span>
            </> : <>
              <span style={{ fontWeight: 600 }}>Next: factorial experiment, four factors</span>
              <span style={{ fontSize: 12, color: 'var(--fg-3)' }}>Planned. No results yet.</span>
            </>}
          </div>
        </section>
      </div>
    </div>
  );
}
