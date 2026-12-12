import { DEMO_PERSONAS, MOCK_ALERTS, MOCK_FOOTPRINTS } from "./mock/personas";
import type {
  AlertItem,
  AlertRespondPayload,
  AlertRespondResult,
  BankSignalResponse,
  DisputeCase,
  FootprintResponse,
  IdentityCheck,
  MinistryCode,
  NbcInstitutionSummary,
  PersonProfile,
  SignalStatus,
  SimulateCheckPayload,
  SimulateCheckResult,
} from "./types";

const STORAGE_KEY = "camtrace_fe1_mock_state_v2";
const ACTIVE_PERSON_KEY = "camtrace_active_person";

interface PersistedMockState {
  alertResponses: Record<
    string,
    {
      response: "me" | "not_me";
      reason?: string;
      caseId?: string;
      routedTo?: MinistryCode;
      caseStatus?: "SUBMITTED" | "ROUTED";
      respondedAt: string;
    }
  >;
  disputes: Record<string, DisputeCase>;
  lostModeOverrides: Record<string, boolean>;
  signalOverrides: Record<string, { status: SignalStatus; since: string }>;
  extraChecks: Record<string, IdentityCheck[]>;
  extraAlerts: Record<string, AlertItem[]>;
}

const EMPTY_STATE: PersistedMockState = {
  alertResponses: {},
  disputes: {},
  lostModeOverrides: {},
  signalOverrides: {},
  extraChecks: {},
  extraAlerts: {},
};

const BASE_NBC_SUMMARY: NbcInstitutionSummary[] = [
  {
    institutionId: "org-wallet-x",
    institution: "Wallet X",
    institution_kh: "កាបូបអេឡិចត្រូនិក Wallet X",
    kind: "E_WALLET",
    checks: 142,
    disputes: 19,
    disputeRate: 13.4,
    trend: "SPIKE",
  },
  {
    institutionId: "org-fastcash",
    institution: "FastCash MFI",
    institution_kh: "គ្រឹះស្ថាន FastCash MFI",
    kind: "MFI",
    checks: 96,
    disputes: 7,
    disputeRate: 7.3,
    trend: "WATCH",
  },
  {
    institutionId: "org-quickpay",
    institution: "QuickPay Wallet",
    institution_kh: "កាបូប QuickPay",
    kind: "E_WALLET",
    checks: 215,
    disputes: 5,
    disputeRate: 2.3,
    trend: "NORMAL",
  },
  {
    institutionId: "org-acleda",
    institution: "ACLEDA Bank",
    institution_kh: "ធនាគារ អេស៊ីលីដា",
    kind: "BANK",
    checks: 684,
    disputes: 3,
    disputeRate: 0.4,
    trend: "NORMAL",
  },
  {
    institutionId: "org-aba",
    institution: "ABA Bank",
    institution_kh: "ធនាគារ ABA",
    kind: "BANK",
    checks: 912,
    disputes: 2,
    disputeRate: 0.2,
    trend: "NORMAL",
  },
];

export const SIMULATOR_INSTITUTIONS = [
  { id: "org-wallet-x", name: "Wallet X", kind: "E_WALLET" as const },
  { id: "org-fastcash", name: "FastCash MFI", kind: "MFI" as const },
  { id: "org-quickpay", name: "QuickPay Wallet", kind: "E_WALLET" as const },
  { id: "org-aba", name: "ABA Bank", kind: "BANK" as const },
];

function isMockMode(): boolean {
  return process.env.NEXT_PUBLIC_USE_FRONTEND_MOCK !== "false";
}

function readState(): PersistedMockState {
  if (typeof window === "undefined") return EMPTY_STATE;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return EMPTY_STATE;
    const parsed = JSON.parse(raw) as Partial<PersistedMockState>;
    return {
      alertResponses: parsed.alertResponses ?? {},
      disputes: parsed.disputes ?? {},
      lostModeOverrides: parsed.lostModeOverrides ?? {},
      signalOverrides: parsed.signalOverrides ?? {},
      extraChecks: parsed.extraChecks ?? {},
      extraAlerts: parsed.extraAlerts ?? {},
    };
  } catch {
    return EMPTY_STATE;
  }
}

function writeState(next: PersistedMockState): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage quota errors in demo mode
  }
}

export function resetDemoState(): void {
  if (typeof window === "undefined") return;
  window.localStorage.removeItem(STORAGE_KEY);
}

export function getLastActivePersonId(): string {
  if (typeof window === "undefined") return "dara";
  try {
    return window.localStorage.getItem(ACTIVE_PERSON_KEY) || "dara";
  } catch {
    return "dara";
  }
}

