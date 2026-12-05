import { type MotionProps, motion } from 'framer-motion';
import type { ReactNode } from 'react';

// Redrawn from Assets/VOC Tree.png and Assets/SIPOC Diagram.png as animated SVG.
// `still` renders the finished drawing with no animation (print and reduced motion).

const box = (d: number, still: boolean): MotionProps => (still ? {} : { initial: { opacity: 0, x: -14 }, animate: { opacity: 1, x: 0 }, transition: { delay: d, duration: 0.45, ease: [0.2, 0.7, 0.2, 1] } });
const rise = (d: number, still: boolean): MotionProps => (still ? {} : { initial: { opacity: 0, y: 12 }, animate: { opacity: 1, y: 0 }, transition: { delay: d, duration: 0.45, ease: [0.2, 0.7, 0.2, 1] } });
const draw = (d: number, still: boolean, dur = 0.45): MotionProps => (still ? {} : ({ initial: { pathLength: 0, opacity: 0 }, animate: { pathLength: 1, opacity: 1 }, transition: { delay: d, duration: dur, ease: 'easeInOut' } } as unknown as MotionProps));

const text = { fontFamily: 'var(--font-body)', fill: 'var(--fg)' } as const;
const head = { ...text, fontSize: 13, fontWeight: 600, letterSpacing: '.08em', fill: 'var(--fg-2)' } as const;

function Node({ x, y, w, h, stroke = 'var(--line)', children }: { x: number; y: number; w: number; h: number; stroke?: string; children: ReactNode }) {
  return (<>
    <rect x={x + 0.5} y={y + 0.5} width={w} height={h} rx={8} fill="var(--bg-3)" stroke={stroke} />
    {children}
  </>);
}

export function DiagramVoc({ still = false }: { still?: boolean }) {
  const reqs = [['Affordable', 62], ['Adequate support', 140], ['Comfortable', 192], ['Lightweight', 244], ['Material efficient', 296]] as const;
  const stds = [
    ['Material cost', ', $', 36, false], ['Print time', ', minutes', 88, false],
    ['Range of motion', ', degrees', 140, true], ['Comfort rating', ', Likert', 192, true],
    ['Splint weight', ', grams', 244, true], ['Material use', ', grams', 296, false],
  ] as const;
  const line = { fill: 'none', stroke: 'var(--fg-3)', strokeWidth: 2, strokeLinecap: 'round' } as const;
  return (
    <svg role="img" aria-label="Voice of the customer tree. The need for a finger splint splits into five requirements: affordable, adequate support, comfortable, lightweight and material efficient. Each maps to a measurable standard. Range of motion, comfort rating and splint weight were measured in this study." viewBox="0 0 800 380" width="100%" height="100%" style={{ display: 'block' }}>
      <text x={0} y={14} style={head}>NEED</text>
      <text x={260} y={14} style={head}>REQUIREMENTS</text>
      <text x={540} y={14} style={head}>PERFORMANCE STANDARDS</text>

      <motion.g {...box(0, still)}>
        <Node x={0} y={165} w={180} h={72} stroke="var(--fg-3)">
          <text x={12} y={206} style={{ ...text, fontSize: 15.5, fontWeight: 600 }}>Needs a finger splint</text>
        </Node>
      </motion.g>
      <motion.path d="M180 201 H220" {...line} {...draw(0.3, still, 0.25)} />
      <motion.path d="M220 201 V84 M220 201 V318" {...line} {...draw(0.5, still, 0.4)} />
      {reqs.map(([label, y], i) => (
        <g key={label}>
          <motion.path d={`M220 ${y + 22} H260`} {...line} {...draw(0.8 + i * 0.12, still, 0.25)} />
          <motion.g {...box(0.9 + i * 0.12, still)}>
            <Node x={260} y={y} w={200} h={44}><text x={272} y={y + 27} style={{ ...text, fontSize: 15 }}>{label}</text></Node>
          </motion.g>
        </g>
      ))}
      <motion.path d="M460 84 H500 M500 58 V110 M500 58 H540 M500 110 H540" {...line} {...draw(1.6, still, 0.5)} />
      {[162, 214, 266, 318].map((y, i) => (
        <motion.path key={y} d={`M460 ${y} H540`} {...line} stroke={i < 3 ? 'var(--accent)' : 'var(--fg-3)'} {...draw(1.7 + i * 0.12, still, 0.35)} />
      ))}
      {stds.map(([b, rest, y, hot], i) => (
        <motion.g key={b} {...box(1.9 + i * 0.12, still)}>
          <Node x={540} y={y} w={259} h={44} stroke={hot ? 'var(--accent)' : 'var(--line)'}>
            <text x={552} y={y + 27} style={{ ...text, fontSize: 15 }}><tspan fontWeight={600}>{b}</tspan>{rest}</text>
          </Node>
        </motion.g>
      ))}
    </svg>
  );
}

