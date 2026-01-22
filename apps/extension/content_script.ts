const MODAL_CONTAINER_ID = "ledger-capture-modal";
const MODAL_IFRAME_ID = "ledger-capture-modal-iframe";
const MODAL_URL = chrome.runtime.getURL("ui/modal.html");
const EXTENSION_ORIGIN = new URL(MODAL_URL).origin;

function removeModal() {
  const existing = document.getElementById(MODAL_CONTAINER_ID);
  if (existing) {
    existing.remove();
  }
}

function getSelectionText(payload) {
  if (payload?.selectionText && payload.selectionText.trim()) {
    return payload.selectionText.trim();
  }
  if (payload?.useSelection === false) {
    return "";
  }
  const selection = window.getSelection();
  return selection ? selection.toString().trim() : "";
}

function openModal(payload) {
  removeModal();

  const container = document.createElement("div");
  container.id = MODAL_CONTAINER_ID;
  container.style.cssText =
    "position: fixed; top: 16px; right: 16px; width: 360px; height: 420px; z-index: 2147483647;";

  const iframe = document.createElement("iframe");
  iframe.id = MODAL_IFRAME_ID;
  iframe.src = MODAL_URL;
  iframe.title = "Save to Ledger";
  iframe.style.cssText =
    "width: 100%; height: 100%; border: none; border-radius: 12px; box-shadow: 0 10px 30px rgba(0, 0, 0, 0.2);";

  container.appendChild(iframe);
  document.documentElement.appendChild(container);

  const initPayload = {
    title: document.title || "",
    url: location.href || "",
    contentText: getSelectionText(payload)
  };

  iframe.addEventListener("load", () => {
    iframe.contentWindow?.postMessage(
      { type: "LEDGER_MODAL_INIT", payload: initPayload },
      EXTENSION_ORIGIN
    );
  });
}

chrome.runtime.onMessage.addListener((message) => {
  if (message?.type === "LEDGER_OPEN_MODAL") {
    openModal(message.payload || {});
  }
});

window.addEventListener("message", (event) => {
  if (event.origin !== EXTENSION_ORIGIN) return;
  if (event.data?.type === "LEDGER_MODAL_CLOSE") {
    removeModal();
  }
});