export function setLastActivePersonId(personId: string): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(ACTIVE_PERSON_KEY, personId);
  } catch {
    // Ignore
  }
}

export function getDemoPersonas(): PersonProfile[] {
  const state = readState();
  return DEMO_PERSONAS.map((p) => {
    const lostMode = state.lostModeOverrides[p.id] ?? p.lost_mode;
    const signalOverride = state.signalOverrides[p.id]?.status;
    const signalStatus =
      signalOverride ?? (lostMode && p.signal_status === "CLEAR" ? "LOST" : p.signal_status);

    return {
      ...p,
      lost_mode: lostMode,
      signal_status: signalStatus,
    };
  });
}

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * GET /api/footprint/:personId
 */
export async function fetchFootprint(personId: string): Promise<FootprintResponse | null> {
  if (!isMockMode()) {
    const res = await fetch(`/api/footprint/${encodeURIComponent(personId)}`, {
      cache: "no-store",
    });
    if (!res.ok) {
      if (res.status === 404) return null;
      throw new Error(`Failed to fetch footprint (${res.status})`);
    }
    return (await res.json()) as FootprintResponse;
  }

  await delay(180);
  const base = MOCK_FOOTPRINTS[personId];
  if (!base) return null;

  const state = readState();
  const lostMode = state.lostModeOverrides[personId] ?? base.person.lost_mode;
  const signalStatus =
    state.signalOverrides[personId]?.status ??
    (lostMode && base.person.signal_status === "CLEAR" ? "LOST" : base.person.signal_status);

  const extraChecks = state.extraChecks[personId] ?? [];

  return {
    ...base,
    checks: [...extraChecks, ...base.checks],
    lastSyncedAt: new Date().toISOString(),
    person: {
      ...base.person,
      lost_mode: lostMode,
      signal_status: signalStatus,
      identity_status:
        signalStatus === "DISPUTED"
          ? "DISPUTED"
          : lostMode
            ? "LOST_REPORTED"
            : base.person.identity_status,
    },
  };
}

/**
 * GET /api/alerts/:personId
 */
export async function fetchAlerts(personId: string): Promise<AlertItem[]> {
  if (!isMockMode()) {
    const res = await fetch(`/api/alerts/${encodeURIComponent(personId)}`, {
      cache: "no-store",
    });
    if (!res.ok) {
      throw new Error(`Failed to fetch alerts (${res.status})`);
    }
    return (await res.json()) as AlertItem[];
  }

  await delay(150);
  const state = readState();
  const baseList = MOCK_ALERTS[personId] ?? [];
  const simulatedList = state.extraAlerts[personId] ?? [];
  const combined = [...simulatedList, ...baseList];

  return combined.map((item) => {
    const saved = state.alertResponses[item.id];
    if (!saved) return item;
    return {
      ...item,
      response: saved.response,
      reason: saved.reason,
      caseId: saved.caseId,
      caseStatus: saved.caseStatus,
    };
  });
}

export async function fetchAlertById(
  personId: string,
  alertId: string
): Promise<AlertItem | null> {
  const alerts = await fetchAlerts(personId);
  return alerts.find((a) => a.id === alertId) ?? null;
}

/**
 * POST /api/alerts/:alertId/respond
 */
