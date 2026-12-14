import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer, Legend } from "recharts";

const COLORS = ["#2563eb", "#3b82f6", "#0ea5e9", "#6366f1", "#64748b"];

export function DepartmentPieChart({ data = [] }) {
  return (
    <div className="sahay-card p-5 flex flex-col">
      <div className="mb-4">
        <h3 className="text-[15px] font-semibold text-[var(--sahay-heading)]">
          Department Intelligence
        </h3>
        <p className="text-[12px] text-[var(--sahay-muted)]">
          Distribution of monitored workforce by department
        </p>
      </div>

      <div className="h-[270px] w-full">
        {data.length === 0 ? (
          <div className="h-full w-full flex items-center justify-center text-[13px] text-[var(--sahay-muted)] border border-dashed border-[var(--sahay-border)] rounded-lg">
            No department breakdown available.
          </div>
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={data}
                cx="50%"
                cy="44%"
                innerRadius={56}
                outerRadius={84}
                paddingAngle={2}
                dataKey="value"
              >
                {data.map((entry, index) => (
                  <Cell key={`cell-${entry.name}-${index}`} fill={COLORS[index % COLORS.length]} />
                ))}
              </Pie>
              <Tooltip
                contentStyle={{
                  backgroundColor: "var(--sahay-surface)",
                  border: "1px solid var(--sahay-border)",
                  borderRadius: "10px",
                  color: "var(--sahay-heading)",
                  fontSize: "12px",
                }}
              />
              <Legend verticalAlign="bottom" height={34} iconType="circle" />
            </PieChart>
          </ResponsiveContainer>
        )}
      </div>
    </div>
  );
}
