import {
  ResponsiveContainer,
  LineChart,
  Line,
  CartesianGrid,
  XAxis,
  YAxis,
  Tooltip,
} from "recharts";

function formatShortDate(value, index) {
  const raw = String(value || "").trim();
  if (!raw) return `#${index + 1}`;
  const date = new Date(raw);
  if (Number.isNaN(date.getTime())) return `#${index + 1}`;
  return date.toLocaleDateString(undefined, { month: "short", day: "numeric" });
}

export function HistoryTrendChart({ title, data, lines = [], emptyText = "No trend data yet." }) {
  const rows = Array.isArray(data) ? data : [];

  return (
    <div className="sahay-card p-5">
      <h4 className="text-[14.5px] font-semibold text-[var(--sahay-heading)] mb-4">{title}</h4>
      {rows.length === 0 ? (
        <div className="text-[13px] text-[var(--sahay-muted)] border border-dashed border-[var(--sahay-border)] rounded-lg px-4 py-8 text-center">
          {emptyText}
        </div>
      ) : (
        <div className="h-64">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={rows} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
              <CartesianGrid stroke="var(--sahay-border)" strokeDasharray="3 3" vertical={false} />
              <XAxis
                dataKey="xLabel"
                tick={{ fill: "var(--sahay-muted)", fontSize: 12 }}
                tickLine={false}
                axisLine={false}
              />
              <YAxis
                domain={[0, 100]}
                tick={{ fill: "var(--sahay-muted)", fontSize: 12 }}
                tickLine={false}
                axisLine={false}
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: "var(--sahay-surface)",
                  border: "1px solid var(--sahay-border)",
                  borderRadius: "10px",
                  color: "var(--sahay-heading)",
                  fontSize: "12px",
                }}
                labelFormatter={(_label, payload) => {
                  const row = payload?.[0]?.payload || {};
                  return row?.analyzedAt || row?.xLabel || "";
                }}
              />
              {lines.map((line) => (
                <Line
                  key={line.key}
                  type="monotone"
                  dataKey={line.key}
                  name={line.label || line.key}
                  stroke={line.color || "#2563eb"}
                  strokeWidth={2}
                  dot={false}
                  connectNulls
                />
              ))}
            </LineChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  );
}

export function mapHistoryRowsForChart(rows = []) {
  return rows.map((row, index) => ({
    ...row,
    xLabel: formatShortDate(row?.analyzedAt, index),
  }));
}
