const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const { JSDOM } = require(process.env.JSDOM_PATH || 'jsdom');
const source = fs.readFileSync('extensao-frequencia-sig/content.js', 'utf8');
function setup(html) {
  const dom = new JSDOM(html, { url: 'https://cloud.plataforma.senac.br/secretaria/#/diario/1/registro-de-frequencia', runScripts: 'outside-only', pretendToBeVisual: true });
  dom.window.eval(fs.readFileSync('extensao-frequencia-sig/automatic.js', 'utf8'));
  dom.window.eval(source);
  const panel = dom.window.document.getElementById('sig-frequencia-extension').shadowRoot;
  return { dom, panel, doc: dom.window.document };
}
function fixture(names = ['Ana', 'Bia'], dates = ['16/11/2026', '17/11/2026']) {
  return `<sig-listagem-frequencia-ensino-superior>${names.map((name,i) => `<sig-aluno-listagem-frequencia-ensino-superior><label class="ds-alunos">${name}</label><span class="badge">2026.1.${i}</span></sig-aluno-listagem-frequencia-ensino-superior>`).join('')}<table><thead><tr>${dates.map((date,i)=>`<th><sig-item-cabecalho-frequencia-ensino-superior><div class="nome-aula">Aula ${i+1}</div><div class="data-aula">${date}</div></sig-item-cabecalho-frequencia-ensino-superior></th>`).join('')}</tr></thead><tbody>${names.map(()=>`<tr>${dates.map(()=>`<td><sig-botao-frequencia-ensino-superior><button class="light"></button></sig-botao-frequencia-ensino-superior></td>`).join('')}</tr>`).join('')}</tbody></table></sig-listagem-frequencia-ensino-superior>`;
}
function wire(doc) {
  for (const button of doc.querySelectorAll('table button')) button.onclick = () => {
    button.textContent = ({ '': 'P', P: 'F', F: '' })[button.textContent];
    button.className = button.textContent ? '' : 'light';
  };
}
const states = doc => [...doc.querySelectorAll('table button')].map(x=>x.textContent);
test('arquivo real: 41 alunos e 123 tempos bloqueados, sem alterações', async () => {
  const { dom, panel, doc } = setup(fs.readFileSync('SIG - SECRETARIA_files/SIG - SECRETARIA.html','utf8'));
  let clicks = 0;
  doc.querySelectorAll('sig-botao-frequencia-ensino-superior button').forEach(x=>x.addEventListener('click',()=>clicks++));
  assert.equal(panel.querySelectorAll('#students input').length,41);
  assert.match(panel.querySelector('#status').textContent,/bloqueados/);
  await panel.querySelector('#apply').onclick();
  assert.equal(clicks,0);
  assert.match(panel.querySelector('#status').textContent,/123 preservados/);
  dom.window.close();
});
test('um aluno e uma aula: falta exige dois cliques e afeta apenas o alvo',async()=>{
  const {dom,panel,doc}=setup(fixture()); wire(doc);
  panel.querySelector('#students input').checked=false;
  panel.querySelector('#lessons input[data-lesson]').checked=false;
  panel.querySelector('#value').value='F';
  await panel.querySelector('#apply').onclick();
  assert.deepEqual(states(doc),['','','','F']); dom.window.close();
});
test('todos: preserva registros e justificativas; substituição é opcional',async()=>{
  const {dom,panel,doc}=setup(fixture()); wire(doc);
  const buttons=doc.querySelectorAll('table button');
  buttons[0].textContent='F'; buttons[1].textContent='J'; buttons[2].disabled=true;
  await panel.querySelector('#apply').onclick();
  assert.deepEqual(states(doc),['F','J','','P']);
  panel.querySelector('#overwrite').checked=true;
  await panel.querySelector('#apply').onclick();
  assert.deepEqual(states(doc),['P','J','','P']); dom.window.close();
});
test('mudança de aluno depois da leitura impede o preenchimento',async()=>{
  const {dom,panel,doc}=setup(fixture()); wire(doc);
  doc.querySelector('.ds-alunos').textContent='Outro aluno';
  await panel.querySelector('#apply').onclick();
  assert.deepEqual(states(doc),['','','','']);
  assert.match(panel.querySelector('#status').textContent,/mudou/); dom.window.close();
});
test('DOM sem aplicação ativa interrompe ao primeiro clique sem resposta',async()=>{
  const {dom,panel,doc}=setup(fixture());
  await panel.querySelector('#apply').onclick();
  assert.match(panel.querySelector('#status').textContent,/não respondeu/);
  assert.deepEqual(states(doc),['','','','']); dom.window.close();
});
test('reabrir não duplica painel e divergência nas linhas bloqueia ação',()=>{
  const {dom,panel,doc}=setup(fixture()); dom.window.eval(source);
  assert.equal(doc.querySelectorAll('#sig-frequencia-extension').length,1);
  doc.querySelector('tbody tr').remove(); panel.querySelector('#refresh').onclick();
  assert.equal(panel.querySelector('#apply').disabled,true); dom.window.close();
});

