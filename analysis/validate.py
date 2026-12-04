# /// script
# requires-python = ">=3.10"
# dependencies = ["openpyxl", "pandas", "numpy", "scipy", "statsmodels"]
# ///
"""Check the analysis against the values reported in the paper. Exits 1 on any mismatch."""
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))
import run_analysis as ra  # noqa: E402

df = ra.load()
o = {y: ra.fit_outcome(df, y) for y in ra.OUTCOMES}
c = ra.cost_model(df, paper=True)  # paper scenario: Oval-8 five-pack as the store price
ours = {y: next(m for m in o[y]["means"] if m["splint"] == ra.REF) for y in o}
mass = {m["splint"]: m["mean"] for m in o["mass"]["means"]}
com = [v for s, v in mass.items() if s != ra.REF]

checks = [
    ("DIP F(5,10)", o["dip"]["anova"]["splint"]["F"], 202.9, 1),
    ("DIP df num", o["dip"]["anova"]["splint"]["df_num"], 5, 0),
    ("DIP df resid", o["dip"]["anova"]["df_resid"], 10, 0),
    ("DIP ours mean", ours["dip"]["mean"], 1.0, 1), ("DIP ours CI low", ours["dip"]["ci_low"], -0.4, 1), ("DIP ours CI high", ours["dip"]["ci_high"], 2.4, 1),
    ("Slip ours mean", ours["slip"]["mean"], 0.0, 1), ("Slip ours CI low", ours["slip"]["ci_low"], -2.7, 1), ("Slip ours CI high", ours["slip"]["ci_high"], 2.7, 1),
    ("Comfort ours mean", ours["comfort"]["mean"], 3.7, 1), ("Comfort CI low", ours["comfort"]["ci_low"], 2.7, 1), ("Comfort CI high", ours["comfort"]["ci_high"], 4.6, 1),
    ("Mass ours mean", ours["mass"]["mean"], 4.5, 1), ("Mass ours SD", ours["mass"]["sd"], 0.4, 1),
    ("Mass commercial min", min(com), 1.5, 1), ("Mass commercial max", max(com), 14.8, 1),
    ("Screen passes", c["pass"]["k"], 2, 0), ("Screen n", c["pass"]["n"], 3, 0),
    ("CP low %", c["pass"]["cp_low"] * 100, 9.4, 1), ("CP high %", c["pass"]["cp_high"] * 100, 99.2, 1),
    ("Printed unit $", c["printed_unit_usd"], 2.46, 2),
    ("Expected cost /100", c["per100"]["print_expected_usd"], 492.68, 2),
    ("Buy cost /100", c["per100"]["buy_usd"], 739.80, 2),
    ("Saving /100", c["per100"]["saving_usd"], 247.12, 2), ("Saving %", c["per100"]["saving_pct"], 33.4, 1),
    ("Range low", c["per100"]["saving_at_cp_low_usd"], -176.32, 2), ("Range high", c["per100"]["saving_at_cp_high_usd"], 487.50, 2),
    ("Attended 31 min print $", c["attended_print_unit_usd"], 11.98, 2),
]
bad = 0
for name, got, want, nd in checks:
    ok = round(got + 0.0, nd) == round(want, nd)
    bad += not ok
    print(f"{'OK  ' if ok else 'DIFF'} {name:26s} got {got:.4f}  paper {want}")
print()
print(df[["splint", "tester", "dip", "slip", "comfort", "mass"]].to_string(index=False))
mc = c["monte_carlo"]
print("\nMC:", {k: v for k, v in mc.items() if k != "hist"})
for y in o:
    print(y, o[y]["anova"], [(m["splint"], round(m["mean"], 2)) for m in o[y]["means"]])
sys.exit(1 if bad else 0)
