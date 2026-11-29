// ============================================================================
// Cogniterm Desktop Renderer
// Plain TypeScript, zero framework, high-contrast monochrome liquid glass UI.
// ============================================================================

// --- Backend Configuration (Single source of truth) ---
const _urlParamBackend = typeof window !== "undefined" ? new URLSearchParams(window.location.search).get("backend") : null;
const BACKEND_BASE = _urlParamBackend || (window as any).BACKEND_BASE || "http://localhost:8000";
const WS_URL = BACKEND_BASE.replace(/^http/, "ws") + "/ws";

// --- DOM Elements: Navigation & Shell ---
const navConsoleBtn = document.getElementById("navConsoleBtn") as HTMLAnchorElement;
const navSettingsBtn = document.getElementById("navSettingsBtn") as HTMLAnchorElement;
const viewConsole = document.getElementById("view-console") as HTMLElement;
const viewSettings = document.getElementById("view-settings") as HTMLElement;

const sidebarStatusDot = document.getElementById("sidebarStatusDot") as HTMLElement;
const sidebarStatusLabel = document.getElementById("sidebarStatusLabel") as HTMLElement;
const sidebarWsEndpoint = document.getElementById("sidebarWsEndpoint") as HTMLElement | null;
const sidebarActiveProvider = document.getElementById("sidebarActiveProvider") as HTMLElement;

const appSidebar = document.getElementById("appSidebar") as HTMLElement | null;
const brandLogoBtn = document.getElementById("brandLogoBtn") as HTMLButtonElement | null;
const collapseSidebarBtn = document.getElementById("collapseSidebarBtn") as HTMLButtonElement | null;
const winCloseBtn = document.getElementById("winCloseBtn") as HTMLButtonElement | null;
const winMinBtn = document.getElementById("winMinBtn") as HTMLButtonElement | null;
const winMaxBtn = document.getElementById("winMaxBtn") as HTMLButtonElement | null;
const quickReconnectBtn = document.getElementById("quickReconnectBtn") as HTMLButtonElement | null;
const themeToggleBtn = document.getElementById("themeToggleBtn") as HTMLButtonElement | null;
const themeIconSun = document.getElementById("themeIconSun") as HTMLElement | null;
const themeIconMoon = document.getElementById("themeIconMoon") as HTMLElement | null;

// --- DOM Elements: Console View ---
const terminalEl = document.getElementById("terminal") as HTMLDivElement;
const commandInput = document.getElementById("commandInput") as HTMLTextAreaElement;
const sendBtn = document.getElementById("sendBtn") as HTMLButtonElement;
const promptPathEl = document.getElementById("promptPath") as HTMLSpanElement;
const autoRunBadge = document.getElementById("autoRunBadge") as HTMLDivElement;
const clearSessionBtn = document.getElementById("clearSessionBtn") as HTMLButtonElement;
const toggleAllCommandsBtn = document.getElementById("toggleAllCommandsBtn") as HTMLButtonElement | null;
const toggleAllCommandsLabel = document.getElementById("toggleAllCommandsLabel") as HTMLSpanElement | null;
const jumpToLatestBtn = document.getElementById("jumpToLatestBtn") as HTMLButtonElement | null;
const workingIndicator = document.getElementById("workingIndicator") as HTMLDivElement | null;
const workingIndicatorText = document.getElementById("workingIndicatorText") as HTMLSpanElement | null;

// --- DOM Elements: Right Progress Drawer ---
const progressDrawer = document.getElementById("progressDrawer") as HTMLElement | null;
const progressDrawerToggleBtn = document.getElementById("progressDrawerToggleBtn") as HTMLButtonElement | null;
const progressSummaryText = document.getElementById("progressSummaryText") as HTMLDivElement | null;
const progressFill = document.getElementById("progressFill") as HTMLDivElement | null;
const progressEmptyState = document.getElementById("progressEmptyState") as HTMLDivElement | null;
const progressStepsList = document.getElementById("progressStepsList") as HTMLDivElement | null;

// --- DOM Elements: Settings View ---
const refreshSettingsBtn = document.getElementById("refreshSettingsBtn") as HTMLButtonElement;
const testAllKeysBtn = document.getElementById("testAllKeysBtn") as HTMLButtonElement | null;
const keysTableBody = document.getElementById("keysTableBody") as HTMLTableSectionElement;
const keysEmptyState = document.getElementById("keysEmptyState") as HTMLDivElement;
const autoApproveToggle = document.getElementById("autoApproveToggle") as HTMLInputElement;
const displaySizeSlider = document.getElementById("displaySizeSlider") as HTMLInputElement | null;
const displaySizeBadge = document.getElementById("displaySizeBadge") as HTMLSpanElement | null;
const displaySizePresets = document.getElementById("displaySizePresets") as HTMLDivElement | null;

const addKeyForm = document.getElementById("addKeyForm") as HTMLFormElement;
const newKeyProvider = document.getElementById("newKeyProvider") as HTMLSelectElement;
const newKeyProviderHint = document.getElementById("newKeyProviderHint") as HTMLElement | null;
const newKeyLabel = document.getElementById("newKeyLabel") as HTMLInputElement;
const newKeyValue = document.getElementById("newKeyValue") as HTMLInputElement;
const newKeyModel = document.getElementById("newKeyModel") as HTMLInputElement;
const newKeyPriority = document.getElementById("newKeyPriority") as HTMLInputElement;
const toggleKeyVisibilityBtn = document.getElementById("toggleKeyVisibilityBtn") as HTMLButtonElement;
const addKeyStatusMessage = document.getElementById("addKeyStatusMessage") as HTMLSpanElement;

// --- DOM Elements: Modal & Toasts ---
const appModalOverlay = document.getElementById("appModalOverlay") as HTMLDivElement | null;
const appModal = document.getElementById("appModal") as HTMLDivElement | null;
const appModalIcon = document.getElementById("appModalIcon") as HTMLDivElement | null;
const appModalTitle = document.getElementById("appModalTitle") as HTMLHeadingElement | null;
const appModalSubtitle = document.getElementById("appModalSubtitle") as HTMLParagraphElement | null;
const appModalBadge = document.getElementById("appModalBadge") as HTMLSpanElement | null;
const appModalCloseBtn = document.getElementById("appModalCloseBtn") as HTMLButtonElement | null;
const appModalMessage = document.getElementById("appModalMessage") as HTMLParagraphElement | null;
const appModalDetails = document.getElementById("appModalDetails") as HTMLPreElement | null;
const appModalCopyBtn = document.getElementById("appModalCopyBtn") as HTMLButtonElement | null;
const appModalCancelBtn = document.getElementById("appModalCancelBtn") as HTMLButtonElement | null;
const appModalConfirmBtn = document.getElementById("appModalConfirmBtn") as HTMLButtonElement | null;
const toastContainer = document.getElementById("toastContainer") as HTMLDivElement | null;

// --- State Types ---
interface ApiKeyItem {
  id: number;
  provider: string;
  label: string;
  masked_key: string;
  model: string;
  priority: number;
  enabled: boolean;
  fail_count: number;
  last_error: string | null;
  created_at: string;
}

interface SettingsData {
  auto_approve: boolean;
}

type ThemeMode = "dark" | "light";
type StepProgressStatus = "pending" | "running" | "waiting" | "done" | "failed" | "rejected" | "retrying";

interface ProgressStepItem {
  stepId: string;
  index: number;
  description: string;
  status: StepProgressStatus;
  attempt: number;
}

interface ClassifiedError {
  title: string;
  subtitle: string;
  badge: string;
  guidance: string;
  details: string;
}

// --- Storage Keys ---
const THEME_STORAGE_KEY = "cogniterm-theme";
const SIDEBAR_COLLAPSED_KEY = "cogniterm-sidebar-collapsed";
const UI_SCALE_STORAGE_KEY = "cogniterm-ui-scale";
const UI_SCALE_MIN = 0.8;
const UI_SCALE_MAX = 1.6;
const UI_SCALE_DEFAULT = 1;
const PROGRESS_COLLAPSED_KEY = "cogniterm-progress-collapsed";
const HIDE_COMMANDS_KEY = "cogniterm-hide-commands";

// --- Application State ---
let socket: WebSocket | null = null;
let currentRequestId: string | null = null;
let currentExecutingStepId: string | null = null;
let currentDir = "~";

let autoApprove = true;
let sessionAutoApprove = false;

const stepPanels = new Map<string, Map<string, HTMLElement>>();
let progressSteps: ProgressStepItem[] = [];
let progressRequestId: string | null = null;
let isUserNearBottom = true;
let hideAllCommands = false;
let modalResolver: ((confirmed: boolean) => void) | null = null;

const DEFAULT_MODELS: Record<string, string> = {
  gemini: "gemini-2.5-flash",
  openai: "gpt-4o-mini",
  anthropic: "claude-3-5-haiku-20241022",
  grok: "grok-beta",
  openrouter: "openai/gpt-4o-mini",
  llamacpp: "qwen2.5-coder",
};

// ============================================================================
// Safe Storage Helpers
// ============================================================================

