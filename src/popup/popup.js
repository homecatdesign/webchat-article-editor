const FLOATING_BUTTON_MESSAGE = "wechat-html-editor:floating-button";
const toggleInput = document.querySelector(".popup-toggle-input");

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
    console.warn("Unable to update floating button visibility on current tab.", error);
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
    console.warn("Unable to read floating button visibility on current tab.", error);
    return false;
  }
}

toggleInput.addEventListener("change", async () => {
  const tab = await getActiveTab();
  if (!tab?.id) {
    return;
  }

  await sendVisibility(tab.id, toggleInput.checked);
});

async function init() {
  const tab = await getActiveTab();
  if (!tab?.id) {
    toggleInput.checked = false;
    toggleInput.disabled = true;
    return;
  }

  toggleInput.checked = await readVisibility(tab.id);
}

init();
