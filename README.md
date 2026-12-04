# Extensão de Frequência SIG

Extensão de navegador para preencher a frequência no SIG Senac. Permite selecionar um ou vários alunos, percorrer aulas automaticamente, confirmar os lançamentos e consultar o percentual de presença dos dias carregados.

Versão atual: **1.3.0**. Desenvolvida em JavaScript, com Manifest V3, para Chrome, Edge e Brave. A extensão não requer compilação nem instalação de dependências para ser utilizada.

## Funcionalidades

- Seleção de um, vários ou todos os alunos da página atual.
- Busca de alunos por nome ou matrícula.
- Importação das aulas marcadas no seletor do SIG ou leitura de todas as aulas disponíveis.
- Seleção de aulas por dia ou intervalo de datas.
- Preenchimento automático de presença, com salvamento e conferência aula por aula.
- Preenchimento manual de presença ou falta nas aulas já carregadas.
- Preservação de faltas existentes por padrão, com opção de substituição.
- Preservação de justificativas, abonos e campos bloqueados.
- Percentual de presença por aluno e do grupo selecionado.
- Painel no canto superior esquerdo, botão de parada e relatório do percurso automático.

## Instalação

1. Baixe o repositório ou extraia o arquivo `extensao-frequencia-sig.zip`.
2. Abra a página de extensões do seu navegador:
   - Chrome: `chrome://extensions`
   - Edge: `edge://extensions`
   - Brave: `brave://extensions`
3. Ative **Modo do desenvolvedor**.
4. Clique em **Carregar sem compactação** e selecione a pasta `extensao-frequencia-sig`, que contém o arquivo `manifest.json`. Não selecione a raiz do repositório.
5. Fixe a extensão na barra de ferramentas pelo menu de extensões do navegador.
6. Entre no SIG e abra **Diário → Registro de Frequência**. Clique no ícone da extensão para abrir o painel.

A extensão atua na rota de registro de frequência de `https://cloud.plataforma.senac.br/secretaria/`, usando a sessão já autenticada no navegador.

## Uso automático: selecionar, preencher e confirmar

O modo **Automático: selecionar aulas, preencher e confirmar** aparece selecionado ao abrir o painel.

1. No SIG, deixe os alunos desejados na página atual. Desative **Ocultar alunos com todas as Frequências informadas** e confirme ou descarte qualquer edição pendente.
2. Abra o painel. Se tiver alterado a tela, clique em **Atualizar alunos e aulas**.
3. Use **Limpar seleção** e marque os alunos que devem receber presença. Para incluir todos da página, use **Selecionar todos**.
4. Escolha como obter as aulas:
   - **Usar aulas marcadas no SIG**: importa a seleção já assinalada no seletor do sistema.
   - **Ler todas as aulas**: prepara uma lista com as opções disponíveis no seletor.
5. Revise as aulas marcadas no painel. Use **Marcar todas**, **Limpar aulas** ou as datas inicial/final com **Selecionar intervalo**, se necessário.
6. Clique em **Iniciar: presença e Confirmar Frequência**.
7. Acompanhe o relatório. A extensão seleciona uma aula, aguarda o carregamento, preenche presença nos alunos marcados e aciona **Confirmar Frequência** no SIG. Só avança após a mensagem de sucesso, o recarregamento da tabela e a conferência dos registros.

**Este modo salva as alterações durante o percurso.** A confirmação por aula evita perder os lançamentos quando o SIG troca a seleção de aulas. Aulas sem alterações não geram nova solicitação de salvamento.

Por padrão, faltas já preenchidas são preservadas. Para convertê-las em presença, marque **Substituir presenças e faltas já preenchidas**. O modo automático sempre lança **P**, independentemente da opção de frequência do modo manual.

### Parar o percurso

Clique em **Parar** para interromper os próximos passos. Se um salvamento já estiver em andamento, a extensão aguarda a resposta e confere o resultado antes de parar. Salvamentos concluídos permanecem no SIG.

Se a parada ocorrer durante o preenchimento, a aula atual pode conter alterações ainda não salvas. Revise essa aula antes de continuar. Fechar o painel também solicita a parada, mas oculta o relatório.

Não altere filtros, paginação ou registros do SIG durante o percurso. A extensão interrompe a operação se a tela mudar, um aluno selecionado não estiver disponível ou o salvamento não puder ser confirmado. Não há novas tentativas automáticas após uma falha.

## Uso manual: aulas já carregadas

1. Carregue as aulas desejadas em **Seleção de Aulas**, no SIG.
2. No painel, escolha **Manual: preencher aulas carregadas** em **Modo de preenchimento**.
3. Clique em **Atualizar alunos e aulas** e selecione os alunos.
4. Marque os dias ou as aulas que deseja preencher. Também é possível selecionar um intervalo de datas entre as aulas carregadas.
5. Escolha **P · Presença** ou **F · Falta**.
6. Clique em **Preencher frequência**.
7. Revise os lançamentos e clique em **Confirmar Frequência** no próprio SIG para salvar.

O modo manual preenche apenas a tela e não confirma o salvamento automaticamente.

## Percentual de presença

O painel calcula a presença dos alunos e das aulas selecionados com a fórmula:

```text
Percentual = P ÷ (P + F + J + A) × 100
```

| Registro | Tratamento no cálculo do painel |
| --- | --- |
| P — Presença | Entra no numerador e no denominador. |
| F — Falta | Entra somente no denominador. |
| J — Falta justificada | Entra somente no denominador. |
| A — Falta abonada | Entra somente no denominador. |
| Vazio | Exibido como pendente; não entra no cálculo. |
| Sem matrícula ou estado desconhecido | Excluído do cálculo. |

