"""plotnine figures, exported as SVG in a dark (site) and light (print) theme."""
from __future__ import annotations

import warnings
from pathlib import Path

import numpy as np
import pandas as pd
from plotnine import (
    aes, annotate, element_blank, element_line, element_rect, element_text, facet_wrap,
    geom_errorbarh, geom_histogram, geom_point, geom_vline, ggplot, labs,
    scale_color_manual, scale_fill_manual, scale_x_continuous, scale_y_continuous, theme, theme_minimal,
)

warnings.filterwarnings("ignore")

THEMES = {
    "dark": {"fg": "#F4F6F8", "fg2": "#B1B9C2", "fg3": "#86909B", "line": "#2C343D", "accent": "#FF6B1A", "gray": "#C5CCD3", "mut": "#77818C"},
    "light": {"fg": "#111418", "fg2": "#3F4750", "fg3": "#636B75", "line": "#C4CAD1", "accent": "#C2410C", "gray": "#5B636C", "mut": "#8B939C"},
}


def _theme(t, w, h, base=13):
    return theme_minimal(base_size=base) + theme(
        figure_size=(w, h),
        plot_background=element_rect(fill="none", color="none"),
        panel_background=element_rect(fill="none", color="none"),
        panel_grid_major=element_line(color=t["line"], size=0.5),
        panel_grid_minor=element_blank(),
        text=element_text(color=t["fg2"]),
        axis_text=element_text(color=t["fg2"]),
        axis_title=element_text(color=t["fg2"]),
        strip_text=element_text(color=t["fg"], weight="bold", size=base + 1),
        strip_background=element_rect(fill="none", color="none"),
        plot_title=element_text(color=t["fg"], weight="bold", size=base + 2),
        plot_subtitle=element_text(color=t["fg2"], size=base - 1),
        legend_position="none",
        plot_title_position="plot",
    )


def fig_coef(res, t, out: Path, w=6.9, h=5.5):
    lab = {s["id"]: s["label"] for s in res["splints"]}
    ref = res["reference_splint"]
    facets = {"dip": "DIP angle change (deg)", "slip": "Slippage (mm)"}
    rows = []
    for y, title in facets.items():
        for c in res["outcomes"][y]["contrasts_vs_ours"]:
            rows.append({"outcome": title, "splint": c["splint"], "est": c["estimate"], "lo": c["ci_low"], "hi": c["ci_high"], "who": "commercial"})
        rows.append({"outcome": title, "splint": ref, "est": 0.0, "lo": np.nan, "hi": np.nan, "who": "ours"})
    d = pd.DataFrame(rows)
    order = [ref] + sorted(s for s in lab if s != ref)[::-1]  # bottom to top: ours, 5, 4, 3, 2, 1
    names = [lab[s] + (" (reference)" if s == ref else "") for s in order]
    d["name"] = pd.Categorical([names[order.index(s)] for s in d["splint"]], categories=names)
    d["outcome"] = pd.Categorical(d["outcome"], categories=list(facets.values()))
    p = (
        ggplot(d, aes(y="name", x="est", color="who"))
        + geom_vline(xintercept=0, color=t["fg"], linetype="dashed", size=0.7)
        + geom_errorbarh(aes(xmin="lo", xmax="hi"), height=0.28, size=1.1)
        + geom_point(aes(size="who"))
        + facet_wrap("outcome", scales="free_x", ncol=2)
        + scale_color_manual(values={"commercial": t["gray"], "ours": t["accent"]})
        + labs(
            title="Figure 1. Commercial splints versus Split Sync",
            subtitle="ANOVA coefficients with 95% CI. Dashed line: no difference.",
            x="Difference from Split Sync (commercial minus ours)", y="",
        )
        + _theme(t, w, h)
        + theme(axis_text_y=element_text(color=t["fg"], size=12), panel_spacing_x=0.03)
    )
    from plotnine import scale_size_manual
    p = p + scale_size_manual(values={"commercial": 3.6, "ours": 5.0})
    fig = p.draw()
    fig.savefig(out, format="svg", transparent=True)
    W, H = fig.bbox.width, fig.bbox.height
    marks = {}
    axes = [a for a in fig.axes if a.get_visible()]
    for ax, y in zip(axes, facets):
        for _, r in d[d["outcome"] == facets[y]].iterrows():
            px, py = ax.transData.transform((r["est"], names.index(r["name"]) + 1))
            marks.setdefault(y, {})[int(r["splint"])] = {"x": round(px / W, 5), "y": round(1 - py / H, 5)}
    import matplotlib.pyplot as plt
    plt.close(fig)
    return {"aspect": W / H, "marks": marks}


