# /// script
# requires-python = ">=3.10"
# dependencies = ["openpyxl", "pandas", "numpy", "scipy", "statsmodels", "plotnine"]
# ///
"""Split Sync analysis. Reads the raw workbook, writes JSON and SVG to ./public.

Run from the project root:  uv run analysis/run_analysis.py
Nothing here invents or simulates measurements. The only random draws are the
Monte Carlo draws over the pass rate in the cost model.
"""
from __future__ import annotations

import json
import sys
from pathlib import Path

import numpy as np
import openpyxl
import pandas as pd
import statsmodels.formula.api as smf
from scipy import stats
from statsmodels.stats.anova import anova_lm

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "public"
CFG = json.loads((Path(__file__).parent / "inputs.json").read_text())
REF = CFG["reference_splint"]
SPLINTS = [1, 2, 3, 4, 5, 6]
OUTCOMES = {
    "dip": {"label": "DIP angle change", "unit": "deg"},
    "slip": {"label": "Slippage", "unit": "mm"},
    "comfort": {"label": "Comfort", "unit": "1 to 5"},
    "mass": {"label": "Mass", "unit": "g"},
}


def load() -> pd.DataFrame:
    """Read raw columns only. DIP change and slippage are recomputed here."""
    ws = openpyxl.load_workbook(ROOT / CFG["workbook"], data_only=False)[CFG["sheet"]]
    header_row = next(r for r in range(1, 20) if ws.cell(r, 1).value == "Splint #")
    cols = {str(ws.cell(header_row, c).value).strip(): c for c in range(1, ws.max_column + 1)}
    need = {
        "splint": "Splint #", "tester": "Tester ID", "rest": "Rest DIP (°)", "loaded": "Loaded DIP (°)",
        "start": "Start mark (mm)", "end": "End mark (mm)", "comfort": "Comfort (1–5)", "mass": "Mass (g)",
    }
    rows = []
    for r in range(header_row + 1, header_row + 1 + 24):
        rec = {k: ws.cell(r, cols[v]).value for k, v in need.items()}
        rec["sheet_row"] = r
        rows.append(rec)
    df = pd.DataFrame(rows)
    df = df[df["tester"].isin(CFG["testers_used"])].copy()
    raw = ["rest", "loaded", "start", "end", "comfort", "mass"]
    if df[raw].isna().any().any():
        sys.exit("Missing raw values for testers 1 to 3:\n" + str(df[df[raw].isna().any(axis=1)]))
    df["splint"] = df["splint"].astype(int)
    df["tester"] = df["tester"].astype(int)
    df["dip"] = df["loaded"] - df["rest"]
    df["slip"] = df["end"] - df["start"]
    assert len(df) == 18, len(df)
    return df.reset_index(drop=True)


def fit_outcome(df: pd.DataFrame, y: str) -> dict:
    formula = f"{y} ~ C(splint, Treatment(reference={REF})) + C(tester)"
    m = smf.ols(formula, data=df).fit()
    aov = anova_lm(m, typ=2)
    s_row = aov.index[0]
    t_row = aov.index[1]
    ci = m.conf_int(alpha=0.05)
    coefs = []
    for s in SPLINTS:
        if s == REF:
            continue
        name = f"C(splint, Treatment(reference={REF}))[T.{s}]"
        p = float(m.pvalues[name])
        coefs.append({
            "splint": s, "estimate": float(m.params[name]), "se": float(m.bse[name]),
            "ci_low": float(ci.loc[name, 0]), "ci_high": float(ci.loc[name, 1]),
            "t": float(m.tvalues[name]), "p": p, "p_bonferroni": float(min(1.0, p * (len(SPLINTS) - 1))),
        })
    # Adjusted (least-squares) mean per splint, averaged over the tester block.
    names = list(m.params.index)
    testers = sorted(df["tester"].unique())
    lsm = []
    for s in SPLINTS:
        L = np.zeros(len(names))
        L[names.index("Intercept")] = 1.0
        if s != REF:
            L[names.index(f"C(splint, Treatment(reference={REF}))[T.{s}]")] = 1.0
        for t in testers[1:]:
            L[names.index(f"C(tester)[T.{t}]")] = 1.0 / len(testers)
        tt = m.t_test(L)
        lo, hi = np.ravel(tt.conf_int(alpha=0.05))
        vals = df.loc[df["splint"] == s, y]
        lsm.append({
            "splint": s, "mean": float(np.ravel(tt.effect)[0]), "se": float(np.ravel(tt.sd)[0]),
            "ci_low": float(lo), "ci_high": float(hi),
            "sd": float(vals.std(ddof=1)), "n": int(vals.count()),
            "values": [float(v) for v in vals],
        })
    return {
        **OUTCOMES[y],
        "anova": {
            "splint": {"F": _f(aov.loc[s_row, "F"]), "df_num": int(aov.loc[s_row, "df"]), "p": _f(aov.loc[s_row, "PR(>F)"])},
            "tester": {"F": _f(aov.loc[t_row, "F"]), "df_num": int(aov.loc[t_row, "df"]), "p": _f(aov.loc[t_row, "PR(>F)"])},
            "df_resid": int(m.df_resid), "mse": float(m.mse_resid),
        },
        "contrasts_vs_ours": coefs,
        "means": lsm,
    }