test('vários alunos e vários dias: aplica somente a interseção selecionada', async () => {
  const {dom,panel,doc}=setup(fixture(['Ana','Bia','Caio'],['16/11/2026','17/11/2026','18/11/2026'])); wire(doc);
  panel.querySelectorAll('#students input')[1].checked=false;
  panel.querySelectorAll('#lessons input[data-lesson]')[1].checked=false;
  await panel.querySelector('#apply').onclick();
  assert.deepEqual(states(doc),['P','','P','','','','P','','P']);
  assert.match(panel.querySelector('#student-count').textContent,/2 de 3/);
  assert.match(panel.querySelector('#summary').textContent,/100%/);
  dom.window.close();
});
test('intervalo seleciona todos os tempos/aulas do dia inclusive nos limites',async()=>{
  const {dom,panel,doc}=setup(fixture(['Ana'],['16/11/2026','17/11/2026','17/11/2026','18/11/2026'])); wire(doc);
  panel.querySelector('#from').value='2026-11-17'; panel.querySelector('#to').value='2026-11-17';
  panel.querySelector('#range').onclick();
  assert.deepEqual([...panel.querySelectorAll('#lessons input[data-lesson]')].map(x=>x.checked),[false,true,true,false]);
  await panel.querySelector('#apply').onclick();
  assert.deepEqual(states(doc),['','P','P','']); dom.window.close();
});
test('percentual: contagem por tempo, vazios excluídos e valores oficiais separados',()=>{
  const {dom,panel,doc}=setup(fixture(['Ana'],['16/11/2026','17/11/2026','18/11/2026','19/11/2026','20/11/2026','21/11/2026']));
  const buttons=doc.querySelectorAll('table button');
  for (const [i,text] of ['P','P','F','J','A',''].entries()) buttons[i].textContent=text;
  buttons[0].disabled=true; // Bloqueio de edição não exclui um registro do cálculo.
  panel.querySelector('#calculate').onclick();
  const cells=panel.querySelectorAll('#summary tbody tr:first-child td');
  assert.equal(cells[1].textContent,'40% (2/5)');
  assert.match(cells[2].textContent,/Vazios: 1/);
  assert.match(cells[2].textContent,/J: 1 · A: 1/);
  dom.window.close();
});
test('percentual agregado é ponderado pelos tempos informados',()=>{
  const {dom,panel,doc}=setup(fixture());
  const buttons=doc.querySelectorAll('table button');
  buttons[0].textContent='P'; buttons[2].textContent='F'; buttons[3].textContent='F';
  panel.querySelector('#calculate').onclick();
  const rows=panel.querySelectorAll('#summary tbody tr');
  assert.equal(rows[0].cells[1].textContent,'100% (1/1)');
  assert.equal(rows[1].cells[1].textContent,'0% (0/2)');
  assert.equal(rows[2].cells[1].textContent,'33,33% (1/3)'); dom.window.close();
});
test('seleção vazia não altera dados; pesquisa não muda os alunos selecionados',async()=>{
  const {dom,panel,doc}=setup(fixture()); wire(doc);
  panel.querySelector('#search').value='bia'; panel.querySelector('#search').oninput();
  assert.equal(panel.querySelector('#students label').hidden,true);
  assert.equal(panel.querySelectorAll('#students input:checked').length,2);
  panel.querySelector('#students-none').onclick();
  await panel.querySelector('#apply').onclick();
  assert.deepEqual(states(doc),['','','','']);
  assert.match(panel.querySelector('#status').textContent,/Selecione pelo menos um aluno/);
  assert.match(panel.querySelector('#summary').textContent,/Selecione alunos e dias/);
  dom.window.close();
});
test('grupo de dia seleciona todas suas aulas e atualização preserva escolhas',()=>{
  const {dom,panel}=setup(fixture(['Ana','Bia'],['16/11/2026','16/11/2026','17/11/2026']));
  panel.querySelector('#days-none').onclick();
  const day=panel.querySelector('input[data-day]'); day.checked=true; day.onchange();
  panel.querySelector('#students input').checked=false;
  panel.querySelector('#refresh').onclick();
  assert.deepEqual([...panel.querySelectorAll('input[data-lesson]')].map(x=>x.checked),[true,true,false]);
  assert.deepEqual([...panel.querySelectorAll('#students input')].map(x=>x.checked),[false,true]); dom.window.close();
});

