const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const { JSDOM } = require(process.env.JSDOM_PATH || 'jsdom');

test('lista os alunos da página salva e salva somente os selecionados após cada confirmação', async () => {
  const dom = new JSDOM(fs.readFileSync('SIG - SECRETARIA_files-menção/SIG - SECRETARIA.html', 'utf8'), { runScripts: 'outside-only' });
  try {
    const { document } = dom.window;
    dom.window.eval(fs.readFileSync('extensao-frequencia-sig/mentions.js', 'utf8'));
    const ui = document.querySelector('#sig-mencoes-extension').shadowRoot;
    const checks = [...ui.querySelectorAll('#list input')];
    assert.equal(checks.length, 30);
    const grades = ui.querySelector('#grade');
    grades.value = '6';
    assert.equal(grades.selectedOptions[0].textContent, 'Desenvolvida');
    ui.querySelector('#feedback').value = 'Feedback de teste.';
    ui.querySelector('#feedback-no').value = 'Feedback da situação inicial.';
    const saved = [];
    const cards = [...document.querySelectorAll('sig-conceito-final-cadastrar accordion-group')];
    for (const [i, card] of cards.entries()) {
      card.querySelector('.accordion-click').onclick = () => card.querySelector('.accordion-toggle').setAttribute('aria-expanded', 'true');
      const save = [...card.querySelectorAll('button')].find(b => b.textContent.trim() === 'Salvar');
      if (save) save.onclick = () => {
        assert.equal(card.querySelector('select').value, '6');
        assert.equal(card.querySelector('textarea').value, i === 3 ? 'Feedback da situação inicial.' : 'Feedback de teste.');
        saved.push(i);
        const popup = document.createElement('div');
        popup.className = 'swal2-popup';
        popup.innerHTML = '<i class="swal2-success"></i> Salvo com sucesso';
        document.body.append(popup);
        setTimeout(() => popup.remove(), 10);
      };
    }
    checks[1].checked = checks[3].checked = true;
    await ui.querySelector('#start').onclick();
    assert.deepEqual(saved, [1, 3]);
    assert.equal(ui.querySelector('#status').textContent, 'Menções salvas: 2.');
  } finally {
    dom.window.close();
  }
});
