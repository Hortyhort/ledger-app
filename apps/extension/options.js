const { DEFAULT_BASE_URL, getOptions, setOptions } = globalThis.LedgerStorage;
const { testConnection } = globalThis.LedgerApi;

const baseUrlInput = document.getElementById("baseUrl");
const tokenInput = document.getElementById("token");
const saveButton = document.getElementById("save");
const testButton = document.getElementById("test");
const statusEl = document.getElementById("status");

function setStatus(text, state = "") {
  statusEl.textContent = text;
  statusEl.className = `status ${state}`.trim();
}

async function loadOptions() {
  const options = await getOptions();
  baseUrlInput.value = options.baseUrl || DEFAULT_BASE_URL;
  tokenInput.value = options.token || "";
}

async function handleSave() {
  setStatus("Saving...");
  saveButton.disabled = true;
  try {
    const saved = await setOptions({
      baseUrl: baseUrlInput.value.trim() || DEFAULT_BASE_URL,
      token: tokenInput.value.trim()
    });
    baseUrlInput.value = saved.baseUrl;
    setStatus("Saved", "success");
  } catch (error) {
    setStatus("Failed to save settings.", "error");
  } finally {
    saveButton.disabled = false;
  }
}

async function handleTest() {
  const baseUrl = baseUrlInput.value.trim() || DEFAULT_BASE_URL;
  const token = tokenInput.value.trim();
  if (!baseUrl || !token) {
    setStatus("Add a base URL and token first.", "error");
    return;
  }

  setStatus("Testing...");
  testButton.disabled = true;
  try {
    await testConnection(baseUrl, token);
    setStatus("Connection OK", "success");
  } catch (error) {
    const message =
      error?.status === 401
        ? "Auth failed. Update token in Options."
        : "Connection failed.";
    setStatus(message, "error");
  } finally {
    testButton.disabled = false;
  }
}

saveButton.addEventListener("click", handleSave);
testButton.addEventListener("click", handleTest);

loadOptions();