function safeStorageGet(key: string): string | null {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

function safeStorageSet(key: string, value: string): void {
  try {
    window.localStorage.setItem(key, value);
  } catch {
    // Ignore storage unavailability
  }
}

// ============================================================================
// Theme Toggle (High-Contrast Dark / Light)
// ============================================================================

function applyTheme(theme: ThemeMode) {
  document.documentElement.setAttribute("data-theme", theme);
  if (themeIconSun) {
    (themeIconSun as unknown as HTMLElement).hidden = theme === "light";
  }
  if (themeIconMoon) {
    (themeIconMoon as unknown as HTMLElement).hidden = theme === "dark";
  }
  if (themeToggleBtn) {
    themeToggleBtn.title = theme === "dark" ? "Switch to light theme" : "Switch to dark theme";
  }
}

function initTheme() {
  const saved = safeStorageGet(THEME_STORAGE_KEY);
  const initial: ThemeMode = saved === "light" || saved === "dark" ? saved : "dark";
  applyTheme(initial);
}

themeToggleBtn?.addEventListener("click", () => {
  const current = document.documentElement.getAttribute("data-theme") === "light" ? "light" : "dark";
  const next: ThemeMode = current === "dark" ? "light" : "dark";
  applyTheme(next);
  safeStorageSet(THEME_STORAGE_KEY, next);
});

initTheme();

// ============================================================================
// Display size (prompt + screen scale)
// ============================================================================

function clampUiScale(value: number): number {
  if (!Number.isFinite(value)) return UI_SCALE_DEFAULT;
  const stepped = Math.round(value * 20) / 20;
  return Math.min(UI_SCALE_MAX, Math.max(UI_SCALE_MIN, stepped));
}

function readSavedUiScale(): number {
  const raw = safeStorageGet(UI_SCALE_STORAGE_KEY);
  const parsed = raw === null ? NaN : parseFloat(raw);
  return clampUiScale(parsed);
}

function applyDisplayScale(scale: number) {
  const factor = clampUiScale(scale);
  document.documentElement.style.setProperty("--ui-scale", String(factor));
  const percent = Math.round(factor * 100);

  if (displaySizeSlider) {
    displaySizeSlider.value = String(percent);
    displaySizeSlider.setAttribute("aria-valuenow", String(percent));
  }
  if (displaySizeBadge) {
    displaySizeBadge.textContent = `${percent}%`;
  }
  displaySizePresets?.querySelectorAll<HTMLButtonElement>(".scale-preset").forEach((btn) => {
    const preset = parseInt(btn.dataset.scale || "", 10);
    btn.classList.toggle("is-active", preset === percent);
  });
}

function setDisplayScale(scale: number) {
  const factor = clampUiScale(scale);
  applyDisplayScale(factor);
  safeStorageSet(UI_SCALE_STORAGE_KEY, String(factor));
}

displaySizeSlider?.addEventListener("input", () => {
  if (!displaySizeSlider) return;
  const percent = parseInt(displaySizeSlider.value, 10);
  setDisplayScale(percent / 100);
});

displaySizePresets?.addEventListener("click", (event) => {
  const target = (event.target as HTMLElement | null)?.closest(".scale-preset") as HTMLButtonElement | null;
  if (!target) return;
  const percent = parseInt(target.dataset.scale || "", 10);
  if (!Number.isFinite(percent)) return;
  setDisplayScale(percent / 100);
});

applyDisplayScale(readSavedUiScale());

// ============================================================================
// Smart Auto-Scroll Helper
// ============================================================================

function updateNearBottomFlag() {
  if (!terminalEl || terminalEl.offsetParent === null) return;
  const distanceFromBottom = terminalEl.scrollHeight - terminalEl.scrollTop - terminalEl.clientHeight;
  isUserNearBottom = distanceFromBottom <= 80;
  if (isUserNearBottom && jumpToLatestBtn) {
    jumpToLatestBtn.hidden = true;
  }
}

function smartScrollToBottom(force: boolean = false) {
  if (!terminalEl) return;
  if (force || isUserNearBottom) {
    terminalEl.scrollTop = terminalEl.scrollHeight;
    isUserNearBottom = true;
    if (jumpToLatestBtn) {
      jumpToLatestBtn.hidden = true;
    }
  } else if (jumpToLatestBtn) {
    jumpToLatestBtn.hidden = false;
  }
}

terminalEl?.addEventListener("scroll", updateNearBottomFlag);

jumpToLatestBtn?.addEventListener("click", () => {
  smartScrollToBottom(true);
});

// ============================================================================
// Modern Modals, Error Classification & Toasts
// ============================================================================

function classifyError(rawMessage: string, fallbackTitle: string = "Operation failed"): ClassifiedError {
  const text = (rawMessage || "").trim();
  const lower = text.toLowerCase();

  if (
    lower.includes("429") ||
    lower.includes("rate limit") ||
    lower.includes("ratelimit") ||
    lower.includes("quota") ||
    lower.includes("resource_exhausted") ||
    lower.includes("too many requests")
  ) {
    return {
      title: "Rate limit reached",
      subtitle: "Provider quota or request-per-minute threshold exceeded",
      badge: "429 Rate Limit",
      guidance: "Wait a moment before retrying, or add a backup API key in Settings for automatic failover.",
      details: text,
    };
  }

  if (
    lower.includes("401") ||
    lower.includes("403") ||
    lower.includes("unauthorized") ||
    lower.includes("invalid api key") ||
    lower.includes("api_key_invalid") ||
    lower.includes("authentication")
  ) {
    return {
      title: "Authentication error",
      subtitle: "API credential rejected by provider",
      badge: "Auth Error",
      guidance: "Check that your API key is valid, active, and has access to the configured model.",
      details: text,
    };
  }

  if (
    lower.includes("failed to fetch") ||
    lower.includes("network") ||
    lower.includes("econnrefused") ||
    lower.includes("timeout") ||
    lower.includes("timed out")
  ) {
    return {
      title: "Connection issue",
      subtitle: "Unable to reach backend or upstream model API",
      badge: "Network",
      guidance: "Confirm the local backend service is running and your network connection is active.",
      details: text,
    };
  }

  return {
    title: fallbackTitle,
    subtitle: "Review the details below",
    badge: "Error",
    guidance: text || "An unexpected error occurred.",
    details: text,
  };
}

function showToast(message: string, isError: boolean = false) {
  if (!toastContainer) return;
  const toast = document.createElement("div");
  toast.className = isError ? "toast-msg is-error" : "toast-msg";
  toast.textContent = message;
  toastContainer.appendChild(toast);
  setTimeout(() => {
    toast.remove();
  }, 3000);
}

function closeModal(result: boolean) {
  if (appModalOverlay) {
    appModalOverlay.hidden = true;
  }
  if (modalResolver) {
    const resolve = modalResolver;
    modalResolver = null;
    resolve(result);
  }
}

function openModal(options: {
  title: string;
  subtitle?: string;
  badge?: string;
  message: string;
  details?: string;
  isError?: boolean;
  confirmText?: string;
  cancelText?: string;
}): Promise<boolean> {
  if (!appModalOverlay || !appModal) {
    return Promise.resolve(false);
  }

  if (modalResolver) {
    modalResolver(false);
    modalResolver = null;
  }

  appModal.classList.toggle("is-error", !!options.isError);

  if (appModalIcon) {
    appModalIcon.innerHTML = options.isError
      ? `<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"></circle><line x1="12" y1="8" x2="12" y2="12"></line><line x1="12" y1="16" x2="12.01" y2="16"></line></svg>`
      : `<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"></circle><line x1="12" y1="16" x2="12" y2="12"></line><line x1="12" y1="8" x2="12.01" y2="8"></line></svg>`;
  }

  if (appModalTitle) appModalTitle.textContent = options.title;

  if (appModalSubtitle) {
    appModalSubtitle.textContent = options.subtitle || "";
    appModalSubtitle.hidden = !options.subtitle;
  }

  if (appModalBadge) {
    appModalBadge.textContent = options.badge || "";
    appModalBadge.className = options.isError ? "badge badge-error" : "badge";
    appModalBadge.hidden = !options.badge;
  }

  if (appModalMessage) appModalMessage.textContent = options.message;

  const hasDetails = !!(options.details && options.details.trim() && options.details.trim() !== options.message.trim());
  if (appModalDetails) {
    appModalDetails.textContent = options.details || "";
    appModalDetails.hidden = !hasDetails;
  }
  if (appModalCopyBtn) {
    appModalCopyBtn.hidden = !options.details;
  }

  if (appModalCancelBtn) {
    appModalCancelBtn.textContent = options.cancelText || "Cancel";
    appModalCancelBtn.hidden = !options.cancelText;
  }

  if (appModalConfirmBtn) {
    appModalConfirmBtn.textContent = options.confirmText || "OK";
  }

  appModalOverlay.hidden = false;

  return new Promise<boolean>((resolve) => {
    modalResolver = resolve;
  });
}

function showErrorModal(rawMessage: string, fallbackTitle?: string) {
  const info = classifyError(rawMessage, fallbackTitle);
  void openModal({
    title: info.title,
    subtitle: info.subtitle,
    badge: info.badge,
    message: info.guidance,
    details: info.details,
    isError: true,
    confirmText: "Dismiss",
  });
}

function showConfirmModal(title: string, message: string, confirmText: string = "Confirm"): Promise<boolean> {
  return openModal({
    title,
    message,
    isError: false,
    confirmText,
    cancelText: "Cancel",
  });
}

appModalCloseBtn?.addEventListener("click", () => closeModal(false));
appModalCancelBtn?.addEventListener("click", () => closeModal(false));
appModalConfirmBtn?.addEventListener("click", () => closeModal(true));
appModalOverlay?.addEventListener("click", (e) => {
  if (e.target === appModalOverlay) {
    closeModal(false);
  }
});
appModalCopyBtn?.addEventListener("click", async () => {
  const txt = appModalDetails?.textContent || appModalMessage?.textContent || "";
  if (!txt) return;
  try {
    await navigator.clipboard.writeText(txt);
    showToast("Error details copied");
  } catch {
    showToast("Unable to copy to clipboard", true);
  }
});

// ============================================================================
// Shell & Navigation Handlers
// ============================================================================

function switchView(target: "console" | "settings") {
  if (target === "console") {
    viewConsole.classList.add("active");
    viewSettings.classList.remove("active");
    navConsoleBtn.classList.add("active");
    navSettingsBtn.classList.remove("active");
    commandInput.focus();
  } else {
    viewConsole.classList.remove("active");
    viewSettings.classList.add("active");
    navConsoleBtn.classList.remove("active");
    navSettingsBtn.classList.add("active");
    loadSettingsPage();
  }
}

navConsoleBtn.addEventListener("click", () => switchView("console"));
navSettingsBtn.addEventListener("click", () => switchView("settings"));

function sendWindowControl(action: "close" | "minimize" | "maximize") {
  const w = window as any;
  if (w.appAPI?.windowControl) {
    w.appAPI.windowControl(action);
  }
}

winCloseBtn?.addEventListener("click", (e) => {
  e.stopPropagation();
  sendWindowControl("close");
});
winMinBtn?.addEventListener("click", (e) => {
  e.stopPropagation();
  sendWindowControl("minimize");
});
winMaxBtn?.addEventListener("click", (e) => {
  e.stopPropagation();
  sendWindowControl("maximize");
});

let sidebarCollapsed = false;

function setSidebarCollapsed(collapsed: boolean) {
  sidebarCollapsed = collapsed;
  appSidebar?.classList.toggle("is-collapsed", collapsed);
  if (brandLogoBtn) {
    brandLogoBtn.title = collapsed ? "Show sidebar" : "Cogniterm";
    brandLogoBtn.setAttribute("aria-label", collapsed ? "Show sidebar" : "Cogniterm");
  }
  safeStorageSet(SIDEBAR_COLLAPSED_KEY, String(collapsed));
}

collapseSidebarBtn?.addEventListener("click", () => setSidebarCollapsed(true));
brandLogoBtn?.addEventListener("click", () => {
  if (sidebarCollapsed) setSidebarCollapsed(false);
});
setSidebarCollapsed(safeStorageGet(SIDEBAR_COLLAPSED_KEY) === "true");

quickReconnectBtn?.addEventListener("click", () => {
  if (socket && socket.readyState !== WebSocket.CLOSED) {
    socket.close();
  }
  connectWs();
});

// ============================================================================
// Command Collapse & Output Expand Helpers
// ============================================================================

function initHideCommandsPreference() {
  const saved = safeStorageGet(HIDE_COMMANDS_KEY);
  hideAllCommands = saved === "true";
  syncGlobalCommandButtonLabel();
}

function syncGlobalCommandButtonLabel() {
  if (toggleAllCommandsLabel) {
    toggleAllCommandsLabel.textContent = hideAllCommands ? "Show all commands" : "Hide all commands";
  }
}

function formatCollapsedPreview(code: string): string {
  const normalized = (code || "").replace(/\s+/g, " ").trim();
  if (!normalized) return "(empty)";
  return normalized.length > 72 ? normalized.slice(0, 72) + "..." : normalized;
}

function setCommandBlockCollapsed(block: HTMLElement, collapsed: boolean) {
  block.classList.toggle("is-collapsed", collapsed);
  const bodyEl = block.querySelector(".command-block-body") as HTMLElement | null;
  if (bodyEl) {
    bodyEl.hidden = collapsed;
  }
  const toggleBtn = block.querySelector(".cmd-toggle-btn") as HTMLButtonElement | null;
  if (toggleBtn) {
    toggleBtn.textContent = collapsed ? "Show" : "Hide";
    toggleBtn.setAttribute("aria-expanded", collapsed ? "false" : "true");
  }
}

function createCommandBlock(code: string, labelText: string = "Command"): HTMLElement {
  const block = document.createElement("div");
  block.className = "command-block";

  block.innerHTML = `
    <div class="command-block-header">
      <div class="command-block-header-left">
        <span class="command-block-label">${escapeHtml(labelText)}</span>
        <span class="command-collapsed-preview">${escapeHtml(formatCollapsedPreview(code))}</span>
      </div>
      <div class="command-block-actions">
        <button type="button" class="btn btn-sm cmd-toggle-btn" aria-expanded="true">Hide</button>
        <button type="button" class="btn btn-sm cmd-copy-btn">Copy</button>
      </div>
    </div>
    <div class="command-block-body">
      <pre class="code-box command-code-full">${escapeHtml(code)}</pre>
    </div>
  `;

  const toggleBtn = block.querySelector(".cmd-toggle-btn") as HTMLButtonElement | null;
  const copyBtn = block.querySelector(".cmd-copy-btn") as HTMLButtonElement | null;

  toggleBtn?.addEventListener("click", () => {
    const nextCollapsed = !block.classList.contains("is-collapsed");
    setCommandBlockCollapsed(block, nextCollapsed);
  });

  copyBtn?.addEventListener("click", async () => {
    const rawCode = block.querySelector(".command-code-full")?.textContent || "";
    try {
      await navigator.clipboard.writeText(rawCode);
      if (copyBtn) {
        copyBtn.textContent = "Copied";
        setTimeout(() => {
          copyBtn.textContent = "Copy";
        }, 1400);
      }
    } catch {
      showToast("Unable to copy command", true);
    }
  });

  setCommandBlockCollapsed(block, hideAllCommands);
  return block;
}

function updateCommandBlockCode(block: HTMLElement, code: string) {
  const codeEl = block.querySelector(".command-code-full") as HTMLElement | null;
  const previewEl = block.querySelector(".command-collapsed-preview") as HTMLElement | null;
  if (codeEl) codeEl.textContent = code;
  if (previewEl) previewEl.textContent = formatCollapsedPreview(code);
}

toggleAllCommandsBtn?.addEventListener("click", () => {
  hideAllCommands = !hideAllCommands;
  safeStorageSet(HIDE_COMMANDS_KEY, String(hideAllCommands));
  syncGlobalCommandButtonLabel();
  const blocks = terminalEl.querySelectorAll(".command-block");
  blocks.forEach((el) => setCommandBlockCollapsed(el as HTMLElement, hideAllCommands));
});

function syncOutputExpandVisibility(attemptEl: HTMLElement) {
  const outPre = attemptEl.querySelector(".step-output-box") as HTMLPreElement | null;
  const expandBtn = attemptEl.querySelector(".output-expand-btn") as HTMLButtonElement | null;
  if (!outPre || !expandBtn) return;

  if (outPre.hidden) {
    expandBtn.hidden = true;
    return;
  }

  const isExpanded = outPre.classList.contains("is-expanded");
  if (isExpanded) {
    expandBtn.hidden = false;
    expandBtn.textContent = "Show less";
    return;
  }

  const overflows = outPre.scrollHeight > outPre.clientHeight + 4;
  expandBtn.hidden = !overflows;
  expandBtn.textContent = "Show more";
}

initHideCommandsPreference();

// ============================================================================
// Sticky Working Indicator
// ============================================================================

function setWorkingState(text: string | null) {
  if (!workingIndicator || !workingIndicatorText) return;
  if (!text) {
    workingIndicator.hidden = true;
    workingIndicatorText.textContent = "";
    return;
  }
  workingIndicatorText.textContent = text;
  workingIndicator.hidden = false;
}

// ============================================================================
// Right-Side Progress Drawer
// ============================================================================

function applyProgressDrawerCollapsed(collapsed: boolean) {
  if (!progressDrawer) return;
  progressDrawer.classList.toggle("is-collapsed", collapsed);
  if (progressDrawerToggleBtn) {
    progressDrawerToggleBtn.setAttribute("aria-expanded", collapsed ? "false" : "true");
    progressDrawerToggleBtn.title = collapsed ? "Expand progress drawer" : "Collapse progress drawer";
  }
}

function initProgressDrawer() {
  const saved = safeStorageGet(PROGRESS_COLLAPSED_KEY);
  const initialCollapsed = saved !== null ? saved === "true" : window.innerWidth < 1050;
  applyProgressDrawerCollapsed(initialCollapsed);
}

progressDrawerToggleBtn?.addEventListener("click", () => {
  if (!progressDrawer) return;
  const nextCollapsed = !progressDrawer.classList.contains("is-collapsed");
  applyProgressDrawerCollapsed(nextCollapsed);
  safeStorageSet(PROGRESS_COLLAPSED_KEY, String(nextCollapsed));
});

function renderStepStatusIcon(status: StepProgressStatus): string {
  switch (status) {
    case "running":
    case "retrying":
      return `<svg class="spinner-icon" viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 12a9 9 0 1 1-6.219-8.56"></path></svg>`;
    case "waiting":
      return `<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="9"></circle><line x1="10" y1="9" x2="10" y2="15"></line><line x1="14" y1="9" x2="14" y2="15"></line></svg>`;
    case "done":
      return `<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.2"><circle cx="12" cy="12" r="9"></circle><polyline points="8.5 12.5 11 15 15.5 9.5"></polyline></svg>`;
    case "failed":
      return `<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="9"></circle><line x1="15" y1="9" x2="9" y2="15"></line><line x1="9" y1="9" x2="15" y2="15"></line></svg>`;
    case "rejected":
      return `<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="9"></circle><line x1="5.6" y1="18.4" x2="18.4" y2="5.6"></line></svg>`;
    case "pending":
    default:
      return `<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="12" cy="12" r="9"></circle></svg>`;
  }
}

function getStepStatusLabel(item: ProgressStepItem): string {
  switch (item.status) {
    case "running":
      return "Running";
    case "waiting":
      return "Waiting for approval";
    case "done":
      return "Done";
    case "failed":
      return "Failed";
    case "rejected":
      return "Rejected";
    case "retrying":
      return `Fixing, attempt ${item.attempt}`;
    case "pending":
    default:
      return "Pending";
  }
}

function renderProgressDrawer() {
  if (!progressStepsList || !progressEmptyState || !progressSummaryText || !progressFill) return;

  const total = progressSteps.length;
  const doneCount = progressSteps.filter((s) => s.status === "done").length;

  progressSummaryText.textContent = `${doneCount} of ${total} steps done`;
  const pct = total > 0 ? Math.round((doneCount / total) * 100) : 0;
  progressFill.style.width = `${pct}%`;

  if (total === 0) {
    progressEmptyState.hidden = false;
    progressStepsList.hidden = true;
    progressStepsList.innerHTML = "";
    return;
  }

  progressEmptyState.hidden = true;
  progressStepsList.hidden = false;
  progressStepsList.innerHTML = "";

  progressSteps.forEach((step) => {
    const row = document.createElement("button");
    row.type = "button";
    const isCurrent =
      step.status === "running" || step.status === "waiting" || step.status === "retrying";
    row.className = `progress-step-row status-${step.status}${isCurrent ? " is-current" : ""}`;
    row.title = step.description;
    row.dataset.stepId = step.stepId;

    row.innerHTML = `
      <span class="progress-step-icon">${renderStepStatusIcon(step.status)}</span>
      <span class="progress-step-text">
        <span class="progress-step-top">
          <span class="progress-step-num">Step ${step.index}</span>
          <span class="progress-step-sub">${escapeHtml(getStepStatusLabel(step))}</span>
        </span>
        <span class="progress-step-desc">${escapeHtml(step.description || step.stepId)}</span>
      </span>
    `;

    row.addEventListener("click", () => {
      const reqId = progressRequestId || currentRequestId || "";
      const panel =
        stepPanels.get(reqId)?.get(step.stepId) ||
        (terminalEl.querySelector(`.step-panel[data-step-id="${step.stepId}"]`) as HTMLElement | null);
      if (panel) {
        panel.scrollIntoView({ behavior: "smooth", block: "center" });
        panel.classList.add("is-highlighted");
        setTimeout(() => {
          panel.classList.remove("is-highlighted");
        }, 1500);
      }
    });

    progressStepsList.appendChild(row);
  });
}

function resetProgressDrawer() {
  progressSteps = [];
  progressRequestId = null;
  renderProgressDrawer();
}

function ensureProgressStep(stepId: string, description?: string): ProgressStepItem {
  let item = progressSteps.find((s) => s.stepId === stepId);
  if (!item) {
    item = {
      stepId,
      index: progressSteps.length + 1,
      description: description || stepId,
      status: "pending",
      attempt: 1,
    };
    progressSteps.push(item);
  } else if (description && item.description === stepId) {
    item.description = description;
  }
  return item;
}

function updateProgressStep(
  stepId: string,
  status: StepProgressStatus,
  attempt?: number,
  description?: string
) {
  const item = ensureProgressStep(stepId, description);
  item.status = status;
  if (typeof attempt === "number" && attempt >= 1) {
    item.attempt = attempt;
  }
  renderProgressDrawer();
}

function getStepDisplayNumber(stepId: string): number | null {
  const found = progressSteps.find((s) => s.stepId === stepId);
  return found ? found.index : null;
}

initProgressDrawer();
renderProgressDrawer();

// ============================================================================
// Terminal & Execution Helpers
// ============================================================================

function lockSend(lock: boolean) {
  sendBtn.disabled = lock;
  commandInput.disabled = lock;
  if (lock) {
    sendBtn.style.opacity = "0.4";
  } else {
    sendBtn.style.opacity = "1";
    commandInput.focus();
  }
}

function updatePrompt() {
  if (promptPathEl) {
    promptPathEl.textContent = currentDir;
  }
}

function updateModeBadge() {
  if (!autoRunBadge) return;
  if (sessionAutoApprove) {
    autoRunBadge.textContent = "Auto-run active (Session)";
    autoRunBadge.className = "badge badge-active";
  } else if (autoApprove) {
    autoRunBadge.textContent = "Auto-run active";
    autoRunBadge.className = "badge badge-active";
  } else {
    autoRunBadge.textContent = "Approval mode";
    autoRunBadge.className = "badge";
  }
}

function appendUserBubble(text: string) {
  const bubble = document.createElement("div");
  bubble.className = "chat-bubble user-msg";

  const header = document.createElement("div");
  header.className = "chat-bubble-header";
  header.innerHTML = `<span>You</span><span>${new Date().toLocaleTimeString()}</span>`;

  const content = document.createElement("div");
  content.className = "chat-bubble-content";
  content.textContent = text;

  bubble.appendChild(header);
  bubble.appendChild(content);
  terminalEl.appendChild(bubble);
  smartScrollToBottom();
}

function appendFailoverNotice(data: {
  failed_key_label: string;
  failed_provider: string;
  next_key_label: string;
  next_provider: string;
  reason: string;
}) {
  const notice = document.createElement("div");
  notice.className = "failover-notice";
  notice.innerHTML = `
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
      <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"></path>
      <line x1="12" y1="9" x2="12" y2="13"></line>
      <line x1="12" y1="17" x2="12.01" y2="17"></line>
    </svg>
    <div>
      <div><strong>Failover:</strong> ${escapeHtml(data.failed_key_label)} (${escapeHtml(data.failed_provider)}) failed</div>
      <div style="font-size: 11px; color: var(--text-dim);">${escapeHtml(data.reason)}</div>
      <div style="margin-top: 3px;">Switched to <strong style="color: var(--text-primary);">${escapeHtml(data.next_key_label)}</strong> (${escapeHtml(data.next_provider)})</div>
    </div>
  `;
  terminalEl.appendChild(notice);
  smartScrollToBottom();
}

function appendErrorBanner(message: string, details?: string) {
  const combined = [message, details].filter(Boolean).join("\n");
  const info = classifyError(combined, message);

  const banner = document.createElement("div");
  banner.className = "error-banner";
  banner.innerHTML = `
    <div class="error-banner-top">
      <div class="error-banner-head">
        <svg class="error-banner-icon" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2">
          <circle cx="12" cy="12" r="10"></circle>
          <line x1="15" y1="9" x2="9" y2="15"></line>
          <line x1="9" y1="9" x2="15" y2="15"></line>
        </svg>
        <div>
          <div class="error-banner-title">${escapeHtml(info.title)}</div>
          <div class="error-banner-msg">${escapeHtml(info.guidance)}</div>
        </div>
      </div>
      <span class="badge badge-error">${escapeHtml(info.badge)}</span>
    </div>
    ${details ? `<pre class="error-banner-details">${escapeHtml(details)}</pre>` : ""}
  `;
  terminalEl.appendChild(banner);
  smartScrollToBottom();
}

function getOrCreateStepPanel(requestId: string | null, stepId: string, description?: string): HTMLElement {
  const reqKey = requestId || currentRequestId || "default";
  if (!stepPanels.has(reqKey)) {
    stepPanels.set(reqKey, new Map<string, HTMLElement>());
  }
  const requestPanels = stepPanels.get(reqKey)!;
  if (requestPanels.has(stepId)) {
    const existing = requestPanels.get(stepId)!;
    if (description) {
      const descEl = existing.querySelector(".step-desc-text") as HTMLElement | null;
      if (descEl && !descEl.textContent) {
        descEl.textContent = description;
      }
    }
    return existing;
  }

  const panel = document.createElement("div");
  panel.className = "step-panel";
  panel.dataset.requestId = reqKey;
  panel.dataset.stepId = stepId;
  panel.dataset.activeAttempt = "1";

  const stepNum = getStepDisplayNumber(stepId);
  const badgeText = stepNum ? `Step ${stepNum}` : stepId;

  panel.innerHTML = `
    <div class="step-panel-header">
      <div class="step-title-wrap">
        <span class="badge badge-active">${escapeHtml(badgeText)}</span>
        <span class="step-desc-text" title="${escapeHtml(description || "")}">${escapeHtml(description || "")}</span>
      </div>
      <div class="step-status-tag badge">Running</div>
    </div>
    <div class="step-panel-body">
      <div class="step-attempts-list"></div>
    </div>
  `;

  terminalEl.appendChild(panel);
  smartScrollToBottom();
  requestPanels.set(stepId, panel);
  getOrCreateAttempt(panel, 1);
  return panel;
}

function getOrCreateAttempt(panel: HTMLElement, attemptNumber: number): HTMLElement {
  const list = panel.querySelector(".step-attempts-list") as HTMLElement;
  let attemptEl = list.querySelector(`.step-attempt[data-attempt="${attemptNumber}"]`) as HTMLElement | null;
  if (attemptEl) {
    return attemptEl;
  }

  attemptEl = document.createElement("div");
  attemptEl.className = "step-attempt";
  attemptEl.dataset.attempt = String(attemptNumber);

  const labelText = attemptNumber === 1 ? "Attempt 1" : `Attempt ${attemptNumber} (fixed command)`;

  attemptEl.innerHTML = `
    <div class="attempt-header" ${attemptNumber === 1 ? "hidden" : ""}>
      <div class="attempt-header-left">
        <span class="attempt-label">${escapeHtml(labelText)}</span>
        <span class="badge attempt-status-badge" hidden></span>
      </div>
      <button type="button" class="btn btn-sm attempt-toggle-btn">Hide</button>
    </div>
    <div class="attempt-body">
      <div class="step-reasoning" hidden></div>
      <div class="attempt-command-slot"></div>
      <div class="output-wrap">
        <pre class="step-output-box" hidden></pre>
        <button type="button" class="btn btn-sm output-expand-btn" hidden>Show more</button>
      </div>
    </div>
  `;

  const toggleBtn = attemptEl.querySelector(".attempt-toggle-btn") as HTMLButtonElement | null;
  toggleBtn?.addEventListener("click", () => {
    if (!attemptEl) return;
    const collapsed = !attemptEl.classList.contains("is-collapsed");
    attemptEl.classList.toggle("is-collapsed", collapsed);
    if (toggleBtn) toggleBtn.textContent = collapsed ? "Show" : "Hide";
  });

  const expandBtn = attemptEl.querySelector(".output-expand-btn") as HTMLButtonElement | null;
  expandBtn?.addEventListener("click", () => {
    if (!attemptEl) return;
    const outPre = attemptEl.querySelector(".step-output-box") as HTMLPreElement | null;
    if (!outPre) return;
    const nextExpanded = !outPre.classList.contains("is-expanded");
    outPre.classList.toggle("is-expanded", nextExpanded);
    syncOutputExpandVisibility(attemptEl);
  });

  list.appendChild(attemptEl);
  return attemptEl;
}

function getActiveAttempt(panel: HTMLElement): HTMLElement {
  const num = parseInt(panel.dataset.activeAttempt || "1", 10) || 1;
  return getOrCreateAttempt(panel, num);
}

function collapsePreviousAttempts(panel: HTMLElement, activeAttemptNum: number) {
  const attempts = panel.querySelectorAll(".step-attempt");
  attempts.forEach((el) => {
    const attemptEl = el as HTMLElement;
    const num = parseInt(attemptEl.dataset.attempt || "1", 10) || 1;
    if (num < activeAttemptNum) {
      const header = attemptEl.querySelector(".attempt-header") as HTMLElement | null;
      const badge = attemptEl.querySelector(".attempt-status-badge") as HTMLElement | null;
      const toggleBtn = attemptEl.querySelector(".attempt-toggle-btn") as HTMLButtonElement | null;
      if (header) header.hidden = false;
      if (badge && !badge.textContent) {
        badge.textContent = "Failed";
        badge.className = "badge badge-error attempt-status-badge";
        badge.hidden = false;
      }
      attemptEl.classList.add("is-collapsed");
      if (toggleBtn) toggleBtn.textContent = "Show";
    }
  });
}

function setAttemptCommand(attemptEl: HTMLElement, code: string) {
  const slot = attemptEl.querySelector(".attempt-command-slot") as HTMLElement | null;
  if (!slot) return;
  const existing = slot.querySelector(".command-block") as HTMLElement | null;
  if (existing) {
    updateCommandBlockCode(existing, code);
  } else {
    slot.appendChild(createCommandBlock(code, "Command"));
  }
}

function setAttemptOutput(attemptEl: HTMLElement, text: string) {
  const outBox = attemptEl.querySelector(".step-output-box") as HTMLPreElement | null;
  if (!outBox) return;
  outBox.hidden = false;
  outBox.textContent = text;
  requestAnimationFrame(() => syncOutputExpandVisibility(attemptEl));
}

async function runLocalCommand(cmd: string): Promise<string> {
  const w = window as any;
  if (w.appAPI?.terminal?.runCommand) {
    return await w.appAPI.terminal.runCommand(cmd);
  }
  if (w.terminal?.runCommand) {
    return await w.terminal.runCommand(cmd);
  }
  throw new Error("Terminal runCommand API not available");
}

function cleanCommandOutput(output: string): string {
  const lines = output.split("\n");
  while (lines.length) {
    const lastLine = lines[lines.length - 1]?.trim() ?? "";
    if (lastLine === "PROMPT_#END#") {
      lines.pop();
    } else if (lastLine.startsWith("_CURRENT_DIR:")) {
      currentDir = lastLine.replace("_CURRENT_DIR:", "").trim();
      updatePrompt();
      lines.pop();
    } else if (lastLine === "") {
      lines.pop();
    } else {
      break;
    }
  }
  return lines.join("\n").trim();
}

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

function tryParseJSON(s: string): any | null {
  try {
    return JSON.parse(s);
  } catch {
    return null;
  }
}

// ============================================================================
// Single-Card Approval Flow (Attached inline inside .step-panel)
// ============================================================================

function renderApprovalCard(
  requestId: string | null,
  stepId: string,
  code: string,
  stepDescription: string
) {
  const reqId = requestId || currentRequestId || "";
  const sId = stepId || "";

  const panel = getOrCreateStepPanel(reqId, sId, stepDescription);
  const attemptEl = getActiveAttempt(panel);

  setAttemptCommand(attemptEl, code);

  const tag = panel.querySelector(".step-status-tag") as HTMLElement | null;
  if (tag) {
    tag.textContent = "Waiting for approval";
    tag.className = "step-status-tag badge badge-active";
  }

  updateProgressStep(sId, "waiting");
  setWorkingState("Waiting for your approval");

  const panelBody = panel.querySelector(".step-panel-body") as HTMLElement;
  panelBody.querySelector(".step-approval-footer")?.remove();

  const footer = document.createElement("div");
  footer.className = "step-approval-footer";
  footer.innerHTML = `
    <div class="step-approval-prompt">
      <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2">
        <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"></path>
      </svg>
      <span>${escapeHtml(stepDescription || "Review command before executing")}</span>
    </div>
    <div class="step-approval-actions">
      <button type="button" class="btn btn-sm btn-reject">Reject</button>
      <button type="button" class="btn btn-sm btn-approve-all" title="Auto-run remaining steps in this session">Approve all remaining</button>
      <button type="button" class="btn btn-primary btn-sm btn-approve">Approve</button>
    </div>
  `;

  panelBody.appendChild(footer);
  smartScrollToBottom();

  const btnApprove = footer.querySelector(".btn-approve") as HTMLButtonElement | null;
  const btnReject = footer.querySelector(".btn-reject") as HTMLButtonElement | null;
  const btnApproveAll = footer.querySelector(".btn-approve-all") as HTMLButtonElement | null;

  const executeApproval = async () => {
    try {
      footer.remove();
      if (tag) {
        tag.textContent = "Running";
        tag.className = "step-status-tag badge badge-active";
      }

      const stepNum = getStepDisplayNumber(sId);
      const attemptNum = parseInt(panel.dataset.activeAttempt || "1", 10) || 1;
      updateProgressStep(sId, attemptNum > 1 ? "retrying" : "running", attemptNum);
      setWorkingState(stepNum ? `Step ${stepNum}: running command...` : "Running command...");

      setAttemptOutput(attemptEl, "Running command in shell...");
      smartScrollToBottom();

      currentExecutingStepId = sId;
      const rawOutput = await runLocalCommand(code);
      const cleaned = cleanCommandOutput(rawOutput);
      const success = !rawOutput.includes("[ERROR: Command timed out");

      setAttemptOutput(attemptEl, cleaned || "(No output)");
      smartScrollToBottom();

      const payload = {
        type: "EXECUTE_CODE_RESULT",
        code,
        output: cleaned,
        success,
        request_id: reqId,
        step_id: sId,
      };

      if (!socket || socket.readyState !== WebSocket.OPEN) {
        appendErrorBanner("Cannot send command result: WebSocket is disconnected.");
        setWorkingState(null);
        return;
      }

      socket.send(JSON.stringify(payload));
    } catch (err: any) {
      const errStr = err?.message || String(err);
      setAttemptOutput(attemptEl, "Error: " + errStr);
      if (tag) {
        tag.textContent = "Failed";
        tag.className = "step-status-tag badge badge-error";
      }
      updateProgressStep(sId, "failed");
      socket?.send(
        JSON.stringify({
          type: "EXECUTE_CODE_RESULT",
          code,
          output: errStr,
          success: false,
          request_id: reqId,
          step_id: sId,
        })
      );
    } finally {
      currentExecutingStepId = null;
    }
  };

  btnApprove?.addEventListener("click", () => {
    void executeApproval();
  });

  btnApproveAll?.addEventListener("click", () => {
    sessionAutoApprove = true;
    updateModeBadge();
    void executeApproval();
  });

  btnReject?.addEventListener("click", () => {
    footer.remove();
    if (tag) {
      tag.textContent = "Rejected";
      tag.className = "step-status-tag badge";
    }
    setAttemptOutput(attemptEl, "[Command rejected by user]");
    updateProgressStep(sId, "rejected");
    const stepNum = getStepDisplayNumber(sId);
    setWorkingState(stepNum ? `Step ${stepNum} rejected — waiting for agent...` : "Command rejected...");

    if (!socket || socket.readyState !== WebSocket.OPEN) {
      appendErrorBanner("Cannot send rejection: WebSocket is disconnected.");
      setWorkingState(null);
      return;
    }

    socket.send(
      JSON.stringify({
        type: "COMMAND_REJECTED",
        output: "[Command rejected by user]",
        success: false,
        request_id: reqId,
        step_id: sId,
      })
    );
  });
}

// ============================================================================
// WebSocket Connection & Dispatcher
// ============================================================================

type WsConnectionState = "connecting" | "connected" | "disconnected" | "error";

function setConnectionStatus(state: WsConnectionState) {
  const labels: Record<WsConnectionState, string> = {
    connecting: "Connecting",
    connected: "Connected",
    disconnected: "Disconnected",
    error: "Connection error",
  };
  sidebarStatusDot.className = state === "connected" ? "status-dot connected" : "status-dot disconnected";
  sidebarStatusLabel.textContent = labels[state];
  if (sidebarWsEndpoint) {
    sidebarWsEndpoint.textContent = WS_URL;
    sidebarWsEndpoint.classList.toggle("is-connected", state === "connected");
    sidebarWsEndpoint.title = state === "connected"
      ? `Connected to ${WS_URL}`
      : `Not connected to ${WS_URL}`;
  }
}

function connectWs() {
  setConnectionStatus("connecting");

  socket = new WebSocket(WS_URL);

  socket.onopen = async () => {
    setConnectionStatus("connected");

    try {
      const out = await runLocalCommand("pwd");
      const lines = out.split("\n");
      const dirLine = lines.find((l) => l.startsWith("_CURRENT_DIR:"));
      if (dirLine) {
        currentDir = dirLine.replace("_CURRENT_DIR:", "").trim();
      } else if (lines[0]) {
        currentDir = lines[0].trim();
      }
      updatePrompt();
    } catch {
      currentDir = "~";
      updatePrompt();
    }
  };

  socket.onmessage = async (ev: MessageEvent) => {
    const raw = typeof ev.data === "string" ? ev.data : String(ev.data);

    const endProbe = tryParseJSON(raw);
    if (endProbe && endProbe.__END__ === "__END__") {
      lockSend(false);
      currentExecutingStepId = null;
      setWorkingState(null);
      return;
    }

    const msg = tryParseJSON(raw);
    if (!msg) return;

    const type = msg.type ?? "UNKNOWN";
    const stepId = msg.step_id ?? null;
    const requestId = msg.request_id ?? null;
    const data = msg.data ?? {};

    if (requestId) {
      currentRequestId = requestId;
    }

    switch (type) {
      case "REQUEST_START":
        sessionAutoApprove = false;
        updateModeBadge();
        resetProgressDrawer();
        setWorkingState("Planning...");
        break;

      case "ACTIVE_PROVIDER":
        sidebarActiveProvider.textContent = `Active: ${data.provider}/${data.model}`;
        break;

      case "FAILOVER_NOTICE":
        appendFailoverNotice(data);
        break;

      case "NO_KEYS_ERROR":
        appendErrorBanner(data.message || "All API keys failed", JSON.stringify(data.details || ""));
        lockSend(false);
        setWorkingState(null);
        break;

      case "PLAN_START":
        setWorkingState("Planning...");
        break;

      case "PLAN_STEPS": {
        const rawSteps = (data.steps ?? []) as Array<{ step_id?: string; id?: string; description?: string }>;
        progressRequestId = requestId || currentRequestId;
        progressSteps = rawSteps.map((s, idx) => ({
          stepId: String(s.step_id || s.id || `step_${idx + 1}`),
          index: idx + 1,
          description: s.description || String(s.step_id || s.id || `Step ${idx + 1}`),
          status: "pending",
          attempt: 1,
        }));
        renderProgressDrawer();

        const planCard = document.createElement("div");
        planCard.className = "plan-compact-card";
        planCard.innerHTML = `
          <div class="plan-compact-left">
            <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2">
              <line x1="8" y1="6" x2="21" y2="6"></line>
              <line x1="8" y1="12" x2="21" y2="12"></line>
              <line x1="8" y1="18" x2="21" y2="18"></line>
              <line x1="3" y1="6" x2="3.01" y2="6"></line>
              <line x1="3" y1="12" x2="3.01" y2="12"></line>
              <line x1="3" y1="18" x2="3.01" y2="18"></line>
            </svg>
            <span>Execution Plan</span>
          </div>
          <span class="badge">${rawSteps.length} ${rawSteps.length === 1 ? "step" : "steps"}</span>
        `;
        terminalEl.appendChild(planCard);
        smartScrollToBottom();
        setWorkingState(rawSteps.length ? "Starting Step 1..." : "Executing...");
        break;
      }

      case "STEP_START":
        if (stepId) {
          ensureProgressStep(stepId, data.description);
          getOrCreateStepPanel(requestId, stepId, data.description);
          updateProgressStep(stepId, "running", 1, data.description);
          const stepNum = getStepDisplayNumber(stepId);
          setWorkingState(stepNum ? `Step ${stepNum}: writing command...` : "Writing command...");
        }
        break;

      case "STEP_REASONING":
        if (stepId) {
          const panel = getOrCreateStepPanel(requestId, stepId);
          const attemptEl = getActiveAttempt(panel);
          const rEl = attemptEl.querySelector(".step-reasoning") as HTMLElement | null;
          if (rEl && data.reasoning) {
            rEl.hidden = false;
            rEl.textContent = data.reasoning;
            smartScrollToBottom();
          }
        }
        break;

      case "STEP_CODE":
        if (stepId) {
          const panel = getOrCreateStepPanel(requestId, stepId);
          const attemptEl = getActiveAttempt(panel);
          setAttemptCommand(attemptEl, data.code || "");
          smartScrollToBottom();
        }
        break;

      case "DEBUG_START":
        if (stepId) {
          const panel = getOrCreateStepPanel(requestId, stepId);
          const prevNum = parseInt(panel.dataset.activeAttempt || "1", 10) || 1;
          const nextNum = typeof data.attempt === "number" && data.attempt > prevNum ? data.attempt : prevNum + 1;
          panel.dataset.activeAttempt = String(nextNum);
          collapsePreviousAttempts(panel, nextNum);
          getOrCreateAttempt(panel, nextNum);

          const tag = panel.querySelector(".step-status-tag") as HTMLElement | null;
          if (tag) {
            tag.textContent = `Fixing (attempt ${nextNum})`;
            tag.className = "step-status-tag badge badge-active";
          }

          updateProgressStep(stepId, "retrying", nextNum);
          const stepNum = getStepDisplayNumber(stepId);
          setWorkingState(
            stepNum ? `Step ${stepNum}: fixing, attempt ${nextNum}...` : `Fixing, attempt ${nextNum}...`
          );
          smartScrollToBottom();
        }
        break;

      case "DEBUG_REASONING":
        if (stepId) {
          const panel = getOrCreateStepPanel(requestId, stepId);
          const attemptEl = getActiveAttempt(panel);
          const rEl = attemptEl.querySelector(".step-reasoning") as HTMLElement | null;
          const text = data.reasoning || data.explanation || "";
          if (rEl && text) {
            rEl.hidden = false;
            rEl.textContent = text;
            smartScrollToBottom();
          }
        }
        break;

      case "DEBUG_CODE":
        if (stepId) {
          const panel = getOrCreateStepPanel(requestId, stepId);
          const attemptEl = getActiveAttempt(panel);
          setAttemptCommand(attemptEl, data.code || "");
          smartScrollToBottom();
        }
        break;

      case "STEP_EXECUTION_REQUEST":
        if (stepId) {
          const code = (data.code ?? "").toString();
          if (autoApprove || sessionAutoApprove) {
            currentExecutingStepId = stepId;
            const panel = getOrCreateStepPanel(requestId, stepId);
            const attemptEl = getActiveAttempt(panel);
            setAttemptCommand(attemptEl, code);

            const attemptNum = parseInt(panel.dataset.activeAttempt || "1", 10) || 1;
            updateProgressStep(stepId, attemptNum > 1 ? "retrying" : "running", attemptNum);
            const stepNum = getStepDisplayNumber(stepId);
            setWorkingState(stepNum ? `Step ${stepNum}: running command...` : "Running command...");

            setAttemptOutput(attemptEl, "Running command in shell...");
            smartScrollToBottom();

            try {
              const rawOut = await runLocalCommand(code);
              const cleaned = cleanCommandOutput(rawOut);
              const success = !rawOut.includes("[ERROR: Command timed out");

              setAttemptOutput(attemptEl, cleaned || "(No output)");
              smartScrollToBottom();

              socket?.send(
                JSON.stringify({
                  type: "EXECUTE_CODE_RESULT",
                  code,
                  output: cleaned,
                  success,
                  request_id: requestId,
                  step_id: stepId,
                })
              );
            } catch (err: any) {
              const errStr = err?.message || String(err);
              setAttemptOutput(attemptEl, "Execution Error: " + errStr);
              socket?.send(
                JSON.stringify({
                  type: "EXECUTE_CODE_RESULT",
                  code,
                  output: errStr,
                  success: false,
                  request_id: requestId,
                  step_id: stepId,
                })
              );
            } finally {
              currentExecutingStepId = null;
            }
          } else {
            renderApprovalCard(requestId, stepId, code, data.instructions || "");
          }
        }
        break;

      case "DEBUG_SUCCESS":
      case "STEP_SUCCESS":
        if (stepId) {
          const panel = stepPanels.get(requestId || currentRequestId || "default")?.get(stepId);
          if (panel) {
            const tag = panel.querySelector(".step-status-tag") as HTMLElement | null;
            if (tag) {
              tag.textContent = "Success";
              tag.className = "step-status-tag badge badge-primary";
            }
            const attemptEl = getActiveAttempt(panel);
            const attemptBadge = attemptEl.querySelector(".attempt-status-badge") as HTMLElement | null;
            if (attemptBadge) {
              attemptBadge.textContent = "Done";
              attemptBadge.className = "badge badge-primary attempt-status-badge";
              attemptBadge.hidden = false;
            }
          }
          updateProgressStep(stepId, "done");
        }
        break;

      case "DEBUG_FAIL":
        if (stepId) {
          const panel = stepPanels.get(requestId || currentRequestId || "default")?.get(stepId);
          if (panel) {
            const attemptEl = getActiveAttempt(panel);
            const attemptBadge = attemptEl.querySelector(".attempt-status-badge") as HTMLElement | null;
            if (attemptBadge) {
              attemptBadge.textContent = "Failed";
              attemptBadge.className = "badge badge-error attempt-status-badge";
              attemptBadge.hidden = false;
            }
          }
        }
        break;

      case "DEBUG_ABORT":
      case "STEP_FAIL":
        if (stepId) {
          const panel = stepPanels.get(requestId || currentRequestId || "default")?.get(stepId);
          if (panel) {
            const tag = panel.querySelector(".step-status-tag") as HTMLElement | null;
            if (tag) {
              tag.textContent = type === "DEBUG_ABORT" ? "Aborted" : "Failed";
              tag.className = "step-status-tag badge badge-error";
            }
          }
          updateProgressStep(stepId, "failed");
        }
        break;

      case "SUMMARY_START":
        setWorkingState("Writing summary...");
        break;

      case "SUMMARY_REPORT": {
        const sumCard = document.createElement("div");
        sumCard.className = "plan-summary-card";
        const keyResults = (data.key_results ?? []) as string[];
        sumCard.innerHTML = `
          <div class="plan-card-header">
            <span>Workflow Summary</span>
            <span class="badge badge-primary">${escapeHtml(data.final_outcome || "Complete")}</span>
          </div>
          <div style="font-size: 13px; line-height: 1.5; color: var(--text-primary); margin-bottom: 8px; user-select: text;">
            ${escapeHtml(data.total_summary || "")}
          </div>
          ${keyResults.length
            ? `
            <div style="font-size: 11.5px; color: var(--text-muted); user-select: text;">
              <strong>Key Results:</strong>
              <ul style="margin: 4px 0 0 16px;">
                ${keyResults.map((k) => `<li>${escapeHtml(k)}</li>`).join("")}
              </ul>
            </div>
          `
            : ""
          }
        `;
        terminalEl.appendChild(sumCard);
        smartScrollToBottom();
        break;
      }

      case "REQUEST_COMPLETE":
        lockSend(false);
        setWorkingState(null);
        break;

      default:
        break;
    }
  };

  socket.onerror = () => {
    setConnectionStatus("error");
    lockSend(false);
    setWorkingState(null);
  };

  socket.onclose = () => {
    setConnectionStatus("disconnected");
    lockSend(false);
    setWorkingState(null);
  };
}

// User send handler
function sendUserCommand() {
  const text = commandInput.value.trim();
  if (!text) return;

  if (!socket || socket.readyState !== WebSocket.OPEN) {
    appendErrorBanner("WebSocket not connected. Please ensure backend server is running on port 8000.");
    return;
  }

  resetProgressDrawer();
  setWorkingState("Planning...");
  appendUserBubble(text);
  socket.send(text);
  commandInput.value = "";
  commandInput.style.height = "22px";
  lockSend(true);
}

sendBtn.addEventListener("click", sendUserCommand);

commandInput.addEventListener("keydown", (e) => {
  if (e.key === "Enter" && !e.shiftKey) {
    e.preventDefault();
    sendUserCommand();
  }
});

commandInput.addEventListener("input", () => {
  commandInput.style.height = "auto";
  commandInput.style.height = Math.min(commandInput.scrollHeight, 120) + "px";
});

clearSessionBtn.addEventListener("click", () => {
  terminalEl.innerHTML = "";
  stepPanels.clear();
  currentRequestId = null;
  currentExecutingStepId = null;
  sessionAutoApprove = false;
  updateModeBadge();
  resetProgressDrawer();
  setWorkingState(null);
  isUserNearBottom = true;
  if (jumpToLatestBtn) {
    jumpToLatestBtn.hidden = true;
  }
});

// Stream output from native shell (realtime live terminal streaming)
const _win = window as any;
if (_win.appAPI?.terminal?.onStreamOutput) {
  _win.appAPI.terminal.onStreamOutput((data: { text: string; isError: boolean }) => {
    if (currentRequestId && currentExecutingStepId) {
      const panel = stepPanels.get(currentRequestId)?.get(currentExecutingStepId);
      if (panel && data.text) {
        const cleanedChunk = data.text
          .replace("PROMPT_#END#", "")
          .replace(/_CURRENT_DIR:.*\n?/, "");
        if (cleanedChunk.trim()) {
          const attemptEl = getActiveAttempt(panel);
          const outBox = attemptEl.querySelector(".step-output-box") as HTMLPreElement | null;
          if (outBox) {
            outBox.hidden = false;
            if (outBox.textContent === "Running command in shell...") {
              outBox.textContent = cleanedChunk;
            } else {
              outBox.textContent += cleanedChunk;
            }
            requestAnimationFrame(() => syncOutputExpandVisibility(attemptEl));
            smartScrollToBottom();
          }
        }
      }
    }
  });
}

// ============================================================================
// Settings Page API Operations
// ============================================================================

async function fetchKeys(): Promise<ApiKeyItem[]> {
  const res = await fetch(`${BACKEND_BASE}/keys`);
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return await res.json();
}

async function fetchSettings(): Promise<SettingsData> {
  const res = await fetch(`${BACKEND_BASE}/settings`);
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return await res.json();
}

let editingKeyId: number | null = null;
let keyDragCommitted = false;
const passedKeyIds = new Set<number>();
const failedKeyIds = new Set<number>();

function testButtonMarkup(id: number): string {
  if (passedKeyIds.has(id)) return `<button type="button" class="btn btn-sm btn-ok" data-key-test="${id}">✓ OK</button>`;
  if (failedKeyIds.has(id)) return `<button type="button" class="btn btn-sm" data-key-test="${id}"><span style="color: var(--error-fg);">✕ Fail</span></button>`;
  return `<button type="button" class="btn btn-sm" data-key-test="${id}">Test</button>`;
}

async function runKeyTest(id: number): Promise<{ ok: boolean; error: string }> {
  const res = await fetch(`${BACKEND_BASE}/keys/${id}/test`, { method: "POST" });
  const resData = await res.json();
  if (resData.ok) {
    passedKeyIds.add(id);
    failedKeyIds.delete(id);
    return { ok: true, error: "" };
  }
  failedKeyIds.add(id);
  passedKeyIds.delete(id);
  return { ok: false, error: resData.error || "Key test failed" };
}

function keyRowOrder(): number[] {
  return Array.from(keysTableBody.querySelectorAll<HTMLTableRowElement>("tr[data-key-id]"))
    .map((row) => Number(row.dataset.keyId))
    .filter((id) => Number.isFinite(id));
}

async function persistKeyOrder() {
  const ids = keyRowOrder();
  if (!ids.length) return;
  try {
    const res = await fetch(`${BACKEND_BASE}/keys/order`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ids }),
    });
    if (!res.ok) {
      const errJson = await res.json().catch(() => ({}));
      const detail = typeof errJson.detail === "string" ? errJson.detail : "Could not save the new order";
      throw new Error(detail);
    }
    showToast("Priority updated");
    editingKeyId = null;
    renderKeysTable();
  } catch (err: any) {
    showErrorModal(err?.message || "Could not save the new order", "Reorder failed");
    renderKeysTable();
  }
}