Por exemplo, 6 presenças e 2 faltas resultam em **75%**. Sem registros informados, o painel mostra **Sem registros**. O total do grupo é ponderado pelos tempos de aula informados, e não pela média simples dos percentuais dos alunos.

O percentual oficial exibido pelo SIG aparece separadamente e pode seguir regras diferentes para justificativas e abonos, além de considerar outros dias. O cálculo da extensão não substitui esse indicador oficial.

O cálculo é atualizado ao mudar a seleção e após preencher. Se editar diretamente no SIG, clique em **Recalcular percentual**. Ao terminar um percurso automático, o cálculo considera a última aula carregada; o relatório mantém a lista dos salvamentos do percurso.

## Escopo e limitações

- **Selecionar todos** inclui apenas os alunos da página atual, respeitando os filtros do SIG. A extensão não percorre páginas de alunos.
- O modo automático percorre somente as aulas disponíveis no seletor do sistema.
- Campos bloqueados, matrícula não realizada, justificativas e abonos não são modificados.
- A implementação atende à estrutura de frequência identificada nos arquivos de referência. Mudanças no HTML do SIG podem exigir adaptações.
- Os testes usam o HTML salvo e cenários simulados. A validação no SIG autenticado ainda está pendente.
- A cópia HTML de referência não equivale a uma sessão funcional do SIG.

## Atualizar a extensão

1. Substitua os arquivos da pasta instalada pela versão atualizada.
2. Na página de extensões, clique no botão de recarregar da extensão.
3. Recarregue também a aba do SIG para remover o painel da versão anterior.

Se estiver usando o ZIP, extraia os arquivos antes de carregar ou atualizar a pasta.

## Estrutura do repositório

```text
.
├── README.md                       # Instruções do repositório
├── extensao-frequencia-sig/
│   ├── manifest.json               # Configuração e permissões da extensão
│   ├── background.js               # Abertura do painel na rota do SIG
│   ├── content.js                  # Painel, preenchimento manual e percentuais
│   ├── automatic.js                # Seleção sequencial, salvamento e conferência
│   └── README.md                   # Manual incluído na distribuição
├── tests/
│   └── frequencia.test.cjs          # Testes com jsdom
├── SIG - SECRETARIA_files/         # HTML e recursos usados como referência
└── extensao-frequencia-sig.zip      # Pacote para instalação manual
```

Os arquivos de referência contêm dados da tela original, incluindo nomes e matrículas. Revise esses arquivos antes de publicar uma cópia do repositório.

## Desenvolvimento e testes

Para desenvolver, edite os arquivos em `extensao-frequencia-sig` e recarregue a extensão e a aba do SIG. Não há etapa de build.

Para executar os testes, tenha Node.js e npm disponíveis. A suíte foi executada com Node.js 24 e jsdom 31.0.1. Na raiz do repositório:

```bash
npm install --no-save --package-lock=false jsdom@31.0.1
node tests/frequencia.test.cjs
```

Também é possível usar uma instalação externa de jsdom:

```bash
JSDOM_PATH=/caminho/para/node_modules/jsdom node tests/frequencia.test.cjs
```

Para verificar a sintaxe dos scripts:

```bash
node --check extensao-frequencia-sig/background.js
node --check extensao-frequencia-sig/content.js
node --check extensao-frequencia-sig/automatic.js
```

A suíte atual reúne 20 testes, incluindo seleção de alunos e datas, preservação de registros, cálculo de percentuais, seletor com checkboxes, salvamento sequencial, parada, falhas de persistência e mudanças na identificação dos alunos.

## Gerar o ZIP de distribuição

Com Python 3, execute na raiz do repositório:

```bash
python3 - <<'PY'
from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED

folder = Path('extensao-frequencia-sig')
with ZipFile('extensao-frequencia-sig.zip', 'w', ZIP_DEFLATED) as archive:
    for file in sorted(folder.iterdir()):
        if file.is_file():
            archive.write(file, file.as_posix())
PY
```

O pacote inclui apenas os arquivos da extensão e seu manual. Não inclui os testes nem os dados de referência.

## Permissões e dados

A extensão solicita apenas `activeTab` e `scripting` para atuar na aba em que o usuário clica no ícone. Não armazena nomes ou matrículas nem envia dados a serviços externos. O preenchimento e o salvamento usam os controles da própria página, sem chamadas diretas à API do SIG.

Para o manual distribuído junto da extensão, consulte [extensao-frequencia-sig/README.md](extensao-frequencia-sig/README.md).

## Menção final

Abra **Menção Final** no diário e clique no ícone da extensão. O painel lista os alunos carregados pelo SIG. Se alterar os filtros da página, clique em **Atualizar**. Selecione os alunos, escreva o feedback (até 600 caracteres) e escolha a menção ou mantenha a menção atual de cada aluno.

Clique em **Preencher e salvar selecionados**. O feedback será escolhido conforme a situação exibida ao lado do nome do aluno, mesmo quando o professor escolhe outra menção final, com textos separados para Desenvolvida e Não Desenvolvida. Para aprovação com frequência insuficiente, preencha também a justificativa. A extensão seleciona Aprovado para Desenvolvida e Reprovado para Não Desenvolvida no modal do SIG e salva a justificativa de aprovação quando solicitada. O painel aguarda a confirmação do SIG a cada salvamento e desmarca quem já foi confirmado. Se o SIG solicitar uma justificativa ou interromper o salvamento, confira o cadastro indicado antes de retomar.
