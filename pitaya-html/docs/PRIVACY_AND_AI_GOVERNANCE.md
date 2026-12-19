# Pitaya — Privacidade, Custos e Governança de IA (Analista 3)

Este documento reúne o aviso de privacidade em linguagem simples, o mapeamento de fluxo e retenção de dados, a auditoria de custos/cotas de IA e as questões em aberto para revisão jurídica qualificada.

---

## 1. Aviso de privacidade em linguagem simples (PT-BR / EN)

### Português (Brasil)
- **O que coletamos:** nome preferido, respostas de objetivos e diagnóstico, progresso nas lições, vagas salvas, credenciais internas e (se você quiser) faixa etária e preferências de acessibilidade.
- **Por que coletamos:** somente para montar sua trilha de estudos, guardar seu progresso e emitir credenciais internas de aprendizagem.
- **Onde fica guardado:** em banco de dados protegido por políticas por usuário (cada pessoa só acessa a própria conta). No modo demonstração, o progresso fica apenas no seu navegador.
- **O que a IA nunca recebe:** nome, e-mail, endereço, bairro/localização (`q13`), CPF, telefone, ID da conta e faixa etária são removidos antes de qualquer envio à IA.
- **Sem reconhecimento facial nem biometria:** o Pitaya não coleta rosto, voz biométrica nem impressões digitais para validar provas ou credenciais.
- **Acesso, edição e exclusão:** você pode consultar e editar seus dados na página **Perfil** e apagar permanentemente toda a sua conta e registros pelo botão **Excluir minha conta**.

### English
- **What we collect:** preferred name, learning goals and diagnostic answers, lesson progress, saved jobs, internal credentials and (optionally) age range and accessibility preferences.
- **Why we collect it:** only to personalize your study pathway, save your progress and issue internal learning credentials.
- **Where it is stored:** in a database protected by row-level user policies (each learner can only access their own account). In demo mode, progress stays in your browser only.
- **What AI never receives:** names, emails, addresses, location (`q13`), CPF numbers, phone numbers, user IDs and age range are stripped before any AI call.
- **No facial recognition or biometrics:** Pitaya does not collect facial scans or biometric data for assessments or credentials.
- **Access, editing and deletion:** you can view and edit your details on the **Profile** page and permanently delete your account and all records using **Delete my account**.

---

## 2. Fluxo de dados e retenção

| Dado | Onde é armazenado | Vai para a IA? | Retenção | Como apagar |
|---|---|---|---|---|
| Nome preferido, e-mail de login | Supabase (`auth.users`, `profiles`) | **Não** | Enquanto a conta existir | Botão **Excluir minha conta** (`deleteOwnAccount`, exclusão em cascata) |
| Faixa etária (`age_range`, opcional) | Supabase (`profiles`) | **Não** (nem em ranking ou trilha) | Enquanto a conta existir | Limpar no Perfil ou excluir conta |
| Localização / bairro (`q13`) e condições de trabalho (`q2`, `q9`, `q12`, `q14`) | Supabase (`questionnaire_responses`) | **Não** (`AI_QUESTIONS` + guardrails) | Enquanto a conta existir | Editar detalhes no Perfil ou excluir conta |
| Objetivos, ferramentas e preferências (`q1`, `q3`–`q8`, `q10`, `q11`, `familiarity`) | Supabase (`questionnaire_responses`) | **Sim** (somente IDs aprovados, sem texto livre) | Enquanto a conta existir | Excluir conta |
| Evidências de competências (`competency_id`, `status`, contagens) | Supabase (`user_competencies`) | **Sim** (somente IDs e contagens, sem `user_id`) | Enquanto a conta existir | Excluir conta |
| Mensagens para a Lia (`askCompanion` / `askDemoCompanion`) | Não persistidas em banco; cache em memória por até 24h após sanitização | **Sim**, após remoção de e-mail, CPF, telefone, endereço, nome e idade (`ai-privacy.js`) | Cache em memória (TTL 24h) | Expira automaticamente |
| Logs de uso da IA (`ai-usage.jsonl`) | Servidor (`server/data/ai-usage.jsonl`, gitignored) | — | Rotação operacional (sugestão: 90 dias) | Nunca contém PII nem `user_id` bruto (apenas hash SHA-256 truncado) |
| Credenciais verificáveis (`verifyCredential`) | Supabase (`credentials`) | **Não** | Enquanto a conta existir; consulta pública não expõe nome nem dados pessoais | Excluir conta |

