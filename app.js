/* AgriCare AI Application Bootstrap, Navigation, Connectivity & PWA Registration */

(function () {
  const VIEW_META = {
    home: { titleKey: "homePageTitle", subtitleKey: "homePageSubtitle" },
    detect: { titleKey: "detectPageTitle", subtitleKey: "detectPageSubtitle" },
    guide: { titleKey: "guidePageTitle", subtitleKey: "guidePageSubtitle" },
    history: { titleKey: "historyPageTitle", subtitleKey: "historyPageSubtitle" }
  };

  let activeView = "home";
  let deferredInstallPrompt = null;
  let swReadyFlag = false;

  function showToast(message) {
    const container = document.getElementById("toastContainer");
    if (!container || !message) {
      return;
    }
    const item = document.createElement("div");
    item.className = "toast-item";
    item.textContent = message;
    container.appendChild(item);
    window.setTimeout(() => {
      item.remove();
    }, 3400);
  }

  function updateHeaderTitles(viewName) {
    const meta = VIEW_META[viewName] || VIEW_META.home;
    const titleEl = document.getElementById("pageTitle");
    const subtitleEl = document.getElementById("pageSubtitle");
    if (titleEl) titleEl.textContent = window.AgriI18n.t(meta.titleKey);
    if (subtitleEl) subtitleEl.textContent = window.AgriI18n.t(meta.subtitleKey);
  }

  function switchView(viewName) {
    if (!VIEW_META[viewName]) {
      return;
    }
    activeView = viewName;

    if (viewName !== "detect" && window.AgriDetector) {
      window.AgriDetector.stopCamera();
    }

    document.querySelectorAll(".view-section").forEach((section) => {
      section.classList.toggle("active", section.id === `view-${viewName}`);
    });

    document.querySelectorAll(".nav-item, .bottom-nav-item").forEach((btn) => {
      const isCurrent = btn.getAttribute("data-view") === viewName;
      btn.classList.toggle("active", isCurrent);
      if (btn.hasAttribute("aria-selected")) {
        btn.setAttribute("aria-selected", String(isCurrent));
      }
    });

    updateHeaderTitles(viewName);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function updateOnlineStatus(isOnline) {
    const badge = document.getElementById("connectionBadge");
    const textEl = document.getElementById("connectionText");
    const sidebarDot = document.getElementById("sidebarOfflineDot");
    if (!badge || !textEl) {
      return;
    }

    badge.classList.toggle("offline", !isOnline);
    textEl.textContent = isOnline
      ? window.AgriI18n.t("statusOnline")
      : window.AgriI18n.t("statusOffline");

    if (sidebarDot) {
      sidebarDot.style.background = isOnline ? "#4ade80" : "#fbbf24";
    }
  }

  async function verifyConnectivity() {
    if (!navigator.onLine) {
      updateOnlineStatus(false);
      return;
    }
    updateOnlineStatus(true);
    try {
      const controller = new AbortController();
      const timer = window.setTimeout(() => controller.abort(), 2500);
      const resp = await fetch("/api/health", { cache: "no-store", signal: controller.signal });
      window.clearTimeout(timer);
      updateOnlineStatus(resp.ok);
    } catch (e) {
      updateOnlineStatus(false);
    }
  }

  async function registerServiceWorker() {
    const swStatusEl = document.getElementById("swStatusText");
    if (!("serviceWorker" in navigator)) {
      if (swStatusEl) swStatusEl.textContent = window.AgriI18n.t("swUnsupported");
      return;
    }

    try {
      const registration = await navigator.serviceWorker.register("/sw.js", { scope: "/" });
      if (registration.active || registration.installing || registration.waiting) {
        swReadyFlag = true;
        if (swStatusEl) swStatusEl.textContent = window.AgriI18n.t("swReady");
      }
    } catch (err) {
      console.warn("ServiceWorker registration error:", err);
      swReadyFlag = false;
      if (swStatusEl) swStatusEl.textContent = window.AgriI18n.t("swUnsupported");
    }
  }

  function setupInstallPrompt() {
    const installBtn = document.getElementById("installAppBtn");
    if (!installBtn) {
      return;
    }

    window.addEventListener("beforeinstallprompt", (event) => {
      event.preventDefault();
      deferredInstallPrompt = event;
      installBtn.classList.remove("hidden");
    });

    installBtn.addEventListener("click", async () => {
      if (!deferredInstallPrompt) {
        return;
      }
      deferredInstallPrompt.prompt();
      await deferredInstallPrompt.userChoice;
      deferredInstallPrompt = null;
      installBtn.classList.add("hidden");
    });
  }

  function updateLanguageSummary() {
    const langLabel = document.getElementById("homeLanguageLabel");
    if (langLabel) {
      langLabel.textContent = window.AgriI18n.getLanguageDisplayName();
    }
  }

  function bootstrap() {
    window.AgriI18n.applyTranslations();

    const langSelect = document.getElementById("languageSelect");
    if (langSelect) {
      langSelect.value = window.AgriI18n.getLanguage();
      langSelect.addEventListener("change", (event) => {
        window.AgriSpeech.stop();
        window.AgriI18n.setLanguage(event.target.value);
        updateHeaderTitles(activeView);
        updateOnlineStatus(navigator.onLine);
        updateLanguageSummary();
        showToast(window.AgriI18n.t("languageChanged"));
      });
    }

    document.querySelectorAll("[data-view]").forEach((btn) => {
      btn.addEventListener("click", () => switchView(btn.getAttribute("data-view")));
    });

    document.querySelectorAll("[data-navigate]").forEach((btn) => {
      btn.addEventListener("click", () => switchView(btn.getAttribute("data-navigate")));
    });

    const stopVoiceBtn = document.getElementById("speechStopGlobalBtn");
    if (stopVoiceBtn) {
      stopVoiceBtn.addEventListener("click", () => window.AgriSpeech.stop());
    }

    const homeVoiceIntroBtn = document.getElementById("homeVoiceIntroBtn");
    if (homeVoiceIntroBtn) {
      homeVoiceIntroBtn.addEventListener("click", () => {
        window.AgriSpeech.speak(window.AgriI18n.t("homeOverviewSpeech"));
      });
    }

    const featureVoiceTestBtn = document.getElementById("featureVoiceTestBtn");
    if (featureVoiceTestBtn) {
      featureVoiceTestBtn.addEventListener("click", () => {
        window.AgriSpeech.speak(window.AgriI18n.t("voiceSampleText"));
      });
    }

    window.addEventListener("online", verifyConnectivity);
    window.addEventListener("offline", () => updateOnlineStatus(false));

    document.addEventListener("agricare:languagechange", () => {
      updateHeaderTitles(activeView);
      updateLanguageSummary();
      const swStatusEl = document.getElementById("swStatusText");
      if (swStatusEl) {
        swStatusEl.textContent = swReadyFlag
          ? window.AgriI18n.t("swReady")
          : window.AgriI18n.t("swUnsupported");
      }
    });

    updateHeaderTitles(activeView);
    updateLanguageSummary();
    verifyConnectivity();
    registerServiceWorker();
    setupInstallPrompt();

    window.AgriGuide.init();
    window.AgriHistory.init();
    window.AgriDetector.init();
  }

  window.AgriApp = {
    switchView,
    showToast
  };

  document.addEventListener("DOMContentLoaded", bootstrap);
})();
