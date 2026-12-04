chrome.action.onClicked.addListener(async (tab) => {
  try {
    const url = new URL(tab.url);
    const mentions = /\/conceito-final\/?(?:\?.*)?$/.test(url.hash);
    if (url.origin !== 'https://cloud.plataforma.senac.br' || (!mentions && !url.hash.includes('registro-de-frequencia'))) {
      await chrome.action.setBadgeText({ tabId: tab.id, text: 'SIG' });
      await chrome.action.setTitle({ tabId: tab.id, title: 'Abra o Registro de Frequência ou a Menção Final no SIG Senac e clique novamente.' });
      return;
    }
    await chrome.scripting.executeScript({ target: { tabId: tab.id }, files: mentions ? ['mentions.js'] : ['automatic.js', 'content.js'] });
    await chrome.action.setBadgeText({ tabId: tab.id, text: '' });
    await chrome.action.setTitle({ tabId: tab.id, title: 'Abrir preenchimento do SIG' });
  } catch (error) {
    console.error('Não foi possível abrir o painel SIG:', error);
    await chrome.action.setBadgeText({ tabId: tab.id, text: '!' });
    await chrome.action.setTitle({ tabId: tab.id, title: 'Não foi possível abrir. Recarregue o SIG e tente novamente.' });
  }
});
