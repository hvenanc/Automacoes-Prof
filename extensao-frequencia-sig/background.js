chrome.action.onClicked.addListener(async (tab) => {
  try {
    const url = new URL(tab.url);
    if (url.origin !== 'https://cloud.plataforma.senac.br' || !url.hash.includes('registro-de-frequencia')) {
      await chrome.action.setBadgeText({ tabId: tab.id, text: 'SIG' });
      await chrome.action.setTitle({ tabId: tab.id, title: 'Abra o Registro de Frequência no SIG Senac e clique novamente.' });
      return;
    }
    await chrome.scripting.executeScript({ target: { tabId: tab.id }, files: ['automatic.js', 'content.js'] });
    await chrome.action.setBadgeText({ tabId: tab.id, text: '' });
  } catch (error) {
    console.error('Não foi possível abrir o painel SIG:', error);
    await chrome.action.setBadgeText({ tabId: tab.id, text: '!' });
    await chrome.action.setTitle({ tabId: tab.id, title: 'Não foi possível abrir. Recarregue o SIG e tente novamente.' });
  }
});
