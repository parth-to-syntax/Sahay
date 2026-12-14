import {
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";

export function SentimentChart({ data = [], trendData = [], title = "Workforce Health & Sentiment" }) {
  const hasTrend = Array.isArray(trendData) && trendData.length > 0;

  return (
    <div className="sahay-card p-5 lg:col-span-2 flex flex-col">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
        <div>
          <h3 className="text-[15px] font-semibold text-[var(--sahay-heading)]">{title}</h3>
          <p className="text-[12px] text-[var(--sahay-muted)]">
            {hasTrend
              ? "Aggregated health and sentiment trajectory across monitored profiles"
              : "Distribution across Positive, Neutral, and Negative sentiment bands"}
          </p>
        </div>
      </div>

      <div className="h-[270px] w-full">
        {!hasTrend && data.length === 0 ? (
          <div className="h-full w-full flex items-center justify-center text-[13px] text-[var(--sahay-muted)] border border-dashed border-[var(--sahay-border)] rounded-lg">
            No workforce sentiment telemetry available yet.
          </div>
        ) : hasTrend ? (
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={trendData} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
              <defs>
                <linearGradient id="sahayHealthFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.28} />
                  <stop offset="95%" stopColor="#3b82f6" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--sahay-border)" />
              <XAxis
                dataKey="label"
                axisLine={false}
                tickLine={false}
                tick={{ fill: "var(--sahay-muted)", fontSize: 12 }}
              />
              <YAxis
                domain={[0, 100]}
                axisLine={false}
                tickLine={false}
                tick={{ fill: "var(--sahay-muted)", fontSize: 12 }}
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: "var(--sahay-surface)",
                  border: "1px solid var(--sahay-border)",
                  borderRadius: "10px",
                  color: "var(--sahay-heading)",
                  fontSize: "12px",
                }}
              />
              <Area
                type="monotone"
                dataKey="health"
                name="Health Score"
                stroke="#2563eb"
                strokeWidth={2}
                fill="url(#sahayHealthFill)"
              />
              <Area
                type="monotone"
                dataKey="sentiment"
                name="Sentiment"
                stroke="#0ea5e9"
                strokeWidth={1.75}
                fillOpacity={0}
              />
            </AreaChart>
          </ResponsiveContainer>
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--sahay-border)" />
              <XAxis
                dataKey="name"
                axisLine={false}
                tickLine={false}
                tick={{ fill: "var(--sahay-muted)", fontSize: 12 }}
              />
              <YAxis
                axisLine={false}
                tickLine={false}
                tick={{ fill: "var(--sahay-muted)", fontSize: 12 }}
              />
              <Tooltip
                cursor={{ fill: "var(--sahay-surface-secondary)" }}
                contentStyle={{
                  backgroundColor: "var(--sahay-surface)",
                  border: "1px solid var(--sahay-border)",
                  borderRadius: "10px",
                  color: "var(--sahay-heading)",
                  fontSize: "12px",
                }}
              />
              <Bar dataKey="value" name="Employees" fill="#2563eb" radius={[6, 6, 0, 0]} maxBarSize={44} />
            </BarChart>
          </ResponsiveContainer>
        )}
      </div>
    </div>
  );
}