---

## 3. Segurança de chaves e limites de IA (Task 7)

- **Chaves somente no servidor:** `AI_API_KEY` e `SUPABASE_SERVICE_ROLE_KEY` vivem apenas em `server/.env` (no `.gitignore`) e nunca vão para o código do navegador.
- **Limites aplicados *antes* de enviar qualquer requisição (`server/ai-metering.js`):**
  - `PITAYA_AI_USER_DAILY_LIMIT=12` chamadas/dia por pessoa (1 trilha + até 4 lições + até 7 dúvidas à Lia).
  - `PITAYA_AI_DEMO_DAILY_LIMIT=20` chamadas/dia no endpoint público de demonstração (`askDemoCompanion`).
  - `PITAYA_AI_MONTHLY_CALL_CAP=500` chamadas/mês no projeto.
  - `PITAYA_AI_MONTHLY_TOKEN_CAP=1000000` tokens/mês no projeto.
- **Cache (`server/ai-cache.js`):** explicações de lições e respostas frequentes da Lia são reutilizadas por até 24h usando chaves sem PII, reduzindo chamadas repetidas.
- **Provedor, cotas e custos:**
  - O cliente de IA é independente de provedor (padrão OpenAI-compatible via `fetch` nativo: OpenAI, Google Gemini, Groq ou Ollama local). **Não** assumimos cotas gratuitas ilimitadas nem ativamos cobrança automática.
  - O resumo de uso (`getAiUsageSummary`) separa explicitamente: **(1) uso medido** (chamadas, tokens de entrada/saída, latência, falhas e acertos de cache), **(2) custo no free tier** (`US$ 0` dentro da cota temporária) e **(3) custo pago estimado** (calculado somente quando o operador informa tarifas verificadas em `PITAYA_AI_INPUT_RATE_PER_1M` e `PITAYA_AI_OUTPUT_RATE_PER_1M`).
- **Modo sem IA (`PITAYA_AI_ENABLED=false`):** toda a jornada (questionário, diagnóstico, trilha por regras, lições revisadas, avaliações, credenciais, vagas e Lia revisada) continua funcionando integralmente sem IA.

---

## 4. Por que NÃO usamos reconhecimento facial / biometria

- Pela **LGPD (Lei nº 13.709/2018, art. 5º, II e art. 11)**, dados biométricos são **dados pessoais sensíveis**, sujeitos a requisitos mais rigorosos de base legal, segurança e minimização.
- O risco de privacidade, exclusão e erro demográfico é desproporcional para uma credencial interna de aprendizagem.
- Alternativa adotada pelo Pitaya: banco de perguntas sorteadas, correção determinística no servidor, código de verificação sem dados pessoais e, quando a credencial for usada para emprego, avaliação presencial supervisionada em parceiros como CATE/SINE.

---

## 5. Questões pendentes para revisão jurídica qualificada

O Pitaya **não declara conformidade legal plena** nesta fase de protótipo. Antes de operar com residentes reais em produção, submeter à revisão jurídica especializada:
1. Base legal formal sob a LGPD para o tratamento de cada categoria de dado e modelo definitivo de termo de consentimento.
2. Acordos de processamento de dados (DPA) e transferência internacional de dados caso provedores de IA em nuvem fora do Brasil sejam utilizados em produção.
3. Política formal de retenção e descarte de logs operacionais e backups de banco de dados.
4. Responsabilidades compartilhadas (controlador × operador) em eventuais parcerias com prefeituras, CATE ou SINE.
5. Regras de uso de perfis reais: **durante o hackathon e testes, usar exclusivamente perfis sintéticos — nunca enviar currículos ou histórias de residentes reais para serviços de IA gratuitos.**
