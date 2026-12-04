import { type Results, usd } from './data';

// Sources shown behind the info button. Lines with numbers are built from results.json.
// Add the citations from the paper to this list.
export const references = (d: Results): string[] => {
  const c = d.cost.inputs;
  const t = d.testers;
  return [
    `Team measurements: ${d.source.workbook}, ${d.source.sheet} tab, testers ${t[0]} to ${t[t.length - 1]} (${d.n_observations} fittings).`,
    'Clopper CJ, Pearson ES. The use of confidence or fiducial limits illustrated in the case of the binomial. Biometrika. 1934;26(4):404-413.',
    'Dunn OJ. Multiple comparisons among means. Journal of the American Statistical Association. 1961;56(293):52-64.',
    'Seabold S, Perktold J. statsmodels: econometric and statistical modeling with Python. Proceedings of the 9th Python in Science Conference. 2010.',
    'Kibirige H, et al. plotnine: a grammar of graphics for Python (software).',
    ...(d.price_source ? [`Lineup prices: ${d.price_source.store} listings checked ${d.price_source.checked}, ${d.price_basis === 'pack' ? 'priced per patient as one retail pack' : 'pack price divided by splints per pack'} (${d.splints.filter((s) => s.product).map((s) => `${s.product}, ${usd(s.pack_price_usd ?? 0, 2)} for ${s.pack_count}`).join('; ')}).`] : []),
    d.cost.comparator
      ? `Cost model store price: ${d.cost.comparator.label}, ${d.cost.comparator.basis === 'pack' ? `${usd(d.cost.bought_unit_usd, 2)} per patient for one retail pack of ${d.cost.comparator.pack_count}; a clinic using every splint in the pack would pay ${usd(d.cost.comparator.pack_price_usd / d.cost.comparator.pack_count, 2)} each` : `${usd(d.cost.comparator.pack_price_usd, 2)} for ${d.cost.comparator.pack_count}, or ${usd(d.cost.bought_unit_usd, 2)} each`}.${d.cost.paper_scenario ? ` With the paper's inputs (${d.cost.paper_scenario.labor_min} min labor, ${usd(d.cost.paper_scenario.printed_unit_usd, 2)} a print, ${d.cost.paper_scenario.store} at ${usd(d.cost.paper_scenario.bought_unit_usd, 2)}) the same model gives ${usd(d.cost.paper_scenario.saving_usd, 2)} saved per 100.` : ''}`
      : `Cost model store price: ${usd(d.cost.bought_unit_usd, 2)} each (${c.commercial_pack_count}-pack at ${usd(c.commercial_pack_usd, 2)}).`,
  ];
};
