// Executada na aba da turma para usar a sessão já aberta no Geekie One.
async function coletar() {
  try {
    if (location.origin !== "https://one.geekie.com.br") throw Error("Abra a turma no Geekie One online.");
    const tab = document.querySelector('[data-testid="tab-selector-Atividades"]');
    const card = [...document.querySelectorAll("[aria-label]")].find(el =>
      /ir para o\s+relatório/i.test(el.getAttribute("aria-label")));
    function ancestrais(el) {
      if (!el) return [];
      const chave = Object.keys(el).find(k => /^__react(Fiber|InternalInstance)\$/.test(k));
      const lista = [];
      for (let f = el[chave]; f; f = f.return) lista.push(f.memoizedProps || {});
      return lista;
    }
    const exportar = [...document.querySelectorAll("button,[role=button],div")].find(el =>
      !el.childElementCount && el.textContent.trim() === "Exportar planilha");
    const props = [...ancestrais(exportar), ...ancestrais(card), ...ancestrais(tab)];
    const turma = props.map(p => p.activity?.syllabusId || p.syllabusId || p.syllabus?.id).find(Boolean);
    const store = props.map(p => p.store || p.value?.store).find(s => typeof s?.getState === "function");
    if (!turma || !store) throw Error("Abra a guia Atividades da turma e aguarde o carregamento.");
    async function ler(caminho) {
      const usuario = store.getState().user;
      if (!usuario?.token) throw Error("Entre novamente no Geekie One.");
      const resp = await fetch("https://platform.api.geekielab.com.br" + caminho, {
        headers: {Authorization: usuario.token}, redirect: "error"
      });
      if (!resp.ok) throw Error("O Geekie One respondeu com HTTP " + resp.status + ".");
      return resp.json();
    }
    const state = store.getState();
    const fontes = [
      ...Object.values(state.activitiesResource || {}),
      state.coordinatorActivitiesResource?.[turma]
    ].filter(r => r?.status === "success" && r.data);
    if (!fontes.length) throw Error("Aguarde a lista de atividades carregar na guia Atividades e tente novamente.");
    const atividades = new Map();
    for (const fonte of fontes) {
      for (const a of Object.values(fonte.data)) {
        if (String(a.syllabusId) !== String(turma) || a.isDraft || !a.hasExceededDeadline ||
            (a.googleDriveUri && !a.startDate && !a.endDate)) continue;
        atividades.set(String(a.id), a);
      }
    }
    const nomes = new Map();
    for (const recurso of [state.studentsWithDeletedResource, state.studentsResource]) {
      for (const aluno of Object.values(recurso?.data || {})) {
        if (aluno.membershipId != null && aluno.fullName) nomes.set(String(aluno.membershipId), aluno.fullName);
      }
    }
    const alunos = new Map();
    for (const [id, atividade] of atividades) {
      try {
        const titulo = (atividade.title || "").normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
        const avaliativa = /\b(?:(?:auto|re)?avalia(?:cao|coes|tiv[oa]s?)|provas?|simulados?|testes?)\b/.test(titulo);
        const local = atividade.assignedStudentsByDeliveryInfo;
        let grupos = {delivered: local?.delivered, not_delivered: local?.notDelivered};
        if (![grupos.delivered, grupos.not_delivered].every(ids =>
          Array.isArray(ids) && ids.every(id => nomes.has(String(id))))) {
          const rel = await ler("/activities/" + encodeURIComponent(id) + "/report");
          for (const s of rel._embedded.students) {
            if (s.full_name) nomes.set(String(s.member_id), s.full_name);
          }
          grupos = rel._embedded.assigned_students_by_delivery_info || grupos;
        }
        const tituloExibido = atividade.title?.trim() || "Atividade " + id;
        const vistos = new Set();
        for (const [grupo, coluna] of [["delivered", "sim"], ["not_delivered", "nao"]]) {
          if (!Array.isArray(grupos?.[grupo])) throw Error("Situação das entregas indisponível.");
          for (const aluno of new Set(grupos[grupo].map(String))) {
            if (vistos.has(aluno) || !nomes.get(aluno)) throw Error("Dados de participação inconsistentes.");
            vistos.add(aluno);
            const linha = alunos.get(aluno) || {nome: nomes.get(aluno), sim: 0, nao: 0, avaliacoes: 0, titulosRealizados: [], titulosNaoRealizados: []};
            linha[coluna]++;
            if (grupo === "delivered") {
              linha.titulosRealizados.push(tituloExibido);
              if (avaliativa) linha.avaliacoes++;
            } else {
              linha.titulosNaoRealizados.push(tituloExibido);
            }
            alunos.set(aluno, linha);
          }
        }
      } catch (erro) {
        throw Error("Falha na atividade “" + (atividade.title || id) + "”. " + erro.message);
      }
    }
    return {total: atividades.size, linhas: [...alunos.values()].sort((a,b) => a.nome.localeCompare(b.nome, "pt-BR"))};
  } catch (erro) {
    return {erro: erro.message};
  }
}
