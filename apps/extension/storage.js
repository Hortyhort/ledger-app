const LedgerStorage = (() => {
  const OPTIONS_KEY = "ledger_options";
  const QUEUE_KEY = "ledger_queue";
  const DEFAULT_BASE_URL = "http://localhost:3000";

  function storageGet(key) {
    return new Promise((resolve) => {
      chrome.storage.local.get(key, (result) => resolve(result));
    });
  }

  function storageSet(value) {
    return new Promise((resolve) => {
      chrome.storage.local.set(value, () => resolve());
    });
  }

  function normalizeBaseUrl(value) {
    if (!value) return "";
    return value.replace(/\/+$/, "");
  }

  async function getOptions() {
    const result = await storageGet(OPTIONS_KEY);
    const stored = result[OPTIONS_KEY] || {};
    return {
      baseUrl: normalizeBaseUrl(stored.baseUrl || DEFAULT_BASE_URL),
      token: stored.token || ""
    };
  }

  async function setOptions(options) {
    const normalized = {
      baseUrl: normalizeBaseUrl(options.baseUrl || DEFAULT_BASE_URL),
      token: options.token || ""
    };
    await storageSet({ [OPTIONS_KEY]: normalized });
    return normalized;
  }

  async function getQueue() {
    const result = await storageGet(QUEUE_KEY);
    return Array.isArray(result[QUEUE_KEY]) ? result[QUEUE_KEY] : [];
  }

  async function setQueue(queue) {
    await storageSet({ [QUEUE_KEY]: queue });
  }

  return {
    DEFAULT_BASE_URL,
    normalizeBaseUrl,
    getOptions,
    setOptions,
    getQueue,
    setQueue
  };
})();

globalThis.LedgerStorage = LedgerStorage;
