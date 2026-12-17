# Lendário Burger — Cardápio Digital e Kanban em Tempo Real

Aplicação web full-stack para **Lendário Burger** com cardápio digital mobile-first, carrinho com linhas independentes por variação de complementos, checkout condicional (**No local** e **Delivery**) e painel **Kanban** em tempo real protegido para a equipe.

- **Etapa 1 (Implementada):** Cardápio oficial, carrinho, finalização condicional, validação/precificação no servidor, proteção de dados da equipe e Kanban em tempo real.
- **Etapa 2 (Planejada, sem implementação):** Consulte o passo a passo completo em [`docs/etapa-2-integracoes.md`](docs/etapa-2-integracoes.md).

---

## Arquitetura e Justificativa Técnica

- **Next.js (App Router) + React + TypeScript:** Permite entregar o cardápio público com renderização rápida no servidor, Route Handlers seguros no backend para validação de preços/regras de complementos e proteção das rotas da equipe sem expor chaves sensíveis ao navegador.
- **Tailwind CSS v4 + `DESIGN.md`:** Tipografia (`Bricolage Grotesque` + `DM Sans`) e tokens semânticos em `src/app/globals.css` extraídos da paleta oficial do logo (`#0D0C0C` carvão escuro, `#D10E0A` vermelho principal, `#F5B811` dourado brasa, `#F6F6F7` fundo arquitetônico claro).
- **Supabase (PostgreSQL + Auth + Realtime) com camada de repositório limpa (`src/lib/repositories/`):**
  - Em **produção**, quando `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` e `SUPABASE_SERVICE_ROLE_KEY` estão configurados, a aplicação usa PostgreSQL com `create_order_atomic` (idempotência transacional), Row Level Security (RLS), Supabase Auth (`staff_profiles`) e Supabase Realtime (`postgres_changes` em `public.orders`).
  - Para **desenvolvimento local imediato e testes ponta a ponta** sem depender de instância externa ativa, o mesmo contrato `DataRepository` aciona automaticamente o driver persistente em **SQLite (`node:sqlite` em `data/lendario-burger.sqlite`) + Server-Sent Events (SSE)** autenticado.

---

## Pendências Identificadas no Cardápio Oficial (para confirmação)

Ao transcrever os anexos oficiais (`IMG_7860.png` e `IMG_7861.png`), os itens abaixo precisam de confirmação com a hamburgueria e **não foram inventados**:

1. **Fotos individuais dos produtos:** Não foram fornecidas fotos isoladas de cada lanche, porção, pastel, açaí ou bebida; os cartões usam espaço reservado discreto (`Sem foto`) até que as fotos oficiais sejam cadastradas.
2. **Taxa de entrega e área de atendimento:** Não constam no material oficial; portanto não são cobradas nem calculadas na Etapa 1.
3. **Suco de Copo (300ml) — R$ 9,00:** O cardápio não lista os sabores disponíveis; nenhum sabor foi inventado.
4. **Complementos do Açaí (12 opções):** Não há indicação de limite gratuito ou cobrança por complemento adicional; configurados como opcionais sem acréscimo de preço até confirmação da loja.
5. **Combo (`R$ 79,90`):** Descrito como *"2 lanches + Batata 400g + Refri 600ml ou 1 Litro"*. Assumiu-se que os dois lanches são escolhidos entre os 8 hambúrgueres artesanais sem diferença de preço entre 600ml e 1 Litro (**confirmar com a loja** se Hot Dog pode entrar no combo ou se há cobrança diferente para 1 Litro).
6. **Dois itens chamados "Hot dog gourmet" (`R$ 22,00`):** No cardápio impresso ambos usam o mesmo título com descrições diferentes (um com bacon e outro com calabresa); foram diferenciados no catálogo digital como `Hot dog gourmet (Bacon)` e `Hot dog gourmet (Calabresa)`.
7. **Nomenclatura de refrigerantes e preços de hambúrgueres:** Mantidos literalmente conforme a arte oficial (`Fanta Limão 350ml`, `Kuat Uva 350ml`; e `Egg Bacon` a R$ 24,00 vs. `Bacon Burger` a R$ 29,90, além da gramatura `160g a 180g` descrita apenas no `Egg Bacon`). Recomenda-se confirmar antes de publicar em produção se houve erro gráfico na arte.
8. **Pastéis (1, 2 ou 3 recheios):** Configurada a seleção obrigatória exata (1, 2 ou 3 opções distintas dentre os 15 sabores oficiais); confirmar com a loja se é permitido repetir o mesmo recheio no pastel de 2 ou 3 sabores.
9. **Grafia da marca (`Burger` vs. `Burguer`):** O logo e o cabeçalho exibem `Lendário Burger`, enquanto o copo de açaí na arte traz `Lendário Burguer`; adotou-se `Lendário Burger` como grafia principal.

---

## Como Executar o Projeto