def _f(x):
    x = float(x)
    return None if np.isnan(x) else x


def cost_model(df: pd.DataFrame, paper: bool = False) -> dict:
    """paper=True prices the store splint as in the paper (Oval-8 five-pack) for validation.
    Otherwise the store price is the comparator splint's Amazon unit price."""
    c = CFG["cost"]
    sc = CFG["screen"]
    labor_min = c.get("paper_labor_min", c["labor_min"]) if paper else c["labor_min"]
    labor = labor_min / 60 * c["wage_usd_per_hr"]
    printed = c["filament_usd"] + labor + c["overhead_usd"]
    bought = c["commercial_pack_usd"] / c["commercial_pack_count"]
    comparator = None
    comp_id = c.get("comparator_splint")
    if not paper and comp_id and CFG["splints"][str(comp_id)].get("pack_price_usd"):
        s = CFG["splints"][str(comp_id)]
        # "pack": a patient buys one retail pack. "unit": pack price divided by splints in the pack.
        basis = c.get("price_basis", "unit")
        bought = s["pack_price_usd"] if basis == "pack" else s["pack_price_usd"] / s["pack_count"]
        comparator = {"basis": basis, "splint": comp_id, "label": s["label"], "product": s["product"], "pack_price_usd": s["pack_price_usd"], "pack_count": s["pack_count"], "pack_note": s.get("pack_note")}
    attended = c["filament_usd"] + c["attended_print_min"] / 60 * c["wage_usd_per_hr"] + c["overhead_usd"]

    ours = df[df["splint"] == REF]
    passed = (ours["comfort"] >= sc["comfort_min"]) & (ours["dip"] <= sc["dip_max_deg"]) & (ours["slip"] <= sc["slip_max_mm"])
    k, n = int(passed.sum()), int(len(ours))
    p_hat = k / n
    cp_lo = float(stats.beta.ppf(0.025, k, n - k + 1)) if k > 0 else 0.0
    cp_hi = float(stats.beta.ppf(0.975, k + 1, n - k)) if k < n else 1.0

    def saving(p):
        return 100 * (bought - (printed + (1 - p) * bought))

    buy100 = 100 * bought
    exp100 = 100 * (printed + (1 - p_hat) * bought)

    mc = CFG["monte_carlo"]
    rng = np.random.default_rng(mc["seed"])
    a0 = 0.5 if mc["prior"] == "jeffreys" else 1.0
    p_draws = rng.beta(k + a0, n - k + a0, size=mc["draws"])
    s_draws = saving(p_draws)
    lo, hi = np.percentile(s_draws, [2.5, 97.5])
    span = float(s_draws.max() - s_draws.min())
    step = next((b for b in (1, 2, 5, 10, 25, 50, 100) if span / b <= 30), 100)
    edges = np.arange(np.floor(s_draws.min() / step) * step, np.ceil(s_draws.max() / step) * step + step, float(step))
    counts, _ = np.histogram(s_draws, bins=edges)
    return {
        "inputs": c,
        "screen": {**sc, "per_tester": [
            {"tester": int(t), "comfort": float(cf), "dip": float(d), "slip": float(sl), "pass": bool(ps)}
            for t, cf, d, sl, ps in zip(ours["tester"], ours["comfort"], ours["dip"], ours["slip"], passed)
        ]},
        "comparator": comparator,
        "breakeven_store_price_usd": printed / p_hat if p_hat > 0 else None,
        "printed_unit_usd": printed, "labor_usd": labor, "bought_unit_usd": bought,
        "attended_print_unit_usd": attended,
        "pass": {"k": k, "n": n, "rate": p_hat, "cp_low": cp_lo, "cp_high": cp_hi},
        "per100": {
            "buy_usd": buy100, "print_expected_usd": exp100, "saving_usd": buy100 - exp100,
            "saving_pct": (buy100 - exp100) / buy100 * 100,
            "saving_at_cp_low_usd": float(saving(cp_lo)), "saving_at_cp_high_usd": float(saving(cp_hi)),
        },
        "monte_carlo": {
            "draws": mc["draws"], "seed": mc["seed"],
            "pass_rate_distribution": f"Beta({k + a0}, {n - k + a0}) ({mc['prior']} prior on {k} of {n})",
            "mean_usd": float(s_draws.mean()), "median_usd": float(np.median(s_draws)),
            "ci_low_usd": float(lo), "ci_high_usd": float(hi),
            "prob_saving_positive": float((s_draws > 0).mean()),
            "hist": {"step": step, "edges": [float(e) for e in edges], "counts": [int(x) for x in counts]},
        },
        "_draws": s_draws,
    }


