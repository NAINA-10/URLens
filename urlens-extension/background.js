chrome.runtime.onInstalled.addListener(() => {
  chrome.contextMenus.removeAll(() => {
    chrome.contextMenus.create({
      id: "scanLinkWithUrlens",
      title: "Scan Link with URLens",
      contexts: ["link"],
    });
  });
});

chrome.contextMenus.onClicked.addListener(async (info) => {
  if (info.menuItemId === "scanLinkWithUrlens" && info.linkUrl) {
    await chrome.storage.local.set({ pendingContextScan: info.linkUrl });
    try {
      await chrome.action.setBadgeBackgroundColor({ color: "#6366f1" });
      await chrome.action.setBadgeText({ text: "!" });
    } catch (_) {}
    try {
      await chrome.action.openPopup();
    } catch (_) {}
  }
});