### Pré-requisitos
- Node.js **22+** e npm **10+**

### 1. Instalar dependências

```bash
npm install
```

### 2. Modo Local Persistente (Pronto para rodar imediatamente)

Crie seu arquivo `.env.local` a partir do exemplo (opcional; se omitido, o sistema usa os valores padrão de desenvolvimento para o modo SQLite local):

```bash
cp .env.example .env.local
```

Inicie o servidor de desenvolvimento:

```bash
npm run dev
```

- Cardápio digital: `http://localhost:3000`
- Painel Kanban da equipe: `http://localhost:3000/painel`
- Login padrão em modo local (configurável em `.env.local`):
  - **E-mail:** `equipe@lendarioburger.local`
  - **Senha:** `lendario-equipe-2026`

> Em modo local, o banco `data/lendario-burger.sqlite` é criado e populado automaticamente na primeira execução a partir de `src/data/official-menu.ts`.

### 3. Modo Supabase (Produção)

1. Crie um projeto no [Supabase](https://supabase.com/).
2. No **SQL Editor** do Supabase, execute em ordem as migrações:
   - `supabase/migrations/001_initial_schema.sql`
   - `supabase/migrations/002_rls_policies.sql`
   - `supabase/migrations/003_realtime.sql`
3. Preencha no `.env.local`:
   ```env
   NEXT_PUBLIC_SUPABASE_URL=https://SEU-PROJETO.supabase.co
   NEXT_PUBLIC_SUPABASE_ANON_KEY=sua-chave-anon
   SUPABASE_SERVICE_ROLE_KEY=sua-chave-service-role
   ```
4. **Carregar o cardápio oficial no Supabase:**
   - Via script automatizado:
     ```bash
     npm run seed:supabase
     ```
   - Ou colando diretamente o conteúdo de `supabase/seed.sql` no SQL Editor do Supabase.
5. **Configurar o acesso da equipe no Supabase:**
   - Em **Authentication > Users**, crie o usuário da equipe (e-mail e senha).
   - Em seguida, vincule o `id` desse usuário na tabela `public.staff_profiles`:
     ```sql
     INSERT INTO public.staff_profiles (user_id, email, full_name, role, is_active)
     VALUES ('UUID-DO-USUARIO-AUTH', 'equipe@seudominio.com', 'Atendimento Cozinha', 'ADMIN', TRUE);
     ```
6. Rode `npm run build && npm start` (ou `npm run dev`).

---

## Como Testar o Fluxo Completo (Etapa 1)

### Testes Automatizados (Regras, Preços, Idempotência e Segurança)

```bash
npm test
```

### Teste Ponta a Ponta no Navegador (Multi-tela em Tempo Real)

1. **Abra 2 abas/janelas** em `/painel` (ex.: computador e tablet), faça login com o acesso da equipe e deixe ambas lado a lado.
2. **Verifique proteção de acesso:** Em uma aba anônima sem login, tente abrir `/painel` (redireciona para `/painel/login`) e `/api/staff/orders` (retorna `401`).
3. **Em outra janela em modo celular** (`390x844`), abra `/`:
   - Filtre pelas categorias (`Hambúrgueres`, `Pastéis`, `Açaí`, etc.) e volte para `Todos`.
   - Abra um **Tradicional** e confira que **não** exibe complementos indevidos.
   - Abra um **Pastel 2 Recheios**, escolha 2 recheios obrigatórios e adicione; abra outro **Pastel 2 Recheios** com recheios diferentes e confirme que o carrinho mantém **duas linhas separadas**, permitindo editar e remover.
4. **Teste Pedido No local:**
   - Vá para `/checkout`, selecione **Pedido no local**.
   - Confirme que **apenas Nome e Número da mesa** são exibidos (sem telefone, endereço ou pagamento).
   - Envie e veja o número de confirmação (ex.: `#0001`).
5. **Teste Pedido Delivery:**
   - Adicione itens ao carrinho, vá para `/checkout` e selecione **Pedido delivery**.
   - Confirme que exige **Nome, Telefone, Endereço e Forma de pagamento** (`Pix`, `Dinheiro em espécie` ou `Cartão na maquininha com o entregador`) e **não** pede número da mesa.
   - Envie e confirme a criação do pedido `#0002`.
6. **Valide o Tempo Real no Kanban:**
   - Sem recarregar as duas telas de `/painel`, observe os dois novos pedidos aparecerem automaticamente na coluna **Novo pedido** com distinção visual entre **No local** e **Delivery**.
   - Toque em qualquer cartão para abrir o pedido completo em 1 toque.
   - Clique em **Iniciar preparo** na Tela 1 → confirme o avanço sincronizado para **Em preparação** na Tela 2.
   - Clique em **Finalizar** na Tela 1 → confirme o avanço para **Finalizado** na Tela 2 e recarregue para validar a persistência no banco.
