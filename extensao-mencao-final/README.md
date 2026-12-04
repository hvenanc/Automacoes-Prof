# Frequência SIG

Versão 1.3.0. Extensão para Chrome, Edge e Brave, feita a partir do HTML e do módulo JavaScript do SIG Senac fornecidos nesta pasta.

## Instalar

1. Abra a página de extensões do navegador: `chrome://extensions`, `edge://extensions` ou `brave://extensions`.
2. Ative **Modo do desenvolvedor**.
3. Clique em **Carregar sem compactação** e selecione esta pasta, `extensao-frequencia-sig` (a que contém `manifest.json`). Se recebeu o ZIP, extraia primeiro.
4. Fixe a extensão na barra do navegador pelo menu de extensões.

## Preencher as aulas já carregadas (modo manual)

1. Entre normalmente no SIG e abra **Diário → Registro de Frequência**.
2. Use **Seleção de Aulas** no próprio SIG para carregar as aulas desejadas.
3. Clique no ícone da extensão. O painel **Frequência SIG** aparecerá no canto superior esquerdo. Para usar este fluxo, selecione **Manual: preencher aulas carregadas** em **Modo de preenchimento**.
4. Marque os alunos desejados na lista. Você pode selecionar um, vários ou usar **Selecionar todos** para a página atual. A busca por nome ou matrícula apenas filtra a lista visual: ela não altera a seleção. Use **Limpar seleção** antes de montar um novo grupo, se necessário.
5. Marque os dias desejados. Cada dia agrupa todas as aulas daquele dia que estão carregadas na tabela. Você também pode marcar aulas individuais ou usar **Data inicial**, **Data final** e **Selecionar intervalo** (limites inclusivos). O intervalo substitui a seleção de aulas pelos dias carregados que estão dentro dos limites. Selecione **Presença** ou **Falta**.
6. Por padrão, só campos sem frequência são preenchidos. Para trocar P/F existentes, marque **Substituir presenças e faltas já preenchidas**.
7. Clique em **Preencher frequência**. O resultado informa a quantidade de tempos de aula alterados e preservados.
8. Revise os lançamentos e clique em **Confirmar Frequência**, no SIG, para salvar.

**Selecionar todos** respeita a paginação e os filtros ativos do SIG. Para atingir a turma inteira, ajuste a quantidade por página no sistema ou repita a operação nas páginas seguintes. Depois de trocar alunos, filtros ou aulas, use **Atualizar alunos e aulas**. As escolhas que ainda existem são preservadas; novos alunos e aulas precisam ser marcados quando o painel já estava aberto. O painel não muda filtros nem navega entre páginas. No modo manual, só trabalha com aulas já carregadas; para buscar e selecionar outras aulas, use o modo automático abaixo.

No modo manual, fechar o painel interrompe os próximos cliques. Os lançamentos já realizados continuam na tela, ainda sujeitos à confirmação do SIG.

## Percorrer aulas automaticamente (presença com salvamento)

Neste modo, a extensão seleciona uma aula por vez, preenche presença somente para os alunos marcados e clica em **Confirmar Frequência**. O salvamento é necessário porque o SIG descarta os dados da tela ao trocar a seleção de aulas.

1. Entre no Registro de Frequência com os alunos desejados na página. Desative **Ocultar alunos com todas as Frequências informadas** no SIG e salve ou descarte qualquer edição pendente.
2. Abra a extensão e use **Atualizar alunos e aulas** se a tela tiver mudado.
3. Use **Limpar seleção** e marque o aluno desejado. Também é possível marcar vários alunos.
4. Mantenha **Automático: selecionar aulas, preencher e confirmar** em **Modo de preenchimento** (opção inicial). Clique em **Usar aulas marcadas no SIG** para importar apenas as aulas assinaladas no seletor, como Aula 1, Aula 2 e Aula 3. Ou use **Ler todas as aulas** para preparar o percurso com todas as opções disponíveis. A leitura não muda a seleção do sistema.
5. Marque as aulas que deseja percorrer. Você pode usar **Marcar todas**, **Limpar aulas** ou informar as datas inicial/final do modo automático e clicar em **Selecionar intervalo**. Cada aula mantém sua identificação e data; a ordem segue a lista do SIG.
6. Revise os alunos e as aulas e clique em **Iniciar: presença e Confirmar Frequência**. Este botão inicia o salvamento automático: não é necessário confirmar manualmente cada aula.
7. Acompanhe o relatório. A extensão só passa à próxima aula após a mensagem de sucesso do SIG, o recarregamento da tabela e a releitura das presenças salvas. Aulas sem alterações são registradas sem solicitar salvamento.

O modo automático sempre lança **P (presença)**, independentemente da opção Presença/Falta usada no modo manual. Por padrão, faltas existentes são preservadas; marque **Substituir presenças e faltas já preenchidas** para converter F em P. Justificativas, abonos e campos bloqueados continuam preservados.

**Parar** interrompe os próximos passos. Se um salvamento já foi enviado, a extensão aguarda a resposta e confere a aula antes de parar. Fechar o painel também solicita a parada, mas oculta o relatório. Salvamentos concluídos não são desfeitos. Se a parada ocorrer durante o preenchimento, a aula atual pode conter alterações ainda não salvas: revise-a no SIG.

