const DEFAULT_API_URL = "http://127.0.0.1:8000";
let currentApiBase = DEFAULT_API_URL;

function updateApiBadge(baseUrl) {
  const badge = document.getElementById("apiBadge");
  if (!badge) return;
  const isLocal = baseUrl.includes("127.0.0.1") || baseUrl.includes("localhost");
  badge.textContent = isLocal ? "Local API" : "Cloud API";
}

function showSection(sectionId) {
  ["idleBox", "loadingBox", "errorBox", "resultBox"].forEach((id) => {
    const el = document.getElementById(id);
    if (el) el.classList.toggle("hidden", id !== sectionId);
  });
}

function showError(msg) {
  const errEl = document.getElementById("errorBox");
  if (errEl) errEl.textContent = msg;
  showSection("errorBox");
}

function escapeHtml(str) {
  return String(str || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function renderScanResult(data) {
  const resEl = document.getElementById("resultBox");
  if (!resEl) return;

  const risk = data.risk_level || "low";
  resEl.className = `result-card risk-${risk}`;

  const score =
    typeof data.trust_score === "number" ? `${Math.round(data.trust_score)}%` : "N/A";
  const verdict = escapeHtml(data.verdict || "Scan Complete");
  const domain = escapeHtml(data.parts?.domain || data.normalized_url || "");
  const summary = escapeHtml(data.summary || "");

  let badgesHtml = "";
  if (data.is_verified_brand) {
    badgesHtml += `<span class="tag-badge">Verified Brand</span>`;
  }
  if (typeof data.domain_age_days === "number" && data.domain_age_days >= 0) {
    const yrs = Math.floor(data.domain_age_days / 365);
    const ageLabel = yrs >= 1 ? `${yrs}+ yrs old` : `${data.domain_age_days}d old`;
    badgesHtml += `<span class="tag-badge">${escapeHtml(ageLabel)}</span>`;
  }

  const signals = Array.isArray(data.signals) ? data.signals.slice(0, 4) : [];
  const signalsHtml = signals.length
    ? `<div class="signals-list">${signals
        .map((sig) => {
          const dotClass =
            sig.status === "pass"
              ? "dot-pass"
              : sig.status === "warn"
                ? "dot-warn"
                : "dot-fail";
          return `<div class="signal-item"><span class="dot ${dotClass}"></span><span>${escapeHtml(sig.label)}</span></div>`;
        })
        .join("")}</div>`
    : "";

  resEl.innerHTML = `
    <div class="result-header">
      <span class="verdict-text">${verdict}</span>
      <span class="score-pill">${score}</span>
    </div>
    <div class="meta-row">
      <span>Domain: <span class="domain-chip">${domain}</span></span>
      ${badgesHtml}
    </div>
    <div class="summary-text">${summary}</div>
    ${signalsHtml}
  `;

  showSection("resultBox");
}

async function runScan(rawUrl) {
  const target = (rawUrl || "").trim();
  if (!target) {
    showError("Paste a valid URL above and click Scan.");
    return;
  }

  const scanBtn = document.getElementById("scanBtn");
  const loadingText = document.getElementById("loadingText");
  if (scanBtn) scanBtn.disabled = true;
  if (loadingText) loadingText.textContent = "Inspecting URL & live threat feeds...";
  showSection("loadingBox");

  const baseUrl = (currentApiBase || DEFAULT_API_URL).replace(/\/+$/, "");

  try {
    const resp = await fetch(`${baseUrl}/api/scan`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ url: target }),
    });

    if (!resp.ok) {
      let detail = resp.statusText;
      try {
        const errJson = await resp.json();
        if (errJson.detail) detail = errJson.detail;
      } catch (_) {}
      showError(`Scan failed (${resp.status}): ${detail}`);
      return;
    }

    const data = await resp.json();
    renderScanResult(data);
  } catch (_) {
    showError(`Cannot reach ${baseUrl}. Make sure FastAPI is running on port 8000.`);
  } finally {
    if (scanBtn) scanBtn.disabled = false;
  }
}

document.addEventListener("DOMContentLoaded", () => {
  const urlInput = document.getElementById("urlInput");
  const scanBtn = document.getElementById("scanBtn");
  const toggleApiBtn = document.getElementById("toggleApiBtn");
  const apiDrawer = document.getElementById("apiDrawer");
  const apiUrlInput = document.getElementById("apiUrlInput");
  const saveApiBtn = document.getElementById("saveApiBtn");

  scanBtn.addEventListener("click", () => runScan(urlInput.value));
  urlInput.addEventListener("keydown", (e) => {
    if (e.key === "Enter") {
      e.preventDefault();
      runScan(urlInput.value);
    }
  });

  toggleApiBtn.addEventListener("click", () => {
    apiDrawer.classList.toggle("hidden");
    if (!apiDrawer.classList.contains("hidden")) {
      apiUrlInput.focus();
    }
  });

  saveApiBtn.addEventListener("click", () => {
    const cleaned = (apiUrlInput.value || DEFAULT_API_URL).trim().replace(/\/+$/, "");
    currentApiBase = cleaned || DEFAULT_API_URL;
    chrome.storage.local.set({ urlensApiUrl: currentApiBase }, () => {
      updateApiBadge(currentApiBase);
      apiDrawer.classList.add("hidden");
      if (urlInput.value.trim()) {
        runScan(urlInput.value);
      }
    });
  });

  chrome.storage.local.get(["urlensApiUrl", "pendingContextScan"], (stored) => {
    currentApiBase = stored.urlensApiUrl || DEFAULT_API_URL;
    apiUrlInput.value = currentApiBase;
    updateApiBadge(currentApiBase);

    if (stored.pendingContextScan) {
      const target = stored.pendingContextScan;
      chrome.storage.local.remove("pendingContextScan");
      chrome.action?.setBadgeText?.({ text: "" });
      urlInput.value = target;
      runScan(target);
      return;
    }

    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      const activeUrl = tabs?.[0]?.url || "";
      if (activeUrl.startsWith("http://") || activeUrl.startsWith("https://")) {
        urlInput.value = activeUrl;
        runScan(activeUrl);
      } else {
        showSection("idleBox");
      }
    });
  });
});