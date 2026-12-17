# Etapa 2 — Plano de Integração com Marketplaces (iFood, 99Food e Keeta)

> **Status deste documento:** Planejamento técnico e operacional da Etapa 2.  
> **Importante:** Conforme definido no escopo do projeto, **nenhuma integração, conector, tela de configuração externa ou credencial fictícia foi implementada na Etapa 1**. Este documento orienta os próximos passos quando a hamburgueria decidir ativar os canais externos no mesmo Kanban.

---

## Visão Geral do Objetivo

Centralizar os pedidos recebidos via **iFood**, **99Food** e **Keeta** nas **mesmas três colunas** já operacionais do Kanban do Lendário Burger (`Novo pedido > Em preparação > Finalizado`), preservando o campo `source` (`Cardápio próprio`, `iFood`, `99Food`, `Keeta`) e mantendo o processo seguro contra duplicidades, perda de eventos, cancelamentos e falhas de conexão.

**Fora do escopo (salvo se confirmado como pré-requisito obrigatório de homologação/operação pelo canal):**
- Sincronização bidirecional automática de cardápio (cadastro/preços/disponibilidade).
- Conciliação financeira automática (repasses, taxas, antecipações e notas fiscais).

---

## 1. Portais Oficiais, Acesso às APIs, Credenciais e Homologação

> Tudo o que depende de aprovação cadastral, contratação comercial ou liberação interna de cada marketplace está marcado explicitamente como **"a confirmar"**.

