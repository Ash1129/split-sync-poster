// Everything on screen is driven by public/results.json, written by analysis/run_analysis.py.
export type OutcomeKey = 'dip' | 'slip' | 'comfort' | 'mass';

export interface SplintInfo { id: number; short: string; label: string; name: string; price_usd: number | null; ours: boolean; product?: string; unit_price_usd?: number; pack_price_usd?: number; pack_count?: number; pack_note?: string }
export interface MeanRow { splint: number; mean: number; se: number; ci_low: number; ci_high: number; sd: number; n: number; values: number[] }
export interface Contrast { splint: number; estimate: number; se: number; ci_low: number; ci_high: number; t: number; p: number; p_bonferroni: number }
export interface Outcome {
  label: string; unit: string;
  anova: { splint: { F: number; df_num: number; p: number }; tester: { F: number; df_num: number; p: number }; df_resid: number; mse: number };
  contrasts_vs_ours: Contrast[]; means: MeanRow[];
}
export interface Observation { splint: number; tester: number; dip: number; slip: number; comfort: number; mass: number }
export interface Cost {
  inputs: { filament_usd: number; labor_min: number; wage_usd_per_hr: number; overhead_usd: number; commercial_pack_usd: number; commercial_pack_count: number; attended_print_min: number };
  screen: { comfort_min: number; dip_max_deg: number; slip_max_mm: number };
  comparator: { basis: 'pack' | 'unit'; splint: number; label: string; product: string; pack_price_usd: number; pack_count: number; pack_note?: string | null } | null;
  breakeven_store_price_usd: number | null;
  paper_scenario?: { store: string; labor_min: number; printed_unit_usd: number; bought_unit_usd: number; saving_usd: number };
  printed_unit_usd: number; bought_unit_usd: number; attended_print_unit_usd: number;
  pass: { k: number; n: number; rate: number; cp_low: number; cp_high: number };
  per100: { buy_usd: number; print_expected_usd: number; saving_usd: number; saving_pct: number; saving_at_cp_low_usd: number; saving_at_cp_high_usd: number };
  monte_carlo: { draws: number; mean_usd: number; median_usd: number; ci_low_usd: number; ci_high_usd: number; prob_saving_positive: number; pass_rate_distribution: string };
}
export type DoeOutcome = 'dip' | 'slip' | 'comfort' | 'mass';
export interface DoeEffect { factor: string; effect: number; ci_low: number; ci_high: number; p: number; p_bonferroni: number }
export interface DoeLevel { failed: number; n: number; rate: number; cp_low: number; cp_high: number }
export interface DoeSetting {
  setting: string; n: number; failed: number; mass_g: number | null; dip: number | null; slip: number | null; comfort: number | null;
  runs: { tester: number; failed: boolean; dip: number | null; slip: number | null; comfort: number | null }[];
  [factor: string]: unknown;
}
export interface Doe {
  source: { workbook: string; sheet: string }; price_source?: { store: string; checked: string } | null; price_basis?: 'pack' | 'unit'; design: string;
  n_runs: number; n_failed: number; n_completed: number; n_testers: number;
  remarks?: string[]; failed_by_tester?: { tester: number; failed: number; n: number }[];
  factors: { key: string; label: string; unit: string; low: number; high: number; center: number }[];
  effects: Record<DoeOutcome, { label: string; unit: string; better: 'lower' | 'higher'; n: number; factors: DoeEffect[] }>;
  failure: { factor: string; low: DoeLevel; high: DoeLevel; fisher_p: number; rate_diff: number }[];
  settings: DoeSetting[];
}
export interface Mark { x: number; y: number }
export interface Results {
  n_observations: number; testers: number[]; reference_splint: number; n_comparisons: number;
  source: { workbook: string; sheet: string }; price_source?: { store: string; checked: string } | null; price_basis?: 'pack' | 'unit';
  splints: SplintInfo[]; observations: Observation[];
  outcomes: Record<OutcomeKey, Outcome>; cost: Cost; doe?: Doe;
  figures: {
    fig1: { dark: string; light: string; aspect: number; marks: Record<'dip' | 'slip', Record<string, Mark>> };
    fig2: { dark: string; light: string; aspect: number };
  };
}

export const asset = (name: string) => import.meta.env.BASE_URL + name;

export async function loadResults(): Promise<Results> {
  const r = await fetch(asset('results.json'));
  if (!r.ok) throw new Error('results.json not found. Run "npm run analyze" first.');
  return r.json();
}

export const meanOf = (d: Results, o: OutcomeKey, splint: number) => d.outcomes[o].means.find((m) => m.splint === splint)!;
// Avoid "-0.0" when a mean is zero to floating point precision.
export const fix = (v: number, nd = 1) => { const s = v.toFixed(nd); return Number(s) === 0 ? (0).toFixed(nd) : s; };
export const usd = (v: number, nd = 0) => (v < 0 ? '-$' : '$') + Math.abs(v).toLocaleString('en-US', { minimumFractionDigits: nd, maximumFractionDigits: nd });
export const usdSigned = (v: number) => (v < 0 ? '-$' : '+$') + Math.round(Math.abs(Number(v.toFixed(2)))).toLocaleString('en-US');

const WORDS = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'];
export const word = (n: number) => WORDS[n] ?? String(n);
export const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

export interface SceneProps { data: Results; auto: boolean; reduced: boolean; light: boolean; onTouch: () => void }

export const TEAM = [
  { name: 'Abdullah Alnamlah', netid: 'ASA293' },
  { name: 'Ashwin Prajeeth', netid: 'AP2538' },
  { name: 'Daoming Zhang', netid: 'DZ395' },
  { name: 'Spencer Witt', netid: 'SMW374' },
];