def fig_savings(res, draws, t, out: Path, w=7.3, h=3.1):
    mc = res["cost"]["monte_carlo"]
    lo, hi = mc["ci_low_usd"], mc["ci_high_usd"]
    pt = res["cost"]["per100"]["saving_usd"]
    step = mc["hist"]["step"]
    edges = mc["hist"]["edges"]
    money = lambda x: f"-\\${abs(x):,.0f}" if x < 0 else f"\\${x:,.0f}"
    signed = lambda x: f"-\\${abs(x):,.0f}" if x < 0 else f"+\\${x:,.0f}"
    d = pd.DataFrame({"saving": draws})
    d["side"] = np.where(d["saving"] >= 0, "save", "lose")
    top = max(mc["hist"]["counts"])
    pad = 0.04 * (max(edges[-1], 0) - min(edges[0], 0))
    xlim = (min(edges[0], 0) - pad, max(edges[-1], 0) + pad)
    p = (
        ggplot(d, aes(x="saving", fill="side"))
        + annotate("rect", xmin=lo, xmax=hi, ymin=0, ymax=top * 1.25, fill=t["accent"], alpha=0.10)
        + geom_histogram(binwidth=step, boundary=0, color="none")
        + geom_vline(xintercept=0, color=t["fg"], linetype="dashed", size=0.8)
        + geom_vline(xintercept=[lo, hi], color=t["accent"], size=0.7)
        + geom_vline(xintercept=pt, color=t["fg"], size=1.0)
        + annotate("text", x=-pad * 0.25, y=top * 1.14, label="break-even", ha="right", color=t["fg"], size=9.5)
        + annotate("text", x=pt - pad * 0.25, y=top * 1.14, label=f"estimate {money(pt)}", ha="right", color=t["fg"], size=9.5)
        + scale_fill_manual(values={"save": t["accent"], "lose": t["mut"]})
        + scale_x_continuous(limits=xlim, labels=lambda v: [f"-${abs(int(x))}" if x < 0 else f"${int(x)}" for x in v])
        + scale_y_continuous(expand=(0, 0, 0.02, 0))
        + labs(
            title="Figure 2. Simulated savings per 100 patients",
            subtitle=f"Shaded band: 95% interval, {signed(lo)} to {signed(hi)}. Dashed line: break-even.",
            x="Savings per 100 patients (USD), print first versus buy for all",
            y=f"Draws (of {mc['draws']:,})",
        )
        + _theme(t, w, h, base=12)
    )
    fig = p.draw()
    fig.savefig(out, format="svg", transparent=True)
    a = fig.bbox.width / fig.bbox.height
    import matplotlib.pyplot as plt
    plt.close(fig)
    return {"aspect": a}


def make_figures(res, draws, out: Path) -> dict:
    meta = {}
    for name, t in THEMES.items():
        c = fig_coef(res, t, out / f"fig1_coef_{name}.svg")
        s = fig_savings(res, draws, t, out / f"fig2_savings_{name}.svg")
        if name == "dark":
            meta = {"fig1": {"dark": "fig1_coef_dark.svg", "light": "fig1_coef_light.svg", **c},
                    "fig2": {"dark": "fig2_savings_dark.svg", "light": "fig2_savings_light.svg", **s}}
    return meta