### 1.1 iFood
- **Portal oficial:** [iFood Developer](https://developer.ifood.com.br/) (e [Portal do Parceiro](https://portal.ifood.com.br/) para autorização da loja).
- **Como solicitar acesso:** Criar conta profissional no iFood Developer (requer CNPJ válido — critérios e eventual aprovação para categoria PDV/restaurante próprio **a confirmar** conforme política vigente do portal) e criar uma aplicação no portal.
- **Vinculação da loja:**
  - *Aplicação centralizada* (loja única da própria rede) ou *aplicação distribuída* (via código de usuário: `POST /oauth/userCode` exibido ao dono da loja para autorizar no Portal do Parceiro e troca por `access_token` + `refresh_token`).
- **Credenciais e permissões:**
  - `clientId` e `clientSecret` gerados no Portal do Desenvolvedor (armazenados somente no servidor).
  - Módulos obrigatórios documentados para pedidos: **Order** e **Events**.
- **Testes e homologação exigidos:**
  - Ambiente sandbox com **Loja de Teste** configurada.
  - Fluxo formal em *Homologation > New homologation* (limite de 1 tentativa a cada 4 horas):
    1. Conectividade / presença da loja;
    2. Recebimento (Polling mínimo a cada 30s ou Webhook HTTPS com resposta em até 30s) + confirmação de leitura (`POST /acknowledgment`) + confirmação do pedido (SLA máximo de 8 minutos);
    3. Cancelamento consultando `GET /cancellationReasons`;
    4. Notificação de pedido pronto (`PUT /orders/{id}/readyToPickup`) e despacho para entrega própria (`PUT /orders/{id}/dispatch`) ou reação a eventos de entrega iFood;
    5. Conclusão do pedido e envio de evidências (capturas de tela) no assistente.
- **Responsabilidades:**
  - **Responsável pelo projeto (você):** Criar/validar conta profissional com CNPJ no iFood Developer, cadastrar a aplicação, configurar/autorizar a loja no Portal do Parceiro e iniciar a homologação formal no portal.
  - **Agente / Desenvolvimento:** Implementar o conector iFood, fluxo OAuth, receptor de eventos (Webhook/Polling + `acknowledgment`), testes em loja de sandbox e geração das evidências para o wizard de homologação.

### 1.2 99Food
- **Portais oficiais:** [Developers 99Food (Open Platform)](https://developer-food.99app.com/pt-BR/openapi) e [Portal do Parceiro 99Food](https://merchant.99app.com/).
- **Padrão técnico:** A 99Food integra o padrão brasileiro **Open Delivery** (mantido pela Abrasel), utilizando autenticação OAuth e fila de eventos por *polling* (`events:polling` + `acknowledgment`), além de endpoints próprios da Open Platform para estabelecimentos/integradores.
- **Como solicitar acesso:** Cadastro no portal Developers 99Food e solicitação/liberação de acesso para o restaurante ou conta de parceiro integrador. A liberação de credenciais diretas para software próprio de uma única hamburgueria (versus exigir integrador parceiro homologado) é **a confirmar** diretamente com o suporte/gerente de contas da 99Food.
- **Vinculação da loja:** Autorização da loja pelo lojista no painel/fluxo de autorização da 99Food para o aplicativo integrado (fluxo exato de telas/códigos **a confirmar** após acesso à área restrita do portal Developers 99Food).
- **Credenciais, permissões e testes:**
  - Credenciais de API (`clientId` / `clientSecret` ou token de parceiro — formato exato da versão habilitada **a confirmar** na documentação restrita pós-login).
  - Ambiente de testes e critérios exatos de validação/homologação de pedidos na 99Food: **a confirmar** após liberação de acesso ao portal do desenvolvedor.
- **Responsabilidades:**
  - **Responsável pelo projeto (você):** Verificar com o atendimento comercial/suporte da 99Food a liberação da conta no portal Developers 99Food para o CNPJ da hamburgueria (ou confirmar uso de integrador autorizado).
  - **Agente / Desenvolvimento:** Mapear a especificação OpenAPI disponibilizada pós-login, implementar o adaptador Open Delivery / 99Food no backend e validar pedidos simulados antes da virada.

### 1.3 Keeta (Meituan Brasil)
- **Portal e documentação oficial:** [Keeta Open Delivery API Docs](https://api-docs.mykeeta.com/apis/opendelivery/integrating-with-keeta-api) (acesso ao Keeta Developer Portal e Keeta Merchant Management System).
- **Padrão técnico:** Baseado no padrão **Open Delivery v1** com especificidades documentadas pela Keeta:
  - Autenticação no nível de software via `POST /oauth/token` (sem acessar dados do lojista sem autorização prévia).
  - **Assinatura obrigatória (`HMAC-SHA256`)** em todas as requisições da API, com canonicalização do JSON segundo a **RFC 8785** (JSON Canonicalization Scheme).
  - Dados pessoais do consumidor retornados criptografados nos detalhes do pedido por privacidade (**regras de descriptografia/uso de campos mascarados: a confirmar** na área autenticada da doc).
- **Vinculação da loja:**
  - Autorização do lojista (*Merchant Self-serve Authorization*) no sistema de gestão da Keeta + chamada `PUT /v1/merchantOnboarding` para vincular o `merchantId` interno ao `keetaMerchantId` e registrar URLs (webhook / endpoint de loja).
  - Observação documentada: caso o fluxo da loja utilize pull de cardápio, a Keeta cita `GET /merchant` e `POST /merchantUpdate` (exigir ou dispensar integração de menu para operar apenas pedidos: **a confirmar** no onboarding da Keeta).
- **Testes exigidos:**
  - Criação/atribuição de loja de teste no Dev Portal + realização de pedido simulado pelo **Keeta Test App** ou ferramenta de pedido teste no portal.
  - Fluxo completo documentado: receber evento (`CREATED` / `PLACED` via Webhook `POST {baseURL}/newEvent` ou Polling em lote) → consultar `GET /v1/orders/{orderId}` → confirmar (`/confirm`) ou cancelar (`/requestCancellation`) → marcar pronto (`/readyForPickup`) ou despachar (`/dispatch`) conforme quem realiza a entrega.
  - Critérios formais de aprovação final em produção pela equipe Keeta: **a confirmar** no processo de submissão do portal.
- **Responsabilidades:**
  - **Responsável pelo projeto (você):** Solicitar credenciais no Keeta Developer Portal (ou junto ao gerente da conta na Keeta Brasil), criar/vincular a loja de teste e autorizar a loja oficial no painel da Keeta.
  - **Agente / Desenvolvimento:** Implementar cliente HTTP com assinatura HMAC-SHA256 (RFC 8785), onboarding da loja, receptor de eventos e fluxo de consulta/atualização de pedidos.

---

## 2. Integração Direta vs. Integrador Autorizado (Hub / Middleware)

| Critério | Integração Direta (API oficial de cada app) | Integrador Autorizado (Middleware via Webhook/API) |
| --- | --- | --- |
| **Mensalidade de middleware** | R$ 0 (apenas infraestrutura própria) | Custo mensal por loja/canal (valores e planos **a confirmar** com fornecedor) |
| **Homologação** | Obrigatória em cada plataforma (iFood, 99Food, Keeta) | Integrador já homologado nos apps; integramos uma única API padronizada |
| **Manutenção de APIs** | Equipe de desenvolvimento acompanha quebras/versões dos 3 canais | Integrador absorve mudanças dos marketplaces |
| **Dependência operacional** | Nenhuma de terceiros além dos próprios apps | Se o integrador cair, todos os canais externos atrasam |
| **Acesso às credenciais e dados** | Controle total direto sobre tokens e logs | Depende do contrato, SLA e políticas do integrador |

### Critério eliminatório para escolha de integrador autorizado
Um integrador **só resolve o objetivo** se fornecer **API própria ou Webhook de saída** que entregue os pedidos em tempo real para o backend do Lendário Burger e receba de volta as mudanças de status.
- **Sistemas fechados que apenas exibem os pedidos no próprio painel/tela do integrador NÃO resolvem**, pois criariam outro monitor separado do Kanban da hamburgueria.
- Exemplos de categoria de middleware voltado a webhook/API (disponibilidade exata para os 3 canais, assinatura de webhook, custos e suporte ao CNPJ da loja **a confirmar** no momento da contratação):
  - Hubs Open Delivery com API/Webhook para desenvolvedores (ex.: *Central de Pedidos* — menciona iFood, 99Food e Keeta via webhook Open Delivery; *Deliverect* — foco corporativo/multiloja, cobertura local de 99Food/Keeta **a confirmar**).

### Recomendação prática
1. **Se o foco for autonomia sem mensalidade recorrente:** fazer integração direta começando pelo iFood, e usar uma base compartilhada **Open Delivery** para acelerar 99Food + Keeta.
2. **Se houver urgência de colocar os 3 canais juntos em poucas semanas sem enfrentar 3 homologações:** avaliar um integrador autorizado que **comprovadamente envie Webhook + permita consulta e mudança de status via API** no plano contratado.
- **Responsabilidades:**
  - **Responsável pelo projeto (você):** Decidir entre caminho direto ou contratação de hub/integrador autorizado (avaliando custo mensal vs. prazo de homologação).
  - **Agente / Desenvolvimento:** Desenvolver os conectores diretos ou o conector único do hub escolhido, sempre respeitando o modelo canônico interno.

---

## 3. Estratégia de Piloto Gradual (Um Canal por Vez)

Não ativar iFood, 99Food e Keeta simultaneamente em produção. Seguir piloto controlado:

1. **Fase 2A — Piloto 1: iFood** *(se o acesso e homologação estiverem disponíveis)*
   - Maior maturidade documental de sandbox e wizard automatizado de homologação.
   - Valida na prática todo o pipeline de ingestão, deduplicação, UI do Kanban multi-origem e contingência operacional.
2. **Fase 2B — Piloto 2: 99Food ou Keeta** *(definir pela ordem de liberação das credenciais e maior volume de pedidos na região da hamburgueria)*
   - Construir a camada base **Open Delivery v1** para que o primeiro dos dois já pavimente grande parte do adaptador do segundo.
3. **Fase 2C — Piloto 3: canal restante**
   - Ativação somente após estabilização de pelo menos 7 dias do piloto anterior sem incidentes de sincronização.

- **Responsabilidades:**
  - **Responsável pelo projeto (você):** Informar qual plataforma já está ativa na loja e tem maior demanda após o iFood, e acompanhar a equipe durante a janela piloto.
  - **Agente / Desenvolvimento:** Entregar e estabilizar um conector por vez com testes automatizados e *feature flag* por canal no servidor.

---

## 4. Recebimento, Consulta de Detalhes e Normalização para o Modelo Interno

### 4.1 Fluxo padrão de ingestão (Event-Driven + Source of Truth)
1. **Recebimento do evento leve:**
   - Via **Webhook** (HTTPS POST com validação de assinatura HMAC no servidor, respondendo HTTP `200` rápido após enfileirar/persistir o evento) **ou** via **Polling** periódico em worker/cron seguro no servidor (seguido de `POST /acknowledgment` somente após persistência local bem-sucedida).
2. **Consulta completa do pedido (Source of Truth):**
   - O evento inicial geralmente traz apenas `orderId` e `eventType`. O conector consulta o endpoint de detalhes do pedido no canal para obter itens, adicionais, observações, valores e dados de entrega/pagamento disponíveis.
3. **Normalização para o modelo interno do Lendário Burger:**
   - Expandir a tabela `orders` (em migração futura da Etapa 2) mantendo compatibilidade total com os pedidos da Etapa 1 (`source = 'Cardápio próprio'`):
     - `source`: `'Cardápio próprio' | 'iFood' | '99Food' | 'Keeta'`
     - `external_order_id` (`TEXT`, nullable para pedidos próprios)
     - `external_display_id` (`TEXT`, número amigável exibido ao cliente/entregador no app)
     - `external_store_id` (`TEXT`, identificador da loja no marketplace)
     - `external_status` (`TEXT`, status bruto original do canal)
     - `fulfillment_substatus` (`TEXT`, ex.: `READY_FOR_PICKUP`, `DISPATCHED`, `DELIVERED`, `CANCELLED`)
     - `is_scheduled` (`BOOLEAN`) e `scheduled_for` (`TIMESTAMPTZ`)
     - `is_cancelled` (`BOOLEAN`) e `cancellation_reason` (`TEXT`)
     - `sync_status` (`'SYNCED' | 'PENDING_SYNC' | 'SYNC_ERROR'`)
     - `delivery_logistics` (`'OWN' | 'PLATFORM' | 'TAKEOUT' | null`)
     - `pickup_code` / `delivery_code` (`TEXT`, quando fornecido pelo app)
     - `discount_cents`, `delivery_fee_cents`, `payment_summary` (`JSONB` com bandeira, troco, pré-pago online vs. na entrega, responsável pelo cupom)

### 4.2 Flexibilidade frente às regras do checkout próprio
> **Regra crítica:** Não aplicar aos pedidos externos as mesmas validações obrigatórias do checkout do cardápio próprio.

- Na Etapa 1, um pedido `DELIVERY` próprio exige `customerPhone`, `deliveryAddress` completo e `paymentMethod` entre 3 opções locais.
- Em marketplaces:
  - O telefone pode vir mascarado, como ramal temporário ou ausente (ex.: dados criptografados/mascarados na Keeta ou políticas LGPD do iFood).
  - Pedidos para retirada no balcão (`TAKEOUT`) não possuem endereço de entrega.
  - O pagamento frequentemente ocorre online no aplicativo (cartão no app, Pix online, saldo/voucher), não na maquininha ou espécie na entrega.
- Portanto, a restrição `CHECK` estrita de `DINE_IN`/`DELIVERY` na Etapa 1 deverá ser adaptada na Etapa 2 para aplicar a obrigatoriedade de telefone/endereço apenas quando `source = 'Cardápio próprio'`, aceitando dados parciais ou mascarados nos canais externos e exibindo claramente no cartão o que a plataforma enviou.

- **Responsabilidades:**
  - **Responsável pelo projeto (você):** Validar quais informações a cozinha e os entregadores realmente precisam ver no cartão impresso/Kanban para cada canal (código de coleta, troco, quem custeia cupom, observações de item).
  - **Agente / Desenvolvimento:** Criar a migração de schema da Etapa 2, os adaptadores (`iFoodMapper`, `OpenDeliveryMapper`, `KeetaMapper`) e a camada de normalização sem quebrar os pedidos do `Cardápio próprio`.

---

## 5. Mapeamento de Status para as Exatas 3 Colunas (Sem 4ª Coluna)

O Kanban **permanecerá com exatamente três colunas**:
1. `Novo pedido` (`NEW`)
2. `Em preparação` (`PREPARING`)
3. `Finalizado` (`FINISHED`)

### 5.1 Semântica clara entre "Pronto", "Despachado" e "Entregue"
Não misturar esses três momentos em um único rótulo genérico:

| Momento operacional | Coluna no Kanban | Substatus exibido no cartão (`fulfillment_substatus`) | Ação / Significado |
| --- | --- | --- | --- |
| Pedido recém-chegado (`PLACED` / `CREATED`) | **Novo pedido** | `Aguardando início` (ou `Confirmado` se aceito) | Equipe vê novo pedido na tela |
| Cozinha preparando (`CONFIRMED` / `PREPARING`) | **Em preparação** | `Em preparo na cozinha` | Equipe iniciou o preparo |
| Pronto aguardando retirada/entregador (`READY_FOR_PICKUP`) | **Em preparação** *(ou `Finalizado` para retirada no balcão — regra exata a aprovar antes da Etapa 2)* | Selo destacado **`Pronto para retirada`** | Não significa que já saiu nem que foi entregue |
| Saiu para entrega (`DISPATCHED`) | **Finalizado** *(saída da cozinha)* | Selo azul/âmbar **`Despachado / Em rota`** | Já saiu da bancada, mas ainda **não** foi entregue |
| Concluído ao cliente (`DELIVERED` / `CONCLUDED`) | **Finalizado** | Selo verde **`Entregue / Concluído`** | Ciclo encerrado com sucesso |

*(Antes da implementação da Etapa 2, definiremos em conjunto se pedidos `Pronto para retirada` ficam em `Em preparação` com selo `Pronto` até serem retirados/despachados, ou se avançam para `Finalizado` com ação secundária de despacho — evitando criar uma 4ª coluna.)*

### 5.2 Tratamento de Cancelamentos, Agendados e Falhas de Sincronização
- **Cancelamentos (`CANCELLED`):**
  - **Nunca exibir um pedido cancelado como concluído com sucesso.**
  - Se um pedido já estava em `Novo pedido` ou `Em preparação` (ou mesmo após pronto), ele recebe `is_cancelled = true`, borda vermelha de alerta, selo **`CANCELADO PELO CANAL/CLIENTE`** + motivo do cancelamento, bloqueia botões de avanço/preparo e exibe apenas um botão **`Ciente / Ocultar`** para a cozinha não produzir o lanche nem confundir com venda concluída.
- **Pedidos Agendados (`SCHEDULED`):**
  - Entram em `Novo pedido` com selo de destaque **`AGENDADO para HH:mm`** (mantendo visível na fila sem confundir com pedidos imediatos). Regras de confirmação dentro do SLA do marketplace (ex.: iFood exige confirmação em até 8 minutos mesmo para agendados) ficam sinalizadas no cartão.
- **Falhas de sincronização:**
  - Se uma mudança de status falhar ao comunicar com o marketplace (ou se a resposta divergir na reconciliação), o cartão exibe um selo discreto **`Falha de sincronização com [Canal]`** + botão **`Reenviar status`**, sem travar a operação local da cozinha.

- **Responsabilidades:**
  - **Responsável pelo projeto (você):** Aprovar em qual coluna (`Em preparação` vs. `Finalizado`) a equipe prefere visualizar os itens marcados como `Pronto para retirada` antes da saída do entregador.
  - **Agente / Desenvolvimento:** Implementar os substatus visuais no `KanbanCard` e `OrderDetailModal`, bloqueio visual para cancelados e badges para agendados/erros de sincronização.

---

## 6. Separação entre Importação de Pedidos e Envio de Ações ao Marketplace

A integração será dividida em dois módulos independentes no servidor:

1. **Módulo de Importação (Inbound):**
   - Recebe Webhook/Polling, grava eventos brutos sanitizados, consulta detalhes do pedido, normaliza e grava no Kanban em tempo real.
   - **Nunca** toma decisões comerciais sozinho.
2. **Módulo de Ações de Saída (Outbound):**
   - Envia requisições de volta ao marketplace somente quando disparado por ação explícita da equipe no Kanban (ou regra formalmente aprovada).

### Ações obrigatórias para homologação vs. ações no Kanban
- **iFood:**
  - Obrigatórias na homologação: `acknowledgment` de eventos (técnico/inbound), `confirm` (aceite), `cancellationReasons` + solicitação/resposta de cancelamento, `readyToPickup` (pronto), `dispatch` (entrega própria).
- **Keeta:**
  - Previstas no ciclo de vida: `confirm`, `requestCancellation`, `readyForPickup` ou `dispatch` (conforme quem entrega).
- **99Food:**
  - Confirmação/aceite, preparo/pronto/despacho e cancelamento com motivos padronizados (**nomes exatos das ações da versão habilitada: a confirmar na doc pós-login**).

> **Regra operacional obrigatória:** Nenhuma confirmação automática (`auto-confirm` / aceite automático de pedido) ou mudança automática de status será ativada sem regra operacional expressamente aprovada pela hamburgueria. O padrão inicial seguro exige clique da equipe (ou manutenção do aceite no portal oficial durante o piloto).

- **Responsabilidades:**
  - **Responsável pelo projeto (você):** Definir se a equipe fará aceite/despacho diretamente pelo Kanban ou se, nas primeiras semanas de piloto, usará o Kanban apenas como espelho unificado (mantendo confirmação no gestor oficial quando exigido).
  - **Agente / Desenvolvimento:** Manter ingestão e despacho em serviços separados com *feature flag* `ENABLE_OUTBOUND_ACTIONS` por canal.

---

## 7. Deduplicação, Eventos Fora de Ordem, Retries, Reconciliação e Segurança

1. **Deduplicação em banco de dados:**
   - Tabela `external_events` com restrição `UNIQUE (source, external_event_id)` para descartar eventos repetidos do webhook/polling sem reprocessar.
   - Tabela `orders` com índice único parcial `UNIQUE (source, external_store_id, external_order_id) WHERE external_order_id IS NOT NULL` para impedir criação duplicada do mesmo pedido mesmo sob concorrência.
2. **Eventos repetidos ou fora de ordem:**
   - Ao receber qualquer evento de um pedido já existente, o conector consulta o estado consolidado no endpoint de detalhes do canal (fonte da verdade) e aplica máquina de estados monotônica (ex.: um evento atrasado de `PREPARING` nunca sobrescreve um pedido já marcado como `CANCELLED` ou `DELIVERED`).
3. **Retentativas em caso de falha:**
   - Erros transitórios (`429`, `5xx`, timeout) entram em fila persistente com *exponential backoff* + *jitter* (ex.: 5s → 15s → 45s → 2m → 5m) e limite de tentativas antes de mover para estado `SYNC_ERROR` visível no painel.
4. **Reconciliação periódica:**
   - Tarefa agendada de segurança (ex.: a cada 2–5 minutos durante horário de funcionamento) consulta pedidos recentes nos canais integrados ou compara eventos pendentes, garantindo que nenhum pedido perdido por queda temporária de rede deixe de entrar no Kanban.
5. **Segurança de credenciais e LGPD nos logs:**
   - `clientId`, `clientSecret`, `refreshToken` e segredos de assinatura HMAC residem **exclusivamente no servidor** (`.env` / cofre do servidor) e nunca trafegam para o navegador.
   - Renovação de tokens OAuth apenas quando próximos da expiração (evitando bloqueio por *rate limit*, conforme critério explícito de boas práticas do iFood).
   - Logs de auditoria registram apenas IDs internos, `source`, `external_order_id`, HTTP status e latência — **proibido registrar nome completo, telefone, CPF/CNPJ ou endereço completo em logs de texto**.

- **Responsabilidades:**
  - **Responsável pelo projeto (você):** Guardar senhas, tokens e segredos em ambiente seguro (ex.: variáveis protegidas na plataforma de hospedagem) e revisar periodicamente a aba de ocorrências/reconciliação.
  - **Agente / Desenvolvimento:** Implementar tabelas de eventos idempotentes, worker de retries, rotina de reconciliação e filtro de sanitização de dados pessoais nos logs.

---

## 8. Checklist de Testes e Ativação Controlada

Antes de ativar **cada canal** em produção, executar e validar todos os itens abaixo em ambiente de testes / loja de teste:

- [ ] **Pedido de teste simples:** Pedido criado no app/ferramenta de teste do canal entra automaticamente em `Novo pedido` sem recarregar o Kanban.
- [ ] **Adicionais, sabores e observações:** Itens com complementos (ex.: pastéis/açaí/combos) e observações de cliente chegam legíveis no cartão e no modal completo.
- [ ] **Pagamento, troco e cupons:** Forma de pagamento (online vs. entrega), bandeira do cartão, cálculo de troco em dinheiro e valor/custeio de cupom aparecem corretamente.
- [ ] **Duplicidade de evento/webhook:** Reenvio manual do mesmo payload ou clique simultâneo não cria segundo cartão no Kanban.
- [ ] **Cancelamento:** Cancelamento originado pelo cliente, pela loja (com motivo) e pelo marketplace marca o pedido como cancelado sem mostrá-lo como concluído com sucesso.
- [ ] **Perda de conexão e recuperação:** Desconectar a rede do painel durante o recebimento/avanço de pedidos exibe o aviso de dados desatualizados e ressincroniza automaticamente ao reconectar.
- [ ] **Contingência operacional:** Durante as primeiras 2 semanas de cada canal ativado, manter o **portal oficial do marketplace (Gestor de Pedidos)** aberto em aba/tablet auxiliar como contingência imediata caso ocorra instabilidade na API.

- **Responsabilidades:**
  - **Responsável pelo projeto (você):** Executar o pedido simulado nos apps de teste junto com a equipe da loja, aprovar a clareza do cartão na tela da cozinha e manter o portal oficial aberto como contingência no lançamento.
  - **Agente / Desenvolvimento:** Conduzir os testes automatizados e assistidos do checklist, acompanhar os logs sanitizados nas primeiras horas de produção e ajustar mapeamentos se algum payload real trouxer campo inesperado.

---

## 9. Resumo Consolidado: Divisão de Papéis por Fase

| Passo | Você (Responsável pelo projeto) | Agente / Desenvolvimento |
| --- | --- | --- |
| **1. Portais e Acesso** | Criar contas com CNPJ, solicitar liberação das APIs e criar/autorizar lojas de teste | Configurar ambiente de homologação, fluxo OAuth e assinaturas criptográficas |
| **2. Escolha da Arquitetura** | Aprovar integração direta vs. hub/integrador autorizado (custo vs. prazo) | Construir os conectores modulares sem alterar a estabilidade do cardápio próprio |
| **3. Piloto 1 (iFood)** | Vincular loja no Portal do Parceiro e disparar wizard de homologação | Implementar webhook/polling iFood, normalização e evidências de homologação |
| **4. Regras do Kanban** | Definir coluna para `Pronto para retirada` e política de aceite (manual vs. automático) | Implementar substatus claros, selo de cancelamento e ações outbound controladas |
| **5. Pilotos 2 e 3 (99Food / Keeta)** | Confirmar ordem de prioridade e liberação de credenciais | Reaproveitar núcleo Open Delivery, adaptar assinatura Keeta (HMAC) e testar |
| **6. Ativação em Produção** | Virar 1 canal por vez mantendo gestor oficial em contingência | Monitorar fila de retries, reconciliação e integridade sem expor PII nos logs |
