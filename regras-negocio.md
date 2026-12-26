# Regras de negócio — EHS Orçamentos

> Produto para prestadores de serviço: cliente → orçamento → envio → aprovação → kanban.
> Plataforma (auth, roles, isolamento): `D:/Projetos/ehs_microservices/regras-negocio.md`.

## Marca

- Nome exibido na web: **Orçamentos** (título, PWA e menu). Identificadores internos
  (`crm`, `BUDGETS`) não mudam.
- O rodapé exibe "Orçamentos • Desenvolvido por EHS Solutions".

## Cliente

- Todo cliente pertence ao usuário logado (isolamento por `user_id`).
- Status (`ClientStatus`): `NEW` ao criar, `WORKING`, `DONE` e `DELETED` (exclusão).
  - A edição altera `NEW`/`WORKING`/`DONE`; `DELETED` no `PUT` é rejeitado (400).
  - Exclusão é soft delete via `DELETE`.
- Campos: nome (obrigatório), e-mail, telefone e observações. E-mail inválido → 400.

## Equipe

- Cadastro no serviço `users` (externo `/users/workers`), de funcionários, ajudantes e terceiros
  (`FUNCIONARIO`, `AJUDANTE`, `TERCEIRO`) para futuros repasses; por enquanto só armazena os dados pessoais.
- Todo profissional pertence ao usuário logado (isolamento por `user_id`).
- Campos obrigatórios: nome, e-mail (válido), telefone e CPF.
  - CPF validado pelos dígitos verificadores e armazenado só com números (11 dígitos);
    inválido → 400.
  - CPF único por usuário entre profissionais ativos; duplicado → 409.
- Exclusão é soft delete via `DELETE` (`WorkerStatus`: `ACTIVE`, `DELETED`).
- Dados pessoais cobertos pela purga LGPD.
- Web: menu **Equipe** (`/workers`), listagem com busca por nome, filtro por tipo,
  paginação, criação/edição em modal e exclusão.

## Orçamento

- Todo orçamento nasce `DRAFT` e pertence ao usuário; o cliente vinculado também precisa
  ser dele.
- Status (`BudgetStatus`): `DRAFT`, `SEND`, `WAITING`, `APPROVED`, `WORKING`, `DONE`,
  `CANCEL`, `DENY`, `DELETED`.
  - Transições permitidas (validadas no `PUT`; fora da matriz → 400):
    `DRAFT → WAITING | SEND`; `SEND → WAITING | APPROVED | DENY`;
    `WAITING → APPROVED | DENY`; `APPROVED → WORKING`; `WORKING → DONE`;
    qualquer status `→ CANCEL`. `DELETED` só via `DELETE` (o `PUT` continua rejeitando).
  - `DRAFT → SEND` é compatibilidade com registros antigos: a UI atual envia o rascunho
    direto para `WAITING` (não há envio automatizado que justifique `SEND`).
  - Manter o mesmo status é permitido (edição sem mudar de etapa). `DONE`, `DENY` e
    `CANCEL` são finais: só aceitam `CANCEL` ou exclusão.
  - `?status=` inválido na listagem retorna 400.
- Link público de aprovação:
  - Cada orçamento recebe um `approvalToken` (UUID) gerado na criação (orçamentos antigos
    recebem token por backfill/edição). O dono pode rotacionar o token em
    `POST /budgets/{id}/approval-token/regenerate`, invalidando o link anterior e
    recalculando a expiração.
  - O token dá acesso sem login a `GET /budgets/public/{token}` (leitura) e
    `POST /budgets/public/{token}/decision` com `{"status":"APPROVED"|"DENY"}`.
  - O link expira em `approvalTokenExpiresAt` (validade do orçamento em dias; fallback
    `BUDGETS_PUBLIC_LINK_TTL_DAYS`, padrão 30). Link expirado → 410. As rotas públicas
    têm rate limit por IP (`BUDGETS_PUBLIC_RATE_LIMIT_PER_MINUTE`, padrão 60/min;
    excedente → 429).
  - A decisão pública só vale a partir de `WAITING` (ou `SEND` legado) e apenas para
    `APPROVED`/`DENY`; repetir a decisão retorna 400. Token inexistente → 404.
  - O prestador também pode aprovar pelo preview (botão "Aprovar" em `WAITING`/`SEND`).
  - No front o link é montado sobre a origem atual + `approval/{token}` e aparece no
    preview (com validade e botão "Gerar novo link" com confirmação), no PDF (clicável)
    e na mensagem do WhatsApp. A página pública distingue link expirado (410) de link
    inválido.
