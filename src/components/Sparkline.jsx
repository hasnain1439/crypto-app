import { useMemo } from "react";
import { useChartColors } from "../context/PreferencesContext";

/** Lightweight SVG sparkline: cheaper than a chart library when rendering 50+ rows. */
export default function Sparkline({ data, width = 120, height = 36 }) {
  const colors = useChartColors();
  const path = useMemo(() => {
    if (!data || data.length < 2) return null;
    // Downsample to ~40 points; the 7-day series has ~168.
    const step = Math.max(1, Math.floor(data.length / 40));
    const pts = data.filter((_, i) => i % step === 0 || i === data.length - 1);
    const min = Math.min(...pts);
    const max = Math.max(...pts);
    const range = max - min || 1;
    return pts
      .map((v, i) => {
        const x = (i / (pts.length - 1)) * width;
        const y = height - 2 - ((v - min) / range) * (height - 4);
        return `${i ? "L" : "M"}${x.toFixed(1)},${y.toFixed(1)}`;
      })
      .join(" ");
  }, [data, width, height]);

  if (!path) return <div style={{ width, height }} />;
  const up = data[data.length - 1] >= data[0];

  return (
    <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} aria-hidden className="overflow-visible">
      <path
        d={path}
        fill="none"
        stroke={up ? colors.up : colors.down}
        strokeWidth="1.5"
        strokeLinejoin="round"
        strokeLinecap="round"
      />
    </svg>
  );
}