export function DiagramSipoc({ still = false }: { still?: boolean }) {
  // Each item is pre-wrapped to fit the 84 px text column (about 11 characters at 14 px).
  const cols: [string, string[][]][] = [
    ['Supplier', [['Filament', 'maker'], ['Printer', 'maker'], ['Software']]],
    ['Input', [['Finger', 'length and', 'diameter'], ['Filament']]],
    ['Process|needs', [['Printer and', 'material']]],
    ['Process', [['Six steps,', 'shown', 'below']]],
    ['Output', [['Finger', 'splint']]],
    ['Customer|needs', [['Affordable'], ['Adequate', 'support'], ['Comfortable']]],
    ['Customer', [['Patient']]],
  ];
  const xs = [0, 115, 230, 346, 461, 576, 691];
  const steps = [['Measure', 'finger'], ['Update', 'CAD'], ['Export', 'model'], ['Slice'], ['3D print'], ['Post-process']];
  const cx = (i: number) => 60 + i * 136;
  const t0 = 1.2;
  return (
    <svg role="img" aria-label="SIPOC diagram for custom splint manufacturing. Suppliers: filament maker, printer maker, software. Inputs: finger length and diameter, filament. Process needs: printer and material. Output: finger splint. Customer needs: affordable, adequate support, comfortable. Customer: patient. The process has six steps: measure the finger, update CAD, export the model, slice, 3D print, post-process." viewBox="0 0 800 380" width="100%" height="100%" style={{ display: 'block' }}>
      {cols.map(([title, lines], i) => (
        <motion.g key={title} {...rise(i * 0.12, still)}>
          <Node x={xs[i]} y={0} w={108} h={196} stroke={i === 3 ? 'var(--fg-3)' : 'var(--line)'}>
            {title.split('|').map((l, j) => <text key={l} x={xs[i] + 12} y={28 + j * 19} style={{ ...text, fontSize: 15, fontWeight: 600 }}>{l}</text>)}
            {lines.flatMap((item, k) => item.map((l, j) => <text key={`${k}-${j}`} x={xs[i] + 12} y={84 + (lines.slice(0, k).flat().length + j) * 19 + k * 8} style={{ ...text, fontSize: 14 }}>{l}</text>))}
          </Node>
        </motion.g>
      ))}
      <motion.path d="M400 196 V250 M392 242 L400 252 L408 242" fill="none" stroke="var(--fg-3)" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" {...draw(1.0, still, 0.4)} />
      {steps.map((lines, i) => {
        const hot = i < 2;
        const col = hot ? 'var(--accent)' : 'var(--fg-3)';
        return (
          <g key={i}>
            {i > 0 && <motion.path d={`M${cx(i - 1) + 32} 264 H${cx(i) - 32}`} fill="none" stroke={i === 1 ? 'var(--accent)' : 'var(--fg-3)'} strokeWidth={3} strokeLinecap="round" {...draw(t0 + i * 0.28 - 0.14, still, 0.25)} />}
            <motion.g {...rise(t0 + i * 0.28, still)}>
              <circle cx={cx(i)} cy={264} r={22.5} fill="var(--bg-2)" stroke={col} strokeWidth={3} />
              <text x={cx(i)} y={270} textAnchor="middle" style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: 17, fill: hot ? 'var(--accent)' : 'var(--fg-2)' }}>{i + 1}</text>
              {lines.map((l, j) => <text key={l} x={cx(i)} y={316 + j * 19} textAnchor="middle" style={{ ...text, fontSize: 14, fontWeight: hot ? 600 : 400, fill: hot ? 'var(--accent)' : 'var(--fg-2)' }}>{l}</text>)}
            </motion.g>
          </g>
        );
      })}
    </svg>
  );
}

