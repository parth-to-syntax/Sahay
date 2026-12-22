import { createContext, useCallback, useContext, useEffect, useState } from "react";

const SAAS_STORAGE_KEY = "sahay.saas.state.v4";

export const LAUNCH_PLANS = [
  {
    id: "starter",
    name: "Starter",
    monthlyPrice: 49,
    yearlyPrice: 39,
    employeeLimit: 50,
    aiMonthlyLimit: 500,
    tagline: "For small teams getting started with workforce intelligence.",
    features: [
      "Up to 50 employees",
      "Workforce overview",
      "Basic employee profiles",
      "Department-level insights",
      "Limited AI Copilot usage",
      "Basic meeting summaries",
      "Standard support",
    ],
  },
  {
    id: "growth",
    name: "Growth",
    monthlyPrice: 149,
    yearlyPrice: 119,
    employeeLimit: 200,
    aiMonthlyLimit: 2500,
    recommended: true,
    tagline: "For growing companies that need deeper workforce intelligence.",
    features: [
      "Up to 200 employees",
      "Everything in Starter",
      "Advanced workforce analytics",
      "Retention signal monitoring",
      "Meeting intelligence",
      "AI Copilot with higher usage limits",
      "Historical trends",
      "Multiple integrations",
      "Priority support",
    ],
  },
  {
    id: "business",
    name: "Business",
    monthlyPrice: 399,
    yearlyPrice: 319,
    employeeLimit: 500,
    aiMonthlyLimit: 10000,
    tagline: "For organizations requiring advanced people intelligence.",
    features: [
      "Up to 500 employees",
      "Everything in Growth",
      "Advanced analytics",
      "Organization-wide insights",
      "Enhanced administration",
      "Advanced access controls",
      "Custom reporting",
      "Higher AI usage limits",
      "Priority onboarding",
    ],
  },
];

const DEFAULT_STATE = {
  user: {
    name: "Parth Srivastava",
    email: "parth.srivastava660@gmail.com",
    role: "CHRO / Admin",
    department: "People Operations",
  },
  isAuthenticated: false,
  organizations: [
    {
      orgId: "org-live",
      name: "Primary Organization",
      size: "20-200",
      isDemo: false,
      planId: "growth",
      billingCycle: "monthly",
      goals: ["Retention Intelligence", "Meeting Preparation", "Burnout Monitoring"],
    },
  ],
  activeOrgId: "org-live",
  dateRange: "30d",
  lastSyncAt: null,
  reviewedInsights: {},
  teamMembers: [
    { id: "tm-1", name: "Parth Srivastava", email: "parth.srivastava660@gmail.com", role: "Owner", status: "Active" },
    { id: "tm-2", name: "People Ops Lead", email: "peopleops@sahay.demo", role: "HRBP", status: "Demo Seat" },
  ],
  orgSettings: {
    retentionDays: 90,
    anonymizeCopilot: true,
    humanReviewRequired: true,
    alertDigest: "daily",
    slackDigestEnabled: true,
    weeklyExecutiveReport: true,
  },
};

const SaasContext = createContext(null);

function loadInitialState() {
  try {
    const raw = window.localStorage.getItem(SAAS_STORAGE_KEY);
    if (!raw) return DEFAULT_STATE;
    const parsed = JSON.parse(raw);
    const cleanedOrgs = Array.isArray(parsed?.organizations)
      ? parsed.organizations.filter((org) => !org?.isDemo && org?.orgId !== "demo")
      : [];
    const organizations = cleanedOrgs.length > 0 ? cleanedOrgs : DEFAULT_STATE.organizations;
    const activeOrgId = organizations.some((org) => org.orgId === parsed?.activeOrgId)
      ? parsed.activeOrgId
      : organizations[0].orgId;
    return {
      ...DEFAULT_STATE,
      ...parsed,
      user: { ...DEFAULT_STATE.user, ...(parsed?.user || {}) },
      orgSettings: { ...DEFAULT_STATE.orgSettings, ...(parsed?.orgSettings || {}) },
      organizations,
      activeOrgId,
    };
  } catch {
    return DEFAULT_STATE;
  }
}

