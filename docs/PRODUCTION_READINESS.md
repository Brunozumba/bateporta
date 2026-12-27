# BatePorta — Auditoria e prontidão de produção

## Estado observado

A aplicação é uma SPA React 19/Vite servida por um backend Express em `server.ts`. O fluxo de pagamento ainda não está ligado a um gateway: os pagamentos ficam pendentes até validação administrativa.

### Funcionalidades já implementadas no código

- Registo e autenticação de clientes e vendedores.
- Perfis e espaço de trabalho por utilizador.
- Catálogo, pacotes, campanhas, cupões e pop-ups promocionais.
- Carrinho, validação de cupões e criação de encomendas.
- Pedidos de pacotes e acompanhamento administrativo.
- Área de vendedor com produtos e relações de intermediação.
- Área administrativa com gestão de utilizadores, encomendas, pedidos, catálogo, pacotes e promoções.
- Planeamento de cerimónias, documentação, listas, orçamento e convidados.

A existência de componentes e rotas não substitui testes funcionais de ponta a ponta.

## Infra-estrutura criada

- Neon: projecto `bateporta`, PostgreSQL 18, região `aws-eu-central-1`.
- Base de dados: `bateporta`, branch principal `main`.
- Tabelas criadas: `platform_state`, `user_accounts`, `intermediary_relations`, `audit_events` e `auth_rate_limits`.
- Vercel: projecto `bateporta` ligado ao repositório GitHub `Brunozumba/bateporta`; existe deployment Preview READY para um commit anterior, ainda sem validação funcional.
- Vercel Environment Variables: `DATABASE_URL` e `SESSION_SECRET` configuradas como valores encriptados para Production, Preview e Development.

## Alterações nesta branch

- Identidade visual e textos públicos normalizados para **BatePorta**.
- Vite passa a produzir os ficheiros estáticos em `public/`, compatível com a distribuição de ficheiros estáticos da Vercel.
- O servidor Express serve o directório `public/` em produção.
- Node.js 22+ declarado no projecto; tipos Node incluídos no TypeScript.
- Em produção, `DATABASE_URL` e `SESSION_SECRET` são obrigatórios.
- Criado adaptador PostgreSQL com carregamento por pedido, persistência transaccional e controlo optimista de revisão. Em caso de escrita concorrente, a operação falha com HTTP 409 em vez de sobrescrever silenciosamente alterações mais recentes.
- Dados de contas e espaços de trabalho são guardados por utilizador em PostgreSQL; catálogo, pacotes, promoções e hash de administrador ficam em `platform_state`.
- Limitação de tentativas de autenticação passa a ser partilhada entre instâncias e guarda apenas um HMAC do endereço de origem.
- Recuperação de palavra-passe implementada com código aleatório de utilização única, validade de 15 minutos, hash guardado na base de dados e invalidação das sessões anteriores. Depende de `RESEND_API_KEY` e `RESEND_FROM_EMAIL` para envio efectivo.
- Encomendas deixam de receber referências de pagamento fictícias nem ser marcadas automaticamente como pagas. O pagamento começa pendente e o administrador pode confirmar manualmente; o painel só soma receita efectivamente verificada.
- Registo de mutações em `audit_events` com metadados técnicos e retenção de 365 dias.
- Configuração pública inicial de administrador bloqueada em produção; é necessário definir `ADMIN_PASSCODE`.

## Bloqueios ainda por resolver antes de fechar esta fase

1. Confirmar o novo workflow GitHub Actions no commit mais recente e corrigir todos os erros de TypeScript/build.
2. Testar autenticação, recuperação de palavra-passe, concorrência, encomendas, permissões e CRUD administrativo contra Neon.
3. Verificar que os registos JSON locais antigos, se existirem fora do Git, são importados antes de desligar o armazenamento antigo.
4. Configurar `RESEND_API_KEY` e `RESEND_FROM_EMAIL` com um remetente verificado; definir `ADMIN_PASSCODE` (mínimo 16 caracteres) pelo proprietário.
5. Criar um Preview para o commit actualizado. Já existe um Preview READY para um commit anterior, mas o seu build registou apenas `vite build`; validar que a função `api/[...path].ts` é efectivamente publicada e que `/api/health` responde com a base de dados ligada. Não criar deployments repetidamente nem contornar quotas.
6. Rever a granularidade da auditoria e a retenção operacional; o registo actual identifica rota, método, papel e contagens, mas ainda não guarda o actor ID nem diferenças campo-a-campo.
7. Fazer uma revisão de segurança final, incluindo protecção contra CSRF/XSS, validação de payloads e limites de tamanho.

## Variáveis de ambiente

- `DATABASE_URL`: ligação Neon com role de aplicação.
- `SESSION_SECRET`: segredo aleatório estável com pelo menos 32 caracteres.
- `ADMIN_PASSCODE`: palavra-passe administrativa definida pelo proprietário.
- `APP_URL`: URL pública depois de ser atribuída.
- `RESEND_API_KEY` e `RESEND_FROM_EMAIL`: necessários para envio dos códigos de recuperação.
- `GEMINI_API_KEY`: opcional; só necessária se as funcionalidades Gemini forem activadas.

Não colocar valores reais destas variáveis no GitHub.

## Regra de conclusão

Esta fase só fica concluída quando o workflow passa, os fluxos críticos forem testados com resultados registados, a aplicação funcionar num preview Vercel e os bloqueios acima forem resolvidos. Não promover para produção nem avançar para outra fase antes disso.