def main() -> None:
    OUT.mkdir(exist_ok=True)
    df = load()
    res = {
        "generated_from": CFG["workbook"],
        "n_observations": len(df),
        "testers": CFG["testers_used"],
        "n_comparisons": len(SPLINTS) - 1,
        "source": {"workbook": CFG["workbook"], "sheet": CFG["sheet"]},
        "reference_splint": REF,
        "splints": [{"id": s, **CFG["splints"][str(s)], "ours": s == REF} for s in SPLINTS],
        "observations": df[["splint", "tester", "rest", "loaded", "dip", "start", "end", "slip", "comfort", "mass"]]
            .astype(float).astype({"splint": int, "tester": int}).to_dict("records"),
        "outcomes": {y: fit_outcome(df, y) for y in OUTCOMES},
    }
    cost = cost_model(df)
    draws = cost.pop("_draws")
    paper = cost_model(df, paper=True)
    cost["paper_scenario"] = {"store": "Oval-8 five-pack", "labor_min": CFG["cost"].get("paper_labor_min", CFG["cost"]["labor_min"]), "printed_unit_usd": paper["printed_unit_usd"], "bought_unit_usd": paper["bought_unit_usd"], **paper["per100"]}
    res["cost"] = cost
    res["price_source"] = CFG.get("price_source")
    res["price_basis"] = CFG["cost"].get("price_basis", "unit")
    for s in res["splints"]:
        if s["ours"]:
            s["price_usd"] = round(cost["printed_unit_usd"], 2)
        elif s.get("pack_price_usd") and s.get("pack_count"):
            s["unit_price_usd"] = round(s["pack_price_usd"] / s["pack_count"], 2)
            s["price_usd"] = s["pack_price_usd"] if res["price_basis"] == "pack" else s["unit_price_usd"]

    doe_path = ROOT / CFG.get("doe_workbook", "")
    if CFG.get("doe_workbook") and doe_path.exists():
        from doe import analyse as analyse_doe  # noqa: E402
        res["doe"] = analyse_doe(doe_path, CFG.get("doe_sheet", "DOE"))

    from figures import make_figures  # noqa: E402
    res["figures"] = make_figures(res, draws, OUT)

    (OUT / "results.json").write_text(json.dumps(res, indent=1))
    print(f"wrote {OUT/'results.json'}")


if __name__ == "__main__":
    sys.path.insert(0, str(Path(__file__).parent))
    main()
