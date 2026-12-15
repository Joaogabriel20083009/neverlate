# NeverLate

**Never miss what matters.** Plataforma de organização pessoal (versão experimental).

## Estado atual

- **Fase 1 (Fundação):** conta, login, ajustes, temas, PWA.
- **Fase 2 (Organização):** tarefas, listas, áreas, inbox, calendário, painel Hoje.
- **Fase 3 (Rotina):** hábitos, objetivos, sono, foco, relatórios dos últimos 7 dias.
- **Fase 4 (parcial):** exportar e importar ICS (sem eventos recorrentes) e link público de disponibilidade (só horários ocupados).
- Ainda não existem: Google Calendar, notificações push, WhatsApp, IA (Fases 4 parcial, 5 e 6).

### Detalhes da Fase 1

Funciona: cadastro e login por e-mail e senha, sessões, ajustes (nome, fuso, tema), exportação dos
dados de perfil, exclusão de conta, landing page, navegação responsiva e PWA básica com tela offline.

Precisa de credenciais (o código existe, mas ainda não foi testado com o serviço real):
login com Google e recuperação de senha por e-mail (Resend).

Ainda não existe: calendário, tarefas, listas, inbox, hábitos, sono, foco, integrações e IA.
Também não há verificação de e-mail no cadastro.

## Como rodar

Requer Node 22+, pnpm e um PostgreSQL.

```bash
pnpm install
cp .env.example .env.local   # preencha os valores
pnpm db:migrate
pnpm dev                     # http://localhost:3000
```

## Testes

```bash
pnpm typecheck
pnpm test                    # unitários
pnpm build && pnpm test:e2e  # ponta a ponta (usa o banco do .env.local)
```

Nunca rode os testes ponta a ponta contra o banco de produção: eles criam contas.
O cadastro tem limite de tentativas; rodar a suíte várias vezes seguidas pode exigir alguns segundos de espera.

## Estrutura

| Pasta | Conteúdo |
|---|---|
| `src/app` | Páginas e rotas. `(app)` é a área logada |
| `src/components` | Componentes de interface |
| `src/lib` | Autenticação, variáveis de ambiente, datas |
| `src/db` | Esquema do banco (Drizzle) |
| `drizzle` | Migrações versionadas |

Ao mudar `src/db/schema.ts`, rode `pnpm db:generate` e envie a migração junto.

## Publicação (Vercel + Neon)

1. Crie o banco no Neon e use a string de conexão com pooler em `DATABASE_URL`.
2. Configure as variáveis do `.env.example` na Vercel antes do primeiro build.
3. Rode `pnpm db:migrate` apontando para o banco de produção.

O plano Hobby da Vercel permite apenas uso não comercial.

## Regras de segurança

- Toda página ou rota privada chama `requireUser()` ou `getSession()`.
- Toda consulta a dados de usuário filtra pelo id da sessão.
- O service worker nunca guarda páginas logadas nem respostas da API.
- `.env*` fica fora do Git (exceto `.env.example`).
