import { useId, type ReactNode } from 'react';
import { cx } from '../../utils/cx';
import './Charts.css';

/**
 * Chart primitives. design system chart variables: series 1-6 (--ui-chart-1..6), sequential ramp (--ui-chart-seq-1..5),
 * grid #e4e4e7, track #f5f5f5, neutral #d4d4d8, axis labels caption/default muted, tooltip radius 8 + 12px padding,
 * gauge stroke 14 (track --ui-chart-track), legend swatch 8px with 6px gap and 16px between items.
 */
export const SERIES = ['var(--ui-chart-1)', 'var(--ui-chart-2)', 'var(--ui-chart-3)', 'var(--ui-chart-4)', 'var(--ui-chart-5)', 'var(--ui-chart-6)'];

export interface Series { name: string; values: number[]; color?: string }

/** Rect with only the top corners rounded (design system: 4px rounded tops, square at the baseline). */
const topRound = (x: number, y: number, w: number, h: number, r: number) => {
  const rr = Math.min(r, w / 2, Math.max(h, 0));
  return `M${x},${y + h} V${y + rr} Q${x},${y} ${x + rr},${y} H${x + w - rr} Q${x + w},${y} ${x + w},${y + rr} V${y + h} Z`;
};

const niceMax = (v: number) => { const p = 10 ** Math.floor(Math.log10(v || 1)); const n = v / p; return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 5 ? 5 : 10) * p; };

/** design system `chart-legend` — key = dot | line | compare. */
export function ChartLegend({ items, keyType = 'dot' }: { items: { label: string; color?: string; dashed?: boolean }[]; keyType?: 'dot' | 'line' | 'compare' }) {
  return (
    <div className="ui-legend">
      {items.map((it, i) => (
        <span key={it.label} className="ui-legend__item">
          <span className={cx('ui-legend__swatch', keyType !== 'dot' && 'is-line', (it.dashed || (keyType === 'compare' && i > 0)) && 'is-dashed')} style={{ '--c': it.color ?? SERIES[i % SERIES.length] } as React.CSSProperties} />
          <span className="ui-text-caption-default">{it.label}</span>
        </span>
      ))}
    </div>
  );
}

/** design system `chart-tooltip`: 176px, padding 12, gap 8, radius 8, title = caption/strong, rows with 8px dot. */
export function ChartTooltip({ title, rows }: { title: ReactNode; rows: { label: ReactNode; value: ReactNode; color?: string }[] }) {
  return (
    <div className="ui-chart-tip" role="tooltip">
      <span className="ui-text-caption-strong">{title}</span>
      {rows.map((r, i) => (
        <div key={i} className="ui-chart-tip__row">
          <span className="ui-chart-tip__dot" style={{ background: r.color ?? SERIES[i % 3] }} />
          <span className="ui-text-caption-default ui-chart-tip__label">{r.label}</span>
          <span className="ui-text-caption-strong">{r.value}</span>
        </div>
      ))}
    </div>
  );
}

interface Frame { w: number; h: number; ml: number; mt: number; mb: number }
/** design system plot-row: 32px y-axis + 8px gap, 160px plot with 8px padding, 8px gap + 16px x-axis row = 200px. */
const FR: Frame = { w: 880, h: 200, ml: 40, mt: 8, mb: 32 };

function Axes({ labels, max, min = 0, ticks = 4, frame = FR }: { labels: string[]; max: number; min?: number; ticks?: number; frame?: Frame }) {
  const ph = frame.h - frame.mt - frame.mb;
  return (
    <g className="ui-chart__axes">
      {Array.from({ length: ticks }, (_, i) => {
        const v = min + ((max - min) / (ticks - 1)) * (ticks - 1 - i);
        const y = frame.mt + (ph / (ticks - 1)) * i;
        return (<g key={i}><line x1={frame.ml} x2={frame.w} y1={y} y2={y} className="ui-chart__grid" /><text x={frame.ml - 8} y={y + 4} textAnchor="end" className="ui-chart__tick ui-text-caption-default">{min === 0 ? Math.round(v) : Number(v.toFixed(max - min < 10 ? 1 : 0))}</text></g>);
      })}
      {labels.map((l, i) => {
        const cw = (frame.w - frame.ml) / labels.length;
        return <text key={l + i} x={frame.ml + cw * i + cw / 2} y={frame.h - 4} textAnchor="middle" className="ui-chart__tick ui-text-caption-default">{l}</text>;
      })}
    </g>
  );
}

