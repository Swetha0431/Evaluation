import type { ReactNode } from "react";

export function Spinner() {
  return <span className="screening-spinner" aria-hidden="true"/>;
}

export function StatusBadge({children}: {children: ReactNode}) {
  return <span className="cp-status">{children}</span>;
}

export function CoverageMeter({value, label}: {value: number; label: string}) {
  return <meter min={0} max={100} value={value} aria-label={label}/>;
}

export function CoverageRing({value}: {value: number}) {
  return <div className="cp-ring">
    <svg viewBox="0 0 100 100" aria-hidden="true">
      <circle cx="50" cy="50" r="46"/>
      <circle cx="50" cy="50" r="46" pathLength="100" strokeDasharray={value + " " + (100 - value)} transform="rotate(-90 50 50)"/>
    </svg>
    <strong>{value}%</strong>
  </div>;
}

export function PipelineBar({value = 0, total}: {value?: number; total: number}) {
  const width = total > 0 ? Math.min(100, 100 * value / total) : 0;
  return <svg aria-hidden="true" className="dash-track">
    <rect width={width + "%"} height="100%"/>
  </svg>;
}