- Cobrança por link de pagamento (Stripe Connect + taxa embutida):
  - Campos de pagamento no orçamento: `paymentStatus` (`NONE`, `PENDING`, `PAID`,
    `CANCELED`, `EXPIRED`, padrão `NONE`), `paymentUrl`, `paymentLinkId`,
    `paymentAmountCents` (total cobrado), `paymentBaseAmountCents` (valor do orçamento),
    `paymentFeeAmountCents` (taxa embutida) e `paidAt`. O `status` do orçamento/kanban
    não muda ao pagar.
  - **Configurações > Pagamentos** (`/settings/payments`, item "Pagamentos" no menu e no
    cabeçalho): mostra o status da conta Stripe Connect (`chargesEnabled`,
    `payoutsEnabled`, requisitos pendentes, país e motivo de bloqueio), permite iniciar
    ou continuar o onboarding (`POST /payments/connect/onboarding`) e abrir o painel
    Express (`POST /payments/connect/dashboard`); ao retornar do Stripe com
    `?connect=return` recarrega o status e informa se está pronto ou pendente, e
    `?connect=refresh` atualiza os dados com orientação. A tela também exibe a taxa
    estimada de cartão que será embutida (`cardFeePercent`/`cardFeeFixedCents`) e informa
    que o link aceita cartão e Pix usando a estimativa de cartão. Erros de
    carregamento/onboarding/painel são exibidos sem detalhes internos.
  - A tela **Configurações > Pagamentos** também concentra a **integração com o
    Finanças**: mostra se o plano cobre o recurso (`planActive`); sem plano, a seção fica
    bloqueada com aviso de upgrade e as ações de ativar/listar/criar conta PJ são
    bloqueadas (402 do backend). Com plano ativo, permite ligar/desligar a sincronização,
    selecionar a conta **PJ** e a categoria de **entrada**, criar uma conta PJ sem sair do
    app (nome obrigatório, até 120) e salvar (`PUT /budgets/finance-settings`). O botão
    salvar só habilita com alterações; ao ativar exige conta e categoria (validação no
    front + 400/409 do backend) e erros de plano/validação/indisponibilidade exibem a
    mensagem retornada.
  - O prestador gera o link manualmente no preview (`POST /budgets/{id}/payment-link`)
    quando o orçamento está `APPROVED`/`WORKING` com total > 0; o endpoint é
    idempotente enquanto `PENDING`. Valores zero/negativos → 400; inelegível ou já
    `PAID` → 409; `payments` indisponível → 502/503. Se o prestador ainda não tem conta
    Connect pronta, o backend responde 409 com orientação e o preview exibe um aviso com
    atalho para **Configurações > Pagamentos**; o pagamento é cobrado diretamente na
    conta Stripe do prestador (cobrança direta), não na conta da plataforma.
  - **Taxa embutida (gross-up)**: o orçamento envia o valor base; o `payments` calcula a
    taxa estimada e cria o link com o valor do orçamento e a taxa "Taxa de pagamento
    (cartão)" como itens separados (métodos cartão e Pix). O preview mostra o
    detalhamento (valor do orçamento + taxa = total) quando o link existe e há taxa; a
    página pública mostra a estimativa de taxa e o total antes do pagamento.
  - O link aparece no preview (status, copiar/abrir, data de pagamento, PDF e WhatsApp)
    e na página pública de aprovação, onde o cliente clica em "Pagar agora" (disponível
    apenas com link e pagamento `NONE`/`PENDING`) e retorna para a mesma página após o
    checkout; o webhook do Stripe confirma o pagamento.
  - O link `ACTIVE` do Stripe expira após `PAYMENTS_LINK_TTL_DAYS` (padrão 7 dias) e os
    eventos `checkout.session.expired`/`async_payment_failed` podem marcar o pagamento
    como `EXPIRED`/`CANCELED`; nesses estados o preview e a página pública orientam a
    pedir/gerar um novo link (o botão "Gerar novo link" aparece quando `CANCELED`/`EXPIRED`).
  - Após o pagamento `PAID`, o preview mostra o estado da **sincronização com o Finanças**
    (`financeSyncStatus`: `NONE`, `SYNCED`, `FAILED`, `SKIPPED`), a data/hora sincronizada
    e o erro quando há falha; enquanto não `SYNCED`, oferece **Tentar novamente**
    (`POST /budgets/{id}/finance-sync/retry`) e atalho para **Configurações >
    Pagamentos**. Falha de plano no reenvio orienta o upgrade; falha do Finanças exibe o
    erro retornado sem quebrar a tela.
  - A lista de orçamentos tem filtro por status de pagamento (`GET /budgets?paymentStatus=`)
    e badges de pagamento aparecem na lista, no kanban, no dashboard e no preview/página
    pública.
- Itens: descrição, quantidade e preço unitário. Subtotal = preço × quantidade;
  total do orçamento = soma dos subtotais. A edição substitui a lista de itens.
  Na criação é exigido ao menos um item; na edição a lista pode vir vazia.
- Cliente não é alterado na edição do orçamento (fica travado no modal).
- `kanbanOrder` é a posição do card na coluna; arrastar atualiza status + posição e
  reordena os vizinhos da coluna de destino.
- Exclusão é soft delete; o dashboard ignora registros `DELETED`.

