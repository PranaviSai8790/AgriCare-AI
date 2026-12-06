/* AgriCare AI Browser Speech Synthesis Manager */

(function () {
  const LANG_LOCALE_MAP = {
    en: ["en-IN", "en-US", "en-GB", "en"],
    te: ["te-IN", "te"],
    hi: ["hi-IN", "hi"]
  };

  let cachedVoices = [];
  let activeStopButton = null;

  function loadVoices() {
    if (!("speechSynthesis" in window)) {
      return [];
    }
    cachedVoices = window.speechSynthesis.getVoices() || [];
    return cachedVoices;
  }

  if ("speechSynthesis" in window) {
    loadVoices();
    if (typeof window.speechSynthesis.addEventListener === "function") {
      window.speechSynthesis.addEventListener("voiceschanged", loadVoices);
    } else {
      window.speechSynthesis.onvoiceschanged = loadVoices;
    }
  }

  function findBestVoice(langCode) {
    const voices = cachedVoices.length ? cachedVoices : loadVoices();
    const candidates = LANG_LOCALE_MAP[langCode] || ["en-IN", "en"];

    for (const candidate of candidates) {
      const exact = voices.find(
        (v) => v.lang && v.lang.toLowerCase() === candidate.toLowerCase()
      );
      if (exact) {
        return exact;
      }
    }

    for (const candidate of candidates) {
      const prefix = candidate.split("-")[0].toLowerCase();
      const partial = voices.find(
        (v) => v.lang && v.lang.toLowerCase().startsWith(prefix)
      );
      if (partial) {
        return partial;
      }
    }

    return null;
  }

  function setSpeakingUi(isSpeaking) {
    if (!activeStopButton) {
      activeStopButton = document.getElementById("speechStopGlobalBtn");
    }
    if (activeStopButton) {
      activeStopButton.classList.toggle("hidden", !isSpeaking);
    }
  }

  function stop() {
    if ("speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
    setSpeakingUi(false);
  }

  function speak(text, langCode = window.AgriI18n.getLanguage()) {
    if (!("speechSynthesis" in window) || typeof SpeechSynthesisUtterance === "undefined") {
      if (window.AgriApp && window.AgriApp.showToast) {
        window.AgriApp.showToast(window.AgriI18n.t("speechUnsupported"));
      }
      return false;
    }

    const cleanText = String(text || "").trim();
    if (!cleanText) {
      return false;
    }

    stop();

    const utterance = new SpeechSynthesisUtterance(cleanText);
    const preferredLocale = (LANG_LOCALE_MAP[langCode] && LANG_LOCALE_MAP[langCode][0]) || "en-IN";
    utterance.lang = preferredLocale;
    utterance.rate = 0.96;
    utterance.pitch = 1.0;

    const matchedVoice = findBestVoice(langCode);
    if (matchedVoice) {
      utterance.voice = matchedVoice;
    } else if (langCode !== "en" && window.AgriApp && window.AgriApp.showToast) {
      window.AgriApp.showToast(window.AgriI18n.t("speechNoVoiceWarning"));
    }

    utterance.onstart = () => setSpeakingUi(true);
    utterance.onend = () => setSpeakingUi(false);
    utterance.onerror = () => setSpeakingUi(false);

    window.speechSynthesis.speak(utterance);
    return true;
  }

  window.AgriSpeech = {
    speak,
    stop
  };
})();
