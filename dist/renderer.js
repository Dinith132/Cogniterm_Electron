"use strict";
// ============================================================================
// Cogniterm Desktop Renderer
// Plain TypeScript, zero framework, shadcn-inspired monochrome precision UI.
// ============================================================================
// --- Backend Configuration (Single source of truth) ---
const BACKEND_BASE = "http://localhost:8000";
const WS_URL = BACKEND_BASE.replace(/^http/, "ws") + "/ws";
// --- DOM Elements: Navigation & Shell ---
const navConsoleBtn = document.getElementById("navConsoleBtn");
const navSettingsBtn = document.getElementById("navSettingsBtn");
const viewConsole = document.getElementById("view-console");
const viewSettings = document.getElementById("view-settings");
const sidebarStatusDot = document.getElementById("sidebarStatusDot");
const sidebarStatusLabel = document.getElementById("sidebarStatusLabel");
const sidebarActiveProvider = document.getElementById("sidebarActiveProvider");
const winCloseBtn = document.getElementById("winCloseBtn");
const winMinBtn = document.getElementById("winMinBtn");
const winMaxBtn = document.getElementById("winMaxBtn");
const quickReconnectBtn = document.getElementById("quickReconnectBtn");
// --- DOM Elements: Console View ---
const terminalEl = document.getElementById("terminal");
const commandInput = document.getElementById("commandInput");
const sendBtn = document.getElementById("sendBtn");
const promptPathEl = document.getElementById("promptPath");
const autoRunBadge = document.getElementById("autoRunBadge");
const clearSessionBtn = document.getElementById("clearSessionBtn");
// --- DOM Elements: Settings View ---
const refreshSettingsBtn = document.getElementById("refreshSettingsBtn");
const keysTableBody = document.getElementById("keysTableBody");
const keysEmptyState = document.getElementById("keysEmptyState");
const autoApproveToggle = document.getElementById("autoApproveToggle");
const addKeyForm = document.getElementById("addKeyForm");
const newKeyProvider = document.getElementById("newKeyProvider");
const newKeyLabel = document.getElementById("newKeyLabel");
const newKeyValue = document.getElementById("newKeyValue");
const newKeyModel = document.getElementById("newKeyModel");
const newKeyPriority = document.getElementById("newKeyPriority");
const toggleKeyVisibilityBtn = document.getElementById("toggleKeyVisibilityBtn");
const addKeyStatusMessage = document.getElementById("addKeyStatusMessage");
// --- Application State ---
let socket = null;
let currentRequestId = null;
let currentExecutingStepId = null;
let currentDir = "~";
// Execution & approval state
let autoApprove = true; // Stored preference from backend
let sessionAutoApprove = false; // "Approve all" for the current request only
const stepPanels = new Map();
let planningSpinnerEl = null;
let summarySpinnerEl = null;
// Provider default model suggestions (editable by user)
const DEFAULT_MODELS = {
    gemini: "gemini-2.5-flash",
    openai: "gpt-4o-mini",
    anthropic: "claude-3-5-haiku-20241022",
    grok: "grok-beta",
    openrouter: "openai/gpt-4o-mini",
};
// ============================================================================
// Shell & Navigation Handlers
// ============================================================================
function switchView(target) {
    if (target === "console") {
        viewConsole.classList.add("active");
        viewSettings.classList.remove("active");
        navConsoleBtn.classList.add("active");
        navSettingsBtn.classList.remove("active");
        commandInput.focus();
    }
    else {
        viewConsole.classList.remove("active");
        viewSettings.classList.add("active");
        navConsoleBtn.classList.remove("active");
        navSettingsBtn.classList.add("active");
        loadSettingsPage();
    }
}
navConsoleBtn.addEventListener("click", () => switchView("console"));
navSettingsBtn.addEventListener("click", () => switchView("settings"));
winCloseBtn?.addEventListener("click", () => window.appAPI.windowControl("close"));
winMinBtn?.addEventListener("click", () => window.appAPI.windowControl("minimize"));
winMaxBtn?.addEventListener("click", () => window.appAPI.windowControl("maximize"));
quickReconnectBtn?.addEventListener("click", () => {
    if (socket && socket.readyState !== WebSocket.CLOSED) {
        socket.close();
    }
    connectWs();
});
// ============================================================================
// Terminal & Execution Helpers
// ============================================================================
function lockSend(lock) {
    sendBtn.disabled = lock;
    commandInput.disabled = lock;
    if (lock) {
        sendBtn.style.opacity = "0.4";
    }
    else {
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
    if (!autoRunBadge)
        return;
    if (sessionAutoApprove) {
        autoRunBadge.textContent = "Auto-run active (Session)";
        autoRunBadge.className = "badge badge-active";
    }
    else if (autoApprove) {
        autoRunBadge.textContent = "Auto-run active";
        autoRunBadge.className = "badge badge-active";
    }
    else {
        autoRunBadge.textContent = "Approval mode";
        autoRunBadge.className = "badge";
    }
}
function appendUserBubble(text) {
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
    terminalEl.scrollTop = terminalEl.scrollHeight;
}
function appendFailoverNotice(data) {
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
    terminalEl.scrollTop = terminalEl.scrollHeight;
}
function appendErrorBanner(message, details) {
    const banner = document.createElement("div");
    banner.className = "error-banner";
    banner.innerHTML = `
    <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" style="flex-shrink: 0; margin-top: 2px;">
      <circle cx="12" cy="12" r="10"></circle>
      <line x1="15" y1="9" x2="9" y2="15"></line>
      <line x1="9" y1="9" x2="15" y2="15"></line>
    </svg>
    <div style="flex: 1;">
      <div style="font-weight: 500;">${escapeHtml(message)}</div>
      ${details ? `<div style="font-family: var(--font-mono); font-size: 11px; color: var(--text-dim); margin-top: 4px;">${escapeHtml(details)}</div>` : ""}
    </div>
  `;
    terminalEl.appendChild(banner);
    terminalEl.scrollTop = terminalEl.scrollHeight;
}
function makeSpinner(text) {
    const wrap = document.createElement("div");
    wrap.className = "badge";
    wrap.style.alignSelf = "center";
    wrap.style.margin = "8px auto";
    wrap.innerHTML = `
    <svg class="spinner-icon" viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2">
      <path d="M21 12a9 9 0 1 1-6.219-8.56"></path>
    </svg>
    <span>${escapeHtml(text)}</span>
  `;
    return wrap;
}
function getOrCreateStepPanel(requestId, stepId, description) {
    if (!stepPanels.has(requestId)) {
        stepPanels.set(requestId, new Map());
    }
    const requestPanels = stepPanels.get(requestId);
    if (requestPanels.has(stepId)) {
        return requestPanels.get(stepId);
    }
    const panel = document.createElement("div");
    panel.className = "step-panel";
    panel.dataset.requestId = requestId;
    panel.dataset.stepId = stepId;
    panel.innerHTML = `
    <div class="step-panel-header">
      <div class="step-title-wrap">
        <span class="badge badge-active">${escapeHtml(stepId)}</span>
        <span>${escapeHtml(description || "")}</span>
      </div>
      <div class="step-status-tag badge" id="statusTag-${requestId}-${stepId}">Running</div>
    </div>
    <div class="step-panel-body">
      <div class="step-reasoning" id="reasoning-${requestId}-${stepId}" style="display: none;"></div>
      <div class="code-box" id="code-${requestId}-${stepId}" style="display: none;"></div>
      <pre class="step-output-box" id="output-${requestId}-${stepId}" style="display: none;"></pre>
    </div>
  `;
    terminalEl.appendChild(panel);
    terminalEl.scrollTop = terminalEl.scrollHeight;
    requestPanels.set(stepId, panel);
    return panel;
}
async function runLocalCommand(cmd) {
    const w = window;
    if (w.appAPI?.terminal?.runCommand) {
        return await w.appAPI.terminal.runCommand(cmd);
    }
    if (w.terminal?.runCommand) {
        return await w.terminal.runCommand(cmd);
    }
    throw new Error("Terminal runCommand API not available");
}
function cleanCommandOutput(output) {
    const lines = output.split("\n");
    while (lines.length) {
        const lastLine = lines[lines.length - 1]?.trim() ?? "";
        if (lastLine === "PROMPT_#END#") {
            lines.pop();
        }
        else if (lastLine.startsWith("_CURRENT_DIR:")) {
            currentDir = lastLine.replace("_CURRENT_DIR:", "").trim();
            updatePrompt();
            lines.pop();
        }
        else if (lastLine === "") {
            lines.pop();
        }
        else {
            break;
        }
    }
    return lines.join("\n").trim();
}
function escapeHtml(str) {
    return str
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#039;");
}
function tryParseJSON(s) {
    try {
        return JSON.parse(s);
    }
    catch {
        return null;
    }
}
// ============================================================================
// Approval Mode Card (Correction C)
// One approval card per step. Approve, Reject, Approve all.
// ============================================================================
function renderApprovalCard(requestId, stepId, code, stepDescription) {
    const card = document.createElement("div");
    card.className = "approval-card state-pending";
    card.id = `approval-${requestId}-${stepId}`;
    card.innerHTML = `
    <div class="approval-header">
      <div class="approval-title-wrap">
        <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2">
          <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"></path>
        </svg>
        <div>
          <div class="approval-title">Approval Required: ${escapeHtml(stepId)}</div>
          <div class="approval-desc">${escapeHtml(stepDescription || "The agent wants to execute this command")}</div>
        </div>
      </div>
      <span class="badge" id="cardBadge-${requestId}-${stepId}">Pending</span>
    </div>

    <div class="approval-code-wrap">
      <div class="code-box">${escapeHtml(code)}</div>
      <pre class="step-output-box" id="approvalOutput-${requestId}-${stepId}" style="display: none;"></pre>
    </div>

    <div class="approval-actions" id="approvalActions-${requestId}-${stepId}">
      <button class="btn btn-sm" id="btnReject-${requestId}-${stepId}">Reject</button>
      <button class="btn btn-sm" id="btnApproveAll-${requestId}-${stepId}" title="Auto-run remaining steps in this session">Approve all</button>
      <button class="btn btn-primary btn-sm" id="btnApprove-${requestId}-${stepId}">Approve</button>
    </div>
  `;
    terminalEl.appendChild(card);
    terminalEl.scrollTop = terminalEl.scrollHeight;
    const btnApprove = card.querySelector(`#btnApprove-${requestId}-${stepId}`);
    const btnReject = card.querySelector(`#btnReject-${requestId}-${stepId}`);
    const btnApproveAll = card.querySelector(`#btnApproveAll-${requestId}-${stepId}`);
    const cardBadge = card.querySelector(`#cardBadge-${requestId}-${stepId}`);
    const actionsDiv = card.querySelector(`#approvalActions-${requestId}-${stepId}`);
    const outPre = card.querySelector(`#approvalOutput-${requestId}-${stepId}`);
    // Approve single action
    const executeApproval = async () => {
        card.className = "approval-card state-running";
        cardBadge.textContent = "Running";
        cardBadge.className = "badge badge-active";
        actionsDiv.style.display = "none";
        outPre.style.display = "block";
        outPre.textContent = "Executing command in terminal...";
        try {
            currentExecutingStepId = stepId;
            const rawOutput = await runLocalCommand(code);
            const cleaned = cleanCommandOutput(rawOutput);
            const success = !rawOutput.includes("[ERROR: Command timed out");
            outPre.textContent = cleaned || "(No output)";
            card.className = "approval-card state-finished";
            cardBadge.textContent = success ? "Finished" : "Failed";
            cardBadge.className = success ? "badge badge-primary" : "badge";
            socket?.send(JSON.stringify({
                type: "EXECUTE_CODE_RESULT",
                code,
                output: cleaned,
                success,
                request_id: requestId,
                step_id: stepId,
            }));
        }
        catch (err) {
            const errStr = err?.message || String(err);
            outPre.textContent = "Error: " + errStr;
            card.className = "approval-card state-finished";
            cardBadge.textContent = "Error";
            socket?.send(JSON.stringify({
                type: "EXECUTE_CODE_RESULT",
                code,
                output: errStr,
                success: false,
                request_id: requestId,
                step_id: stepId,
            }));
        }
        finally {
            currentExecutingStepId = null;
        }
    };
    btnApprove.addEventListener("click", () => {
        executeApproval();
    });
    btnApproveAll.addEventListener("click", () => {
        sessionAutoApprove = true;
        updateModeBadge();
        executeApproval();
    });
    btnReject.addEventListener("click", () => {
        card.className = "approval-card state-rejected";
        cardBadge.textContent = "Rejected";
        cardBadge.className = "badge";
        actionsDiv.style.display = "none";
        socket?.send(JSON.stringify({
            type: "COMMAND_REJECTED",
            output: "[Command rejected by user]",
            success: false,
            request_id: requestId,
            step_id: stepId,
        }));
    });
}
// ============================================================================
// WebSocket Connection & Dispatcher
// ============================================================================
function connectWs() {
    sidebarStatusDot.className = "status-dot disconnected";
    sidebarStatusLabel.textContent = "Connecting";
    socket = new WebSocket(WS_URL);
    socket.onopen = async () => {
        sidebarStatusDot.className = "status-dot connected";
        sidebarStatusLabel.textContent = "Connected";
        // Query pwd on launch
        try {
            const out = await runLocalCommand("pwd");
            const lines = out.split("\n");
            const dirLine = lines.find((l) => l.startsWith("_CURRENT_DIR:"));
            if (dirLine) {
                currentDir = dirLine.replace("_CURRENT_DIR:", "").trim();
            }
            else if (lines[0]) {
                currentDir = lines[0].trim();
            }
            updatePrompt();
        }
        catch {
            currentDir = "~";
            updatePrompt();
        }
    };
    socket.onmessage = async (ev) => {
        const raw = typeof ev.data === "string" ? ev.data : String(ev.data);
        // Legacy sentinel check: __END__
        const endProbe = tryParseJSON(raw);
        if (endProbe && endProbe.__END__ === "__END__") {
            lockSend(false);
            currentExecutingStepId = null;
            return;
        }
        const msg = tryParseJSON(raw);
        if (!msg) {
            return;
        }
        const type = msg.type ?? "UNKNOWN";
        const stepId = msg.step_id ?? null;
        const requestId = msg.request_id ?? null;
        const data = msg.data ?? {};
        if (requestId) {
            currentRequestId = requestId;
        }
        switch (type) {
            case "REQUEST_START":
                sessionAutoApprove = false; // Reset session override per request
                updateModeBadge();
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
                break;
            case "PLAN_START":
                planningSpinnerEl = makeSpinner("Analyzing request and building plan...");
                terminalEl.appendChild(planningSpinnerEl);
                terminalEl.scrollTop = terminalEl.scrollHeight;
                break;
            case "PLAN_STEPS":
                if (planningSpinnerEl) {
                    planningSpinnerEl.remove();
                    planningSpinnerEl = null;
                }
                const planCard = document.createElement("div");
                planCard.className = "plan-summary-card";
                const steps = (data.steps ?? []);
                planCard.innerHTML = `
          <div class="plan-card-header">
            <span>Execution Plan</span>
            <span>${steps.length} Operations</span>
          </div>
          <div class="plan-steps-list">
            ${steps.map((s, idx) => `
              <div class="plan-step-row" id="planStep-${s.step_id}">
                <div><span style="font-family: var(--font-mono); margin-right: 6px; color: var(--text-dim);">${idx + 1}.</span> <strong>${escapeHtml(s.step_id)}</strong>: ${escapeHtml(s.description)}</div>
                <span class="badge" id="planStepBadge-${s.step_id}">Pending</span>
              </div>
            `).join("")}
          </div>
        `;
                terminalEl.appendChild(planCard);
                terminalEl.scrollTop = terminalEl.scrollHeight;
                break;
            case "STEP_START":
                if (stepId) {
                    getOrCreateStepPanel(requestId, stepId, data.description);
                    const planRowBadge = document.getElementById(`planStepBadge-${stepId}`);
                    if (planRowBadge) {
                        planRowBadge.textContent = "Running";
                        planRowBadge.className = "badge badge-active";
                    }
                }
                break;
            case "STEP_REASONING":
                if (stepId) {
                    const panel = getOrCreateStepPanel(requestId, stepId);
                    const rEl = panel.querySelector(`#reasoning-${requestId}-${stepId}`);
                    if (rEl) {
                        rEl.style.display = "block";
                        rEl.textContent = data.reasoning || "";
                    }
                }
                break;
            case "STEP_CODE":
                if (stepId) {
                    const panel = getOrCreateStepPanel(requestId, stepId);
                    const cEl = panel.querySelector(`#code-${requestId}-${stepId}`);
                    if (cEl) {
                        cEl.style.display = "block";
                        cEl.textContent = data.code || "";
                    }
                }
                break;
            case "STEP_EXECUTION_REQUEST":
                if (stepId) {
                    const code = (data.code ?? "").toString();
                    // Check approval mode
                    if (autoApprove || sessionAutoApprove) {
                        // Auto-run execution path
                        currentExecutingStepId = stepId;
                        const panel = getOrCreateStepPanel(requestId, stepId);
                        const outBox = panel.querySelector(`#output-${requestId}-${stepId}`);
                        if (outBox) {
                            outBox.style.display = "block";
                            outBox.textContent = "Running command in shell...";
                        }
                        try {
                            const rawOut = await runLocalCommand(code);
                            const cleaned = cleanCommandOutput(rawOut);
                            const success = !rawOut.includes("[ERROR: Command timed out");
                            if (outBox) {
                                outBox.textContent = cleaned || "(No output)";
                            }
                            socket?.send(JSON.stringify({
                                type: "EXECUTE_CODE_RESULT",
                                code,
                                output: cleaned,
                                success,
                                request_id: requestId,
                                step_id: stepId,
                            }));
                        }
                        catch (err) {
                            const errStr = err?.message || String(err);
                            if (outBox) {
                                outBox.textContent = "Execution Error: " + errStr;
                            }
                            socket?.send(JSON.stringify({
                                type: "EXECUTE_CODE_RESULT",
                                code,
                                output: errStr,
                                success: false,
                                request_id: requestId,
                                step_id: stepId,
                            }));
                        }
                        finally {
                            currentExecutingStepId = null;
                        }
                    }
                    else {
                        // Approval Mode path: Render interactive card
                        renderApprovalCard(requestId, stepId, code, data.instructions || "");
                    }
                }
                break;
            case "STEP_SUCCESS":
            case "STEP_FAIL":
                if (stepId) {
                    const isSuccess = type === "STEP_SUCCESS";
                    const tag = document.getElementById(`statusTag-${requestId}-${stepId}`);
                    if (tag) {
                        tag.textContent = isSuccess ? "Success" : "Failed";
                        tag.className = isSuccess ? "step-status-tag badge badge-primary" : "step-status-tag badge";
                    }
                    const planRowBadge = document.getElementById(`planStepBadge-${stepId}`);
                    if (planRowBadge) {
                        planRowBadge.textContent = isSuccess ? "Done" : "Failed";
                        planRowBadge.className = isSuccess ? "badge badge-primary" : "badge";
                    }
                }
                break;
            case "SUMMARY_START":
                summarySpinnerEl = makeSpinner("Synthesizing final workflow summary...");
                terminalEl.appendChild(summarySpinnerEl);
                terminalEl.scrollTop = terminalEl.scrollHeight;
                break;
            case "SUMMARY_REPORT":
                if (summarySpinnerEl) {
                    summarySpinnerEl.remove();
                    summarySpinnerEl = null;
                }
                const sumCard = document.createElement("div");
                sumCard.className = "plan-summary-card";
                const keyResults = (data.key_results ?? []);
                sumCard.innerHTML = `
          <div class="plan-card-header">
            <span>Workflow Summary</span>
            <span class="badge badge-primary">${escapeHtml(data.final_outcome || "Complete")}</span>
          </div>
          <div style="font-size: 13px; line-height: 1.5; color: var(--text-primary); margin-bottom: 8px;">
            ${escapeHtml(data.total_summary || "")}
          </div>
          ${keyResults.length ? `
            <div style="font-size: 11.5px; color: var(--text-muted);">
              <strong>Key Results:</strong>
              <ul style="margin: 4px 0 0 16px;">
                ${keyResults.map((k) => `<li>${escapeHtml(k)}</li>`).join("")}
              </ul>
            </div>
          ` : ""}
        `;
                terminalEl.appendChild(sumCard);
                terminalEl.scrollTop = terminalEl.scrollHeight;
                break;
            case "REQUEST_COMPLETE":
                lockSend(false);
                break;
            default:
                break;
        }
    };
    socket.onerror = (e) => {
        sidebarStatusDot.className = "status-dot disconnected";
        sidebarStatusLabel.textContent = "Error";
        lockSend(false);
    };
    socket.onclose = () => {
        sidebarStatusDot.className = "status-dot disconnected";
        sidebarStatusLabel.textContent = "Disconnected";
        lockSend(false);
    };
}
// User send handler
function sendUserCommand() {
    const text = commandInput.value.trim();
    if (!text)
        return;
    if (!socket || socket.readyState !== WebSocket.OPEN) {
        appendErrorBanner("WebSocket not connected. Please ensure backend server is running on port 8000.");
        return;
    }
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
    planningSpinnerEl = null;
    summarySpinnerEl = null;
    sessionAutoApprove = false;
    updateModeBadge();
});
// Stream output from native shell (realtime live terminal streaming)
const w = window;
if (w.appAPI?.terminal?.onStreamOutput) {
    w.appAPI.terminal.onStreamOutput((data) => {
        if (currentRequestId && currentExecutingStepId) {
            const outBox = document.getElementById(`output-${currentRequestId}-${currentExecutingStepId}`);
            if (outBox && data.text) {
                const text = data.text.replace("PROMPT_#END#", "").replace(/_CURRENT_DIR:.*\n?/, "");
                if (text.trim()) {
                    outBox.style.display = "block";
                    outBox.textContent += text;
                }
            }
        }
    });
}
// ============================================================================
// Settings Page API Operations (Layer 5)
// ============================================================================
async function fetchKeys() {
    const res = await fetch(`${BACKEND_BASE}/keys`);
    if (!res.ok)
        throw new Error(`HTTP ${res.status}`);
    return await res.json();
}
async function fetchSettings() {
    const res = await fetch(`${BACKEND_BASE}/settings`);
    if (!res.ok)
        throw new Error(`HTTP ${res.status}`);
    return await res.json();
}
async function renderKeysTable() {
    try {
        const keys = await fetchKeys();
        keysTableBody.innerHTML = "";
        if (!keys || keys.length === 0) {
            keysEmptyState.style.display = "flex";
            return;
        }
        keysEmptyState.style.display = "none";
        keys.forEach((k) => {
            const tr = document.createElement("tr");
            // Provider cell with icon
            const providerIcons = {
                gemini: "✦",
                openai: "◈",
                anthropic: "▲",
                grok: "✕",
                openrouter: "⬡",
            };
            const hasFailed = k.fail_count > 0;
            const statusBadgeHtml = !k.enabled
                ? `<span class="badge">Disabled</span>`
                : hasFailed
                    ? `<span class="badge" style="color: #ffb4ab; border-color: rgba(255,180,171,0.4);" title="${escapeHtml(k.last_error || '')}">Failed (${k.fail_count})</span>`
                    : `<span class="badge badge-active">Ready</span>`;
            tr.innerHTML = `
        <td>
          <div style="display: flex; align-items: center; gap: 6px; font-weight: 500;">
            <span style="font-size: 13px;">${providerIcons[k.provider] || "●"}</span>
            <span style="text-transform: capitalize;">${escapeHtml(k.provider)}</span>
          </div>
        </td>
        <td>
          <div class="key-label-stack">
            <span class="key-label-text">${escapeHtml(k.label)}</span>
            <span class="key-masked-text">${escapeHtml(k.masked_key)}</span>
            ${k.last_error ? `<span class="key-error-hint" title="${escapeHtml(k.last_error)}">${escapeHtml(k.last_error.slice(0, 48))}...</span>` : ""}
          </div>
        </td>
        <td>
          <span style="font-family: var(--font-mono); font-size: 11.5px; color: var(--text-muted);">${escapeHtml(k.model)}</span>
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
            <button class="btn btn-sm" data-key-test="${k.id}">Test</button>
            <button class="btn btn-sm btn-icon" data-key-delete="${k.id}" title="Delete key">
              <svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2">
                <polyline points="3 6 5 6 21 6"></polyline>
                <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
              </svg>
            </button>
          </div>
        </td>
      `;
            // Wire Enable/Disable Toggle
            const toggle = tr.querySelector(`input[data-key-toggle="${k.id}"]`);
            toggle.addEventListener("change", async () => {
                try {
                    await fetch(`${BACKEND_BASE}/keys/${k.id}`, {
                        method: "PATCH",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({ enabled: toggle.checked }),
                    });
                    renderKeysTable();
                }
                catch (err) {
                    alert("Failed to update key state");
                    toggle.checked = !toggle.checked;
                }
            });
            // Wire Test Button
            const testBtn = tr.querySelector(`button[data-key-test="${k.id}"]`);
            testBtn.addEventListener("click", async () => {
                const origText = testBtn.innerHTML;
                testBtn.disabled = true;
                testBtn.innerHTML = `
          <svg class="spinner-icon" viewBox="0 0 24 24" width="11" height="11" fill="none" stroke="currentColor" stroke-width="2">
            <path d="M21 12a9 9 0 1 1-6.219-8.56"></path>
          </svg>
        `;
                try {
                    const res = await fetch(`${BACKEND_BASE}/keys/${k.id}/test`, { method: "POST" });
                    const resData = await res.json();
                    if (resData.ok) {
                        testBtn.innerHTML = `<span style="color: #27c93f;">✓ OK</span>`;
                    }
                    else {
                        testBtn.innerHTML = `<span style="color: #ffb4ab;">✕ Fail</span>`;
                        alert(`Key Test Failed:\n${resData.error}`);
                    }
                }
                catch (err) {
                    testBtn.innerHTML = `<span style="color: #ffb4ab;">✕ Fail</span>`;
                    alert(`Test request failed: ${err.message}`);
                }
                finally {
                    setTimeout(() => {
                        testBtn.disabled = false;
                        testBtn.innerHTML = origText;
                        renderKeysTable();
                    }, 2000);
                }
            });
            // Wire Delete Button
            const deleteBtn = tr.querySelector(`button[data-key-delete="${k.id}"]`);
            deleteBtn.addEventListener("click", async () => {
                if (!confirm(`Delete key "${k.label}"?`))
                    return;
                try {
                    await fetch(`${BACKEND_BASE}/keys/${k.id}`, { method: "DELETE" });
                    renderKeysTable();
                }
                catch (err) {
                    alert("Failed to delete key: " + err.message);
                }
            });
            keysTableBody.appendChild(tr);
        });
    }
    catch (err) {
        keysEmptyState.style.display = "flex";
        keysEmptyState.innerHTML = `<p style="color: #ffb4ab;">Unable to load API keys from backend.</p>`;
    }
}
async function loadSettingsPage() {
    renderKeysTable();
    try {
        const s = await fetchSettings();
        autoApprove = s.auto_approve;
        autoApproveToggle.checked = autoApprove;
        updateModeBadge();
    }
    catch (err) {
        console.error("Failed to fetch settings", err);
    }
}
// Auto-Approve switch handler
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
    }
    catch (err) {
        alert("Failed to update auto-run setting");
        autoApproveToggle.checked = !autoApproveToggle.checked;
    }
});
// Update default model placeholder when provider changes
newKeyProvider.addEventListener("change", () => {
    const provider = newKeyProvider.value;
    const def = DEFAULT_MODELS[provider] || "gemini-2.5-flash";
    newKeyModel.value = def;
});
// Toggle password visibility
toggleKeyVisibilityBtn.addEventListener("click", () => {
    const isPass = newKeyValue.type === "password";
    newKeyValue.type = isPass ? "text" : "password";
});
// Add Key Form Submit
addKeyForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    const provider = newKeyProvider.value;
    const label = newKeyLabel.value.trim();
    const apiKey = newKeyValue.value.trim();
    const model = newKeyModel.value.trim();
    const priority = parseInt(newKeyPriority.value, 10) || 10;
    if (!label || !apiKey || !model) {
        alert("Please fill all fields");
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
        // Clear password field immediately per security rules
        newKeyValue.value = "";
        newKeyLabel.value = "";
        addKeyStatusMessage.textContent = "Key added successfully!";
        setTimeout(() => {
            addKeyStatusMessage.textContent = "Stored locally in SQLite";
        }, 2500);
        renderKeysTable();
    }
    catch (err) {
        alert("Failed to add key: " + err.message);
        addKeyStatusMessage.textContent = "Error saving key";
    }
});
refreshSettingsBtn.addEventListener("click", () => {
    loadSettingsPage();
});
// ============================================================================
// Initialization
// ============================================================================
// Initialize default model suggestion on load
newKeyModel.value = DEFAULT_MODELS[newKeyProvider.value] || "gemini-2.5-flash";
// Initial load & connection
loadSettingsPage();
connectWs();
//# sourceMappingURL=renderer.js.map