## Fluxo de acompanhamento

- Quadro/kanban: colunas `news` (`APPROVED`), `working` (`WORKING`) e `done` (`DONE`).
  `DRAFT`, `SEND`, `WAITING`, `CANCEL` e `DENY` não aparecem no quadro.
  - O arrasto só avança uma coluna por vez (`APPROVED → WORKING → DONE`); mover para
    trás é bloqueado no cliente (o backend também rejeita com 400).
- Aprovação do orçamento: o envio é `DRAFT → WAITING` (botão "Enviar para aprovação"
  no preview, que também copia o link público). O cliente decide pelo link; o prestador
  pode aprovar pelo botão "Aprovar" (`WAITING`/`SEND`).
- Dashboard: total de clientes, serviços pendentes (`APPROVED` = aprovados pelo cliente e
  ainda sem execução), serviços em andamento (`WORKING`) e total recebido (soma dos itens
  de orçamentos `DONE`) — tudo do usuário do token.

## Lembretes

- O lembrete é uma tarefa do serviço compartilhado `tasks`, com `source = BUDGETS`:
  `type = UNIQUE`, `startDate` = data/hora escolhida, sem `endDate` (não é um prazo).
  O serviço devolve somente as tarefas da aplicação do token, então os lembretes não
  aparecem no StudyFlow nem vice-versa.
- Campos próprios do lembrete: `clientId` (cliente do CRM, opcional), `priority`
  (`LOW`/`MEDIUM`/`HIGH`, padrão `MEDIUM`) e `details` (texto livre). Não há canal
  sugerido; a descrição livre fica em `details`.
- Status usado: `PENDING` e `DONE` (concluir grava `completedDate`). "Hoje" é derivado de
  `startDate` e não é status; `DELAYED` não se aplica porque o lembrete não tem prazo.
- As datas são enviadas em ISO com o fuso do navegador e o backend resolve os dias pelo
  header `X-Time-Zone`, como no StudyFlow.
- Tarefas anteriores à integração pertencem ao StudyFlow (`source = STUDY`); o script
  `tasks/src/main/resources/db/migrations/2026-11-27_task_source_priority.sql` faz o
  backfill em bancos atualizados fora do `ddl-auto=update`.

## Documento

- O preview mostra itens, subtotal, total, termos e observações.
- O PDF é gerado no navegador (jsPDF) e o envio usa Web Share API, com fallback de
  download + WhatsApp Web. PDF e mensagem incluem o link público de aprovação.
- Valores seguem o idioma da interface: pt → `BRL`, en → `USD` (`Intl.NumberFormat`).
  O idioma também ajusta `<html lang>`.

## Conta e preferências

- A tela de Conta lê `GET /users/{id}` e salva nome/e-mail em `PUT /users/{id}`. O CPF
  (quando retornado) é exibido somente leitura.
- Seção **Conta Google** na tela de Conta: mostra "vinculada" com o `googleEmail` ou
  "não vinculada"; permite **Vincular Google** (envia o ID token ao `POST /users/auth/google/link`)
  e **Desvincular** com confirmação (`DELETE /users/auth/google/unlink`), atualizando o
  usuário via `/users/auth/me`. Erros do backend são exibidos (inclusive 409 de conta sem
  senha local ao desvincular: "Defina uma senha antes de desvincular o Google...").
- O idioma da interface é a preferência persistida (cookie do i18n) e define a moeda.
- Configurações tem as entradas **Conta** (`/settings/account`) e **Pagamentos**
  (`/settings/payments`); **Pagamentos** reúne recebíveis Stripe Connect, transparência da
  taxa embutida e integração com o Finanças. A antiga tela "Gerais" foi removida.

## Cadastro e acesso

- O login usa `app: BUDGETS`; o cadastro cria a conta com role `BUDGETS` e empresa
  automática.
- O cadastro exige CPF válido e único (11 dígitos, armazenado só com números; validado
  também no cliente). CPF inválido → 400 `CPF inválido: informe 11 dígitos válidos`;
  CPF já cadastrado → 409 `CPF já cadastrado`. O front exibe a mensagem do backend.
- O cadastro pode opcionalmente vincular uma conta Google (`tokenGmail` = ID token Google
  obtido no seletor Google): token inválido → 400; Google já vinculado a outro usuário → 409.
- O login com Google só funciona para conta que já tem Google vinculado (pelo `sub` do
  Google); não cria conta e não valida pelo e-mail. Conta não vinculada → 401
  `Conta Google não vinculada. Entre com e-mail e senha e vincule o Google no seu perfil.`
  O front mostra essa orientação e não limpa sessão nem auto-provisiona conta.
- Login, `/users/auth/me` e troca de senha retornam `cpf`, `googleLinked` e `googleEmail`
  no usuário autenticado.
- A conta nova nasce `WAITING_CONFIRMATION` e precisa do e-mail de confirmação.