keysTableBody.addEventListener("dragover", (event) => {
  const dragging = keysTableBody.querySelector("tr.is-dragging");
  if (!dragging) return;
  event.preventDefault();
  const target = (event.target as HTMLElement).closest("tr");
  if (!target || target === dragging || target.parentElement !== keysTableBody) return;
  const rect = target.getBoundingClientRect();
  const placeAfter = event.clientY > rect.top + rect.height / 2;
  keysTableBody.insertBefore(dragging, placeAfter ? target.nextSibling : target);
});

keysTableBody.addEventListener("drop", (event) => {
  if (!keysTableBody.querySelector("tr.is-dragging")) return;
  event.preventDefault();
  keyDragCommitted = true;
});

async function renderKeysTable() {
  try {
    const keys = await fetchKeys();
    keysTableBody.innerHTML = "";

    if (!keys || keys.length === 0) {
      keysEmptyState.style.display = "flex";
      return;
    }

    keysEmptyState.style.display = "none";

    const providerIcons: Record<string, string> = {
      gemini: "✦",
      openai: "◈",
      anthropic: "▲",
      grok: "✕",
      openrouter: "⬡",
      llamacpp: "⌂",
    };

    keys.forEach((k) => {
      const tr = document.createElement("tr");
      tr.dataset.keyId = String(k.id);
      const editing = editingKeyId === k.id;
      const hasFailed = k.fail_count > 0;
      const statusBadgeHtml = !k.enabled
        ? `<span class="badge">Disabled</span>`
        : hasFailed
          ? `<span class="badge badge-error" title="${escapeHtml(k.last_error || "")}">Failed (${k.fail_count})</span>`
          : `<span class="badge badge-active">Ready</span>`;

      tr.innerHTML = `
        <td>
          <span class="key-drag-handle" draggable="true" title="Drag to change priority" aria-label="Drag to change priority">
            <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2">
              <circle cx="9" cy="7" r="1"></circle>
              <circle cx="15" cy="7" r="1"></circle>
              <circle cx="9" cy="12" r="1"></circle>
              <circle cx="15" cy="12" r="1"></circle>
              <circle cx="9" cy="17" r="1"></circle>
              <circle cx="15" cy="17" r="1"></circle>
            </svg>
          </span>
        </td>
        <td>
          <div style="display: flex; align-items: center; gap: 6px; font-weight: 500;">
            <span style="font-size: 13px;">${providerIcons[k.provider] || "●"}</span>
            <span style="text-transform: capitalize;">${escapeHtml(k.provider)}</span>
          </div>
        </td>
        <td>
          ${editing
            ? `<input class="key-edit-input" data-edit-label value="${escapeHtml(k.label)}" aria-label="Label">
               <input class="key-edit-input" data-edit-secret type="password" placeholder="New secret, or leave blank" autocomplete="off" aria-label="New API key secret">`
            : `<div class="key-label-stack">
            <span class="key-label-text">${escapeHtml(k.label)}</span>
            <span class="key-masked-text">${escapeHtml(k.masked_key)}</span>
            ${k.last_error ? `<span class="key-error-hint" title="${escapeHtml(k.last_error)}">${escapeHtml(k.last_error.slice(0, 48))}...</span>` : ""}
          </div>`}
        </td>
        <td>
          ${editing
            ? `<input class="key-edit-input" data-edit-model value="${escapeHtml(k.model)}" aria-label="Model">`
            : `<span style="font-family: var(--font-mono); font-size: 11.5px; color: var(--text-muted);">${escapeHtml(k.model)}</span>`}
        </td>
        <td style="text-align: center;">
          <span class="badge" style="font-family: var(--font-mono);">${k.priority}</span>
        </td>
        <td>
          ${statusBadgeHtml}
        </td>
        <td style="text-align: center;">
          <label class="switch-control" title="Toggle key enable/disable">
            <input type="checkbox" ${k.enabled ? "checked" : ""} data-key-toggle="${k.id}">
            <span class="switch-slider"></span>
          </label>
        </td>
        <td style="text-align: right;">
          <div style="display: flex; align-items: center; justify-content: flex-end; gap: 6px;">
            ${editing
              ? `<button type="button" class="btn btn-primary btn-sm" data-key-save="${k.id}">Save</button>
                 <button type="button" class="btn btn-sm" data-key-cancel="${k.id}">Cancel</button>`
              : `<button type="button" class="btn btn-sm" data-key-edit="${k.id}">Edit</button>
                 ${testButtonMarkup(k.id)}
                 <button type="button" class="btn btn-sm btn-icon" data-key-delete="${k.id}" title="Delete key">
              <svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2">
                <polyline points="3 6 5 6 21 6"></polyline>
                <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
              </svg>
            </button>`}
          </div>
        </td>
      `;

      const handle = tr.querySelector(".key-drag-handle") as HTMLElement | null;
      handle?.addEventListener("dragstart", (event) => {
        if (editingKeyId !== null) {
          event.preventDefault();
          return;
        }
        keyDragCommitted = false;
        tr.classList.add("is-dragging");
        event.dataTransfer?.setData("text/plain", String(k.id));
        if (event.dataTransfer) event.dataTransfer.effectAllowed = "move";
      });
      handle?.addEventListener("dragend", () => {
        tr.classList.remove("is-dragging");
        if (keyDragCommitted) {
          keyDragCommitted = false;
          void persistKeyOrder();
        }
      });

      const toggle = tr.querySelector(`input[data-key-toggle="${k.id}"]`) as HTMLInputElement;
      toggle.addEventListener("change", async () => {
        try {
          await fetch(`${BACKEND_BASE}/keys/${k.id}`, {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ enabled: toggle.checked }),
          });
          renderKeysTable();
        } catch (err: any) {
          showErrorModal(err?.message || "Failed to update key state", "Failed to update key");
          toggle.checked = !toggle.checked;
        }
      });

      const editBtn = tr.querySelector(`button[data-key-edit="${k.id}"]`) as HTMLButtonElement | null;
      editBtn?.addEventListener("click", () => {
        editingKeyId = k.id;
        renderKeysTable();
      });

      const cancelBtn = tr.querySelector(`button[data-key-cancel="${k.id}"]`) as HTMLButtonElement | null;
      cancelBtn?.addEventListener("click", () => {
        editingKeyId = null;
        renderKeysTable();
      });

      const saveBtn = tr.querySelector(`button[data-key-save="${k.id}"]`) as HTMLButtonElement | null;
      saveBtn?.addEventListener("click", async () => {
        if (!saveBtn) return;
        const label = (tr.querySelector("[data-edit-label]") as HTMLInputElement | null)?.value.trim() || "";
        const model = (tr.querySelector("[data-edit-model]") as HTMLInputElement | null)?.value.trim() || "";
        const secret = (tr.querySelector("[data-edit-secret]") as HTMLInputElement | null)?.value.trim() || "";
        if (!label || !model) {
          showErrorModal("Label and model are required.", "Missing fields");
          return;
        }
        const body: { label: string; model: string; api_key?: string } = { label, model };
        if (secret) body.api_key = secret;
        saveBtn.disabled = true;
        try {
          const res = await fetch(`${BACKEND_BASE}/keys/${k.id}`, {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(body),
          });
          if (!res.ok) {
            const errJson = await res.json().catch(() => ({}));
            const detail = typeof errJson.detail === "string" ? errJson.detail : "Server rejected the update";
            throw new Error(detail);
          }
          editingKeyId = null;
          passedKeyIds.delete(k.id);
          failedKeyIds.delete(k.id);
          showToast(`Updated "${label}"`);
          renderKeysTable();
        } catch (err: any) {
          showErrorModal(err?.message || "Failed to update key", "Update failed");
          saveBtn.disabled = false;
        }
      });

      const testBtn = tr.querySelector(`button[data-key-test="${k.id}"]`) as HTMLButtonElement | null;
      testBtn?.addEventListener("click", async () => {
        if (!testBtn) return;
        testBtn.disabled = true;
        testBtn.innerHTML = `
          <svg class="spinner-icon" viewBox="0 0 24 24" width="11" height="11" fill="none" stroke="currentColor" stroke-width="2">
            <path d="M21 12a9 9 0 1 1-6.219-8.56"></path>
          </svg>
        `;

        try {
          const result = await runKeyTest(k.id);
          if (result.ok) {
            showToast(`Key "${k.label}" verified`);
          } else {
            showErrorModal(result.error, "Key Test Failed");
          }
        } catch (err: any) {
          failedKeyIds.add(k.id);
          passedKeyIds.delete(k.id);
          showErrorModal(err?.message || "Test request failed", "Key Test Failed");
        }
        renderKeysTable();
      });

      const deleteBtn = tr.querySelector(`button[data-key-delete="${k.id}"]`) as HTMLButtonElement | null;
      deleteBtn?.addEventListener("click", async () => {
        const confirmed = await showConfirmModal(
          "Delete API key",
          `Remove "${k.label}" (${k.provider}) from the failover chain?`,
          "Delete"
        );
        if (!confirmed) return;

        try {
          await fetch(`${BACKEND_BASE}/keys/${k.id}`, { method: "DELETE" });
          passedKeyIds.delete(k.id);
          failedKeyIds.delete(k.id);
          showToast(`Deleted "${k.label}"`);
          renderKeysTable();
        } catch (err: any) {
          showErrorModal(err?.message || "Failed to delete key", "Delete Failed");
        }
      });

      keysTableBody.appendChild(tr);
    });
  } catch {
    keysEmptyState.style.display = "flex";
    keysEmptyState.innerHTML = `<p style="color: var(--error-fg);">Unable to load API keys from backend.</p>`;
  }
}