function ChartSvg({ children, frame = FR, label }: { children: ReactNode; frame?: Frame; label: string }) {
  return <svg className="ui-chart" viewBox={`0 0 ${frame.w} ${frame.h}`} role="img" aria-label={label} preserveAspectRatio="none" width="100%" height={frame.h}>{children}</svg>;
}

/** design system `chart-column` (style solid | emphasis). Emphasis highlights the peak and mutes the rest (inferred; design system only exposes the style name). */
export function ColumnChart({ labels, values, style = 'solid' }: { labels: string[]; values: number[]; style?: 'solid' | 'emphasis' }) {
  const max = niceMax(Math.max(...values)); const ph = FR.h - FR.mt - FR.mb; const cw = (FR.w - FR.ml) / labels.length; const peak = values.indexOf(Math.max(...values));
  return (
    <ChartSvg label="Column chart">
      <Axes labels={labels} max={max} />
      {values.map((v, i) => {
        const h = (v / max) * ph; const x = FR.ml + cw * i + cw / 2; const hot = style === 'solid' || i === peak;
        return (
          <g key={i}>
            <path d={topRound(x - 8, FR.mt + ph - h, 16, h, 4)} fill={hot ? 'var(--ui-chart-1)' : 'var(--ui-chart-neutral)'} />
            {style === 'emphasis' && i === peak && <text x={x} y={FR.mt + ph - h - 8} textAnchor="middle" className="ui-chart__value ui-text-caption-strong">{v}</text>}
          </g>
        );
      })}
    </ChartSvg>
  );
}

/** design system `chart-column-multi` (type stacked | grouped). */
export function ColumnMultiChart({ labels, series, type = 'grouped' }: { labels: string[]; series: Series[]; type?: 'stacked' | 'grouped' }) {
  const totals = labels.map((_, i) => series.reduce((a, s) => a + s.values[i], 0));
  const max = niceMax(type === 'stacked' ? Math.max(...totals) : Math.max(...series.flatMap((s) => s.values)));
  const ph = FR.h - FR.mt - FR.mb; const cw = (FR.w - FR.ml) / labels.length; const bw = type === 'grouped' ? 10 : 24; const gap = 2;
  return (
    <ChartSvg label="Multi-series column chart">
      <Axes labels={labels} max={max} />
      {labels.map((_, i) => {
        let acc = 0;
        return series.map((s, j) => {
          const h = (s.values[i] / max) * ph;
          const x = type === 'grouped' ? FR.ml + cw * i + cw / 2 - (series.length * (bw + 2)) / 2 + j * (bw + 2) : FR.ml + cw * i + cw / 2 - bw / 2;
          const y = type === 'grouped' ? FR.mt + ph - h : FR.mt + ph - acc - h; acc += h + gap;
          const top = type === 'grouped' || j === series.length - 1;
          return <path key={`${i}-${j}`} d={top ? topRound(x, y, bw, h, type === 'grouped' ? 3 : 4) : `M${x},${y} h${bw} v${h} h-${bw} Z`} fill={s.color ?? SERIES[j % 3]} />;
        });
      })}
    </ChartSvg>
  );
}

const pathFor = (vals: number[], max: number, f: Frame, min = 0) => {
  const ph = f.h - f.mt - f.mb; const cw = (f.w - f.ml) / vals.length;
  return vals.map((v, i) => `${i ? 'L' : 'M'}${f.ml + cw * i + cw / 2},${f.mt + ph - ((v - min) / (max - min || 1)) * ph}`).join(' ');
};

/** Axis range that fits the data (with headroom) on three equal steps, for values far from zero (e.g. 175 to 190). */
function fitRange(values: number[]): { min: number; max: number } {
  const lo = Math.min(...values); const hi = Math.max(...values); const span = hi - lo || Math.abs(hi) * 0.1 || 1;
  const p0 = 10 ** Math.floor(Math.log10(span / 3));
  const steps = [1, 2, 2.5, 5, 10, 20, 25, 50, 100].map((m) => m * p0);
  for (const step of steps) {
    const min = Math.floor((lo - span * 0.15) / step) * step;
    if (min + 3 * step >= hi + span * 0.1) return { min, max: min + 3 * step };
  }
  return { min: lo - span * 0.15, max: hi + span * 0.1 };
}

