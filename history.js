/* AgriCare AI Scan History Controller (IndexedDB) */

(function () {
  let cachedScans = [];
  let searchQuery = "";

  function resolveLocalizedText(value, fallback = "") {
    const lang = window.AgriI18n.getLanguage();
    if (!value) {
      return fallback;
    }
    if (typeof value === "string") {
      return value;
    }
    return value[lang] || value.en || fallback;
  }

  function formatTimestamp(ts) {
    const lang = window.AgriI18n.getLanguage();
    const locale = lang === "te" ? "te-IN" : lang === "hi" ? "hi-IN" : "en-IN";
    try {
      return new Intl.DateTimeFormat(locale, {
        dateStyle: "medium",
        timeStyle: "short"
      }).format(new Date(ts));
    } catch (e) {
      return new Date(ts).toLocaleString();
    }
  }

  function updateHomeCount(count) {
    const countEl = document.getElementById("homeScanCount");
    if (countEl) {
      countEl.textContent = String(count);
    }
  }

  function openDetailModal(scan) {
    const modal = document.getElementById("scanDetailModal");
    const titleEl = document.getElementById("modalScanTitle");
    const bodyEl = document.getElementById("modalScanBody");
    if (!modal || !titleEl || !bodyEl) {
      return;
    }

    const labelText = resolveLocalizedText(scan.label, scan.rawLabel || "Scan");
    const adviceText = resolveLocalizedText(scan.advice, window.AgriI18n.t("noAdviceAvailable"));
    const confidencePct = Number(scan.confidence || 0).toFixed(1);

    titleEl.textContent = labelText;
    bodyEl.innerHTML = "";

    if (scan.imageDataUrl) {
      const img = document.createElement("img");
      img.src = scan.imageDataUrl;
      img.alt = labelText;
      img.className = "modal-img";
      bodyEl.appendChild(img);
    }

    const metaList = document.createElement("div");
    metaList.className = "prediction-card";

    if (scan.crop || scan.disease) {
      const chips = document.createElement("div");
      chips.className = "crop-disease-meta";
      if (scan.crop) {
        const cropChip = document.createElement("span");
        cropChip.className = "meta-chip";
        cropChip.innerHTML = `<strong>${window.AgriI18n.t("detectedCropLabel")}:</strong> ${resolveLocalizedText(scan.crop)}`;
        chips.appendChild(cropChip);
      }
      if (scan.disease) {
        const disChip = document.createElement("span");
        disChip.className = "meta-chip";
        disChip.innerHTML = `<strong>${window.AgriI18n.t("detectedConditionLabel")}:</strong> ${resolveLocalizedText(scan.disease)}`;
        chips.appendChild(disChip);
      }
      metaList.appendChild(chips);
    }

    const confRow = document.createElement("p");
    confRow.innerHTML = `<strong>${window.AgriI18n.t("modalConfidence")}:</strong> ${confidencePct}%`;

    const dateRow = document.createElement("p");
    dateRow.innerHTML = `<strong>${window.AgriI18n.t("modalCapturedAt")}:</strong> ${formatTimestamp(scan.timestamp)}`;

    metaList.appendChild(confRow);
    metaList.appendChild(dateRow);

    if (scan.uncertain) {
      const warnBox = document.createElement("div");
      warnBox.className = "uncertain-warning";
      const warnTitle = document.createElement("strong");
      warnTitle.textContent = window.AgriI18n.t("uncertainResultTitle");
      const warnBody = document.createElement("p");
      warnBody.textContent = window.AgriI18n.t("uncertainResultDesc");
      warnBox.appendChild(warnTitle);
      warnBox.appendChild(warnBody);
      metaList.appendChild(warnBox);
    }

    const adviceBox = document.createElement("div");
    adviceBox.className = "advice-box";
    const adviceHead = document.createElement("h5");
    adviceHead.textContent = window.AgriI18n.t("modalAdvice");
    const adviceP = document.createElement("p");
    adviceP.textContent = adviceText;
    adviceBox.appendChild(adviceHead);
    adviceBox.appendChild(adviceP);

    const listenBtn = document.createElement("button");
    listenBtn.type = "button";
    listenBtn.className = "btn btn-primary btn-sm";
    listenBtn.textContent = window.AgriI18n.t("listenResult");
    listenBtn.addEventListener("click", () => {
      const msg = `${labelText}. ${window.AgriI18n.t("predictionConfidence", { pct: confidencePct })}. ${adviceText}`;
      window.AgriSpeech.speak(msg);
    });

    metaList.appendChild(adviceBox);
    metaList.appendChild(listenBtn);
    bodyEl.appendChild(metaList);

    modal.classList.remove("hidden");
  }

  function closeDetailModal() {
    const modal = document.getElementById("scanDetailModal");
    if (modal) {
      modal.classList.add("hidden");
    }
  }

  async function refresh() {
    try {
      cachedScans = await window.AgriStorage.getAllScans();
    } catch (e) {
      cachedScans = [];
    }
    updateHomeCount(cachedScans.length);
    render();
  }

  function render() {
    const grid = document.getElementById("historyListGrid");
    const clearBtn = document.getElementById("clearHistoryBtn");
    if (!grid) {
      return;
    }

    if (clearBtn) {
      clearBtn.disabled = cachedScans.length === 0;
    }

    const q = searchQuery.toLowerCase();
    const filtered = cachedScans.filter((scan) => {
      if (!q) {
        return true;
      }
      const labelAll = [
        scan.rawLabel,
        scan.label && scan.label.en,
        scan.label && scan.label.te,
        scan.label && scan.label.hi
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();
      return labelAll.includes(q);
    });

    grid.innerHTML = "";

    if (!cachedScans.length) {
      const empty = document.createElement("div");
      empty.className = "empty-state-box";
      const h = document.createElement("h4");
      h.textContent = window.AgriI18n.t("historyEmptyTitle");
      const p = document.createElement("p");
      p.textContent = window.AgriI18n.t("historyEmptyDesc");
      empty.appendChild(h);
      empty.appendChild(p);
      grid.appendChild(empty);
      return;
    }

    if (!filtered.length) {
      const empty = document.createElement("div");
      empty.className = "empty-state-box";
      empty.textContent = window.AgriI18n.t("historyNoMatches");
      grid.appendChild(empty);
      return;
    }

    filtered.forEach((scan) => {
      const card = document.createElement("article");
      card.className = "history-card";

      const labelText = resolveLocalizedText(scan.label, scan.rawLabel || "Crop Scan");
      const adviceText = resolveLocalizedText(scan.advice, window.AgriI18n.t("noAdviceAvailable"));
      const confidencePct = Number(scan.confidence || 0).toFixed(1);

      if (scan.imageDataUrl) {
        const img = document.createElement("img");
        img.src = scan.imageDataUrl;
        img.alt = labelText;
        img.className = "history-thumb";
        card.appendChild(img);
      }

      const body = document.createElement("div");
      body.className = "history-body";

      const title = document.createElement("h4");
      title.style.margin = "0";
      title.textContent = labelText;

      const meta = document.createElement("div");
      meta.className = "history-meta";
      meta.textContent = `${window.AgriI18n.t("predictionConfidence", { pct: confidencePct })} • ${formatTimestamp(scan.timestamp)}`;

      const actions = document.createElement("div");
      actions.className = "history-actions";

      const detailBtn = document.createElement("button");
      detailBtn.type = "button";
      detailBtn.className = "btn btn-secondary btn-sm";
      detailBtn.textContent = window.AgriI18n.t("viewDetails");
      detailBtn.addEventListener("click", () => openDetailModal(scan));

      const listenBtn = document.createElement("button");
      listenBtn.type = "button";
      listenBtn.className = "btn btn-outline btn-sm";
      listenBtn.textContent = window.AgriI18n.t("listenGuide");
      listenBtn.addEventListener("click", () => {
        window.AgriSpeech.speak(
          `${labelText}. ${window.AgriI18n.t("predictionConfidence", { pct: confidencePct })}. ${adviceText}`
        );
      });

      const delBtn = document.createElement("button");
      delBtn.type = "button";
      delBtn.className = "btn btn-danger-outline btn-sm";
      delBtn.textContent = window.AgriI18n.t("deleteScan");
      delBtn.addEventListener("click", async () => {
        await window.AgriStorage.deleteScan(scan.id);
        await refresh();
        if (window.AgriApp && window.AgriApp.showToast) {
          window.AgriApp.showToast(window.AgriI18n.t("scanDeleted"));
        }
      });

      actions.appendChild(detailBtn);
      actions.appendChild(listenBtn);
      actions.appendChild(delBtn);

      body.appendChild(title);
      body.appendChild(meta);
      body.appendChild(actions);
      card.appendChild(body);
      grid.appendChild(card);
    });
  }

  function init() {
    const searchInput = document.getElementById("historySearchInput");
    if (searchInput) {
      searchInput.addEventListener("input", (event) => {
        searchQuery = event.target.value.trim();
        render();
      });
    }

    const clearBtn = document.getElementById("clearHistoryBtn");
    if (clearBtn) {
      clearBtn.addEventListener("click", async () => {
        if (!cachedScans.length) {
          return;
        }
        if (window.confirm(window.AgriI18n.t("confirmClearHistory"))) {
          await window.AgriStorage.clearAllScans();
          await refresh();
          if (window.AgriApp && window.AgriApp.showToast) {
            window.AgriApp.showToast(window.AgriI18n.t("historyCleared"));
          }
        }
      });
    }

    const closeModalBtn = document.getElementById("closeModalBtn");
    const modalBackdrop = document.getElementById("scanDetailModal");
    if (closeModalBtn) {
      closeModalBtn.addEventListener("click", closeDetailModal);
    }
    if (modalBackdrop) {
      modalBackdrop.addEventListener("click", (event) => {
        if (event.target === modalBackdrop) {
          closeDetailModal();
        }
      });
    }

    document.addEventListener("agricare:languagechange", render);
    refresh();
  }

  window.AgriHistory = {
    init,
    refresh
  };
})();