function automaticFixture({ reject = false, stopAfterSave = false, missingStudent = false, dirty = false, persist = true, checkboxMenu = false, initialSelection = [0] } = {}) {
  const {dom,panel,doc}=setup(fixture());
  const w=dom.window;
  const lessons = ['Aula 1 - 16/11/2026','Aula 2 - 17/11/2026','Aula 3 - 18/11/2026'];
  const selected=new Set(initialSelection);
  const saved=new Map([[0,['','']],[1,['','']],[2,['','']]]);
  const confirmations=[];
  const root=doc.querySelector('sig-listagem-frequencia-ensino-superior');
  const options=doc.createElement('sig-opcoes-listagem-frequencia-ensino-superior');
  options.innerHTML='<label><input type="checkbox"><span id="ocultarFrequenciasJaInformadas"></span></label><ss-multiselect-dropdown><button class="dropdown-toggle">Seleção de Aulas</button></ss-multiselect-dropdown>';
  root.prepend(options);
  const dropdown=options.querySelector('ss-multiselect-dropdown');
  function renderMenu() {
    dropdown.querySelector('.dropdown-menu')?.remove();
    const menu=doc.createElement('div'); menu.className='dropdown-menu';
    lessons.forEach((text,i)=>{
      const item=doc.createElement('a'); item.className='dropdown-item'+(selected.has(i)?' active':''); item.textContent=text;
      if (checkboxMenu) {
        item.classList.remove('active');
        const checkbox=doc.createElement('input'); checkbox.type='checkbox'; checkbox.checked=selected.has(i); item.prepend(checkbox);
      }
      item.onclick=event=>{
        event.preventDefault();
        if (selected.has(i)) selected.delete(i); else selected.add(i);
        renderMenu();
        // Carregamento assíncrono: nunca deve preencher a tabela antiga.
        root.querySelector('table').innerHTML='';
        w.setTimeout(renderTable,30);
      };
      menu.append(item);
    });
    dropdown.append(menu);
  }
  dropdown.querySelector('button').onclick=()=>dropdown.querySelector('.dropdown-menu') ? dropdown.querySelector('.dropdown-menu').remove() : renderMenu();
  function renderTable() {
    const indices=[...selected];
    const table=root.querySelector('table');
    table.innerHTML='<thead><tr>'+indices.map(i=>`<th><sig-item-cabecalho-frequencia-ensino-superior>Aula ${i+1} <span class="data-aula">${lessons[i].slice(-10)}</span></sig-item-cabecalho-frequencia-ensino-superior></th>`).join('')+'</tr></thead><tbody>'+[0,1].map(student=>'<tr>'+indices.map(i=>`<td><sig-card-frequencia-ensino-superior><form><sig-botao-frequencia-ensino-superior><button type="button" class="${saved.get(i)[student] ? '' : 'light'}">${saved.get(i)[student]}</button></sig-botao-frequencia-ensino-superior></form></sig-card-frequencia-ensino-superior></td>`).join('')+'</tr>').join('')+'</tbody>';
    wire(doc);
    if (missingStudent && selected.has(1)) root.querySelector('.ds-alunos').textContent='Outra pessoa';
  }
  renderTable();
  const actions=doc.createElement('sig-botoes-listagem-frequencia-ensino-superior');
  actions.innerHTML='<button>Confirmar Frequência</button>';
  root.append(actions);
  actions.querySelector('button').onclick=()=>{
    const index=[...selected][0]; confirmations.push(index);
    w.setTimeout(()=>{
      const popup=doc.createElement('div');popup.className='swal2-popup';
      if (reject) popup.innerHTML='<div class="swal2-warning"></div><p>Não foi possível salvar</p>';
      else {
        if (persist) saved.set(index,[...doc.querySelectorAll('tbody tr')].map(row=>row.querySelector('button').textContent));
        renderTable();
        popup.innerHTML='<div class="swal2-success"></div><div class="swal2-warning" style="display:none"></div><p>Salvo com sucesso</p>';
      }
      doc.body.append(popup);
      if (stopAfterSave) panel.querySelector('#auto-stop').onclick();
      if (!reject) w.setTimeout(()=>popup.remove(),100);
    },30);
  };
  panel.querySelector('#refresh').onclick();
  panel.querySelectorAll('#students input')[1].checked=false;
  if (dirty) root.querySelector('form').classList.add('ng-dirty');
  return {dom,panel,doc,selected,saved,confirmations};
}
test('automático: lê aulas e percorre/salva cada uma apenas para o aluno escolhido',async()=>{
  const {dom,panel,saved,confirmations}=automaticFixture();
  await panel.querySelector('#auto-load').onclick();
  assert.equal(panel.querySelectorAll('#auto-lessons input').length,3);
  await panel.querySelector('#auto-start').onclick();
  assert.deepEqual(confirmations,[0,1,2],panel.querySelector('#status').textContent);
  assert.deepEqual([...saved.values()],[['P',''],['P',''],['P','']]);
  assert.equal(panel.querySelectorAll('#auto-log p').length,3);
  assert.match(panel.querySelector('#status').textContent,/Percurso concluído: 3/);
  dom.window.close();
});
test('automático: falha ao salvar interrompe antes de mudar para outra aula',async()=>{
  const {dom,panel,selected,confirmations}=automaticFixture({reject:true});
  await panel.querySelector('#auto-load').onclick();
  await panel.querySelector('#auto-start').onclick();
  assert.deepEqual(confirmations,[0]); assert.deepEqual([...selected],[0]);
  assert.match(panel.querySelector('#status').textContent,/recusou/);
  assert.equal(panel.querySelectorAll('#auto-log p').length,0);
  dom.window.close();
});
test('automático: parar durante salvamento aguarda confirmação e não avança',async()=>{
  const {dom,panel,confirmations,saved}=automaticFixture({stopAfterSave:true});
  await panel.querySelector('#auto-load').onclick();
  await panel.querySelector('#auto-start').onclick();
  assert.deepEqual(confirmations,[0]); assert.deepEqual(saved.get(0),['P','']);
  assert.match(panel.querySelector('#status').textContent,/Operação parada: 1/);
  dom.window.close();
});
test('automático: aluno ausente em outra aula interrompe sem trocar a identidade',async()=>{
  const {dom,panel,confirmations,saved}=automaticFixture({missingStudent:true});
  await panel.querySelector('#auto-load').onclick();
  await panel.querySelector('#auto-start').onclick();
  assert.deepEqual(confirmations,[0]); assert.deepEqual(saved.get(1),['','']);
  assert.match(panel.querySelector('#status').textContent,/Um aluno selecionado não está/);
  dom.window.close();
});
test('automático: edições pendentes impedem a troca de aula e o salvamento',async()=>{
  const {dom,panel,confirmations}=automaticFixture({dirty:true});
  await panel.querySelector('#auto-load').onclick();
  await panel.querySelector('#auto-start').onclick();
  assert.deepEqual(confirmations,[]);
  assert.match(panel.querySelector('#status').textContent,/lançamentos pendentes/);
  dom.window.close();
});