/** design system `chart-line` (type single | compare — compare draws the 2nd series dashed). */
export function LineChart({ labels, series, type = 'single', yRange = 'zero' }: { labels: string[]; series: Series[]; type?: 'single' | 'compare'; /** `zero` starts the axis at 0 (default); `fit` fits the axis to the data so small changes stay visible. */ yRange?: 'zero' | 'fit' }) {
  const list = type === 'single' ? series.slice(0, 1) : series.slice(0, 2);
  const all = list.flatMap((s) => s.values);
  const fit = yRange === 'fit' ? fitRange(all) : null;
  const max = fit ? fit.max : niceMax(Math.max(...all)); const min = fit ? fit.min : 0;
  return (
    <ChartSvg label="Line chart">
      <Axes labels={labels} max={max} min={min} />
      {list.map((s, i) => <path key={s.name} d={pathFor(s.values, max, FR, min)} fill="none" stroke={s.color ?? SERIES[i]} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" strokeDasharray={i > 0 ? '4 4' : undefined} />)}
    </ChartSvg>
  );
}

/** design system `chart-area`: plot row + x-axis, filled under the line. */
export function AreaChart({ labels, values }: { labels: string[]; values: number[] }) {
  const max = niceMax(Math.max(...values)); const d = pathFor(values, max, FR); const ph = FR.h - FR.mt - FR.mb;
  const cw = (FR.w - FR.ml) / values.length; const base = FR.h - FR.mb;
  return (
    <ChartSvg label="Area chart">
      <Axes labels={labels} max={max} />
      <path d={`${d} L${FR.ml + cw * (values.length - 0.5)},${base} L${FR.ml + cw / 2},${base} Z`} fill="var(--ui-chart-1)" fillOpacity=".12" />
      <path d={d} fill="none" stroke="var(--ui-chart-1)" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
      <circle cx={FR.ml + cw * (values.length - 0.5)} cy={FR.mt + ph - (values[values.length - 1] / max) * ph} r={5} fill="var(--ui-chart-1)" stroke="var(--ui-background)" strokeWidth={2} />
      <text x={FR.ml + cw * (values.length - 0.5)} y={FR.mt + ph - (values[values.length - 1] / max) * ph - 14} textAnchor="middle" className="ui-chart__value ui-text-caption-strong">{values[values.length - 1]}</text>
    </ChartSvg>
  );
}

/** design system `chart-donut`: 168px ring, 20px stroke, 2.5px gaps, no track; total in the centre; list with label, value and share. */
export function DonutChart({ data, size = 168, thickness = 20, caption }: { data: { label: string; value: number; color?: string }[]; size?: number; thickness?: number; caption?: ReactNode }) {
  const total = data.reduce((a, d) => a + d.value, 0); const r = (size - thickness) / 2; const c = 2 * Math.PI * r; const gap = data.length > 1 ? 2.5 : 0; let off = 0;
  return (
    <div className="ui-donut">
      <div className="ui-donut__ring" style={{ width: size, height: size }}>
        <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} role="img" aria-label="Donut chart">
          {data.map((d, i) => { const len = (d.value / total) * c; const el = <circle key={d.label} cx={size / 2} cy={size / 2} r={r} fill="none" stroke={d.color ?? SERIES[i % SERIES.length]} strokeWidth={thickness} strokeDasharray={`${Math.max(len - gap, 0)} ${c - Math.max(len - gap, 0)}`} strokeDashoffset={-off - gap / 2} transform={`rotate(-90 ${size / 2} ${size / 2})`} />; off += len; return el; })}
        </svg>
        <div className="ui-donut__center"><span className="ui-text-metric-value">{total}</span>{caption != null && <span className="ui-text-caption-default ui-donut__caption">{caption}</span>}</div>
      </div>
      <ul className="ui-donut__list">{data.map((d, i) => <li key={d.label}><span className="ui-legend__swatch" style={{ '--c': d.color ?? SERIES[i % SERIES.length] } as React.CSSProperties} /><span className="ui-text-caption-default ui-donut__label">{d.label}</span><span className="ui-text-caption-strong">{d.value}</span><span className="ui-text-caption-default ui-donut__pct">{Math.round((d.value / total) * 100)}%</span></li>)}</ul>
    </div>
  );
}

/** design system `chart-bar-horizontal`: 104px label, 16px bar (rounded right end only), value 8px past the bar tip. */
export function BarHorizontalChart({ data }: { data: { label: string; value: number }[] }) {
  const max = Math.max(...data.map((d) => d.value));
  return (
    <div className="ui-hbar">
      {data.map((d) => (
        <div key={d.label} className="ui-hbar__row">
          <span className="ui-text-caption-default ui-hbar__label">{d.label}</span>
          <span className="ui-hbar__area">
            <span className="ui-hbar__fill" style={{ width: `${(d.value / max) * 75}%` }} />
            <span className="ui-text-caption-strong ui-hbar__value" style={{ left: `calc(${(d.value / max) * 75}% + 8px)` }}>{d.value}%</span>
          </span>
        </div>
      ))}
    </div>
  );
}

/** design system `chart-gauge` (tone default | success | warning | danger): 240×150 semicircle, 14px stroke. */
export function GaugeChart({ value, tone = 'default', caption = 'Utilisation' }: { value: number; tone?: 'default' | 'success' | 'warning' | 'danger'; caption?: string }) {
  const v = Math.max(0, Math.min(100, value)); const r = 104; const len = Math.PI * r;
  const color = { default: 'var(--ui-chart-1)', success: 'var(--ui-success)', warning: 'var(--ui-warning)', danger: 'var(--ui-error)' }[tone];
  return (
    <div className="ui-gauge" role="img" aria-label={`${v}% ${caption}`}>
      <svg width="240" height="150" viewBox="0 0 240 150">
        <path d="M16 120 A104 104 0 0 1 224 120" fill="none" stroke="var(--ui-chart-track)" strokeWidth={14} strokeLinecap="round" />
        <path d="M16 120 A104 104 0 0 1 224 120" fill="none" stroke={color} strokeWidth={14} strokeLinecap="round" strokeDasharray={`${(v / 100) * len} ${len}`} />
        <text x="16" y="146" className="ui-chart__tick ui-text-caption-default" textAnchor="middle">0</text>
        <text x="224" y="146" className="ui-chart__tick ui-text-caption-default" textAnchor="middle">100</text>
      </svg>
      <div className="ui-gauge__center"><span className="ui-text-metric-value">{v}%</span><span className="ui-text-caption-default ui-gauge__caption">{caption}</span></div>
    </div>
  );
}

/** design system `chart-sparkline` (type line | area | bar): 96×32; line 2px with 8px end dot; area 12% wash; bars 5px wide, current in primary, earlier neutral. */
export function Sparkline({ values, type = 'line', width = 96, height = 32 }: { values: number[]; type?: 'line' | 'area' | 'bar'; width?: number; height?: number }) {
  const max = Math.max(...values); const min = Math.min(...values); const n = values.length;
  if (type === 'bar') {
    const bw = 5; const step = n > 1 ? (width - bw) / (n - 1) : 0;
    return <svg width={width} height={height} role="img" aria-label="Sparkline">{values.map((v, i) => { const h = Math.max(4, (v / (max || 1)) * height); return <path key={i} d={topRound(i * step, height - h, bw, h, 4)} fill={i === n - 1 ? 'var(--ui-chart-1)' : 'var(--ui-chart-neutral)'} />; })}</svg>;
  }
  const x0 = width * 0.0625; const x1 = width - x0; const step = (x1 - x0) / Math.max(1, n - 1); const top = 4; const bottom = height - 8;
  const pts = values.map((v, i) => [x0 + i * step, bottom - ((v - min) / (max - min || 1)) * (bottom - top)]);
  const d = pts.map(([x, y], i) => `${i ? 'L' : 'M'}${x},${y}`).join(' ');
  const [lx, ly] = pts[n - 1];
  return (
    <svg width={width} height={height} role="img" aria-label="Sparkline" overflow="visible">
      {type === 'area' && <path d={`${d} L${x1},${height - 4} L${x0},${height - 4} Z`} fill="var(--ui-chart-1)" fillOpacity=".12" />}
      <path d={d} fill="none" stroke="var(--ui-chart-1)" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
      <circle cx={lx} cy={ly} r={3} fill="var(--ui-chart-1)" stroke="var(--ui-background)" strokeWidth={2} />
    </svg>
  );
}
