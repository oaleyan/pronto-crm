# CRM Autônomo

Base full-stack para profissionais autônomos: contatos, histórico de atendimento, tabela de serviços/preços, WhatsApp Cloud API e pré-orçamentos por IA.

## Stack

- Next.js 16 + React 19 + App Router
- Route Handlers para API e Server Actions para formulários internos
- PostgreSQL com Prisma ORM
- Meta WhatsApp Cloud API (webhook assinado)
- OpenAI `gpt-4o-mini` para pré-orçamento estruturado

## Início rápido

1. Copie `.env.example` para `.env` e preencha `DATABASE_URL` com seu PostgreSQL ou Supabase.
2. Gere e aplique a primeira migração:

   ```bash
   npx prisma generate
   npx prisma migrate dev --name init
   ```

3. Execute a aplicação:

   ```bash
   npm run dev
   ```

## Endpoints

| Método | Rota | Finalidade |
| --- | --- | --- |
| GET, POST | `/api/contacts` | Lista e cria contatos |
| GET, PATCH, DELETE | `/api/contacts/:id` | Consulta e gerencia um contato |
| POST | `/api/contacts/:id/history` | Adiciona uma interação ao histórico |
| GET, POST | `/api/services` | Lista e cria itens de preço |
| PATCH, DELETE | `/api/services/:id` | Atualiza e remove um item de preço |
| POST | `/api/ai/pre-quote` | Cria pré-orçamento com base na tabela ativa |
| GET, POST | `/api/whatsapp/webhook` | Verificação e recebimento de mensagens da Meta |
| POST | `/api/whatsapp/send` | Envia texto a um contato usando a Meta Cloud API |

## WhatsApp Cloud API

Na configuração do webhook da Meta, aponte para `https://SEU_DOMINIO/api/whatsapp/webhook` e use o valor de `WHATSAPP_VERIFY_TOKEN`. O endpoint valida a assinatura `x-hub-signature-256` usando `WHATSAPP_APP_SECRET` antes de persistir mensagens.

> Antes de colocar em produção, inclua autenticação/autorização nas rotas administrativas e configure limites de uso para a IA.
