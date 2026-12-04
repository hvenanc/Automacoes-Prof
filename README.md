# Extensões para o diário do SIG Senac

Este repositório reúne duas extensões para Chrome, Edge e Brave. Escolha a edição conforme as tarefas que realiza no diário. A edição **Frequência e menções** já inclui todos os recursos de frequência.

| Extensão | Versão | Telas atendidas | Manual |
| --- | --- | --- | --- |
| SIG • Preencher frequência | 1.3.0 | Registro de Frequência | [Manual de frequência](extensao-frequencia-sig/README.md) |
| SIG • Frequência e menções | 1.4.2 | Registro de Frequência e Menção Final | [Manual da edição com menções](extensao-mencao-final/README.md) |

## Instalação

1. Baixe o repositório ou extraia o ZIP da edição escolhida. Os pacotes são [extensao-frequencia-sig.zip](extensao-frequencia-sig.zip) e [extensao-mencao-final-sig.zip](extensao-mencao-final-sig.zip).
2. Abra a página de extensões do navegador (`chrome://extensions`, `edge://extensions` ou `brave://extensions`) e ative **Modo do desenvolvedor**.
3. Clique em **Carregar sem compactação** e selecione a pasta que contém o `manifest.json` da edição escolhida.
4. Entre no SIG Senac, abra a tela desejada no diário e clique no ícone da extensão. As duas edições usam Manifest V3 e as permissões `activeTab` e `scripting` para atuar na aba aberta.

Para atualizar, substitua os arquivos da pasta instalada, recarregue a extensão na página de extensões do navegador e recarregue a aba do SIG.

## Registro de Frequência

- **Modo manual.** Carregue as aulas no SIG, selecione os alunos da página atual e marque as aulas no painel. Escolha presença ou falta, revise o preenchimento e clique em **Confirmar Frequência** no SIG para salvar.
- **Modo automático.** Selecione os alunos e as aulas. Ao iniciar, a extensão lança presença, salva cada aula alterada e confere os registros antes de avançar. Faltas existentes são preservadas por padrão. Justificativas, abonos e campos bloqueados são preservados nos dois modos.
- **Percentual de presença.** O painel calcula `P ÷ (P + F + J + A) × 100` para a seleção. Campos vazios ficam fora do cálculo. O percentual oficial do SIG aparece separadamente quando disponível.

## Menção Final

Na edição **Frequência e menções**, abra **Menção Final**, selecione os alunos e preencha os textos de feedback para as situações Desenvolvida e Não Desenvolvida (até 600 caracteres por texto). O painel escolhe o feedback pela situação exibida para cada aluno. Você pode manter a menção atual ou escolher outra. Informe a justificativa quando houver aprovação com frequência insuficiente.

Clique em **Preencher e salvar selecionados**. A extensão aguarda a confirmação do SIG para cada aluno e desmarca os registros confirmados.

## Uso das duas extensões na mesma aba

No Registro de Frequência, as duas edições carregam scripts idênticos e procuram o mesmo painel (`sig-frequencia-extension`). Se ele já estiver aberto, clicar no ícone da outra edição direciona o foco ao painel existente. A primeira edição continua controlando o painel até ele ser fechado. Para evitar ambiguidade, use um único ícone para frequência.

Na tela de Menção Final, somente a edição combinada carrega o painel de menções (`sig-mencoes-extension`). A edição de frequência apenas indica que é preciso abrir o Registro de Frequência.

## Testes

Na raiz do repositório, com Node.js 24 e npm disponíveis, execute:

```bash
npm install --no-save --package-lock=false jsdom@31.0.1
node --test tests/*.test.cjs
```

As suítes exercitam o preenchimento, o salvamento e a leitura dos painéis em um DOM simulado. Os casos que leem telas salvas precisam do arquivo `SIG - SECRETARIA.html` em cada uma das pastas locais `SIG - SECRETARIA_files/` e `SIG - SECRETARIA_files-menção/`. Essas pastas estão no `.gitignore` e precisam estar disponíveis para executar a suíte completa.
