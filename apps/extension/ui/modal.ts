const form = document.getElementById("capture-form");
const typeSelect = document.getElementById("type");
const titleInput = document.getElementById("title");
const contentInput = document.getElementById("content");
const statusEl = document.getElementById("status");
const statusText = document.getElementById("statusText");
const statusSub = document.getElementById("statusSub");
const cancelButton = document.getElementById("cancel");
const closeButton = document.getElementById("close");
const saveButton = document.getElementById("save");

let pageUrl = "";
let isSaving = false;

function setStatus({ text = "", sub = "", state = "" }) {
  statusText.textContent = text;
  statusSub.textContent = sub;
  statusEl.className = `status ${state}`.trim();
}

function setSaving(next) {
  isSaving = next;
  saveButton.disabled = next;
  cancelButton.disabled = next;
  closeButton.disabled = next;
}

function closeModal() {
  window.parent.postMessage({ type: "LEDGER_MODAL_CLOSE" }, "*");
}

function sendMessage(message) {
  return new Promise((resolve, reject) => {
    chrome.runtime.sendMessage(message, (response) => {
      if (chrome.runtime.lastError) {
        reject(new Error(chrome.runtime.lastError.message));
        return;
      }
      resolve(response);
    });
  });
}

async function handleSubmit(event) {
  event.preventDefault();
  if (isSaving) return;

  const type = typeSelect.value;
  const title = titleInput.value.trim();
  const contentText = contentInput.value.trim();

  if (!contentText) {
    setStatus({ text: "Content is required.", state: "error" });
    contentInput.focus();
    return;
  }

  const payload = {
    type,
    contentText
  };

  if (title) {
    payload.title = title;
  }

  if (pageUrl) {
    payload.url = pageUrl;
  }

  setSaving(true);
  setStatus({ text: "Saving..." });

  try {
    const response = await sendMessage({
      type: "LEDGER_SAVE_CAPTURE",
      payload
    });

    if (response?.ok) {
      setStatus({ text: "Saved ✓", state: "success" });
      setTimeout(closeModal, 900);
      return;
    }

    if (response?.queued) {
      setStatus({
        text: response.error || "Failed to save capture.",
        sub: "Saved locally, will retry.",
        state: "error"
      });
    } else {
      setStatus({
        text: response?.error || "Failed to save capture.",
        state: "error"
      });
    }
  } catch (error) {
    setStatus({ text: "Failed to save capture.", state: "error" });
  } finally {
    setSaving(false);
  }
}

function applyInit(payload) {
  if (!payload) return;
  pageUrl = payload.url || "";
  titleInput.value = payload.title || "";
  contentInput.value = payload.contentText || "";
  if (!contentInput.value) {
    contentInput.focus();
  }
}

window.addEventListener("message", (event) => {
  if (event.data?.type === "LEDGER_MODAL_INIT") {
    applyInit(event.data.payload || {});
  }
});

form.addEventListener("submit", handleSubmit);

cancelButton.addEventListener("click", closeModal);
closeButton.addEventListener("click", closeModal);
