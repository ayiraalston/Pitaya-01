# Pitaya em HTML, CSS e JavaScript

Sem TypeScript, sem React e sem etapa de build: edite um arquivo e recarregue a página.

## Abrir

- **Páginas públicas e demonstração:** abra `index.html` com dois cliques.
- **Páginas com conta** (login, lições salvas, credenciais): precisam do servidor, descrito abaixo.

## Onde fica cada coisa

Cada página tem três arquivos com o mesmo nome:

| Página | HTML | CSS | JS |
| --- | --- | --- | --- |
| Perfil | `perfil.html` | `css/pages/perfil.css` | `js/pages/perfil.js` |
| Perfil da demonstração | `demo/perfil.html` | `css/pages/demo/perfil.css` | `js/pages/demo/perfil.js` |

O que é usado por várias páginas:

- `css/global.css`: cores, fontes, botões e cartões
- `js/components/`: menu lateral, Lia, perguntas, plantas
- `js/data/`: textos, perguntas, lições e vagas de exemplo
- `js/core/`: idioma, preferências, preenchimento do HTML e login
- `server/`: gabaritos, IA, banco de dados e emissão de credenciais

## Como o JS preenche o HTML

O arquivo JS da página devolve valores, e o HTML diz onde eles entram:

| Atributo | O que faz |
| --- | --- |
| `data-en="Save"` | Texto em inglês (o português é o próprio conteúdo) |
| `data-text="name"` | Mostra o valor `name` |
| `data-if="saved"` / `data-if="!saved"` | Mostra o elemento só nessa condição |
| `data-each="jobs"` | Repete o elemento para cada item da lista |
| `data-bind="onclick:save disabled:busy"` | Liga eventos e atributos a valores |
| `data-class="active ? a : b"` | Escolhe as classes |
| `data-icon="leaf"` | Desenha um ícone de `js/core/icons.js` |

Para mudar o visual, escreva CSS comum no fim do arquivo CSS da página. Uma classe nova no HTML só
funciona se existir em `global.css` ou no CSS dessa página.

## Perguntas, áudio e voz

- **Questionário inicial:** 6 perguntas em `js/data/content.js` (`stage: "onboarding"`). As opcionais
  (`stage: "profile"`) ficam no Perfil e não mudam a trilha.
- **Regra das lições recomendadas:** `recommendLessons` em `server/engine.js`.
- **Limite de texto:** cada pergunta tem no máximo 20 palavras nos dois idiomas. A situação vai em `context`.
- **Imagens das perguntas:** desenhadas em HTML a partir de `pictures`, em `js/data/content.js`.
- **Voz:** o microfone só liga depois do “Sim” em cada página. O navegador pode enviar o som ao serviço
  de voz dele. O Pitaya não grava nem envia o áudio. A resposta falada só marca uma opção.

Testes (não usam internet nem dados reais):

```sh
cd server
npm install
npm test
```

## Verificação de equidade por idade

`npm run fairness` (em `server/`) compara 48 casos sintéticos e escreve `server/fairness/RESULTS.md`.
As chamadas reais à IA exigem orçamento aprovado: veja o início de `server/fairness/ai-runs.js`.
A seleção de lições usa sempre regras determinísticas. O teste de IA preserva o cenário histórico para comparação.
Consulte [o contrato de competências e resultados](SKILL_RESULTS.md) para integrar as recomendações.

## Agente de vagas (conceito)

`demo/agente.html` e `agente.html` mostram um agente que busca, lê anúncios e muda de plano. As vagas são
inventadas (`js/data/sample-jobs.js`) e não existe acordo com a Maturi. As decisões são regras em
`js/data/job-agent.js`, não um modelo de IA: ele roda de verdade a cada vez, sem passos gravados. Ele não recebe
idade, nome nem e-mail. "Adicionar ao que vou aprender" salva `toLearn` nas respostas e inclui a lição na trilha.

## Ligar as páginas com conta

Requer Node.js 22.9 ou mais novo e o mesmo projeto Supabase do app original.

1. Em `js/config.js`, preencha `supabaseUrl` e `supabaseKey` (a chave pública).
2. Copie `server/.env.example` para `server/.env` e preencha. Nunca publique esse arquivo.
3. No Supabase, libere os endereços `confirmar-conta.html` e `redefinir-senha.html` em
   Authentication > URL Configuration > Redirect URLs.
4. Rode:

```sh
cd server
npm install
npm start
```

Depois abra http://localhost:3000.

Os gabaritos e as chaves secretas ficam só em `server/`. Não mova esse conteúdo para `js/`.
