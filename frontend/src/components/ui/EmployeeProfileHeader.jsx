import { Briefcase, Calendar, Mail, RefreshCw, UserCheck } from "lucide-react";
import { EmployeeAvatar } from "./EmployeeAvatar";
import { StatusBadge, mapRiskToVariant } from "./StatusBadge";

export function EmployeeProfileHeader({ employee, onRefresh, isRefreshing = false }) {
  if (!employee) return null;

  return (
    <div className="sahay-card p-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-start sm:items-center gap-4">
          <EmployeeAvatar name={employee.name} size="lg" />
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="text-[22px] font-semibold text-[var(--sahay-heading)]">{employee.name}</h1>
              <StatusBadge variant={mapRiskToVariant(employee.riskLevel || employee.risk)} dot>
                {employee.riskLevel || employee.risk || "Low"} Attention
              </StatusBadge>
            </div>
            <p className="text-[13.5px] text-[var(--sahay-muted)] mt-0.5">
              {employee.role} · {employee.dept}
            </p>
            <div className="mt-2.5 flex flex-wrap items-center gap-x-5 gap-y-1.5 text-[12px] text-[var(--sahay-muted)]">
              <span className="inline-flex items-center gap-1.5">
                <Mail className="w-3.5 h-3.5" /> {employee.email}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <UserCheck className="w-3.5 h-3.5" /> Manager: {employee.manager || "Unassigned"}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5" /> Joined: {employee.joinDate || "-"}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Briefcase className="w-3.5 h-3.5" /> Synced: {employee.updatedAt ? new Date(employee.updatedAt).toLocaleDateString() : "Latest"}
              </span>
            </div>
          </div>
        </div>

        {onRefresh && (
          <button
            type="button"
            onClick={onRefresh}
            disabled={isRefreshing}
            className="sahay-btn-secondary inline-flex items-center gap-1.5 px-3.5 py-2 shrink-0 disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? "animate-spin" : ""}`} />
            {isRefreshing ? "Refreshing..." : "Refresh Analysis"}
          </button>
        )}
      </div>
    </div>
  );
}
