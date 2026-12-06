/* AgriCare AI IndexedDB Local Storage Wrapper */

(function () {
  const DB_NAME = "agricare_ai_db";
  const DB_VERSION = 1;
  const SCANS_STORE = "scans";
  const SETTINGS_STORE = "settings";

  let dbPromise = null;

  function openDatabase() {
    if (dbPromise) {
      return dbPromise;
    }

    dbPromise = new Promise((resolve, reject) => {
      if (!("indexedDB" in window)) {
        reject(new Error("IndexedDB is not supported in this browser."));
        return;
      }

      const request = window.indexedDB.open(DB_NAME, DB_VERSION);

      request.onupgradeneeded = (event) => {
        const db = event.target.result;

        if (!db.objectStoreNames.contains(SCANS_STORE)) {
          const scansStore = db.createObjectStore(SCANS_STORE, {
            keyPath: "id",
            autoIncrement: true
          });
          scansStore.createIndex("timestamp", "timestamp", { unique: false });
        }

        if (!db.objectStoreNames.contains(SETTINGS_STORE)) {
          db.createObjectStore(SETTINGS_STORE, { keyPath: "key" });
        }
      };

      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error || new Error("Failed to open IndexedDB."));
    });

    return dbPromise;
  }

  async function saveScan(scanRecord) {
    const db = await openDatabase();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(SCANS_STORE, "readwrite");
      const store = tx.objectStore(SCANS_STORE);
      const record = {
        ...scanRecord,
        timestamp: scanRecord.timestamp || Date.now()
      };
      const req = store.add(record);
      req.onsuccess = () => resolve({ ...record, id: req.result });
      req.onerror = () => reject(req.error);
    });
  }

  async function getAllScans() {
    const db = await openDatabase();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(SCANS_STORE, "readonly");
      const store = tx.objectStore(SCANS_STORE);
      const req = store.getAll();
      req.onsuccess = () => {
        const items = Array.isArray(req.result) ? req.result : [];
        items.sort((a, b) => (b.timestamp || 0) - (a.timestamp || 0));
        resolve(items);
      };
      req.onerror = () => reject(req.error);
    });
  }

  async function deleteScan(id) {
    const db = await openDatabase();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(SCANS_STORE, "readwrite");
      const store = tx.objectStore(SCANS_STORE);
      const req = store.delete(id);
      req.onsuccess = () => resolve(true);
      req.onerror = () => reject(req.error);
    });
  }

  async function clearAllScans() {
    const db = await openDatabase();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(SCANS_STORE, "readwrite");
      const store = tx.objectStore(SCANS_STORE);
      const req = store.clear();
      req.onsuccess = () => resolve(true);
      req.onerror = () => reject(req.error);
    });
  }

  async function getScanCount() {
    const db = await openDatabase();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(SCANS_STORE, "readonly");
      const store = tx.objectStore(SCANS_STORE);
      const req = store.count();
      req.onsuccess = () => resolve(req.result || 0);
      req.onerror = () => reject(req.error);
    });
  }

  async function setSetting(key, value) {
    const db = await openDatabase();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(SETTINGS_STORE, "readwrite");
      const store = tx.objectStore(SETTINGS_STORE);
      const req = store.put({ key, value });
      req.onsuccess = () => resolve(true);
      req.onerror = () => reject(req.error);
    });
  }

  async function getSetting(key) {
    const db = await openDatabase();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(SETTINGS_STORE, "readonly");
      const store = tx.objectStore(SETTINGS_STORE);
      const req = store.get(key);
      req.onsuccess = () => resolve(req.result ? req.result.value : undefined);
      req.onerror = () => reject(req.error);
    });
  }

  window.AgriStorage = {
    saveScan,
    getAllScans,
    deleteScan,
    clearAllScans,
    getScanCount,
    setSetting,
    getSetting
  };
})();