async function loadSettingsPage() {
  renderKeysTable();

  try {
    const s = await fetchSettings();
    autoApprove = s.auto_approve;
    autoApproveToggle.checked = autoApprove;
    updateModeBadge();
  } catch {
    // Ignore settings load errors on background refresh
  }
}

autoApproveToggle.addEventListener("change", async () => {
  try {
    const val = autoApproveToggle.checked;
    await fetch(`${BACKEND_BASE}/settings`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ auto_approve: val }),
    });
    autoApprove = val;
    sessionAutoApprove = false;
    updateModeBadge();
    showToast(val ? "Auto-run enabled" : "Approval mode enabled");
  } catch (err: any) {
    showErrorModal(err?.message || "Failed to update auto-run setting", "Settings Update Failed");
    autoApproveToggle.checked = !autoApproveToggle.checked;
  }
});

function syncProviderForm(provider: string) {
  newKeyModel.value = DEFAULT_MODELS[provider] || "gemini-2.5-flash";
  const local = provider === "llamacpp";
  if (newKeyProviderHint) newKeyProviderHint.hidden = !local;
  newKeyValue.placeholder = local ? "local" : "AIza... or sk-...";
  newKeyModel.placeholder = local ? "qwen2.5-coder" : "gemini-2.5-flash";
}

