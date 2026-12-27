# BatePorta

Plataforma angolana para organizar cerimónias familiares, gerir listas e orçamentos, comprar artigos e acompanhar encomendas.

## Requisitos

- Node.js 22 ou superior
- npm
- PostgreSQL Neon para execução persistente
- Conta Vercel ligada ao repositório para preview/publicação

## Desenvolvimento local

1. Instale as dependências:

   `npm install`

2. Copie `.env.example` para `.env` e configure, pelo menos, `DATABASE_URL` e `SESSION_SECRET`.

3. Inicie a aplicação:

   `npm run dev`

4. Abra `http://localhost:3000`.

## Verificações

- `npm run lint` — verificação TypeScript.
- `npm run build` — build de produção.
- `npm test` — testes automatizados de autenticação e segurança.

O GitHub Actions executa estas três verificações em pushes e pull requests.

## Base de dados

A aplicação utiliza Neon PostgreSQL. O arranque cria/valida as tabelas necessárias e inicializa o estado da plataforma. Os dados operacionais são persistidos no PostgreSQL; o ficheiro JSON local só é utilizado no modo de desenvolvimento sem `DATABASE_URL`.

Migrações versionadas em `db/migrations/`:
- `0001_initial_schema.sql`
- `0002_auth_rate_limits.sql`
- `0003_password_reset.sql`

A persistência por pedido usa transacções e controlo optimista de revisão. Em caso de conflito concorrente, a API devolve HTTP 409 para impedir perda silenciosa de alterações.

## Variáveis de ambiente

| Variável | Obrigatória | Finalidade |
|---|---|---|
| `DATABASE_URL` | Sim em produção | Ligação à base de dados Neon |
| `SESSION_SECRET` | Sim em produção | Assinatura de sessões; mínimo 32 caracteres |
| `ADMIN_PASSCODE` | Sim para acesso administrativo | Segredo de administrador configurado na Vercel |
| `RESEND_API_KEY` | Para recuperação por e-mail | Chave da API Resend |
| `RESEND_FROM_EMAIL` | Para recuperação por e-mail | Remetente verificado no Resend |
| `APP_URL` | Opcional | URL pública da aplicação |
| `GEMINI_API_KEY` | Opcional | Funcionalidades Gemini, se activadas |

Nunca coloque segredos reais no GitHub. Use variáveis encriptadas na Vercel.

## Vercel

- Framework: Vite com função Node.js Express em `api/[...path].ts`.
- As rotas `/api/*` são encaminhadas para a aplicação Express; `server.ts` exporta `createApp()` e só abre `app.listen()` em execução local.
- Build command: `npm run build`
- Output directory: `public`
- Node.js: 22.x
- Região das funções: Frankfurt (`fra1`), próxima da região Neon `eu-central-1`

O servidor Express está em `server.ts`; os assets Vite são compilados para `public/`.

## Pagamentos

O BatePorta não simula pagamentos. Uma encomenda começa com pagamento pendente. O administrador só pode marcar como pago depois de inserir a referência ou comprovativo. A integração automática com Multicaixa Express, referências ou outro gateway depende da escolha do fornecedor e das credenciais correspondentes.

## Recuperação de palavra-passe

O utilizador pede um código por e-mail. O código é aleatório, guardado apenas como hash, expira em 15 minutos e só pode ser utilizado uma vez. A alteração invalida as sessões anteriores. O envio exige `RESEND_API_KEY` e `RESEND_FROM_EMAIL`.

## Estado da Fase 1

A Fase 1 só fica concluída depois de:
- GitHub Actions verde no último commit;
- preview Vercel criado e validado;
- autenticação, recuperação, persistência, concorrência, encomendas e administração testadas de ponta a ponta;
- segredos administrativos e serviço de e-mail configurados;
- confirmação sobre eventual ficheiro JSON antigo a importar.

Não promover para produção antes de fechar estes critérios.