test('automático: mensagem de sucesso sem presença persistida não permite avançar',async()=>{
  const {dom,panel,confirmations,saved}=automaticFixture({persist:false});
  await panel.querySelector('#auto-load').onclick();
  await panel.querySelector('#auto-start').onclick();
  assert.deepEqual(confirmations,[0]); assert.deepEqual(saved.get(0),['','']);
  assert.equal(panel.querySelectorAll('#auto-log p').length,0);
  assert.match(panel.querySelector('#status').textContent,/Tempo esgotado/);
  dom.window.close();
});
test('automático: usa intervalo para percorrer somente aulas marcadas',async()=>{
  const {dom,panel,confirmations,saved}=automaticFixture();
  await panel.querySelector('#auto-load').onclick();
  panel.querySelector('#auto-from').value='2026-11-17'; panel.querySelector('#auto-to').value='2026-11-18';
  panel.querySelector('#auto-range').onclick();
  await panel.querySelector('#auto-start').onclick();
  assert.deepEqual(confirmations,[1,2]); assert.deepEqual(saved.get(0),['','']);
  assert.deepEqual(saved.get(1),['P','']); dom.window.close();
});

test('seletor com checkboxes: importa aulas marcadas no SIG e confirma só elas',async()=>{
  const {dom,panel,confirmations,saved}=automaticFixture({checkboxMenu:true,initialSelection:[0,1]});
  assert.equal(panel.querySelector('#mode').value,'automatic');
  assert.equal(panel.querySelector('#manual-controls').hidden,true);
  await panel.querySelector('#auto-current').onclick();
  assert.deepEqual([...panel.querySelectorAll('#auto-lessons input')].map(x=>x.checked),[true,true,false]);
  await panel.querySelector('#auto-start').onclick();
  assert.deepEqual(confirmations,[0,1],panel.querySelector('#status').textContent);
  assert.deepEqual(saved.get(0),['P','']); assert.deepEqual(saved.get(1),['P','']); assert.deepEqual(saved.get(2),['','']);
  dom.window.close();
});
