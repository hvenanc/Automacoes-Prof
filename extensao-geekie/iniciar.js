chrome.action.onClicked.addListener(async aba => {
  if (!aba.id) return;
  await chrome.tabs.create({url: chrome.runtime.getURL("relatorio.html?aba=" + aba.id)});
});
