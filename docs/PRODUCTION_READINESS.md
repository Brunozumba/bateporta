# Auditoria técnica — BatePorta

## Estado observado no repositório

A aplicação actual é uma SPA React 19 com Vite e um servidor Express em `server.ts`.

### Funcionalidades já presentes no código

- Registo e autenticação de clientes e vendedores.
- Perfis e espaço de trabalho por utilizador.
- Catálogo, pacotes, promoções, campanhas, cupões e pop-ups.
- Carrinho, validação de cupões e criação de encomendas.
- Pedidos de pacotes e acompanhamento administrativo.
- Área de vendedor com produtos e relações de intermediação.
- Área administrativa com gestão de utilizadores, encomendas, pedidos, catálogo, pacotes e promoções.
- Planeamento de cerimónias, documentação, listas de apresentação/alambamento, orçamento e convidados.

A presença destas rotas e componentes confirma implementação no código, não valida ainda todos os fluxos em execução.

## Bloqueios para produção

1. **Persistência:** `server/store.ts` guarda os dados em `.data/pateportas-db.json`. Este armazenamento local não é uma base de dados partilhada e não é adequado a execução serverless/instâncias efémeras. Utilizadores, encomendas e configurações podem perder-se ou divergir.
2. **Neon:** não foi encontrado um projecto Neon com o nome BatePorta. Os projectos visíveis existentes são de outros sistemas; não foram reutilizados.
3. **Vercel:** não foi encontrado projecto Vercel ligado ao repositório `Brunozumba/bateporta`, nem deployments com o nome BatePorta.
4. **Servidor:** o servidor Express chama `app.listen`; é necessário adaptar a entrada HTTP para o modelo de Functions da Vercel ou escolher um alojamento persistente compatível.
5. **Sessões:** em produção, `SESSION_SECRET` tem de ser estável entre arranques e instâncias.
6. **Administração:** a configuração inicial por primeiro visitante não é segura em produção; a configuração tem de ser feita por segredo de ambiente ou por um fluxo de bootstrap protegido.
7. **Testes:** ainda não existe suite automatizada de testes funcionais para autenticação, encomendas, permissões e operações administrativas.

## Hardening aplicado nesta branch

- A aplicação deixa de gerar silenciosamente um `SESSION_SECRET` aleatório em produção: exige pelo menos 32 caracteres.
- O endpoint público de configuração inicial do administrador fica bloqueado em produção; deve ser configurado `ADMIN_PASSCODE`.
- Foi acrescentado um workflow GitHub Actions para executar verificação TypeScript e build em pushes/PRs.

## Próxima etapa obrigatória

Migrar o estado de `.data/pateportas-db.json` para PostgreSQL/Neon com migrações versionadas, operações atómicas e isolamento por utilizador; depois adaptar o servidor para execução HTTP compatível com Vercel. Só depois disso se deve ligar o projecto à Vercel e publicar.

## Variáveis sensíveis

Nunca colocar valores reais de `SESSION_SECRET`, `ADMIN_PASSCODE` ou credenciais da base de dados no repositório. Devem ser configurados como variáveis secretas no ambiente de alojamento.
