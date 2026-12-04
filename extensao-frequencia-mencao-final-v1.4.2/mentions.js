(() => {
  'use strict';
  const id = 'sig-mencoes-extension';
  const previous = document.getElementById(id);
  if (previous) { previous.shadowRoot.querySelector('textarea').focus(); return; }
  const route = location.href;
  const host = document.createElement('aside');
  host.id = id;
  host.style.cssText = 'position:fixed;right:16px;bottom:16px;z-index:1040';
  const ui = host.attachShadow({ mode: 'open' });
  ui.innerHTML = `
    <style>
      *{box-sizing:border-box}section{font:14px/1.45 system-ui,sans-serif;color:#203047;background:white;border:1px solid #cbd5e1;border-radius:14px;box-shadow:0 8px 40px #13243d40;width:min(420px,calc(100vw - 32px));max-height:90vh;overflow:auto;padding:20px}
      header{display:flex;align-items:center;justify-content:space-between}h2{font-size:20px;margin:0}
      label,legend{font-weight:600}fieldset{margin:14px 0;border:0;padding:0}
      select,textarea,button{font:inherit}select,textarea{width:100%;border:1px solid #afbccb;border-radius:6px;padding:8px;margin:4px 0 12px}
      textarea{resize:vertical}button{border:0;border-radius:6px;padding:7px 10px;cursor:pointer}
      #list{max-height:165px;overflow:auto;margin:8px 0}#list label{display:block;padding:4px;font-weight:400}
      #start{background:#0067bd;color:white;width:100%}button:disabled{opacity:.55;cursor:default}output{display:block;margin-top:8px}
    </style>
    <section aria-label="Preenchimento de menções"><header><h2>Menção final</h2><button id="close" aria-label="Fechar">×</button></header>
    <fieldset id="form"><label for="grade">Menção final da UC</label><select id="grade"><option value="">Manter a menção de cada aluno</option></select>
    <label for="feedback">Feedback para Desenvolvida</label><textarea id="feedback" rows="3" maxlength="600"></textarea>
    <label for="feedback-no">Feedback para Não Desenvolvida</label><textarea id="feedback-no" rows="3" maxlength="600"></textarea><label for="justification">Justificativa de aprovação com frequência insuficiente</label><textarea id="justification" rows="3"></textarea><fieldset><legend>Alunos da página</legend><button id="all">Selecionar todos</button> <button id="none">Limpar seleção</button> <button id="refresh">Atualizar</button><div id="list"></div></fieldset>
    <button id="start">Preencher e salvar selecionados</button></fieldset><output id="status" role="status"></output></section>`;
  document.body.append(host);
  const el = key => ui.getElementById(key);
  const gradeSelector = 'sig-input[label="Menção Final da UC"] select';
  const clean = text => text.trim().replace(/\s+/g, ' ');
  function cards() {
    return [...document.querySelectorAll('sig-conceito-final-cadastrar accordion-group')].flatMap(card => {
      const label = card.querySelector('.accordion-click p.font-weight-bold');
      return label ? [{ name: clean(label.textContent), card }] : [];
    });
  }
  function originalStatus(card) {
    const badges = card.querySelectorAll('.accordion-toggle .badge');
    for (const badge of badges) {
      const text = clean(badge.textContent);
      if (['Desenvolvida', 'Não Desenvolvida'].includes(text)) return text;
    }
    return card.querySelector(gradeSelector)?.selectedOptions[0]?.textContent.trim() || 'Sem menção';
  }
  function refresh() {
    const students = cards();
    el('list').replaceChildren();
    el('grade').length = 1;
    const options = new Map();
    for (const { name, card } of students) {
      const label = document.createElement('label');
      const check = document.createElement('input');
      check.type = 'checkbox';
      check.value = name;
      const status = originalStatus(card);
      check.dataset.status = status;
      label.append(check, ' ', name, ' · ', status);
      el('list').append(label);
      for (const option of card.querySelectorAll(gradeSelector + ' option')) {
        if (option.value && !option.value.includes('null') && !option.disabled)
          options.set(option.value, clean(option.textContent));
      }
    }
    for (const [value, label] of options) el('grade').add(new Option(label, value));
    el('status').textContent = students.length ? students.length + ' alunos na página.' : 'Carregue os alunos no SIG e clique em Atualizar.';
  }
  function guard() {
    if (!host.isConnected || location.href !== route) throw new Error('O diário mudou.');
  }
  async function wait(check, message) {
    const until = Date.now() + 30000;
    do {
      guard();
      if (check()) return;
      await new Promise(resolve => setTimeout(resolve, 100));
    } while (Date.now() < until);
    throw new Error(message);
  }
  const popup = () => document.querySelector('.swal2-popup');
  const ready = () => !popup() && !document.querySelector('.loading-page:not([hidden])');
  async function save(name, value, feedback) {
    await wait(ready, 'Confira a mensagem ou o carregamento do SIG.');
    const matches = cards().filter(row => row.name === name);
    if (matches.length !== 1) throw new Error('Aluno ausente ou nome duplicado na página.');
    const { card } = matches[0];
    const toggle = card.querySelector('.accordion-toggle');
    if (toggle?.getAttribute('aria-expanded') === 'false') {
      card.querySelector('.accordion-click').click();
      await wait(() => toggle.getAttribute('aria-expanded') === 'true', 'O cadastro do aluno não abriu.');
    }
    const grade = card.querySelector(gradeSelector);
    const field = card.querySelector('textarea[name="feedback"]');
    const button = [...card.querySelectorAll('button')].find(b => clean(b.textContent) === 'Salvar');
    if (!grade || !field || field.disabled || field.readOnly || !button)
      throw new Error('Campos indisponíveis para este aluno.');
    const option = [...grade.options].find(o => o.value === (value || grade.value));
    if (!option || !option.value || option.value.includes('null') || option.disabled)
      throw new Error('Escolha uma menção disponível para o aluno.');
    if (value && grade.value !== value) {
      if (grade.disabled) throw new Error('A menção está bloqueada.');
      grade.value = value;
      grade.dispatchEvent(new Event('change', { bubbles: true }));
    }
    const status = clean(option.textContent);
    field.value = feedback;
    field.dispatchEvent(new Event('input', { bubbles: true }));
    field.dispatchEvent(new Event('change', { bubbles: true }));
    field.dispatchEvent(new Event('blur'));
    await Promise.resolve();
    guard();
    if (!button.isConnected || button.disabled || grade.value !== option.value || field.value !== feedback || !ready())
      throw new Error('Confira os campos e as validações do SIG.');
    button.click();
    const handled = new WeakSet();
    await wait(() => {
      const visible = node => node && !node.closest('[hidden]') && getComputedStyle(node).display !== 'none';
      for (const modal of document.querySelectorAll('.modal.show .modal-content, .modal.in .modal-content')) {
        if (!visible(modal) || handled.has(modal)) continue;
        const text = clean(modal.textContent);
        if (text.includes('Como deseja registrar Resultado Final da UC')) {
          if (!el('justification').value.trim() && status === 'Desenvolvida')
            throw new Error('Informe a justificativa de aprovação com frequência insuficiente.');
          const action = [...modal.querySelectorAll('button')].find(b => clean(b.textContent) === (status === 'Desenvolvida' ? 'Aprovado' : 'Reprovado'));
          if (action && !action.disabled) { handled.add(modal); action.click(); }
        } else if (text.includes('Justificativa da Aprovação Divergente')) {
          const field = modal.querySelector('textarea');
          const action = [...modal.querySelectorAll('button')].find(b => clean(b.textContent) === 'Salvar');
          if (field && action) {
            field.value = el('justification').value.trim();
            field.dispatchEvent(new Event('input', { bubbles: true }));
            field.dispatchEvent(new Event('change', { bubbles: true }));
            if (!field.value) throw new Error('Informe a justificativa da aprovação.');
            if (!action.disabled) { handled.add(modal); action.click(); }
          }
        }
      }
      const dialog = popup();
      if (!dialog) return false;
      const visibleIcon = selectors => [...dialog.querySelectorAll(selectors)].some(icon =>
        !icon.hidden && getComputedStyle(icon).display !== 'none');
      if (visibleIcon('.swal2-success') && /salvo com sucesso/i.test(dialog.textContent)) return true;
      if (visibleIcon('.swal2-warning,.swal2-error,.swal2-question,.swal2-info'))
        throw new Error('O SIG solicitou atenção. Confira a mensagem antes de continuar.');
      return false;
    }, 'Salvamento sem confirmação. Confira este aluno no SIG antes de repetir.');
  }
  el('start').onclick = async () => {
    const selected = [...el('list').querySelectorAll(':checked')];
    const feedback = { Desenvolvida: el('feedback').value.trim(), 'Não Desenvolvida': el('feedback-no').value.trim() };
    if (!selected.length) {
      el('status').textContent = 'Escreva o feedback e selecione pelo menos um aluno.';
      return;
    }
    const missing = selected.find(check => !feedback[check.dataset.status]);
    if (missing) {
      el('status').textContent = 'Confira a situação e o feedback de ' + missing.value + ' · ' + missing.dataset.status + '.';
      return;
    }
    el('form').disabled = el('close').disabled = true;
    let done = 0;
    let current;
    try {
      for (const check of selected) {
        current = check.value;
        el('status').textContent = `Salvando ${done + 1} de ${selected.length} · ${current}`;
        await save(current, el('grade').value, feedback[check.dataset.status]);
        check.checked = false;
        done++;
      }
      el('status').textContent = `Menções salvas: ${done}.`;
    } catch (error) {
      el('status').textContent = `Menções salvas: ${done}. Interrompido em ${current}. ${error.message}`;
    } finally {
      el('form').disabled = el('close').disabled = false;
    }
  };
  for (const key of ['all', 'none']) el(key).onclick = () => {
    for (const box of el('list').querySelectorAll('input')) box.checked = key === 'all';
  };
  function close() {
    window.removeEventListener('hashchange', close);
    host.remove();
  }
  el('close').onclick = close;
  el('refresh').onclick = refresh;
  window.addEventListener('hashchange', close);
  refresh();
})();
