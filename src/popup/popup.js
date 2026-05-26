const FLOATING_BUTTON_MESSAGE = "wechat-html-editor:floating-button";
const toggleInput = document.querySelector(".popup-toggle-input");
const hintNode = document.querySelector(".popup-hint");
const SUPPORTED_URL_PREFIX = "https://mp.weixin.qq.com/";

function isSupportedTab(tab) {
  return typeof tab?.url === "string" && tab.url.startsWith(SUPPORTED_URL_PREFIX);
}

function isMissingReceiverError(error) {
  return String(error?.message || error).includes("Receiving end does not exist");
}

function setHint(message) {
  hintNode.textContent = message || "";
}

async function getActiveTab() {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  return tab;
}

async function sendVisibility(tabId, visible) {
  try {
    await chrome.tabs.sendMessage(tabId, {
      type: FLOATING_BUTTON_MESSAGE,
      action: "set",
      visible
    });
  } catch (error) {
    if (!isMissingReceiverError(error)) {
      console.warn("Unable to update floating button visibility on current tab.", error);
    }
  }
}

async function readVisibility(tabId) {
  try {
    const response = await chrome.tabs.sendMessage(tabId, {
      type: FLOATING_BUTTON_MESSAGE,
      action: "get"
    });
    return response?.visible === true;
  } catch (error) {
    if (!isMissingReceiverError(error)) {
      console.warn("Unable to read floating button visibility on current tab.", error);
    }
    return false;
  }
}

toggleInput.addEventListener("change", async () => {
  const tab = await getActiveTab();
  if (!tab?.id || !isSupportedTab(tab)) {
    return;
  }

  await sendVisibility(tab.id, toggleInput.checked);
  setHint(toggleInput.checked ? "当前页面已开启 floating button" : "当前页面已隐藏 floating button");
});

async function init() {
  const tab = await getActiveTab();
  if (!tab?.id) {
    toggleInput.checked = false;
    toggleInput.disabled = true;
    setHint("未检测到当前页面。");
    return;
  }

  if (!isSupportedTab(tab)) {
    toggleInput.checked = false;
    toggleInput.disabled = true;
    setHint("请在微信公众号后台页面使用此功能。");
    return;
  }

  toggleInput.checked = await readVisibility(tab.id);
  setHint(toggleInput.checked ? "当前页面已开启 floating button" : "当前页面已关闭 floating button");
}

init();
