/* AgriCare AI Crop Disease Detector (Teachable Machine + TensorFlow.js + Camera + Upload) */

(function () {
  const MODEL_DIR = "/static/models/crop_disease_model/";
  const MODEL_URL = `${MODEL_DIR}model.json`;
  const METADATA_URL = `${MODEL_DIR}metadata.json`;
  const LOW_CONFIDENCE_THRESHOLD = 0.65;
  const VALID_IMAGE_EXT_RE = /\.(jpe?g|png|webp|bmp|gif)$/i;

  let tmModel = null;
  let modelState = "checking"; // "checking" | "ready" | "missing" | "error" | "tf_missing" | "tm_missing"
  let cameraStream = null;
  let facingMode = "environment";
  let hasImage = false;
  let lastPredictions = null;

  function showToast(msg) {
    if (window.AgriApp && typeof window.AgriApp.showToast === "function") {
      window.AgriApp.showToast(msg);
    }
  }

  function updateModelStatusUI() {
    const banner = document.getElementById("modelStatusBanner");
    const icon = document.getElementById("modelBannerIcon");
    const title = document.getElementById("modelBannerTitle");
    const desc = document.getElementById("modelBannerDesc");
    const details = document.getElementById("modelMissingDetails");
    const homeStatus = document.getElementById("homeModelStatus");

    if (!banner || !title || !desc) {
      return;
    }

    banner.classList.remove("ready");
    if (details) {
      details.classList.add("hidden");
    }

    if (modelState === "ready") {
      banner.classList.add("ready");
      if (icon) icon.textContent = "✓";
      title.textContent = window.AgriI18n.t("modelReadyTitle");
      desc.textContent = window.AgriI18n.t("modelReadyDesc");
      if (homeStatus) homeStatus.textContent = window.AgriI18n.t("modelReadyShort");
    } else if (modelState === "missing") {
      if (icon) icon.textContent = "!";
      title.textContent = window.AgriI18n.t("modelMissingTitle");
      desc.textContent = window.AgriI18n.t("modelMissingDesc");
      if (details) details.classList.remove("hidden");
      if (homeStatus) homeStatus.textContent = window.AgriI18n.t("modelMissingShort");
    } else if (modelState === "tf_missing") {
      if (icon) icon.textContent = "!";
      title.textContent = window.AgriI18n.t("tfMissingTitle");
      desc.textContent = window.AgriI18n.t("tfMissingDesc");
      if (homeStatus) homeStatus.textContent = window.AgriI18n.t("modelMissingShort");
    } else if (modelState === "tm_missing") {
      if (icon) icon.textContent = "!";
      title.textContent = window.AgriI18n.t("tmMissingTitle");
      desc.textContent = window.AgriI18n.t("tmMissingDesc");
      if (homeStatus) homeStatus.textContent = window.AgriI18n.t("modelMissingShort");
    } else if (modelState === "error") {
      if (icon) icon.textContent = "!";
      title.textContent = window.AgriI18n.t("modelErrorTitle");
      desc.textContent = window.AgriI18n.t("modelErrorDesc");
      if (details) details.classList.remove("hidden");
      if (homeStatus) homeStatus.textContent = window.AgriI18n.t("modelMissingShort");
    } else {
      if (icon) icon.textContent = "...";
      title.textContent = window.AgriI18n.t("checkingModelTitle");
      desc.textContent = window.AgriI18n.t("checkingModelDesc");
      if (homeStatus) homeStatus.textContent = window.AgriI18n.t("checkingModel");
    }
  }

  async function checkAndLoadModel() {
    modelState = "checking";
    tmModel = null;
    updateModelStatusUI();

    if (typeof window.tf === "undefined") {
      modelState = "tf_missing";
      updateModelStatusUI();
      return;
    }

    if (typeof window.tmImage === "undefined" || typeof window.tmImage.load !== "function") {
      modelState = "tm_missing";
      updateModelStatusUI();
      return;
    }

    try {
      const [modelResp, metadataResp] = await Promise.all([
        fetch(MODEL_URL),
        fetch(METADATA_URL)
      ]);

      if (!modelResp.ok || !metadataResp.ok) {
        modelState = "missing";
        updateModelStatusUI();
        return;
      }

      const modelJson = await modelResp.json();
      const metadataJson = await metadataResp.json();
      if (!modelJson || !modelJson.modelTopology || !metadataJson || !Array.isArray(metadataJson.labels)) {
        modelState = "error";
        updateModelStatusUI();
        return;
      }

      tmModel = await window.tmImage.load(MODEL_URL, METADATA_URL);
      modelState = "ready";
      updateModelStatusUI();
    } catch (err) {
      console.warn("AgriCare AI Teachable Machine load error:", err);
      const msg = String((err && err.message) || err || "");
      modelState = msg.includes("404") ? "missing" : "error";
      updateModelStatusUI();
    }
  }

  function getLocalizedField(field, fallback = "") {
    const lang = window.AgriI18n.getLanguage();
    if (!field) {
      return fallback;
    }
    if (typeof field === "string") {
      return field;
    }
    return field[lang] || field.en || fallback;
  }

  function createThumbnailDataUrl(imgEl, maxWidth = 360) {
    const canvas = document.createElement("canvas");
    const ratio = imgEl.naturalWidth ? Math.min(1, maxWidth / imgEl.naturalWidth) : 1;
    canvas.width = Math.max(1, Math.round((imgEl.naturalWidth || 300) * ratio));
    canvas.height = Math.max(1, Math.round((imgEl.naturalHeight || 300) * ratio));
    const ctx = canvas.getContext("2d");
    ctx.drawImage(imgEl, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL("image/jpeg", 0.82);
  }

  function renderMissingModelNotice() {
    const resultArea = document.getElementById("detectionResultArea");
    if (!resultArea) {
      return;
    }
    resultArea.innerHTML = "";

    const card = document.createElement("div");
    card.className = "alert-card";

    const h4 = document.createElement("h4");
    h4.textContent = window.AgriI18n.t("cannotPredictTitle");

    const p = document.createElement("p");
    p.textContent = window.AgriI18n.t("cannotPredictBody");

    const pathWrap = document.createElement("div");
    pathWrap.className = "model-banner-paths";
    pathWrap.innerHTML = `
      <code dir="ltr">static/models/crop_disease_model/model.json</code>
      <code dir="ltr">static/models/crop_disease_model/metadata.json</code>
      <code dir="ltr">static/models/crop_disease_model/weights.bin</code>
    `;

    card.appendChild(h4);
    card.appendChild(p);
    card.appendChild(pathWrap);
    resultArea.appendChild(card);
  }

  function enrichPrediction(rawPrediction) {
    const className = rawPrediction.className || "Unknown";
    const resolved = window.AgriDiseaseKnowledge
      ? window.AgriDiseaseKnowledge.resolvePrediction(className)
      : {
          rawClassName: className,
          crop: { en: "Crop Leaf", te: "పంట ఆకు", hi: "फसल पत्ती" },
          disease: { en: className, te: className, hi: className },
          label: className,
          advice: null,
          isHealthy: false,
          isBackground: false
        };

    return {
      probability: Number(rawPrediction.probability) || 0,
      rawLabel: resolved.rawClassName,
      crop: resolved.crop,
      disease: resolved.disease,
      label: resolved.label,
      advice: resolved.advice,
      isHealthy: resolved.isHealthy,
      isBackground: resolved.isBackground
    };
  }

  function renderPredictions(predictions) {
    const resultArea = document.getElementById("detectionResultArea");
    if (!resultArea || !Array.isArray(predictions) || !predictions.length) {
      return;
    }

    lastPredictions = predictions;
    resultArea.innerHTML = "";

    const top = predictions[0];
    const isUncertain = top.probability < LOW_CONFIDENCE_THRESHOLD;
    const topLabel = getLocalizedField(top.label, top.rawLabel);
    const cropText = getLocalizedField(top.crop);
    const diseaseText = getLocalizedField(top.disease, top.rawLabel);
    const topPct = (top.probability * 100).toFixed(1);
    const adviceText = getLocalizedField(top.advice, window.AgriI18n.t("noAdviceAvailable"));

    const wrapper = document.createElement("div");
    wrapper.className = "prediction-card";

    const header = document.createElement("div");
    header.className = "prediction-header";

    const title = document.createElement("h4");
    title.className = "prediction-label";
    title.textContent = topLabel;

    const pill = document.createElement("span");
    pill.className = `confidence-pill${isUncertain ? " uncertain" : ""}`;
    pill.textContent = window.AgriI18n.t("predictionConfidence", { pct: topPct });

    header.appendChild(title);
    header.appendChild(pill);

    const cropDiseaseRow = document.createElement("div");
    cropDiseaseRow.className = "crop-disease-meta";

    const cropChip = document.createElement("span");
    cropChip.className = "meta-chip";
    const cropStrong = document.createElement("strong");
    cropStrong.textContent = `${window.AgriI18n.t("detectedCropLabel")}:`;
    cropChip.appendChild(cropStrong);
    cropChip.appendChild(document.createTextNode(` ${cropText}`));

    const diseaseChip = document.createElement("span");
    diseaseChip.className = "meta-chip";
    const diseaseStrong = document.createElement("strong");
    diseaseStrong.textContent = `${window.AgriI18n.t("detectedConditionLabel")}:`;
    diseaseChip.appendChild(diseaseStrong);
    diseaseChip.appendChild(document.createTextNode(` ${diseaseText}`));

    cropDiseaseRow.appendChild(cropChip);
    cropDiseaseRow.appendChild(diseaseChip);

    wrapper.appendChild(header);
    wrapper.appendChild(cropDiseaseRow);

    if (isUncertain) {
      const warnBox = document.createElement("div");
      warnBox.className = "uncertain-warning";
      warnBox.setAttribute("role", "alert");

      const warnTitle = document.createElement("strong");
      warnTitle.textContent = window.AgriI18n.t("uncertainResultTitle");
      const warnBody = document.createElement("p");
      warnBody.textContent = window.AgriI18n.t("uncertainResultDesc");

      warnBox.appendChild(warnTitle);
      warnBox.appendChild(warnBody);
      wrapper.appendChild(warnBox);
    }

    const probHeading = document.createElement("strong");
    probHeading.textContent = window.AgriI18n.t("topPredictions");

    const probList = document.createElement("div");
    probList.className = "prob-list";

    predictions.slice(0, 3).forEach((item) => {
      const pct = (item.probability * 100).toFixed(1);
      const row = document.createElement("div");
      row.className = "prob-row";

      const rowHead = document.createElement("div");
      rowHead.className = "prob-row-head";
      const nameSpan = document.createElement("span");
      nameSpan.textContent = getLocalizedField(item.label, item.rawLabel);
      const pctSpan = document.createElement("strong");
      pctSpan.textContent = `${pct}%`;
      rowHead.appendChild(nameSpan);
      rowHead.appendChild(pctSpan);

      const track = document.createElement("div");
      track.className = "prob-bar-track";
      const fill = document.createElement("div");
      fill.className = "prob-bar-fill";
      fill.style.width = `${Math.min(100, Math.max(2, Number(pct)))}%`;
      track.appendChild(fill);

      row.appendChild(rowHead);
      row.appendChild(track);
      probList.appendChild(row);
    });

    const adviceBox = document.createElement("div");
    adviceBox.className = "advice-box";
    const adviceHead = document.createElement("h5");
    adviceHead.textContent = window.AgriI18n.t("recommendedCare");
    const adviceP = document.createElement("p");
    adviceP.textContent = adviceText;
    adviceBox.appendChild(adviceHead);
    adviceBox.appendChild(adviceP);

    const actions = document.createElement("div");
    actions.className = "hero-actions";

    const listenBtn = document.createElement("button");
    listenBtn.type = "button";
    listenBtn.className = "btn btn-primary btn-sm";
    listenBtn.textContent = window.AgriI18n.t("listenResult");
    listenBtn.addEventListener("click", () => {
      const parts = [
        `${window.AgriI18n.t("detectedCropLabel")}: ${cropText}`,
        `${window.AgriI18n.t("detectedConditionLabel")}: ${diseaseText}`,
        window.AgriI18n.t("predictionConfidence", { pct: topPct })
      ];
      if (isUncertain) {
        parts.push(window.AgriI18n.t("uncertainResultDesc"));
      }
      parts.push(adviceText);
      window.AgriSpeech.speak(parts.join(". "));
    });

    actions.appendChild(listenBtn);

    wrapper.appendChild(probHeading);
    wrapper.appendChild(probList);
    wrapper.appendChild(adviceBox);
    wrapper.appendChild(actions);
    resultArea.appendChild(wrapper);
  }

  async function analyzeCurrentLeaf() {
    const imgEl = document.getElementById("leafPreviewImg");
    const analyzeBtn = document.getElementById("analyzeBtn");
    if (!imgEl || !hasImage) {
      return;
    }

    if (!imgEl.complete || imgEl.naturalWidth <= 0 || imgEl.naturalHeight <= 0) {
      showToast(window.AgriI18n.t("imageLoadFailed"));
      clearSelectedImage();
      return;
    }

    if (modelState !== "ready" || !tmModel) {
      renderMissingModelNotice();
      return;
    }

    analyzeBtn.disabled = true;
    const labelSpan = analyzeBtn.querySelector("span");
    if (labelSpan) {
      labelSpan.textContent = window.AgriI18n.t("analyzingLeaf");
    }

    try {
      const rawPredictions = await tmModel.predict(imgEl);
      if (!Array.isArray(rawPredictions) || !rawPredictions.length) {
        throw new Error("Model returned empty prediction array.");
      }

      const ranked = rawPredictions
        .map(enrichPrediction)
        .sort((a, b) => b.probability - a.probability);

      renderPredictions(ranked);

      const top = ranked[0];
      const isUncertain = top.probability < LOW_CONFIDENCE_THRESHOLD;
      const thumbnail = createThumbnailDataUrl(imgEl);
      await window.AgriStorage.saveScan({
        rawLabel: top.rawLabel,
        crop: top.crop,
        disease: top.disease,
        label: top.label,
        advice: top.advice,
        confidence: Number((top.probability * 100).toFixed(1)),
        uncertain: isUncertain,
        topThree: ranked.slice(0, 3).map((item) => ({
          rawLabel: item.rawLabel,
          probability: Number((item.probability * 100).toFixed(1))
        })),
        imageDataUrl: thumbnail,
        timestamp: Date.now()
      });

      if (window.AgriHistory && window.AgriHistory.refresh) {
        await window.AgriHistory.refresh();
      }
      showToast(window.AgriI18n.t("savedToHistory"));
    } catch (err) {
      console.error("Inference error:", err);
      modelState = "error";
      updateModelStatusUI();
      renderMissingModelNotice();
    } finally {
      analyzeBtn.disabled = !hasImage;
      if (labelSpan) {
        labelSpan.textContent = window.AgriI18n.t("analyzeLeafBtn");
      }
    }
  }

  function showSelectedImage(dataUrl) {
    const imgEl = document.getElementById("leafPreviewImg");
    const placeholder = document.getElementById("previewPlaceholder");
    const clearBtn = document.getElementById("clearImageBtn");
    const analyzeBtn = document.getElementById("analyzeBtn");
    const metaEl = document.getElementById("imageMetaText");

    if (!imgEl) {
      return;
    }

    imgEl.onload = () => {
      if (!imgEl.naturalWidth || !imgEl.naturalHeight) {
        showToast(window.AgriI18n.t("imageLoadFailed"));
        clearSelectedImage();
        return;
      }
      hasImage = true;
      lastPredictions = null;
      imgEl.classList.remove("hidden");
      if (placeholder) placeholder.classList.add("hidden");
      if (clearBtn) clearBtn.classList.remove("hidden");
      if (analyzeBtn) analyzeBtn.disabled = false;
      if (metaEl) {
        metaEl.textContent = window.AgriI18n.t("imageLoadedMeta", {
          width: imgEl.naturalWidth,
          height: imgEl.naturalHeight
        });
      }
    };

    imgEl.onerror = () => {
      showToast(window.AgriI18n.t("imageLoadFailed"));
      clearSelectedImage();
    };

    imgEl.src = dataUrl;
  }

  function clearSelectedImage() {
    const imgEl = document.getElementById("leafPreviewImg");
    const placeholder = document.getElementById("previewPlaceholder");
    const clearBtn = document.getElementById("clearImageBtn");
    const analyzeBtn = document.getElementById("analyzeBtn");
    const metaEl = document.getElementById("imageMetaText");
    const fileInput = document.getElementById("leafFileInput");
    const camInput = document.getElementById("leafCameraInput");
    const resultArea = document.getElementById("detectionResultArea");

    hasImage = false;
    lastPredictions = null;
    if (imgEl) {
      imgEl.onload = null;
      imgEl.onerror = null;
      imgEl.removeAttribute("src");
      imgEl.classList.add("hidden");
    }
    if (placeholder) placeholder.classList.remove("hidden");
    if (clearBtn) clearBtn.classList.add("hidden");
    if (analyzeBtn) analyzeBtn.disabled = true;
    if (metaEl) metaEl.textContent = "";
    if (fileInput) fileInput.value = "";
    if (camInput) camInput.value = "";
    if (resultArea) {
      resultArea.innerHTML = `<div class="empty-state-box"><p>${window.AgriI18n.t("resultWaitingPrompt")}</p></div>`;
    }
  }

  function handleFileSelected(file) {
    if (!file) {
      return;
    }
    const isImageMime = file.type && file.type.startsWith("image/");
    const isImageExt = VALID_IMAGE_EXT_RE.test(file.name || "");
    if (!isImageMime && !isImageExt) {
      showToast(window.AgriI18n.t("invalidImageFile"));
      return;
    }

    const reader = new FileReader();
    reader.onload = (e) => {
      if (e.target && e.target.result) {
        showSelectedImage(String(e.target.result));
      } else {
        showToast(window.AgriI18n.t("imageLoadFailed"));
      }
    };
    reader.onerror = () => {
      showToast(window.AgriI18n.t("imageLoadFailed"));
    };
    reader.readAsDataURL(file);
  }

  function stopCamera() {
    const container = document.getElementById("liveCameraContainer");
    const video = document.getElementById("cameraVideo");
    if (cameraStream) {
      cameraStream.getTracks().forEach((track) => track.stop());
      cameraStream = null;
    }
    if (video) {
      video.srcObject = null;
    }
    if (container) {
      container.classList.add("hidden");
    }
  }

  function getCameraErrorKey(err) {
    const name = (err && err.name) || "";
    if (name === "NotAllowedError" || name === "PermissionDeniedError") {
      return "cameraPermissionDenied";
    }
    if (name === "NotFoundError" || name === "DevicesNotFoundError") {
      return "cameraNotFound";
    }
    if (name === "NotReadableError" || name === "TrackStartError") {
      return "cameraInUse";
    }
    return "cameraUnavailable";
  }

  async function startCamera() {
    const container = document.getElementById("liveCameraContainer");
    const video = document.getElementById("cameraVideo");
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      showToast(window.AgriI18n.t("cameraUnavailable"));
      return;
    }

    stopCamera();

    try {
      cameraStream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: facingMode } },
        audio: false
      });
      if (video) {
        video.srcObject = cameraStream;
      }
      if (container) {
        container.classList.remove("hidden");
      }
    } catch (err) {
      console.warn("Camera access error:", err);
      showToast(window.AgriI18n.t(getCameraErrorKey(err)));
    }
  }

  function captureCameraFrame() {
    const video = document.getElementById("cameraVideo");
    if (!video || !video.videoWidth || !video.videoHeight) {
      showToast(window.AgriI18n.t("imageLoadFailed"));
      return;
    }
    const canvas = document.createElement("canvas");
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext("2d");
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    showSelectedImage(canvas.toDataURL("image/jpeg", 0.92));
    stopCamera();
  }

  function init() {
    const fileInput = document.getElementById("leafFileInput");
    const camInput = document.getElementById("leafCameraInput");
    const toggleCameraBtn = document.getElementById("toggleLiveCameraBtn");
    const captureBtn = document.getElementById("captureFrameBtn");
    const switchBtn = document.getElementById("switchCameraBtn");
    const stopBtn = document.getElementById("stopCameraBtn");
    const clearBtn = document.getElementById("clearImageBtn");
    const analyzeBtn = document.getElementById("analyzeBtn");
    const recheckBtn = document.getElementById("recheckModelBtn");

    if (fileInput) {
      fileInput.addEventListener("change", (e) => handleFileSelected(e.target.files[0]));
    }
    if (camInput) {
      camInput.addEventListener("change", (e) => handleFileSelected(e.target.files[0]));
    }
    if (toggleCameraBtn) {
      toggleCameraBtn.addEventListener("click", () => {
        if (cameraStream) {
          stopCamera();
        } else {
          startCamera();
        }
      });
    }
    if (captureBtn) {
      captureBtn.addEventListener("click", captureCameraFrame);
    }
    if (switchBtn) {
      switchBtn.addEventListener("click", () => {
        facingMode = facingMode === "environment" ? "user" : "environment";
        startCamera();
      });
    }
    if (stopBtn) {
      stopBtn.addEventListener("click", stopCamera);
    }
    if (clearBtn) {
      clearBtn.addEventListener("click", clearSelectedImage);
    }
    if (analyzeBtn) {
      analyzeBtn.addEventListener("click", analyzeCurrentLeaf);
    }
    if (recheckBtn) {
      recheckBtn.addEventListener("click", checkAndLoadModel);
    }

    document.addEventListener("agricare:languagechange", () => {
      updateModelStatusUI();
      if (lastPredictions) {
        renderPredictions(lastPredictions);
      } else if (!hasImage) {
        const resultArea = document.getElementById("detectionResultArea");
        if (resultArea) {
          resultArea.innerHTML = `<div class="empty-state-box"><p>${window.AgriI18n.t("resultWaitingPrompt")}</p></div>`;
        }
      } else if (modelState !== "ready") {
        renderMissingModelNotice();
      }
    });

    checkAndLoadModel();
  }

  window.AgriDetector = {
    init,
    checkAndLoadModel,
    stopCamera
  };
})();
