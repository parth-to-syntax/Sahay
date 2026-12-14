import { Building2, Mail, ShieldCheck, UserCircle } from "lucide-react";
import { useSaas } from "../context/SaasContext";
import { PageHeader } from "../components/ui/PageHeader";
import { StatusBadge } from "../components/ui/StatusBadge";
import { EmployeeAvatar } from "../components/ui/EmployeeAvatar";

export function Profile() {
  const { user, activeOrg } = useSaas();

  return (
    <div className="max-w-3xl space-y-6">
      <PageHeader
        title="Account Profile"
        subtitle="Manage your workspace identity and organization membership."
      />

      <div className="sahay-card p-6 space-y-6">
        <div className="flex flex-wrap items-center gap-4">
          <EmployeeAvatar name={user?.name} size="lg" />
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-[20px] font-semibold text-[var(--sahay-heading)]">{user?.name}</h2>
              <StatusBadge variant="primary">{user?.role || "Admin"}</StatusBadge>
            </div>
            <p className="text-[13px] text-[var(--sahay-muted)] mt-0.5">{user?.department || "People Operations"}</p>
          </div>
        </div>

        <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-4 border-t border-[var(--sahay-border)] text-[13px]">
          <div className="sahay-card-muted p-4 space-y-1">
            <dt className="inline-flex items-center gap-1.5 text-[var(--sahay-muted)]">
              <Mail className="w-3.5 h-3.5" /> Email
            </dt>
            <dd className="font-medium text-[var(--sahay-heading)]">{user?.email}</dd>
          </div>

          <div className="sahay-card-muted p-4 space-y-1">
            <dt className="inline-flex items-center gap-1.5 text-[var(--sahay-muted)]">
              <Building2 className="w-3.5 h-3.5" /> Active Workspace
            </dt>
            <dd className="font-medium text-[var(--sahay-heading)]">{activeOrg?.name}</dd>
          </div>

          <div className="sahay-card-muted p-4 space-y-1">
            <dt className="inline-flex items-center gap-1.5 text-[var(--sahay-muted)]">
              <UserCircle className="w-3.5 h-3.5" /> Access Scope
            </dt>
            <dd className="font-medium text-[var(--sahay-heading)]">
              {activeOrg?.isDemo ? "Isolated Sample Demo Mode" : "Live Organization Tenant"}
            </dd>
          </div>

          <div className="sahay-card-muted p-4 space-y-1">
            <dt className="inline-flex items-center gap-1.5 text-[var(--sahay-muted)]">
              <ShieldCheck className="w-3.5 h-3.5" /> Governance Role
            </dt>
            <dd className="font-medium text-[var(--sahay-heading)]">Human Review Authorized</dd>
          </div>
        </dl>
      </div>
    </div>
  );
}
