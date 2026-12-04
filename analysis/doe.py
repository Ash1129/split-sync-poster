"""Factorial design experiment (2^4 plus a center point, testers as blocks).

Reads Data/DOE testing results.xlsx as recorded. Runs marked failed have no
measurements; failure is analysed as its own outcome and the measured outcomes
are modelled on completed runs only. Nothing is imputed.
"""
from __future__ import annotations

from pathlib import Path

import numpy as np
import openpyxl
import pandas as pd
import statsmodels.formula.api as smf
from scipy import stats

FACTORS = [
    {"key": "wall", "col": "Shell wall (mm)", "label": "Shell wall", "unit": "mm"},
    {"key": "rail", "col": "Rail width (mm)", "label": "Rail width", "unit": "mm"},
    {"key": "band", "col": "Center band (mm)", "label": "Center band", "unit": "mm"},
    {"key": "length", "col": "Length (mm)", "label": "Length", "unit": "mm"},
]
OUTCOMES = {
    "dip": {"col": "DIP motion (deg)", "label": "DIP motion", "unit": "deg", "better": "lower"},
    "slip": {"col": "Slippage (mm)", "label": "Slippage", "unit": "mm", "better": "lower"},
    "comfort": {"col": "Comfort (1–5)", "label": "Comfort", "unit": "1 to 5", "better": "higher"},
}


def _cp(k: int, n: int) -> tuple[float, float]:
    lo = float(stats.beta.ppf(0.025, k, n - k + 1)) if k > 0 else 0.0
    hi = float(stats.beta.ppf(0.975, k + 1, n - k)) if k < n else 1.0
    return lo, hi


def load(path: Path, sheet: str) -> pd.DataFrame:
    ws = openpyxl.load_workbook(path, data_only=True)[sheet]
    head = [str(c.value).strip() if c.value is not None else f"_extra{i}" for i, c in enumerate(ws[1])]
    rows = []
    for r in ws.iter_rows(min_row=2, values_only=True):
        if r[0] is None:
            continue
        rows.append(dict(zip(head, r)))
    df = pd.DataFrame(rows)
    # Free-text remarks typed in unnamed columns (for example the print material for one tester).
    extra = [c for c in df.columns if c.startswith("_extra")]
    df.attrs["remarks"] = [str(v).strip() for c in extra for v in df[c].dropna()]
    df["tester"] = df["Tester_ID"].astype(int)
    df["setting"] = df["DOE setting"].map(lambda v: "C" if str(v).strip().lower() == "center" else str(int(v)))
    df["failed"] = df["Notes"].fillna("").astype(str).str.strip().str.lower().isin(["failed", "failure"])
    for f in FACTORS:
        df[f["key"]] = df[f["col"]].astype(float)
    for k, o in OUTCOMES.items():
        df[k] = pd.to_numeric(df[o["col"]], errors="coerce")
    df["mass_mg"] = pd.to_numeric(df["Mass (mg)"], errors="coerce")
    measured = df[list(OUTCOMES)].notna().all(axis=1)
    bad = df[~(measured ^ df["failed"])]
    if len(bad):
        raise SystemExit("DOE rows that are neither fully measured nor marked failed:\n" + str(bad))
    return df


