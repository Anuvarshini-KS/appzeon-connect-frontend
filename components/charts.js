export function LineChart({ labels = [], created = [], completed = [] }) {
  const width = 640;
  const height = 230;
  const pad = { l: 28, r: 12, t: 16, b: 28 };
  const max = Math.max(4, ...created, ...completed, 1);
  const innerW = width - pad.l - pad.r;
  const innerH = height - pad.t - pad.b;
  const step = labels.length > 1 ? innerW / (labels.length - 1) : innerW;
  const points = (values) => values.map((value, index) => [pad.l + index * step, pad.t + (1 - value / max) * innerH]);
  const curve = (pts) => {
    if (!pts.length) return "";
    let d = `M ${pts[0][0]} ${pts[0][1]}`;
    for (let i = 0; i < pts.length - 1; i += 1) {
      const [x1, y1] = pts[i];
      const [x2, y2] = pts[i + 1];
      const mid = (x1 + x2) / 2;
      d += ` C ${mid} ${y1}, ${mid} ${y2}, ${x2} ${y2}`;
    }
    return d;
  };
  const createdPts = points(created);
  const completedPts = points(completed);
  const area = createdPts.length
    ? `${curve(createdPts)} L ${createdPts[createdPts.length - 1][0]} ${pad.t + innerH} L ${createdPts[0][0]} ${pad.t + innerH} Z`
    : "";
  const ticks = [0, Math.ceil(max / 2), max];
  return (
    <svg viewBox={`0 0 ${width} ${height}`} className="h-[210px] w-full">
      {ticks.map((tick) => {
        const y = pad.t + (1 - tick / max) * innerH;
        return (
          <g key={tick}>
            <line x1={pad.l} x2={width - pad.r} y1={y} y2={y} stroke="#efeaf8" />
            <text x={0} y={y + 4} fontSize="11" fill="#a39bb8">{tick}</text>
          </g>
        );
      })}
      <path d={area} fill="#6d5efc" opacity="0.08" />
      <path d={curve(completedPts)} fill="none" stroke="#c4b5fd" strokeWidth="2.5" />
      <path d={curve(createdPts)} fill="none" stroke="#6d5efc" strokeWidth="2.5" />
      {labels.map((item, index) => (
        <text key={item + index} x={pad.l + index * step} y={height - 6} textAnchor="middle" fontSize="11" fill="#a39bb8">
          {item}
        </text>
      ))}
    </svg>
  );
}

const DONUT = [
  { key: "completed", label: "Completed", color: "#22c55e" },
  { key: "in_progress", label: "In Progress", color: "#3b82f6" },
  { key: "in_review", label: "In Review", color: "#f97316" },
  { key: "pending", label: "To Do", color: "#d6d3e0" },
  { key: "to_be_discussed", label: "To Be Discussed", color: "#a67c52" },
  { key: "on_hold", label: "On Hold", color: "#ef4444" },
];

export function Donut({ byStatus = {}, total = 0 }) {
  const radius = 54;
  const circ = 2 * Math.PI * radius;
  let offset = 0;
  const parts = DONUT.map((item) => ({ ...item, value: byStatus[item.key] || 0 }));
  return (
    <div>
      <div className="relative mx-auto h-40 w-40">
        <svg viewBox="0 0 160 160" className="h-40 w-40 -rotate-90">
          <circle cx="80" cy="80" r={radius} fill="none" stroke="#f1eef8" strokeWidth="16" />
          {parts.map((part) => {
            const length = total ? (part.value / total) * circ : 0;
            const node = (
              <circle
                key={part.key}
                cx="80"
                cy="80"
                r={radius}
                fill="none"
                stroke={part.color}
                strokeWidth="16"
                strokeDasharray={`${length} ${circ - length}`}
                strokeDashoffset={-offset}
                strokeLinecap="butt"
              />
            );
            offset += length;
            return node;
          })}
        </svg>
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
          <div className="text-center leading-none">
            <p className="text-3xl font-semibold">{total}</p>
            <p className="mt-1 text-xs text-slate-400">Total</p>
          </div>
        </div>
      </div>
      <ul className="mt-2 space-y-2 text-sm">
        {parts.map((part) => (
          <li key={part.key} className="flex items-center justify-between">
            <span className="inline-flex items-center gap-2 text-slate-600">
              <span className="h-2.5 w-2.5 rounded-full" style={{ background: part.color }} />
              {part.label}
            </span>
            <span className="font-medium">{part.value}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