Se o SIG recusar o salvamento, não confirmar a presença persistida, mudar de diário ou deixar de exibir um dos alunos selecionados, o percurso para sem novas tentativas automáticas. O painel mantém o relatório das aulas concluídas e deixa o SIG na última aula visitada. Confira o estado da aula atual antes de reiniciar. Não interaja com os filtros, a paginação ou os registros do SIG durante o percurso.

O percurso abrange somente as aulas disponíveis no seletor e os alunos identificados na página atual. Não procura alunos em outras páginas nem contorna bloqueios. Se houver aulas com identificação ambígua, a extensão pede revisão em vez de selecionar uma delas.

## Percentual de presença

A seção **Presença nos dias selecionados** calcula o percentual de cada aluno marcado e o total do grupo, com base nos tempos de aula dos dias/aulas selecionados:

`presenças (P) ÷ tempos informados (P + F + J + A) × 100`

- Exemplo: 6 P e 2 F resultam em 75%. Tempos vazios não entram no denominador e aparecem na contagem de vazios.
- J (justificada) e A (abonada) aparecem nas contagens e não são considerados presença neste indicador. A regra oficial de abonos e justificativas continua sendo a do SIG.
- Sem tempos informados, o painel mostra **Sem registros**, sem inventar um percentual de 0%.
- Matrícula não realizada e estados desconhecidos não entram na conta. Registros P/F/J/A bloqueados para edição continuam sendo contados.
- O total é ponderado pelos tempos informados, não a média simples dos percentuais dos alunos.
- O cálculo atualiza ao mudar a seleção e após preencher. Se você editar os botões diretamente no SIG, clique em **Recalcular percentual**.
- O percentual informado pelo SIG no cartão do aluno aparece separadamente, quando disponível. Ele pode incluir outros dias e só atualizar após salvar. O indicador calculado no painel não substitui o percentual oficial nem determina aprovação.

No modo manual, carregue os dias em **Seleção de Aulas** do SIG antes de atualizar o painel. No modo automático, a extensão carrega as aulas uma a uma; ao concluir, o cálculo do painel considera a última aula carregada, e o relatório lista os salvamentos do percurso.

## Atualizar uma instalação existente

Na página de extensões, clique no botão de recarregar da extensão depois de atualizar os arquivos. Recarregue também a aba do SIG para remover o painel da versão anterior. Se estiver usando o ZIP, extraia-o e carregue a pasta atualizada.

## Bloqueios e limitações

- Campos desabilitados, matrícula não realizada, faltas justificadas (J) e abonadas (A) são preservados.
- A extensão usa os cliques normais dos botões do sistema e verifica a resposta visual. Não acessa a API diretamente e não altera permissões. O modo manual não confirma o salvamento; o modo automático usa o botão **Confirmar Frequência** da própria tela para salvar cada aula.
- O arquivo fornecido contém 41 alunos, uma aula e 123 tempos de aula desabilitados. A aula exibida é de 17/11/2026. O HTML não informa sozinho o motivo de cada bloqueio; abra uma aula liberada para edição no SIG.
- A cópia HTML salva não mantém uma sessão funcional do sistema. Use a extensão no SIG autenticado em `https://cloud.plataforma.senac.br/secretaria/`.
- A implementação atende à estrutura `sig-listagem-frequencia-ensino-superior` observada nos arquivos. Outras telas ou mudanças no HTML podem exigir adaptação. Se a correspondência entre alunos e linhas não for identificada, o painel interrompe a operação.
- Não há leitura de outras páginas, armazenamento de nomes/matrículas nem envio de dados a serviços externos. As permissões são apenas `activeTab` e `scripting`, usadas ao clicar no ícone.

## Arquivos e manutenção

- `manifest.json`: configuração Manifest V3.
- `background.js`: abre o painel apenas na rota de frequência do domínio identificado.
- `content.js`: painel, identificação dos alunos, preenchimento manual e cálculo de presença.
- `automatic.js`: leitura do seletor de aulas, percurso sequencial, salvamento e verificação de persistência.
- `../tests/frequencia.test.cjs`: testes com o HTML original e cenários simulados. Requer Node.js e jsdom. Execute, na pasta principal, `node tests/frequencia.test.cjs` com jsdom disponível. Para uma instalação externa, use `JSDOM_PATH=/caminho/para/node_modules/jsdom`.

Referência das permissões: [documentação oficial de activeTab](https://developer.chrome.com/docs/extensions/develop/concepts/activeTab).

## Menção final

Abra **Menção Final** no diário e clique no ícone da extensão. O painel lista os alunos carregados pelo SIG. Se alterar os filtros da página, clique em **Atualizar**. Selecione os alunos, escreva o feedback (até 600 caracteres) e escolha a menção ou mantenha a menção atual de cada aluno.

Clique em **Preencher e salvar selecionados**. O feedback será escolhido conforme a situação exibida ao lado do nome do aluno, mesmo quando o professor escolhe outra menção final, com textos separados para Desenvolvida e Não Desenvolvida. Para aprovação com frequência insuficiente, preencha também a justificativa. A extensão seleciona Aprovado para Desenvolvida e Reprovado para Não Desenvolvida no modal do SIG e salva a justificativa de aprovação quando solicitada. O painel aguarda a confirmação do SIG a cada salvamento e desmarca quem já foi confirmado. Se o SIG solicitar uma justificativa ou interromper o salvamento, confira o cadastro indicado antes de retomar.