def analyse(path: Path, sheet: str = "DOE") -> dict:
    df = load(path, sheet)
    levels = {}
    for f in FACTORS:
        v = sorted(df.loc[df["setting"] != "C", f["key"]].unique())
        levels[f["key"]] = {"low": float(v[0]), "high": float(v[-1]), "center": float(df.loc[df["setting"] == "C", f["key"]].iloc[0])}
        mid, half = (v[0] + v[-1]) / 2, (v[-1] - v[0]) / 2
        df["x_" + f["key"]] = (df[f["key"]] - mid) / half  # coded -1, 0, +1

    ok = df[~df["failed"]]
    corner = df[df["setting"] != "C"]
    keys = [f["key"] for f in FACTORS]
    rhs = " + ".join("x_" + k for k in keys)

    effects = {}
    for y, o in OUTCOMES.items():
        m = smf.ols(f"{y} ~ {rhs} + C(tester)", data=ok).fit()
        ci = m.conf_int()
        effects[y] = {
            "label": o["label"], "unit": o["unit"], "better": o["better"], "n": int(m.nobs), "df_resid": int(m.df_resid),
            "factors": [{
                "factor": k, "effect": float(2 * m.params["x_" + k]),
                "ci_low": float(2 * ci.loc["x_" + k, 0]), "ci_high": float(2 * ci.loc["x_" + k, 1]),
                "p": float(m.pvalues["x_" + k]), "p_bonferroni": float(min(1.0, m.pvalues["x_" + k] * len(keys))),
            } for k in keys],
        }

    # Mass was weighed once per setting (tester 1 rows). No block term.
    mass = df[df["mass_mg"].notna()].drop_duplicates("setting").copy()
    mass["mass_g"] = mass["mass_mg"] / 1000
    mm = smf.ols(f"mass_g ~ {rhs}", data=mass).fit()
    mci = mm.conf_int()
    effects["mass"] = {
        "label": "Mass", "unit": "g", "better": "lower", "n": int(mm.nobs), "df_resid": int(mm.df_resid),
        "factors": [{
            "factor": k, "effect": float(2 * mm.params["x_" + k]), "ci_low": float(2 * mci.loc["x_" + k, 0]), "ci_high": float(2 * mci.loc["x_" + k, 1]),
            "p": float(mm.pvalues["x_" + k]), "p_bonferroni": float(min(1.0, mm.pvalues["x_" + k] * len(keys))),
        } for k in keys],
    }

    failure = []
    for k in keys:
        row = {"factor": k}
        tab = []
        for side in ("low", "high"):
            sub = corner[corner[k] == levels[k][side]]
            n, x = int(len(sub)), int(sub["failed"].sum())
            lo, hi = _cp(x, n)
            row[side] = {"failed": x, "n": n, "rate": x / n, "cp_low": lo, "cp_high": hi}
            tab.append([x, n - x])
        row["fisher_p"] = float(stats.fisher_exact(tab)[1])
        row["rate_diff"] = row["high"]["rate"] - row["low"]["rate"]
        failure.append(row)

    mass_by = dict(zip(mass["setting"], mass["mass_g"]))
    settings = []
    for s, g in df.groupby("setting", sort=False):
        done = g[~g["failed"]]
        settings.append({
            "setting": s, **{k: float(g[k].iloc[0]) for k in keys},
            "n": int(len(g)), "failed": int(g["failed"].sum()),
            "mass_g": float(mass_by[s]) if s in mass_by else None,
            **{y: (float(done[y].mean()) if len(done) else None) for y in OUTCOMES},
            "runs": [{"tester": int(r.tester), "failed": bool(r.failed), **{y: (None if r.failed else float(getattr(r, y))) for y in OUTCOMES}} for r in g.itertuples()],
        })

    nf = int(df["failed"].sum())
    return {
        "source": {"workbook": str(path.relative_to(path.parent.parent)), "sheet": sheet},
        "design": f"2^{len(keys)} full factorial plus a center point, {df['tester'].nunique()} testers as blocks",
        "n_runs": int(len(df)), "n_failed": nf, "n_completed": int(len(df) - nf), "n_testers": int(df["tester"].nunique()),
        "factors": [{"key": f["key"], "label": f["label"], "unit": f["unit"], **levels[f["key"]]} for f in FACTORS],
        "effects": effects, "failure": failure, "settings": settings,
        "remarks": df.attrs.get("remarks", []),
        "failed_by_tester": [{"tester": int(t), "failed": int(g["failed"].sum()), "n": int(len(g))} for t, g in df.groupby("tester")],
    }


if __name__ == "__main__":
    import json
    r = analyse(Path(__file__).resolve().parent.parent / "Data" / "DOE testing results.xlsx")
    print(r["design"], r["n_runs"], "runs,", r["n_failed"], "failed")
    for y, e in r["effects"].items():
        print(f"\n{e['label']} ({e['unit']}), n={e['n']}: effect of low -> high")
        for f in e["factors"]:
            print(f"  {f['factor']:7s} {f['effect']:+7.2f}  CI {f['ci_low']:+7.2f} to {f['ci_high']:+7.2f}  p={f['p']:.4f}  adj={f['p_bonferroni']:.4f}")
    print("\nFailures (failed/n) low vs high")
    for f in r["failure"]:
        print(f"  {f['factor']:7s} low {f['low']['failed']}/{f['low']['n']}  high {f['high']['failed']}/{f['high']['n']}  Fisher p={f['fisher_p']:.2g}")
    print("\nsetting wall rail band len  failed  dip  slip comfort mass")
    for s in r["settings"]:
        fmt = lambda v: "  -  " if v is None else f"{v:5.1f}"
        print(f"  {s['setting']:>2s} {s['wall']:4} {s['rail']:5} {s['band']:4} {s['length']:4}   {s['failed']}/{s['n']}  {fmt(s['dip'])} {fmt(s['slip'])} {fmt(s['comfort'])} {fmt(s['mass_g'])}")