/** Fault tree for the splint: one top event, five basic events, two OR gates and one AND gate. */
export function DiagramFaultTree({ still = false, rail = '2 mm', band = '4 mm' }: { still?: boolean; rail?: string; band?: string }) {
  const ln = { fill: 'none', stroke: 'var(--fg-3)', strokeWidth: 2, strokeLinecap: 'round', strokeLinejoin: 'round' } as const;
  const gate = { fill: 'var(--bg-3)', stroke: 'var(--fg-2)', strokeWidth: 2, strokeLinejoin: 'round' } as const;
  const or = (cx: number, top: number) => `M${cx - 20} ${top + 42} V${top + 22} Q${cx - 20} ${top + 7} ${cx} ${top} Q${cx + 20} ${top + 7} ${cx + 20} ${top + 22} V${top + 42} Q${cx} ${top + 34} ${cx - 20} ${top + 42} Z`;
  const and = (cx: number, top: number) => `M${cx - 20} ${top + 42} V${top + 20} A20 20 0 0 1 ${cx + 20} ${top + 20} V${top + 42} Z`;
  const gateText = { ...text, fontSize: 12, fontWeight: 600, fill: 'var(--fg-2)' } as const;
  const basics: [number, number, number, string, string, boolean][] = [
    [1, 115, 276, 'Rail too thin', rail, true], [2, 225, 276, 'Brittle print', 'material or defect', true],
    [3, 365, 276, 'Loose fit', 'mis-measured', false], [4, 475, 276, 'Narrow band', band, true],
    [5, 690, 158, 'Not worn', 'uncomfortable', false],
  ];
  return (
    <svg role="img" aria-label={`Fault tree. Top event: finger not immobilized. An OR gate joins three causes: the splint breaks, the splint slips off, or the splint is not worn because it is uncomfortable. The splint breaks if the rail is too thin, ${rail}, or the print is brittle. The splint slips off if the fit is loose and the center band is narrow, ${band}.`} viewBox="0 0 800 380" width="100%" height="100%" style={{ display: 'block' }}>
      <motion.g {...rise(0, still)}>
        <rect x={270.5} y={4.5} width={260} height={46} rx={8} fill="var(--accent-wash)" stroke="var(--accent)" />
        <text x={400} y={33} textAnchor="middle" style={{ ...text, fontSize: 16, fontWeight: 600 }}>Finger not immobilized</text>
      </motion.g>
      <motion.path d="M400 51 V62" {...ln} {...draw(0.3, still, 0.2)} />
      <motion.g {...rise(0.4, still)}><path d={or(400, 62)} {...gate} /><text x={400} y={93} textAnchor="middle" style={gateText}>OR</text></motion.g>
      <motion.path d="M400 100 V116 M170 116 H690 M170 116 V132 M420 116 V132 M690 116 V138" {...ln} {...draw(0.7, still, 0.5)} />
      {[[170, 'Splint breaks'], [420, 'Splint slips off']].map(([cx, label], i) => (
        <motion.g key={label} {...rise(1.1 + i * 0.15, still)}>
          <Node x={(cx as number) - 85} y={132} w={170} h={44}><text x={cx} y={160} textAnchor="middle" style={{ ...text, fontSize: 15, fontWeight: 600 }}>{label}</text></Node>
        </motion.g>
      ))}
      <motion.path d="M170 177 V188 M420 177 V188" {...ln} {...draw(1.4, still, 0.2)} />
      <motion.g {...rise(1.5, still)}><path d={or(170, 188)} {...gate} /><text x={170} y={219} textAnchor="middle" style={gateText}>OR</text></motion.g>
      <motion.g {...rise(1.6, still)}><path d={and(420, 188)} {...gate} /><text x={420} y={219} textAnchor="middle" style={gateText}>AND</text></motion.g>
      <motion.path d="M170 226 V242 M115 242 H225 M115 242 V256 M225 242 V256 M420 230 V242 M365 242 H475 M365 242 V256 M475 242 V256" {...ln} {...draw(1.8, still, 0.5)} />
      {basics.map(([n, cx, cy, a, b, hot], i) => (
        <motion.g key={n} {...rise(n === 5 ? 1.3 : 2.2 + i * 0.12, still)}>
          <circle cx={cx} cy={cy} r={20} fill="var(--bg-3)" stroke={hot ? 'var(--accent)' : 'var(--fg-3)'} strokeWidth={2} />
          <text x={cx} y={cy + 6} textAnchor="middle" style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: 17, fill: hot ? 'var(--accent)' : 'var(--fg-2)' }}>{n}</text>
          <text x={cx} y={cy + 40} textAnchor="middle" style={{ ...text, fontSize: 14, fontWeight: 600 }}>{a}</text>
          <text x={cx} y={cy + 58} textAnchor="middle" style={{ ...text, fontSize: 13, fill: 'var(--fg-2)' }}>{b}</text>
        </motion.g>
      ))}
      <motion.text x={560} y={318} style={{ ...text, fontSize: 13, fill: 'var(--accent)' }} {...rise(2.9, still)}>Orange: seen in our design experiment</motion.text>
    </svg>
  );
}