newKeyProvider.addEventListener("change", () => {
  syncProviderForm(newKeyProvider.value);
});

toggleKeyVisibilityBtn.addEventListener("click", () => {
  const isPass = newKeyValue.type === "password";
  newKeyValue.type = isPass ? "text" : "password";
});

addKeyForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  const provider = newKeyProvider.value;
  const label = newKeyLabel.value.trim();
  const apiKey = newKeyValue.value.trim();
  const model = newKeyModel.value.trim();
  const priority = parseInt(newKeyPriority.value, 10) || 10;

  if (!label || !apiKey || !model) {
    showErrorModal("Please fill in label, API key secret, and model identifier.", "Missing Required Fields");
    return;
  }

  addKeyStatusMessage.textContent = "Saving key...";

  try {
    const res = await fetch(`${BACKEND_BASE}/keys`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ provider, label, api_key: apiKey, model, priority }),
    });

    if (!res.ok) {
      const errJson = await res.json();
      throw new Error(errJson.detail || "Server rejected key");
    }

    newKeyValue.value = "";
    newKeyLabel.value = "";
    addKeyStatusMessage.textContent = "Key added successfully!";
    showToast("API key added");
    setTimeout(() => {
      addKeyStatusMessage.textContent = "Stored locally in SQLite";
    }, 2500);

    renderKeysTable();
  } catch (err: any) {
    showErrorModal(err?.message || "Failed to add API key", "Add Key Failed");
    addKeyStatusMessage.textContent = "Error saving key";
  }
});

