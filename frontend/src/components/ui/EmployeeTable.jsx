import { ArrowUpDown, RefreshCw } from "lucide-react";
import { EmployeeAvatar } from "./EmployeeAvatar";
import { StatusBadge, mapRiskToVariant } from "./StatusBadge";

export function EmployeeTable({
  employees = [],
  sortKey,
  sortDir,
  onSort,
  onSelectEmployee,
  onRefreshEmployee,
  refreshingByEmail = {},
  getRefreshLabel,
}) {
  const columns = [
    { key: "name", label: "Employee" },
    { key: "dept", label: "Department" },
    { key: "manager", label: "Manager" },
    { key: "joinDate", label: "Tenure / Joined" },
    { key: "healthScore", label: "Health" },
    { key: "risk", label: "Signal" },
  ];

  return (
    <div className="sahay-card overflow-hidden">
      <div className="overflow-x-auto">
        <table className="min-w-full divide-y divide-[var(--sahay-border)]">
          <thead className="bg-[var(--sahay-surface-secondary)]">
            <tr>
              {columns.map((col) => (
                <th
                  key={col.key}
                  scope="col"
                  className="px-4 py-3 text-left text-[11px] font-semibold uppercase tracking-wider text-[var(--sahay-muted)]"
                >
                  <button
                    type="button"
                    onClick={() => onSort?.(col.key)}
                    className="inline-flex items-center gap-1 hover:text-[var(--sahay-heading)]"
                  >
                    {col.label}
                    <ArrowUpDown
                      className={`w-3 h-3 ${sortKey === col.key ? "text-[var(--sahay-primary)]" : "opacity-40"}`}
                      aria-hidden="true"
                    />
                  </button>
                </th>
              ))}
              <th
                scope="col"
                className="px-4 py-3 text-left text-[11px] font-semibold uppercase tracking-wider text-[var(--sahay-muted)]"
              >
                Last Activity
              </th>
              <th
                scope="col"
                className="px-4 py-3 text-right text-[11px] font-semibold uppercase tracking-wider text-[var(--sahay-muted)]"
              >
                Actions
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--sahay-border)]">
            {employees.map((person) => {
              const email = String(person?.email || "").toLowerCase();
              const isRefreshing = Boolean(refreshingByEmail[email]);
              const healthVal = Number(person?.healthScore ?? person?.score);
              const sentVal = Number(person?.sentimentScoreRaw);

              return (
                <tr
                  key={person.id || email}
                  onClick={() => email && onSelectEmployee?.(person)}
                  className="hover:bg-[var(--sahay-accent-soft)] cursor-pointer transition-colors"
                >
                  <td className="px-4 py-3 whitespace-nowrap">
                    <div className="flex items-center gap-3">
                      <EmployeeAvatar name={person.name} size="sm" />
                      <div className="min-w-0">
                        <div className="text-[13.5px] font-medium text-[var(--sahay-heading)]">{person.name}</div>
                        <div className="text-[11.5px] text-[var(--sahay-muted)] truncate max-w-[160px]">
                          {person.role || email}
                        </div>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap text-[13px] text-[var(--sahay-body)]">
                    {person.dept || "-"}
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap text-[12.5px] text-[var(--sahay-muted)]">
                    {person.manager || "-"}
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap text-[12.5px] text-[var(--sahay-muted)] tabular-nums">
                    {person.joinDate || "-"}
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap text-[13px] tabular-nums">
                    <span className="font-semibold text-[var(--sahay-heading)]">
                      {Number.isFinite(healthVal) ? `${Math.round(healthVal)}/100` : "--"}
                    </span>
                    <span className="block text-[11px] text-[var(--sahay-muted)]">
                      Sentiment: {Number.isFinite(sentVal) ? `${Math.round(sentVal)}` : "--"}
                    </span>
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap">
                    <StatusBadge variant={mapRiskToVariant(person.risk)} dot>
                      {person.risk || "Low"}
                    </StatusBadge>
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap text-[12px] text-[var(--sahay-muted)]">
                    <div>{person.lastMeeting || "-"}</div>
                    <div className="text-[11px]">{person.totalMeetings || 0} meetings</div>
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap text-right">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onRefreshEmployee?.(person);
                      }}
                      disabled={!email || isRefreshing}
                      className="sahay-btn-secondary inline-flex items-center gap-1.5 px-2.5 py-1 text-[11.5px] disabled:opacity-50"
                    >
                      <RefreshCw className={`w-3 h-3 ${isRefreshing ? "animate-spin" : ""}`} />
                      {getRefreshLabel ? getRefreshLabel(email) : "Refresh"}
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
