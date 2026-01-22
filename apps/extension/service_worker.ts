importScripts("storage.js", "api.js");

const { getOptions, getQueue, setQueue } = globalThis.LedgerStorage;
const { postCapture } = globalThis.LedgerApi;

const MENU_SAVE_SELECTION = "ledger_save_selection";
const MENU_SAVE_PAGE = "ledger_save_page";
const BADGE_COLOR = "#0f766e";

function setBadgeCount(count) {
  const text = count > 99 ? "99+" : count > 0 ? String(count) : "";
  chrome.action.setBadgeText({ text });
  chrome.action.setBadgeBackgroundColor({ color: BADGE_COLOR });
}

async function enqueueCapture(payload) {
  const queue = await getQueue();
  queue.push({
    id: crypto.randomUUID(),
    queuedAt: new Date().toISOString(),
    payload
  });
  await setQueue(queue);
  setBadgeCount(queue.length);
  return queue.length;
}

async function flushQueue() {
  const queue = await getQueue();
  if (!queue.length) {
    setBadgeCount(0);
    return [];
  }

  const { baseUrl, token } = await getOptions();
  if (!baseUrl || !token) {
    setBadgeCount(queue.length);
    return queue;
  }

  let index = 0;
  for (; index < queue.length; index += 1) {
    try {
      await postCapture(baseUrl, token, queue[index].payload);
    } catch (error) {
      break;
    }
  }

  const remaining = queue.slice(index);
  await setQueue(remaining);
  setBadgeCount(remaining.length);
  return remaining;
}

async function handleSaveCapture(payload) {
  const { baseUrl, token } = await getOptions();
  if (!baseUrl || !token) {
    return {
      ok: false,
      queued: false,
      error: "Missing base URL or token. Update in Options."
    };
  }

  try {
    await postCapture(baseUrl, token, payload);
    await flushQueue();
    return { ok: true, queued: false };
  } catch (error) {
    const status = error?.status;
    const shouldQueue = !status || status === 401 || status >= 500;
    if (shouldQueue) {
      await enqueueCapture(payload);
    }
    const message =
      status === 401
        ? "Auth failed. Update token in Options."
        : "Failed to save capture.";
    return {
      ok: false,
      queued: shouldQueue,
      error: message
    };
  }
}

function sendOpenModal(tabId, payload) {
  chrome.tabs.sendMessage(tabId, { type: "LEDGER_OPEN_MODAL", payload }, () => {
    if (chrome.runtime.lastError) {
      chrome.scripting.executeScript(
        { target: { tabId }, files: ["content_script.js"] },
        () => {
          chrome.tabs.sendMessage(tabId, {
            type: "LEDGER_OPEN_MODAL",
            payload
          });
        }
      );
    }
  });
}

function setupContextMenus() {
  chrome.contextMenus.removeAll(() => {
    chrome.contextMenus.create({
      id: MENU_SAVE_SELECTION,
      title: "Save selection to Ledger",
      contexts: ["selection"]
    });
    chrome.contextMenus.create({
      id: MENU_SAVE_PAGE,
      title: "Save page to Ledger",
      contexts: ["page", "frame"]
    });
  });
}

chrome.runtime.onInstalled.addListener(() => {
  setupContextMenus();
  flushQueue();
});

chrome.runtime.onStartup.addListener(() => {
  flushQueue();
});

chrome.contextMenus.onClicked.addListener((info, tab) => {
  if (!tab?.id) return;
  if (info.menuItemId === MENU_SAVE_SELECTION) {
    sendOpenModal(tab.id, {
      selectionText: info.selectionText || "",
      useSelection: true
    });
    return;
  }
  if (info.menuItemId === MENU_SAVE_PAGE) {
    sendOpenModal(tab.id, { selectionText: "", useSelection: false });
  }
});

chrome.commands.onCommand.addListener((command) => {
  if (command !== "save-selection") return;
  chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
    const tab = tabs[0];
    if (!tab?.id) return;
    sendOpenModal(tab.id, { selectionText: "", useSelection: true });
  });
});

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message?.type === "LEDGER_SAVE_CAPTURE") {
    handleSaveCapture(message.payload)
      .then((response) => sendResponse(response))
      .catch(() =>
        sendResponse({
          ok: false,
          queued: false,
          error: "Failed to save capture."
        })
      );
    return true;
  }
  return false;
});