export function SaasProvider({ children }) {
  const [state, setState] = useState(loadInitialState);
  const [toasts, setToasts] = useState([]);

  useEffect(() => {
    try {
      window.localStorage.setItem(SAAS_STORAGE_KEY, JSON.stringify(state));
      if (state.user?.name) window.localStorage.setItem("userName", state.user.name);
      if (state.user?.email) window.localStorage.setItem("userEmail", state.user.email);
    } catch {
      // ignore storage errors
    }
  }, [state]);

  const dismissToast = useCallback((id) => {
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const pushToast = useCallback(
    ({ title, description = "", variant = "info", durationMs = 4200 }) => {
      const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      setToasts((prev) => [...prev.slice(-3), { id, title, description, variant }]);
      if (durationMs > 0) {
        setTimeout(() => dismissToast(id), durationMs);
      }
      return id;
    },
    [dismissToast]
  );

  const activeOrg =
    state.organizations.find((o) => o.orgId === state.activeOrgId) || state.organizations[0];

  const loginUser = useCallback((userPatch = {}) => {
    setState((prev) => ({
      ...prev,
      isAuthenticated: true,
      user: { ...prev.user, ...userPatch },
    }));
  }, []);

  const logoutUser = useCallback(() => {
    setState((prev) => ({
      ...prev,
      isAuthenticated: false,
    }));
  }, []);

  const createWorkspaceFromOnboarding = useCallback((payload) => {
    const cleanName = String(payload?.orgName || "").trim() || "New Organization";
    const orgId = payload?.useDemoWorkspace
      ? "demo"
      : cleanName.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "org-1";

    setState((prev) => {
      const exists = prev.organizations.some((o) => o.orgId === orgId);
      const nextOrgs = exists
        ? prev.organizations.map((o) =>
            o.orgId === orgId
              ? {
                  ...o,
                  size: payload?.companySize || o.size,
                  goals: Array.isArray(payload?.goals) ? payload.goals : o.goals,
                }
              : o
          )
        : [
            ...prev.organizations,
            {
              orgId,
              name: cleanName,
              size: payload?.companySize || "20-200",
              isDemo: Boolean(payload?.useDemoWorkspace),
              planId: payload?.planId || "growth",
              billingCycle: "monthly",
              goals: Array.isArray(payload?.goals) ? payload.goals : [],
            },
          ];

      return {
        ...prev,
        isAuthenticated: true,
        activeOrgId: orgId,
        organizations: nextOrgs,
        user: {
          ...prev.user,
          name: payload?.fullName || prev.user.name,
          email: payload?.email || prev.user.email,
        },
      };
    });
  }, []);

  const switchOrganization = useCallback((orgId) => {
    setState((prev) => ({ ...prev, activeOrgId: orgId }));
  }, []);

  const setDateRange = useCallback((dateRange) => {
    setState((prev) => ({ ...prev, dateRange }));
  }, []);

  const markSyncedNow = useCallback(() => {
    setState((prev) => ({ ...prev, lastSyncAt: new Date().toISOString() }));
  }, []);

  const setInsightReviewStatus = useCallback((insightId, status) => {
    setState((prev) => ({
      ...prev,
      reviewedInsights: {
        ...prev.reviewedInsights,
        [insightId]: { status, updatedAt: new Date().toISOString() },
      },
    }));
  }, []);

  const updateOrgSettings = useCallback((patch) => {
    setState((prev) => ({
      ...prev,
      orgSettings: { ...prev.orgSettings, ...patch },
    }));
  }, []);

  const updateActiveOrg = useCallback((patch) => {
    setState((prev) => ({
      ...prev,
      organizations: prev.organizations.map((o) =>
        o.orgId === prev.activeOrgId ? { ...o, ...patch } : o
      ),
    }));
  }, []);

  return (
    <SaasContext.Provider
      value={{
        ...state,
        activeOrg,
        toasts,
        pushToast,
        dismissToast,
        loginUser,
        logoutUser,
        createWorkspaceFromOnboarding,
        switchOrganization,
        setDateRange,
        markSyncedNow,
        setInsightReviewStatus,
        updateOrgSettings,
        updateActiveOrg,
      }}
    >
      {children}
    </SaasContext.Provider>
  );
}

export function useSaas() {
  const ctx = useContext(SaasContext);
  if (!ctx) throw new Error("useSaas must be used inside SaasProvider");
  return ctx;
}
