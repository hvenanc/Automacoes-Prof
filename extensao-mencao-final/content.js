(() => {
  'use strict';
  const HOST = 'sig-frequencia-extension';
  const old = document.getElementById(HOST);
  if (old) { old.shadowRoot.querySelector('input')?.focus(); return; }
  const rootSelector = 'sig-listagem-frequencia-ensino-superior';
  const studentSelector = 'sig-aluno-listagem-frequencia-ensino-superior';
  const headerSelector = 'sig-item-cabecalho-frequencia-ensino-superior';
  const buttonSelector = 'sig-botao-frequencia-ensino-superior button';
  const clean = (value) => (value || '').replace(/\s+/g, ' ').trim();
  const visible = (el) => {
    for (let node = el; node && node !== document; node = node.parentElement) {
      const style = getComputedStyle(node);
      if (node.hidden || style.display === 'none' || style.visibility === 'hidden') return false;
    }
    return true;
  };
  function state(button) {
    if (button.querySelector('.matricula-nao-realizada')) return 'locked';
    const text = clean(button.textContent);
    if (['P', 'F', 'J', 'A'].includes(text)) return text;
    if (!text && button.classList.contains('light')) return '';
    return 'locked';
  }
  function readPage() {
    const root = document.querySelector(rootSelector);
    if (!root) throw new Error('Abra o Registro de Frequência e aguarde a turma carregar.');
    const students = [...root.querySelectorAll(studentSelector)].filter(visible);
    const tables = [...root.querySelectorAll('table')].filter(visible);
    if (tables.length !== 1) throw new Error('Não foi possível identificar a tabela de frequência.');
    const table = tables[0];
    const headers = [...table.querySelectorAll(headerSelector)];
    const rows = [...table.querySelectorAll('tbody > tr')].filter(visible);
    if (!students.length || students.length !== rows.length || !headers.length) {
      throw new Error('Alunos e linhas não correspondem. Aguarde o carregamento ou revise os filtros do SIG.');
    }
    const records = students.map((node, i) => {
      const name = clean(node.querySelector('.ds-alunos')?.textContent);
      const badges = [...node.querySelectorAll('.badge')].map(x => clean(x.textContent));
      const registration = badges.find(x => /^\d+(\.\d+)+$/.test(x));
      if (!name || !registration) throw new Error('Não foi possível identificar nome e matrícula de um aluno.');
      const cells = [...rows[i].children];
      if (cells.length !== headers.length) throw new Error('As colunas de aulas não correspondem à tabela.');
      const official = badges.find(x => /^Presença:/.test(x)) || 'Percentual SIG indisponível';
      return { name, registration, official, node, row: rows[i], cells, key: `${registration}|${name}` };
    });
    if (new Set(records.map(x => x.key)).size !== records.length) throw new Error('Há alunos duplicados na listagem.');
    const lessons = headers.map(x => clean(x.textContent));
    const dates = headers.map(x => clean(x.querySelector('.data-aula')?.textContent) || clean(x.textContent).match(/\b\d{2}\/\d{2}\/\d{4}\b/)?.[0] || 'Sem data');
    const signature = `${location.href}|${records.map(x => x.key).join(';')}|${lessons.join(';')}`;
    return { records, lessons, dates, signature, table };
  }
  const host = document.createElement('div');
  host.id = HOST;
  host.style.cssText = 'all:initial;position:fixed;left:20px;top:20px;z-index:2147483647';
  const shadow = host.attachShadow({ mode: 'open' });
  shadow.innerHTML = `
    <style>
      :host{color-scheme:light}[hidden]{display:none!important}*{box-sizing:border-box}section{width:440px;max-width:calc(100vw - 40px);max-height:calc(100vh - 40px);overflow:auto;font:14px/1.5 system-ui,sans-serif;color:#203047;background:#fff;border:1px solid #cbd5e1;border-radius:16px;box-shadow:0 16px 60px #13243d40;padding:22px}
      header{display:flex;justify-content:space-between;align-items:center}h2{font-size:19px;margin:0}p{color:#516176;margin:10px 0}label{display:block;margin:14px 0 5px;font-weight:600}select,button,input{font:inherit}input[type=search],input[type=date]{padding:8px;border:1px solid #b6c4d5;border-radius:7px;max-width:100%}input[type=search]{width:100%}.tools{display:flex;gap:6px;flex-wrap:wrap;margin:8px 0}.tools button{padding:5px 9px}.scroll{max-height:155px;overflow:auto;border:1px solid #dbe3ed;border-radius:7px;padding:0 10px 10px}.count{color:#516176;font-size:12px}fieldset{border:0;margin:12px 0;padding:0}legend{font-weight:600}table{border-collapse:collapse;width:100%;font-size:12px}th,td{text-align:left;vertical-align:top;padding:7px 4px;border-bottom:1px solid #dbe3ed}#summary{overflow:auto;max-height:240px}#statistics{margin-top:14px}#statistics h3{font-size:15px;margin:8px 0}select{width:100%;padding:9px;border:1px solid #b6c4d5;border-radius:7px;background:#fff;color:#203047}button{cursor:pointer;border:0;border-radius:7px;padding:10px 13px;background:#edf2f8;color:#203047}button:disabled{opacity:.5;cursor:default}button:focus-visible,select:focus-visible,input:focus-visible{outline:3px solid #f5a623;outline-offset:2px}#close{padding:3px 9px;font-size:22px}#apply,#auto-start{width:100%;background:#0067bd;color:white;font-weight:650;margin-top:14px}#refresh{width:100%;margin-top:9px}.check{display:flex;align-items:flex-start;gap:8px;font-weight:400}.check input{margin-top:5px}#lessons{max-height:140px;overflow:auto;border:1px solid #dbe3ed;border-radius:7px;padding:0 10px 10px}#status{white-space:pre-line;background:#edf4fb;padding:10px;border-radius:7px;margin-top:12px}small{color:#516176;display:block;margin-top:10px}
    </style>
    <section aria-label="Preenchimento de frequência"><header><h2>Frequência SIG</h2><button id="close" aria-label="Fechar painel">×</button></header>
    <p>Selecione os alunos e escolha como lançar a frequência.</p>
    <label for="mode">Modo de preenchimento</label><select id="mode"><option value="automatic">Automático: selecionar aulas, preencher e confirmar</option><option value="manual">Manual: preencher aulas carregadas</option></select>
    <fieldset><legend>Alunos da página atual</legend>
    <input id="search" type="search" placeholder="Buscar por nome ou matrícula" aria-label="Buscar alunos">
    <div class="tools"><button id="students-all">Selecionar todos</button><button id="students-none">Limpar seleção</button></div>
    <div id="students" class="scroll"></div><div id="student-count" class="count"></div></fieldset>
    <label class="check"><input id="overwrite" type="checkbox">Substituir presenças e faltas já preenchidas</label>
    <small>Justificativas, abonos e campos bloqueados são preservados. “Todos” inclui apenas a página atual, com os filtros do SIG.</small>
    <button id="refresh">Atualizar alunos e aulas</button>
    <fieldset id="automatic-controls"><legend>Selecionar aulas e confirmar automaticamente</legend>
    <small>Leia as aulas disponíveis no seletor do SIG, marque as desejadas e escolha os alunos acima. Este modo lança <b>presença</b> e <b>salva cada aula</b> antes de avançar. Salve ou descarte suas edições manuais antes de iniciar. Desative “Ocultar alunos com todas as Frequências informadas” no SIG.</small>
    <div class="tools"><button id="auto-load">Ler todas as aulas</button><button id="auto-current">Usar aulas marcadas no SIG</button></div>
    <div class="tools"><button id="auto-all">Marcar todas</button><button id="auto-none">Limpar aulas</button><button id="auto-range">Selecionar intervalo</button></div>
    <div class="tools"><input id="auto-from" type="date" aria-label="Data inicial do percurso automático"><input id="auto-to" type="date" aria-label="Data final do percurso automático"></div>
    <div id="auto-lessons" class="scroll"></div><div id="auto-count" class="count"></div>
    <button id="auto-start">Iniciar: presença e Confirmar Frequência</button><button id="auto-stop" disabled>Parar</button>
    <div id="auto-log" role="status" aria-live="polite"></div></fieldset>
    <div id="manual-controls" hidden>
    <fieldset><legend>Dias de aula carregados</legend>
    <small>Carregue os dias desejados em “Seleção de Aulas” no SIG e clique em Atualizar alunos e aulas. Cada dia abaixo inclui todas as suas aulas carregadas.</small>
    <div class="tools"><button id="days-all">Todos os dias</button><button id="days-none">Limpar dias</button></div>
    <div class="tools"><input id="from" type="date" aria-label="Data inicial"><input id="to" type="date" aria-label="Data final"><button id="range">Selecionar intervalo</button></div>
    <div id="lessons"></div><div id="lesson-count" class="count"></div></fieldset>
    <label for="value">Frequência</label><select id="value"><option value="P">P · Presença</option><option value="F">F · Falta</option></select>
    <button id="apply" disabled>Preencher frequência</button>
    </div>
    <div id="status" role="status" aria-live="polite"></div>
    <div id="statistics"><h3>Presença nos dias selecionados</h3><button id="calculate">Recalcular percentual</button><small>P ÷ (P + F + J + A) × 100. Tempos vazios e sem matrícula ficam fora do cálculo. J e A são exibidos separadamente e não contam como presença neste indicador. O percentual oficial segue as regras do SIG.</small><div id="summary" aria-live="polite"></div></div>
    <small>No preenchimento manual, revise os lançamentos e clique em <b>Confirmar Frequência</b> no SIG. O modo automático confirma cada aula durante o percurso.</small></section>`;
  document.documentElement.append(host);
  const $ = id => shadow.getElementById(id);
  let snapshot;
  let busy = false;
  let cancelled = false;
  let autoStop = false;
  let availableLessons = [];
  const message = text => { $('status').textContent = text; };
  const checkedStudents = () => new Set([...$('students').querySelectorAll('input:checked')].map(x => x.value));
  const checkedLessons = () => new Set([...$('lessons').querySelectorAll('input[data-lesson]:checked')].map(x => Number(x.value)));
  function counts() {
    $('student-count').textContent = `${checkedStudents().size} de ${snapshot?.records.length || 0} alunos selecionados`;
    const inputs = [...$('lessons').querySelectorAll('input[data-lesson]:checked')];
    $('lesson-count').textContent = `${new Set(inputs.map(x => x.dataset.date)).size} dias · ${inputs.length} aulas selecionadas`;
  }
  function calculate() {
    counts();
    $('summary').replaceChildren();
    if (!snapshot) return;
    try {
      const current = readPage();
      if (current.signature !== snapshot.signature) throw new Error('A tela mudou. Atualize alunos e aulas para recalcular.');
      const students = checkedStudents(), lessons = checkedLessons();
      if (!students.size || !lessons.size) {
        $('summary').textContent = 'Selecione alunos e dias para calcular.'; return;
      }
      const table = document.createElement('table');
      const head = table.createTHead().insertRow();
      for (const text of ['Aluno / matrícula', 'Presença calculada', 'Contagem / percentual SIG']) {
        const th = document.createElement('th'); th.textContent = text; head.append(th);
      }
      const body = table.createTBody();
      const total = { P: 0, F: 0, J: 0, A: 0, pending: 0, excluded: 0 };
      function append(name, values, official) {
        const informed = values.P + values.F + values.J + values.A;
        const percentage = informed ? `${(100 * values.P / informed).toLocaleString('pt-BR', {maximumFractionDigits: 2})}%` : 'Sem registros';
        const row = body.insertRow();
        for (const text of [name, `${percentage} (${values.P}/${informed})`, `P: ${values.P} · F: ${values.F} · J: ${values.J} · A: ${values.A} · Vazios: ${values.pending} · Sem matrícula/outros: ${values.excluded}. ${official}`]) row.insertCell().textContent = text;
      }
      for (const record of current.records.filter(x => students.has(x.key))) {
        const values = { P: 0, F: 0, J: 0, A: 0, pending: 0, excluded: 0 };
        record.cells.forEach((cell, index) => {
          if (!lessons.has(index)) return;
          // Inclui registros bloqueados e ocultados por já estarem informados: continuam sendo dados do período.
          for (const button of cell.querySelectorAll(buttonSelector)) {
            const value = state(button);
            values[value === '' ? 'pending' : value === 'locked' ? 'excluded' : value]++;
          }
        });
        for (const key of Object.keys(total)) total[key] += values[key];
        append(`${record.name} · ${record.registration}`, values, `${record.official} (informado pelo SIG; pode incluir outros dias e só atualizar após salvar).`);
      }
      append('Total dos alunos selecionados', total, 'Percentual ponderado pelos tempos informados.');
      $('summary').append(table);
    } catch (error) { $('summary').textContent = error.message; }
  }
  function refresh() {
    const previousStudents = snapshot ? checkedStudents() : null;
    const previousLessons = snapshot ? new Set([...$('lessons').querySelectorAll('input[data-lesson]:checked')].map(x => x.dataset.lesson)) : null;
    try {
      snapshot = readPage();
      $('students').replaceChildren();
      for (const record of snapshot.records) {
        const label = document.createElement('label'); label.className = 'check';
        label.dataset.search = `${record.name} ${record.registration}`.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
        const input = document.createElement('input'); input.type = 'checkbox'; input.value = record.key;
        input.checked = previousStudents === null || previousStudents.has(record.key);
        label.append(input, document.createTextNode(`${record.name} · ${record.registration}`)); $('students').append(label);
      }
      $('lessons').replaceChildren();
      const days = new Map();
      snapshot.lessons.forEach((text, i) => {
        const date = snapshot.dates[i];
        if (!days.has(date)) {
          const group = document.createElement('div');
          const label = document.createElement('label'); label.className = 'check';
          const toggle = document.createElement('input'); toggle.type = 'checkbox'; toggle.dataset.day = date;
          label.append(toggle, document.createTextNode(date)); group.append(label);
          $('lessons').append(group); days.set(date, { group, toggle });
          toggle.onchange = () => {
            for (const input of group.querySelectorAll('input[data-lesson]')) input.checked = toggle.checked;
            updateDays(); calculate();
          };
        }
        const label = document.createElement('label'); label.className = 'check'; label.style.marginLeft = '20px';
        const input = document.createElement('input'); input.type = 'checkbox'; input.value = String(i); input.dataset.lesson = text; input.dataset.date = date;
        input.checked = previousLessons === null || previousLessons.has(text);
        label.append(input, document.createTextNode(text)); days.get(date).group.append(label);
      });
      $('search').dispatchEvent(new Event('input'));
      updateDays();
      $('apply').disabled = false;
      const editable = snapshot.table.querySelectorAll(`${buttonSelector}:not(:disabled)`).length;
      message(`${snapshot.records.length} alunos · ${snapshot.lessons.length} aulas carregadas.\n${editable ? 'Selecione o escopo e preencha.' : 'Todos os campos estão bloqueados pelo SIG. Selecione uma aula liberada no sistema.'}`);
      calculate();
    } catch (error) { snapshot = null; $('apply').disabled = true; message(error.message); $('summary').replaceChildren(); counts(); }
  }
  function updateDays() {
    for (const toggle of $('lessons').querySelectorAll('input[data-day]')) {
      const inputs = [...toggle.parentElement.parentElement.querySelectorAll('input[data-lesson]')];
      toggle.checked = inputs.every(x => x.checked);
      toggle.indeterminate = !toggle.checked && inputs.some(x => x.checked);
    }
  }
  $('search').oninput = () => {
    const query = $('search').value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
    for (const label of $('students').children) label.hidden = !label.dataset.search.includes(query);
  };
  for (const [id, container, checked] of [['students-all','students',true],['students-none','students',false],['days-all','lessons',true],['days-none','lessons',false]]) {
    $(id).onclick = () => {
      for (const input of $(container).querySelectorAll('input')) input.checked = checked;
      updateDays(); calculate();
    };
  }
  $('students').onchange = calculate;
  $('lessons').onchange = () => { updateDays(); calculate(); };
  $('calculate').onclick = calculate;
  $('range').onclick = () => {
    const from = $('from').value, to = $('to').value;
    if (!from && !to) { message('Informe a data inicial ou final do intervalo.'); return; }
    if (from && to && from > to) { message('A data inicial deve ser anterior ou igual à data final.'); return; }
    for (const input of $('lessons').querySelectorAll('input[data-lesson]')) {
      const parts = input.dataset.date.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
      const iso = parts ? `${parts[3]}-${parts[2]}-${parts[1]}` : null;
      input.checked = !!iso && (!from || iso >= from) && (!to || iso <= to);
    }
    updateDays(); calculate();
    message('Intervalo aplicado aos dias já carregados no SIG.');
  };
  const auto = globalThis.sigFrequencyAutomatic;
  function setBusy(value, automatic = false) {
    busy = value;
    for (const el of shadow.querySelectorAll('select,input,button:not(#close):not(#auto-stop)')) el.disabled = value;
    $('auto-stop').disabled = !value || !automatic;
    if (!snapshot) $('apply').disabled = true;
  }
  function autoContext() {
    const route = location.href;
    const root = document.querySelector(rootSelector);
    return {
      guard() {
        if (location.href !== route) throw new Error('O endereço do diário mudou. Operação interrompida.');
        if (document.querySelector(rootSelector) !== root) throw new Error('A página do diário mudou. Operação interrompida.');
      },
      stopped: () => cancelled || autoStop,
      readPage, state, visible,
      overwrite: $('overwrite').checked,
      log: text => message(text),
      completed(entry) {
        const line = document.createElement('p');
        line.textContent = `${entry.lesson}: ${entry.changed} tempos salvos; ${entry.skipped} preservados/bloqueados${entry.saved ? '' : ' (sem alterações)'}.`;
        $('auto-log').append(line);
      }
    };
  }
  function autoCounts() {
    $('auto-count').textContent = `${$('auto-lessons').querySelectorAll('input:checked').length} de ${availableLessons.length} aulas selecionadas`;
  }
  async function loadAutomatic(onlySelected = false) {
    if (busy) return;
    autoStop = false;
    setBusy(true);
    try {
      if (!auto) throw new Error('Recarregue a extensão e a aba do SIG para ativar o modo automático.');
      const list = await auto.options(autoContext());
      availableLessons = list.map(({key,label,disabled}) => ({key,label,disabled}));
      $('auto-lessons').replaceChildren();
      for (const lesson of availableLessons) {
        const label = document.createElement('label'); label.className = 'check';
        const input = document.createElement('input'); input.type = 'checkbox'; input.value = lesson.key; input.dataset.locked = String(lesson.disabled);
        input.checked = !lesson.disabled && (!onlySelected || list.find(x => x.key === lesson.key)?.selected);
        label.append(input, document.createTextNode(lesson.label + (lesson.disabled ? ' (bloqueada)' : '')));
        $('auto-lessons').append(label);
      }
      const dropdown = document.querySelector('sig-opcoes-listagem-frequencia-ensino-superior ss-multiselect-dropdown');
      if (dropdown.querySelector('.dropdown-menu')) dropdown.querySelector('button.dropdown-toggle').click();
      autoCounts();
      message('Aulas lidas sem alterar a seleção do SIG. Revise os alunos e as aulas antes de iniciar o preenchimento e salvamento automático.');
    } catch (error) { message(error.message); }
    finally { setBusy(false); for (const input of $('auto-lessons').querySelectorAll('[data-locked="true"]')) input.disabled = true; }
  }
  $('auto-load').onclick = () => loadAutomatic(false);
  $('auto-current').onclick = () => loadAutomatic(true);
  $('mode').onchange = () => {
    $('manual-controls').hidden = $('mode').value !== 'manual';
    $('automatic-controls').hidden = $('mode').value !== 'automatic';
  };
  $('auto-lessons').onchange = autoCounts;
  for (const [id, checked] of [['auto-all',true],['auto-none',false]]) $(id).onclick = () => {
    for (const input of $('auto-lessons').querySelectorAll('input')) input.checked = checked && input.dataset.locked !== 'true';
    autoCounts();
  };
  $('auto-range').onclick = () => {
    const from = $('auto-from').value, to = $('auto-to').value;
    if ((!from && !to) || (from && to && from > to)) { message('Informe um intervalo de datas válido no modo automático.'); return; }
    for (const input of $('auto-lessons').querySelectorAll('input')) {
      const [,date] = input.value.split('|');
      const [day,month,year] = date.split('/'); const iso = `${year}-${month}-${day}`;
      input.checked = input.dataset.locked !== 'true' && (!from || iso >= from) && (!to || iso <= to);
    }
    autoCounts();
  };
  $('auto-stop').onclick = () => { autoStop = true; message('Parada solicitada. Se houver um salvamento em andamento, aguardando a resposta do SIG.'); };
  $('auto-start').onclick = async () => {
    if (busy) return;
    const students = checkedStudents();
    const keys = new Set([...$('auto-lessons').querySelectorAll('input:checked')].map(x => x.value));
    const lessons = availableLessons.filter(x => keys.has(x.key) && !x.disabled);
    if (!students.size || !lessons.length) { message('Selecione pelo menos um aluno e leia/marque as aulas do modo automático.'); return; }
    autoStop = false; setBusy(true, true);
    $('auto-log').replaceChildren();
    let completed = 0;
    try {
      if (!auto) throw new Error('Recarregue a extensão e a aba do SIG.');
      const current = readPage();
      if (!snapshot || current.signature !== snapshot.signature) throw new Error('Atualize alunos e aulas antes de iniciar.');
      const hiddenCompleted = document.getElementById('ocultarFrequenciasJaInformadas')?.closest('label')?.querySelector('input');
      if (hiddenCompleted?.checked) throw new Error('Desative “Ocultar alunos com todas as Frequências informadas” no SIG e atualize o painel antes de iniciar.');
      if (document.querySelector(`${rootSelector} sig-card-frequencia-ensino-superior .ng-dirty`)) throw new Error('Existem lançamentos pendentes na tela. Confirme ou descarte essas alterações no SIG e atualize o painel antes de iniciar.');
      const context = autoContext();
      const onCompleted = context.completed;
      context.completed = entry => { completed++; onCompleted(entry); };
      await auto.run(context, lessons, students);
      refresh();
      message(`${autoStop || cancelled ? 'Operação parada' : 'Percurso concluído'}: ${completed} de ${lessons.length} aulas processadas. Consulte o relatório de salvamento. A seleção do SIG permanece na última aula visitada.`);
    } catch (error) {
      refresh();
      message(`${error.message}\n${completed} aulas processadas. Não será feita nova tentativa automática. Confira a aula atual e o relatório antes de continuar.`);
    } finally {
      setBusy(false);
      for (const input of $('auto-lessons').querySelectorAll('[data-locked="true"]')) input.disabled = true;
    }
  };
  $('close').onclick = () => { cancelled = true; host.remove(); };
  $('refresh').onclick = refresh;
  $('apply').onclick = async () => {
    if (busy || !snapshot) return;
    setBusy(true);
    let changed = 0, skipped = 0;
    try {
      const current = readPage();
      if (current.signature !== snapshot.signature) throw new Error('A turma, página ou seleção de aulas mudou. Atualize o painel antes de preencher.');
      const selected = checkedLessons();
      if (!selected.size) throw new Error('Selecione pelo menos uma aula.');
      const target = $('value').value;
      const overwrite = $('overwrite').checked;
      const students = checkedStudents();
      const records = current.records.filter(x => students.has(x.key));
      if (!records.length) throw new Error('Selecione pelo menos um aluno da página atual.');
      const plan = records.flatMap(record => record.cells.flatMap((cell, index) => selected.has(index)
        ? [...cell.querySelectorAll(buttonSelector)].map(button => ({ button, record })) : []));
      for (const { button, record } of plan) {
        if (cancelled) break;
        const now = readPage();
        if (now.signature !== current.signature || !button.isConnected || !record.node.isConnected || !record.row.isConnected || !record.row.contains(button)) {
          throw new Error('A tela mudou durante o preenchimento. Operação interrompida; revise os lançamentos.');
        }
        let value = state(button);
        if (!visible(button) || button.disabled || !['', 'P', 'F'].includes(value) || value === target || (!overwrite && value !== '')) { skipped++; continue; }
        for (let clicks = 0; clicks < 2 && value !== target; clicks++) {
          if (button.disabled || !button.isConnected || cancelled) break;
          const previous = value;
          button.click();
          await new Promise(resolve => setTimeout(resolve, 35));
          value = state(button);
          if (value === previous || !['', 'P', 'F'].includes(value)) throw new Error('O SIG não respondeu como esperado ao clique. Revise os lançamentos antes de continuar.');
        }
        if (value !== target) throw new Error('Não foi possível concluir um lançamento. Revise a frequência na tela.');
        changed++;
        message(`Preenchendo: ${changed} tempos alterados…`);
      }
      message(`${changed} tempos de aula preenchidos; ${skipped} preservados ou bloqueados.\n${changed ? 'Revise e clique em Confirmar Frequência no SIG para salvar.' : 'Nenhuma alteração realizada. Verifique as aulas selecionadas e os bloqueios do SIG.'}`);
    } catch (error) { message(`${error.message}\n${changed} tempos concluídos nesta operação. Nenhum salvamento automático foi solicitado.`); }
    finally {
      setBusy(false);
      if (!snapshot) $('apply').disabled = true;
      calculate();
    }
  };
  refresh();
})();