export async function respondToAlert(
  personId: string,
  alert: AlertItem,
  payload: AlertRespondPayload
): Promise<AlertRespondResult> {
  if (!isMockMode()) {
    const res = await fetch(`/api/alerts/${encodeURIComponent(alert.id)}/respond`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    if (!res.ok) {
      throw new Error(`Failed to submit alert response (${res.status})`);
    }
    return (await res.json()) as AlertRespondResult;
  }

  await delay(300);
  const state = readState();
  const nowIso = new Date().toISOString();

  if (payload.response === "me") {
    state.alertResponses[alert.id] = {
      response: "me",
      reason: payload.reason,
      respondedAt: nowIso,
    };
    writeState(state);
    return {
      alertId: alert.id,
      response: "me",
      createdAt: nowIso,
    };
  }

  const hash = alert.id.split("").reduce((acc, ch) => acc + ch.charCodeAt(0), 0);
  const caseNumber = String(400 + (hash % 550)).padStart(4, "0");
  const caseId = `CT-${alert.routedTo}-2026-${caseNumber}`;

  state.alertResponses[alert.id] = {
    response: "not_me",
    reason: payload.reason,
    caseId,
    routedTo: alert.routedTo,
    caseStatus: "ROUTED",
    respondedAt: nowIso,
  };
  state.signalOverrides[personId] = {
    status: "DISPUTED",
    since: nowIso,
  };

  state.disputes[caseId] = {
    caseId,
    personId,
    alertId: alert.id,
    title: alert.title,
    title_kh: alert.title_kh,
    routedTo: alert.routedTo,
    alsoNotify: alert.alsoNotify,
    status: "ROUTED",
    createdAt: nowIso,
    reason: payload.reason,
    signalStatus: "DISPUTED",
    history: [
      {
        at: nowIso,
        label: 'Citizen submitted "This was not me" via CamTrace',
        label_kh: "ពលរដ្ឋបានដាក់របាយការណ៍ «នេះមិនមែនជាខ្ញុំទេ» តាម CamTrace",
        actor: "CamDigiKey Verified Owner",
        done: true,
      },
      {
        at: nowIso,
        label: "Disputed-ID signal published on CamDX for banks & e-wallets",
        label_kh: "សញ្ញា DISPUTED ត្រូវបានផ្សាយលើ CamDX សម្រាប់ធនាគារទាំងអស់",
        actor: "CamTrace Fraud Shield",
        done: true,
      },
      {
        at: nowIso,
        label: `Case routed securely to ${alert.routedTo}${
          alert.alsoNotify?.length ? ` (+ ${alert.alsoNotify.join(", ")})` : ""
        }`,
        label_kh: `សំណុំរឿងត្រូវបានបញ្ជូនទៅ ${alert.routedTo}`,
        actor: "CamDX Gateway",
        done: true,
      },
      {
        at: nowIso,
        label: `${alert.routedTo} officer verification & record review`,
        label_kh: `មន្ត្រី ${alert.routedTo} កំពុងពិនិត្យកំណត់ត្រា`,
        actor: alert.routedTo,
        done: false,
      },
    ],
  };

  writeState(state);

  return {
    alertId: alert.id,
    response: "not_me",
    caseId,
    routedTo: alert.routedTo,
    status: "ROUTED",
    signalStatus: "DISPUTED",
    createdAt: nowIso,
  };
}

/**
 * GET /api/disputes/:caseId
 */
export async function fetchDisputeCase(caseId: string): Promise<DisputeCase | null> {
  if (!isMockMode()) {
    const res = await fetch(`/api/disputes/${encodeURIComponent(caseId)}`, {
      cache: "no-store",
    });
    if (!res.ok) {
      if (res.status === 404) return null;
      throw new Error(`Failed to fetch dispute (${res.status})`);
    }
    return (await res.json()) as DisputeCase;
  }

  await delay(160);
  const state = readState();
  return state.disputes[caseId] ?? null;
}

/**
 * GET /api/signal/:idNumber
 */
export async function fetchBankSignal(idNumber: string): Promise<BankSignalResponse> {
  const cleanId = idNumber.trim();
  if (!isMockMode()) {
    const res = await fetch(`/api/signal/${encodeURIComponent(cleanId)}`, {
      cache: "no-store",
    });
    if (!res.ok) {
      throw new Error(`Failed to check signal (${res.status})`);
    }
    return (await res.json()) as BankSignalResponse;
  }

  await delay(260);
  const state = readState();
  const matched = DEMO_PERSONAS.find((p) => p.id_number === cleanId);

  if (!matched) {
    return {
      idNumber: cleanId,
      status: "CLEAR",
      recommendation: "ALLOW",
      checkedAt: new Date().toISOString(),
    };
  }

  const lostMode = state.lostModeOverrides[matched.id] ?? matched.lost_mode;
  const override = state.signalOverrides[matched.id];
  const status: SignalStatus =
    override?.status ??
    (lostMode && matched.signal_status === "CLEAR" ? "LOST" : matched.signal_status);

  const since =
    override?.since ??
    (status === "LOST"
      ? MOCK_FOOTPRINTS[matched.id]?.lostReports[0]?.reported_at
      : undefined);

  return {
    idNumber: cleanId,
    status,
    since,
    recommendation:
      status === "DISPUTED" ? "BLOCK" : status === "LOST" ? "HOLD_VERIFY" : "ALLOW",
    checkedAt: new Date().toISOString(),
    matchedPersonaHint: matched.full_name,
  };
}

/**
 * POST /api/simulate/check
 * Demo-only trigger: appends a new eKYC check and runs risk rules in mock mode.
 */
export async function simulateBankCheck(
  payload: SimulateCheckPayload
): Promise<SimulateCheckResult> {
  if (!isMockMode()) {
    const res = await fetch("/api/simulate/check", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    if (!res.ok) {
      throw new Error(`Failed to simulate check (${res.status})`);
    }
    return (await res.json()) as SimulateCheckResult;
  }

  await delay(320);
  const state = readState();
  const base = MOCK_FOOTPRINTS[payload.personId];
  if (!base) {
    throw new Error("Selected persona does not exist.");
  }

  const nowIso = new Date().toISOString();
  const checkId = `chk-sim-${Date.now()}`;
  const livenessScore = Math.max(0.25, Math.min(0.99, Number((payload.faceScore + 0.08).toFixed(2))));
  const isLost = state.lostModeOverrides[payload.personId] ?? base.person.lost_mode;
  const isLowFace = payload.faceScore < 0.6;
  const doc = base.documents[0];

  const newCheck: IdentityCheck = {
    id: checkId,
    requester_id: payload.requesterId,
    requester_name: payload.requesterName,
    requester_kind: payload.requesterKind ?? "E_WALLET",
    check_type: "EKYC_FACE",
    purpose: payload.purpose ?? "E_WALLET",
    checked_at: nowIso,
    score: payload.faceScore,
    face_moi_score: payload.faceScore,
    liveness_score: livenessScore,
    incorrect_fields: isLowFace ? ["face_match_below_threshold"] : [],
    document_id: doc?.id ?? "doc-1",
    flagged: isLost || isLowFace,
  };

  const createdAlerts: AlertItem[] = [];

  if (isLost) {
    createdAlerts.push({
      id: `alert-sim-lost-${Date.now()}`,
      personId: payload.personId,
      rule: "USED_AFTER_LOST",
      level: "HIGH",
      title: `${payload.requesterName} checked your reported-lost ID`,
      title_kh: `${payload.requesterName} បានផ្ទៀងផ្ទាត់អត្តសញ្ញាណប័ណ្ណដែលបានបាត់`,
      detail: `Simulated live eKYC check by ${payload.requesterName} while Lost Mode is active (face match ${Math.round(
        payload.faceScore * 100
      )}%).`,
      detail_kh: `ការផ្ទៀងផ្ទាត់ eKYC ថ្មីពី ${payload.requesterName} ខណៈមុខងារបាត់ ID កំពុងបើក (មុខត្រូវ ${Math.round(
        payload.faceScore * 100
      )}%)។`,
      recordRef: { type: "identity_verification", id: checkId },
      routedTo: "MOI",
      alsoNotify: ["NBC"],
      createdAt: nowIso,
      response: null,
      evidence: {
        institutionName: payload.requesterName,
        checkType: "eKYC Face Verification",
        purpose: "E-Wallet / Account Onboarding",
        checkedAt: nowIso,
        faceMoiScore: payload.faceScore,
        livenessScore,
        reportedLostAt: base.lostReports[0]?.reported_at ?? nowIso,
        documentNumber: base.person.id_number,
      },
    });
  }

  if (isLowFace) {
    createdAlerts.push({
      id: `alert-sim-face-${Date.now() + 1}`,
      personId: payload.personId,
      rule: "FAILED_FACE_MATCH",
      level: "HIGH",
      title: `Low face match (${Math.round(payload.faceScore * 100)}%) at ${payload.requesterName}`,
      title_kh: `ការផ្ទៀងផ្ទាត់មុខទាប (${Math.round(payload.faceScore * 100)}%) នៅ ${payload.requesterName}`,
      detail: `Selfie submitted to ${payload.requesterName} scored ${Math.round(
        payload.faceScore * 100
      )}%, below the 60% MOI threshold.`,
      detail_kh: `រូបភាពមុខដែលផ្ញើទៅ ${payload.requesterName} ទទួលបាន ${Math.round(
        payload.faceScore * 100
      )}% ទាបជាងកម្រិត 60% របស់ MOI។`,
      recordRef: { type: "identity_verification", id: checkId },
      routedTo: "MOI",
      alsoNotify: ["NBC"],
      createdAt: nowIso,
      response: null,
      evidence: {
        institutionName: payload.requesterName,
        checkType: "eKYC Face Verification",
        purpose: "Account Onboarding",
        checkedAt: nowIso,
        faceMoiScore: payload.faceScore,
        livenessScore,
        incorrectFields: ["face_match_below_threshold"],
        documentNumber: base.person.id_number,
      },
    });
  }

  if (!isLost && !isLowFace) {
    createdAlerts.push({
      id: `alert-sim-info-${Date.now() + 2}`,
      personId: payload.personId,
      rule: "UNKNOWN_APPLICATION",
      level: "CONFIRM",
      title: `${payload.requesterName} just verified your ID`,
      title_kh: `${payload.requesterName} ទើបតែផ្ទៀងផ្ទាត់អត្តសញ្ញាណប័ណ្ណរបស់អ្នក`,
      detail: `New eKYC check by ${payload.requesterName} with ${Math.round(
        payload.faceScore * 100
      )}% face match. Confirm whether this was you.`,
      detail_kh: `ការផ្ទៀងផ្ទាត់ថ្មីដោយ ${payload.requesterName} (មុខត្រូវ ${Math.round(
        payload.faceScore * 100
      )}%)។ សូមបញ្ជាក់ថាតើជាអ្នកឬទេ។`,
      recordRef: { type: "identity_verification", id: checkId },
      routedTo: "MOI",
      alsoNotify: ["NBC"],
      createdAt: nowIso,
      response: null,
      evidence: {
        institutionName: payload.requesterName,
        checkType: "eKYC Face Verification",
        purpose: "Account Onboarding",
        checkedAt: nowIso,
        faceMoiScore: payload.faceScore,
        livenessScore,
        documentNumber: base.person.id_number,
      },
    });
  }

  state.extraChecks[payload.personId] = [newCheck, ...(state.extraChecks[payload.personId] ?? [])];
  state.extraAlerts[payload.personId] = [
    ...createdAlerts,
    ...(state.extraAlerts[payload.personId] ?? []),
  ];
  writeState(state);

  return {
    check: newCheck,
    alertsCreated: createdAlerts,
  };
}

/**
 * GET /api/nbc/summary
 */
export async function fetchNbcSummary(): Promise<NbcInstitutionSummary[]> {
  if (!isMockMode()) {
    const res = await fetch("/api/nbc/summary", { cache: "no-store" });
    if (!res.ok) {
      throw new Error(`Failed to fetch NBC summary (${res.status})`);
    }
    return (await res.json()) as NbcInstitutionSummary[];
  }

  await delay(180);
  const state = readState();

  const extraChecksByOrg: Record<string, number> = {};
  Object.values(state.extraChecks).forEach((checks) => {
    checks.forEach((chk) => {
      extraChecksByOrg[chk.requester_id] = (extraChecksByOrg[chk.requester_id] ?? 0) + 1;
    });
  });

  const extraDisputesByOrg: Record<string, number> = {};
  Object.values(state.disputes).forEach((d) => {
    const lower = d.title.toLowerCase();
    if (lower.includes("wallet x")) {
      extraDisputesByOrg["org-wallet-x"] = (extraDisputesByOrg["org-wallet-x"] ?? 0) + 1;
    } else if (lower.includes("fastcash")) {
      extraDisputesByOrg["org-fastcash"] = (extraDisputesByOrg["org-fastcash"] ?? 0) + 1;
    } else if (lower.includes("quickpay")) {
      extraDisputesByOrg["org-quickpay"] = (extraDisputesByOrg["org-quickpay"] ?? 0) + 1;
    } else if (lower.includes("aba")) {
      extraDisputesByOrg["org-aba"] = (extraDisputesByOrg["org-aba"] ?? 0) + 1;
    }
  });

  return BASE_NBC_SUMMARY.map((row) => {
    const checks = row.checks + (extraChecksByOrg[row.institutionId] ?? 0);
    const disputes = row.disputes + (extraDisputesByOrg[row.institutionId] ?? 0);
    const disputeRate = Number(((disputes / Math.max(1, checks)) * 100).toFixed(1));
    const trend: NbcInstitutionSummary["trend"] =
      disputeRate >= 10 ? "SPIKE" : disputeRate >= 5 ? "WATCH" : "NORMAL";

    return {
      ...row,
      checks,
      disputes,
      disputeRate,
      trend,
    };
  }).sort((a, b) => b.disputeRate - a.disputeRate);
}

export async function toggleLostMode(personId: string, enabled: boolean): Promise<boolean> {
  await delay(140);
  const state = readState();
  state.lostModeOverrides[personId] = enabled;
  if (enabled && state.signalOverrides[personId]?.status !== "DISPUTED") {
    state.signalOverrides[personId] = {
      status: "LOST",
      since: new Date().toISOString(),
    };
  } else if (!enabled && state.signalOverrides[personId]?.status === "LOST") {
    delete state.signalOverrides[personId];
  }
  writeState(state);
  return enabled;
}
