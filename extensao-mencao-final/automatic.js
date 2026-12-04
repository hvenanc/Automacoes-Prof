(() => {
  'use strict';
  const selector = 'sig-opcoes-listagem-frequencia-ensino-superior ss-multiselect-dropdown';
  const clean = value => (value || '').replace(/\s+/g, ' ').trim();
  const delay = ms => new Promise(resolve => setTimeout(resolve, ms));
  function lessonKey(text) {
    const number = text.match(/Aula\s+(\d+)\b/i)?.[1];
    const date = text.match(/\b\d{2}\/\d{2}\/\d{4}\b/)?.[0];
    if (!number || !date) throw new Error(`Não foi possível identificar aula e data: ${text}`);
    return `${number}|${date}`;
  }
  async function waitFor(check, context, description, { timeout = 15000, stable = 300, stoppable = true } = {}) {
    const start = Date.now(); let since = null;
    while (Date.now() - start < timeout) {
      context.guard();
      if (stoppable && context.stopped()) throw new Error('Operação parada.');
      const result = check();
      if (result) {
        since ??= Date.now();
        if (Date.now() - since >= stable) return result;
      } else since = null;
      await delay(80);
    }
    throw new Error(`Tempo esgotado ao ${description}. Operação interrompida; confira o SIG.`);
  }
  function dropdown() {
    const nodes = [...document.querySelectorAll(selector)];
    if (nodes.length !== 1) throw new Error('Seletor de aulas do SIG não identificado.');
    return nodes[0];
  }
  async function options(context) {
    let root = dropdown();
    if (!root.querySelector('.dropdown-menu')) {
      const button = root.querySelector('button.dropdown-toggle');
      if (!button || button.disabled) throw new Error('A seleção de aulas está bloqueada no SIG.');
      button.click();
    }
    await waitFor(() => dropdown().querySelector('.dropdown-menu'), context, 'abrir a seleção de aulas', { stable: 0 });
    root = dropdown();
    const items = [...root.querySelectorAll('.dropdown-menu .dropdown-item')]
      .filter(x => /\bAula\s+\d+\b/i.test(clean(x.textContent)) && !x.classList.contains('dropdown-header'))
      .map(node => ({ node, label: clean(node.textContent), key: lessonKey(clean(node.textContent)), selected: node.querySelector('input[type=checkbox]')?.checked ?? (node.classList.contains('active') || !!node.querySelector('.fa-check,.glyphicon-ok')), disabled: node.classList.contains('disabled') || !!node.querySelector(':disabled,.fa-lock,.glyphicon-lock,.disabled') }));
    if (!items.length || new Set(items.map(x => x.key)).size !== items.length) {
      throw new Error('Lista de aulas vazia ou ambígua. Não é seguro percorrer as aulas automaticamente.');
    }
    return items;
  }
  function headerKeys() {
    return [...document.querySelectorAll('sig-listagem-frequencia-ensino-superior table sig-item-cabecalho-frequencia-ensino-superior')].map(x => lessonKey(clean(x.textContent))).sort();
  }
  async function settleSelection(expected, context) {
    await waitFor(() => {
      const actual = headerKeys();
      return JSON.stringify(actual) === JSON.stringify([...expected].sort());
    }, context, 'carregar a aula selecionada');
  }
  async function selectOnly(key, context) {
    let list = await options(context);
    if (!list.some(x => x.key === key && !x.disabled)) throw new Error('A aula escolhida deixou de estar disponível.');
    for (const entry of list.filter(x => x.selected && x.key !== key)) {
      context.guard();
      const fresh = (await options(context)).find(x => x.key === entry.key);
      if (!fresh?.selected || fresh.disabled) throw new Error('A seleção de aulas mudou durante a operação.');
      const remaining = (await options(context)).filter(x => x.selected && x.key !== entry.key).map(x => x.key);
      fresh.node.click();
      await settleSelection(remaining, context);
    }
    list = await options(context);
    const target = list.find(x => x.key === key);
    if (!target.selected) {
      target.node.click();
      await settleSelection([key], context);
    }
    list = await options(context);
    if (list.filter(x => x.selected).length !== 1 || !list.find(x => x.key === key)?.selected) throw new Error('O SIG não selecionou a aula esperada.');
    const toggle = dropdown().querySelector('button.dropdown-toggle');
    if (dropdown().querySelector('.dropdown-menu')) toggle.click();
    return waitFor(() => {
      try { const page = context.readPage(); return page.lessons.length === 1 && lessonKey(page.lessons[0]) === key && page; }
      catch { return false; }
    }, context, 'carregar alunos da aula');
  }
  function shown(node) {
    if (!node) return false;
    for (let el = node; el; el = el.parentElement) {
      const style = getComputedStyle(el);
      if (el.hidden || style.display === 'none' || style.visibility === 'hidden') return false;
    }
    return true;
  }
  function popupError() {
    const popup = document.querySelector('.swal2-popup');
    if (!shown(popup)) return null;
    if ([...popup.querySelectorAll('.swal2-error,.swal2-warning,.swal2-question')].some(shown)) return clean(popup.textContent);
    return null;
  }
  async function save(page, expected, context) {
    const buttons = [...document.querySelectorAll('sig-listagem-frequencia-ensino-superior sig-botoes-listagem-frequencia-ensino-superior button')]
      .filter(x => clean(x.textContent) === 'Confirmar Frequência');
    if (buttons.length !== 1 || buttons[0].disabled) throw new Error('Botão Confirmar Frequência não disponível. Os lançamentos da aula atual ainda não foram salvos.');
    // Uma mensagem antiga nunca serve como comprovação de um novo salvamento.
    await waitFor(() => !document.querySelector('.swal2-popup'), context, 'aguardar o fechamento da mensagem anterior', { stable: 0 });
    let success = false;
    const observe = () => {
      const popup = document.querySelector('.swal2-popup');
      if (shown(popup?.querySelector('.swal2-success')) && /salv[oa].*sucesso/i.test(clean(popup.textContent))) success = true;
    };
    const observer = new MutationObserver(observe);
    observer.observe(document.documentElement, { childList: true, subtree: true, characterData: true, attributes: true });
    try {
      context.guard();
      if (context.stopped()) throw new Error('Operação parada antes de salvar. Revise os lançamentos pendentes da aula atual.');
      buttons[0].click(); observe();
      await waitFor(() => {
        const error = popupError();
        if (error) throw new Error(`O SIG recusou o salvamento: ${error}`);
        if (!success) return false;
        try {
          const current = context.readPage();
          if (current.signature !== page.signature || current.records[0].row === page.records[0].row) return false;
          for (const [key, indices] of expected) {
            const record = current.records.find(x => x.key === key);
            if (!record) return false;
            const values = [...record.cells[0].querySelectorAll('sig-botao-frequencia-ensino-superior button')];
            if (!indices.every(i => values[i] && context.state(values[i]) === 'P')) return false;
          }
          return current;
        } catch { return false; }
      }, context, 'confirmar o salvamento e reler as presenças', { stoppable: false });
    } finally { observer.disconnect(); }
  }
  async function run(context, lessons, studentKeys) {
    const report = [];
    for (const lesson of lessons) {
      if (context.stopped()) break;
      context.log(`Carregando ${lesson.label}…`);
      const page = await selectOnly(lesson.key, context);
      if (popupError()) throw new Error(`O SIG exibiu um aviso: ${popupError()}`);
      const records = page.records.filter(x => studentKeys.has(x.key));
      if (records.length !== studentKeys.size) throw new Error('Um aluno selecionado não está nesta aula/página. A operação foi interrompida sem preencher outro aluno. Verifique os filtros do SIG.');
      const expected = new Map(); let changed = 0, skipped = 0;
      for (const record of records) {
        const buttons = [...record.cells[0].querySelectorAll('sig-botao-frequencia-ensino-superior button')];
        const indices = [];
        for (let i = 0; i < buttons.length; i++) {
          context.guard();
          if (context.stopped()) throw new Error('Operação parada. Revise os lançamentos ainda não salvos da aula atual.');
          const now = context.readPage();
          if (now.signature !== page.signature || !record.row.isConnected) throw new Error('A tela mudou durante o preenchimento.');
          const button = buttons[i], value = context.state(button);
          if (value === 'P') { indices.push(i); skipped++; continue; }
          if (button.disabled || !context.visible(button) || !['', 'F'].includes(value) || (value === 'F' && !context.overwrite)) { skipped++; continue; }
          for (let clicks = 0; clicks < 2 && context.state(button) !== 'P'; clicks++) {
            context.guard();
            if (context.stopped() || button.disabled || !button.isConnected) throw new Error('Preenchimento interrompido. Revise a aula atual.');
            const before = context.state(button);
            button.click(); await delay(35);
            if (context.state(button) === before) throw new Error('O SIG não respondeu ao clique. A aula atual não foi salva automaticamente.');
          }
          if (context.state(button) !== 'P') throw new Error('O botão não chegou ao estado de presença.');
          changed++; indices.push(i);
        }
        expected.set(record.key, indices);
      }
      if (changed) {
        context.log(`Salvando ${lesson.label}: ${changed} tempos alterados…`);
        await save(page, expected, context);
      }
      report.push({ lesson: lesson.label, changed, skipped, saved: changed > 0 });
      context.completed(report.at(-1));
    }
    return report;
  }
  globalThis.sigFrequencyAutomatic = { options, run, lessonKey };
})();