refreshSettingsBtn.addEventListener("click", () => {
  loadSettingsPage();
});

testAllKeysBtn?.addEventListener("click", async () => {
  if (!testAllKeysBtn) return;
  let keys: ApiKeyItem[] = [];
  try {
    keys = await fetchKeys();
  } catch (err: any) {
    showErrorModal(err?.message || "Could not load API keys", "Test all failed");
    return;
  }
  if (!keys.length) {
    showToast("No API keys to test");
    return;
  }

  const originalLabel = "Test all";
  testAllKeysBtn.disabled = true;
  let passed = 0;
  for (let i = 0; i < keys.length; i++) {
    const key = keys[i];
    if (!key) continue;
    testAllKeysBtn.textContent = `Testing ${i + 1}/${keys.length}`;
    try {
      const result = await runKeyTest(key.id);
      if (result.ok) passed += 1;
    } catch {
      failedKeyIds.add(key.id);
      passedKeyIds.delete(key.id);
    }
    await renderKeysTable();
  }
  testAllKeysBtn.disabled = false;
  testAllKeysBtn.textContent = originalLabel;
  showToast(`${passed} of ${keys.length} keys passed`);
});

// ============================================================================
// Initialization
// ============================================================================

syncProviderForm(newKeyProvider.value);
loadSettingsPage();
connectWs();