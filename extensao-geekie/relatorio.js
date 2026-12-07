const estado = document.querySelector("#estado");
const repetir = document.querySelector("#repetir");
const csv = document.querySelector("#csv");
repetir.onclick = () => location.reload();

async function gerar() {
  const tabId = Number(new URLSearchParams(location.search).get("aba"));
  try {
    const [{result}] = await chrome.scripting.executeScript({target: {tabId}, world: "MAIN", func: coletar});
    if (!result || result.erro) throw Error(result?.erro || "O Geekie One interrompeu a consulta.");
    estado.textContent = result.total + " atividade(s) encerrada(s) · " + result.linhas.length + " estudante(s)";
    const porEntregas = [...result.linhas].sort((a, b) => b.sim - a.sim);
    let posicao = 0;
    let entregasAnteriores;
    porEntregas.forEach((aluno, indice) => {
      if (aluno.sim !== entregasAnteriores) posicao = indice + 1;
      aluno.posicao = posicao;
      entregasAnteriores = aluno.sim;
    });
    const corpo = document.querySelector("tbody");
    const ordem = document.querySelector("#ordem");
    function atualizarTabela() {
      const [campo, sentido] = ordem.value.split("-");
      result.linhas.sort((a, b) => {
        if (campo !== "nome" && a[campo] !== b[campo]) {
          return sentido === "asc" ? a[campo] - b[campo] : b[campo] - a[campo];
        }
        return a.nome.localeCompare(b.nome, "pt-BR");
      });
      corpo.replaceChildren();
      for (const aluno of result.linhas) {
        const linha = corpo.insertRow();
        linha.insertCell().textContent = aluno.posicao;
        const estudante = linha.insertCell();
        estudante.textContent = aluno.nome;
        for (const [situacao, titulos] of [
          ["realizadas", aluno.titulosRealizados],
          ["não realizadas", aluno.titulosNaoRealizados]
        ]) {
          if (!titulos.length) continue;
          const detalhes = document.createElement("details");
          const resumo = document.createElement("summary");
          resumo.textContent = "Ver atividades " + situacao;
          resumo.setAttribute("aria-label", "Atividades " + situacao + " por " + aluno.nome);
          const lista = document.createElement("ul");
          for (const titulo of titulos) {
            const item = document.createElement("li");
            item.textContent = titulo;
            lista.append(item);
          }
          detalhes.append(resumo, lista);
          estudante.append(detalhes);
        }
        for (const valor of [aluno.sim, aluno.nao, aluno.avaliacoes]) linha.insertCell().textContent = valor;
      }
    }
    ordem.onchange = atualizarTabela;
    atualizarTabela();
    document.querySelector("#controle-ordem").hidden = false;
    document.querySelector("table").hidden = false;
    csv.hidden = false;
    csv.onclick = () => {
      const linhas = ["Posição;Estudante;Realizadas;Não realizadas;Avaliações realizadas"];
      for (const aluno of result.linhas) {
        const nome = aluno.nome.replace(/^(?=\s*[=+@-]|[\t\r\n])/, "'").replaceAll('"', '""');
        linhas.push(aluno.posicao + ';"' + nome + '";' + aluno.sim + ";" + aluno.nao + ";" + aluno.avaliacoes);
      }
      const link = document.createElement("a");
      link.href = URL.createObjectURL(new Blob(["\uFEFF" + linhas.join("\r\n")], {type:"text/csv;charset=utf-8"}));
      link.download = "entregas-da-turma.csv";
      link.click();
      setTimeout(() => URL.revokeObjectURL(link.href), 1000);
    };
  } catch (erro) {
    estado.textContent = "Não foi possível gerar o relatório. " + erro.message + " Mantenha aberta a aba original da turma.";
    repetir.hidden = false;
  }
}
gerar();
