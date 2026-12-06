# Storefront — vitrine de promoções com pedido por WhatsApp

<div align="center">

![.NET](https://img.shields.io/badge/.NET-9-512BD4?style=for-the-badge&logo=dotnet&logoColor=white)
![Vue.js](https://img.shields.io/badge/Vue.js-3-42B883?style=for-the-badge&logo=vue.js&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=for-the-badge&logo=typescript&logoColor=white)
![MySQL](https://img.shields.io/badge/MySQL-8-4479A1?style=for-the-badge&logo=mysql&logoColor=white)
![Cloudflare](https://img.shields.io/badge/Cloudflare-Pages%20%C2%B7%20R2-F38020?style=for-the-badge&logo=cloudflare&logoColor=white)
![Docker](https://img.shields.io/badge/Docker-2496ED?style=for-the-badge&logo=docker&logoColor=white)

</div>

Vitrine on-line configurável para lojas que querem mostrar produtos em promoção e
receber o pedido pelo WhatsApp — sem pagamento on-line e **sem guardar nenhum dado
pessoal do cliente no servidor**.

Roda em produção numa farmácia no Brasil. Nada no código é específico dessa
farmácia: nome, cores, logotipo, endereço, contato, moeda, idioma, taxa de entrega,
cidades atendidas, horário de funcionamento e quais campos pedir no checkout são
dados, editáveis numa tela de administração.

> **Escopo, por decisão do dono do projeto:** não há pagamento on-line e não há
> armazenamento de dados sensíveis de clientes. Essas duas restrições moldaram a
> arquitetura e não são omissões.

---

## O que o sistema faz

**Vitrine (público, sem login)**

- Topo com a marca da loja: imagem, título, slogan e o que a loja oferece
  (retirada, entrega, pedido mínimo); o nome da loja ganha linha própria a partir
  de 768 px. A imagem é configurada em `/admin/settings`: "Enviar imagem" (JPEG,
  PNG ou WebP, até 5 MB, guardada junto das imagens das promoções) ou, no campo
  "URL da imagem do topo", um caminho do site, como `/topo.jpg` em
  `frontend/public/`, ou um endereço https. Em branco, ou se não carregar,
  aparece um placeholder neutro
- Grade de promoções com scroll infinito, servida do cache da Cloudflare: uma
  alteração no admin aparece para quem abre a loja em até ~1 minuto
- Busca por nome, filtro por categoria e faixa de preço, cinco ordenações
- Carrinho no navegador, com retirada ou entrega conforme as regras da loja
- Checkout que monta a mensagem de WhatsApp com o pedido
- Página de contato com mapa, horário e o estado "aberto/fechado agora" calculado
  no fuso da loja, considerando feriados do país da loja
- Dados estruturados schema.org `Product`/`Offer`, `robots.txt`, `sitemap.xml`,
  manifest PWA
- Português (pt-BR) e inglês (en-NZ), com moeda e datas formatadas pelo locale da loja

**Administração (JWT, papel Admin)**

- Criar, editar, arquivar, reativar e duplicar promoções
- Biblioteca de arquivadas: reativar reaproveita a imagem, sem novo upload
- CRUD de categorias
- Configurações da loja: identidade, marca, localização, contato, comercial,
  checkout e horários
- Insights: funil de conversão, desempenho por promoção, resumo de vendas,
  alertas operacionais
- Exportação CSV para análise fora do sistema
- Trilha de auditoria de toda ação administrativa

**O que o sistema deliberadamente não faz**

Pagamento on-line; cadastro de clientes; controle de estoque; PDV; nota fiscal.

---

## Privacidade por construção

O ponto que mais influenciou o desenho:

| Dado | Onde fica |
|---|---|
| Nome, telefone, CPF, CEP, endereço | **Somente no navegador do visitante** (`localStorage`) e na mensagem de WhatsApp |
| Itens, quantidades, valores, tipo de entrega, cidade | Banco de dados (`orders`, `order_items`) |
| Eventos de uso | Banco (`analytics_events`), com chave de sessão aleatória de `sessionStorage`, sem IP, sem user-agent, sem cookie |

Não é uma promessa em prosa: `CreateOrderDto` não tem campo para dado pessoal, as
tabelas não têm coluna para isso, e `NoPersonalDataTests` falha o build se alguém
adicionar uma — a asserção roda contra o modelo EF mapeado, não contra o texto do
código. Os eventos brutos são agregados em `analytics_daily` e apagados após a
retenção.

A página `/about` ("Sobre e Privacidade", no rodapé) explica isso ao visitante da
loja, junto com quem é a loja e como comprar; o endereço antigo `/privacy` leva
à mesma página.

---

## Arquitetura

**Produção** — o mais barato possível, com a borda da Cloudflare absorvendo o
tráfego ([ADR 0009](docs/adr/0009-cloudflare-na-frente-ec2-so-com-api-e-banco.md)),
e a API numa VPS Lightsail com deploy contínuo ([ADR 0010](docs/adr/0010-lightsail-e-deploy-continuo.md)).
Passo a passo em [`deploy/README.md`](deploy/README.md):

```
                              Navegador
              ┌──────────────────┼──────────────────────┐
              ▼                  ▼                      ▼
     loja.<domínio>      api.<domínio>           img.<domínio>
   Cloudflare Pages    cache da Cloudflare        Cloudflare R2
   (SPA, estático)     (leituras públicas,      (imagens, imutáveis)
                         ~1 min) │
                                 ▼  Cloudflare Tunnel (nenhuma porta aberta)
                     ┌──── Lightsail (2 GB, x86) ────┐
                     │  ASP.NET Core 9 → MySQL 8.4   │
                     │  cache em memória (ADR 0006)  │
                     └───────────────────────────────┘
```

O SPA chama a API pela origem configurada no build (`VITE_API_BASE_URL`). As
leituras públicas saem com `Cache-Control: public, s-maxage` e são servidas pela
borda; a VPS recebe só o que muda dados, o admin e uma requisição por URL por
minuto em cada ponto da Cloudflare. As imagens nunca passam pela VPS.

**Tudo em um** — a mesma API, para testes locais e para quem prefere um servidor
só: o nginx serve o SPA e faz proxy de `/api/` e `/images/` na mesma origem, e as
imagens ficam no disco (`docker-compose.yml`). Em qualquer topologia, migrations
são aplicadas por um serviço `migrator` separado, que roda até o fim antes de a
API subir — DDL não fica acoplado ao boot.

Decisões e seus motivos estão em [`docs/adr/`](docs/adr/).

---

## Stack

| Camada | Tecnologia |
|---|---|
| Frontend | Vue 3, TypeScript, Vite 7, Pinia, vue-router, vue-i18n, Bootstrap 5 |
| Backend | ASP.NET Core 9, EF Core 9 (Pomelo MySQL), AWS SDK S3 (para o R2), Serilog, OpenTelemetry |
| Dados | MySQL 8.4 LTS; cache de leitura em memória; imagens no Cloudflare R2 ou em disco |
| Auth | JWT + refresh token rotativo em cookie HttpOnly, PBKDF2-HMAC-SHA256 (600 000 iterações) |
| Testes | xUnit + Testcontainers (MySQL e MinIO reais), Vitest, Playwright |
| Infra | Cloudflare Pages, R2, Tunnel e cache; Lightsail; Docker Compose; GitHub Actions (CI e deploy); nginx no modo tudo-em-um |

---

## Rodando localmente

Precisa de Docker e Docker Compose.

**1. Clonar e copiar o exemplo de configuração:**

```bash
git clone https://github.com/EduardoHAnacleto/Pharmacy-System.git
cd Pharmacy-System
cp .env.example .env      # Windows: copy .env.example .env
```

**2. Preencher o `.env`.** O `.env.example` vem com as senhas **em branco** de
propósito — nenhum placeholder versionado que possa chegar a um servidor por
descuido. Copiar sem preencher não sobe a stack. As seis obrigatórias:

```
MYSQL_ROOT_PASSWORD=     MYSQL_USER=     MYSQL_PASSWORD=
JWT_SIGNING_KEY=         ADMIN_SEED_USERNAME=     ADMIN_SEED_PASSWORD=
```

`JWT_SIGNING_KEY` precisa de 32+ caracteres — a API recusa subir com menos.
Gere as senhas com `openssl rand -base64 48`. Não use `$`, `#` ou aspas nos
valores: o compose expande `$` e trata `#` como comentário.

**3. Conferir e subir:**

```powershell
.\scripts\env-doctor.ps1     # Windows
```

```bash
./scripts/env-doctor.sh       # Linux/macOS
docker compose up --build -d
```

O `env-doctor` lê o `.env`, não muda nada e nunca imprime uma senha — só se está
preenchida e de que tamanho. Ele checa o que o `docker compose config` sozinho
não explica: o arquivo salvo como `.env.txt` (o Explorer esconde a extensão), o
arquivo em UTF-16 (o `>` do PowerShell 5.1 grava assim e o compose lê como
ruído), um `$` ou um ` #` que o compose come em silêncio, e uma
`JWT_SIGNING_KEY` curta demais — que passa pelo compose e derruba a API depois.
No fim ele roda o próprio `docker compose config` como confirmação.

Se faltar alguma obrigatória, o compose para imediatamente nomeando a variável,
em vez de deixar o MySQL falhar depois com `container storefront_db is unhealthy`.

`STORE_WHATSAPP_NUMBER` é opcional: definida, o ambiente manda no número do
WhatsApp; vazia, quem manda é a tela `/admin/settings`. As demais opcionais estão
em [`docs/OPERACOES.md`](docs/OPERACOES.md) §1.

- Vitrine: <http://localhost>
- Administração: <http://localhost/login>
- Health: <http://localhost:5000/health> e `/health/ready`

### Só quero ver rodando

Para inspecionar o projeto sem configurar nada, há uma stack descartável que
gera as próprias credenciais:

```powershell
.\scripts\test-up.ps1      # Windows
```

```bash
./scripts/test-up.sh       # Linux/macOS
```

O script cria um `.env.test` com senhas aleatórias, valida a configuração e
sobe tudo. Ao final imprime as URLs e o usuário e senha do admin.

| | |
|---|---|
| Vitrine | <http://localhost:8080> |
| Administração | <http://localhost:8080/login> |
| Swagger | <http://localhost:5001/swagger> |

Se alguma dessas portas já estiver ocupada, o script avisa antes de subir
qualquer coisa e aceita outras — no Windows o IIS costuma ficar com a 8080, e o
Hyper-V e o WSL2 reservam faixas que o `netstat` mostra como livres:

```powershell
.\scripts\test-up.ps1 -StorefrontPort 8081 -ApiPort 5002
```

```bash
STOREFRONT_PORT=8081 API_PORT=5002 ./scripts/test-up.sh
```

Ela usa nome de projeto, containers, portas e volumes próprios, então convive
com uma instalação real na mesma máquina sem tocar no banco dela. Para derrubar
e apagar os dados:

```bash
docker compose --env-file .env.test \
  -f docker-compose.yml -f docker-compose.test.yml down -v
```

> É uma stack de teste: roda em `Development`, com Swagger e páginas de exceção
> ligados, e publica as portas apenas em `127.0.0.1`. Não use para nada além de
> olhar o projeto na sua máquina.

### Simular a produção (Cloudflare + Lightsail) na máquina

```powershell
.\scripts\cloud-local-up.ps1
```

Sobe a API e o MySQL como na VPS (mesma configuração de memória), um MinIO no
papel do R2, e serve a vitrine com o emulador oficial do Cloudflare Pages
(`wrangler pages dev`) — em **origens diferentes**, como em produção. É o que
exercita CORS, o cookie de login entre origens, o beacon de analytics e as
imagens vindas de outro host. Vitrine em <http://127.0.0.1:8788>; credenciais em
`deploy/local-cloud/.env.cloudsim`. Detalhes em [`deploy/README.md`](deploy/README.md).

Sem Docker, para desenvolvimento:

```bash
# Backend — precisa de um MySQL acessível
cd backend
dotnet ef database update
dotnet run

# Frontend, noutro terminal
cd frontend
npm ci
npm run dev            # http://localhost:5173, proxy para o backend
```

Detalhes de deploy, variáveis, ordem de subida, backup e rotação de credenciais
estão em [`docs/OPERACOES.md`](docs/OPERACOES.md).

---

## Testes

```bash
# Backend — Testcontainers sobe MySQL e MinIO (S3, no papel do R2) de verdade
cd backend && dotnet test

# Frontend
cd frontend
npm run type-check
npm run lint
npm run test:unit
npm run test:e2e
```

Os testes de integração **pulam** (não passam em falso) quando não há Docker
disponível. A verificação real é o CI, que tem daemon.

---

## Estrutura

```
Pharmacy-System
├── backend/                 ASP.NET Core 9 — projeto Storefront.Api
│   ├── Controllers/         HTTP
│   ├── Services/            regras de negócio
│   ├── Data/                AppDbContext
│   ├── Migrations/          dono do schema
│   ├── DTOs/  Models/  Mapping/  Options/  Infrastructure/
│   └── Dockerfile           build, migrations-build, migrator, api
├── frontend/                Vue 3 + Vite
│   └── src/                 views, components, stores, services, i18n, utils
├── tests/                   Storefront.Api.Tests (fora de backend/: o SDK web engloba **/*.cs)
├── database/upgrades/       baseline para bases criadas antes das migrations
├── deploy/
│   ├── lightsail/           produção: compose (API + MySQL + cloudflared), deploy, backup, bootstrap da VPS
│   ├── local-cloud/         a mesma divisão, simulada na máquina
│   └── README.md            passo a passo Cloudflare + Lightsail + GitHub
├── docs/                    plano, runbook, ADRs, modelo de dados
├── scripts/                 test-up, cloud-local-up, env-doctor, backup
└── docker-compose.yml       tudo em um: db, migrator, backend, frontend (nginx)
```

---

## CI/CD

[`ci.yml`](.github/workflows/ci.yml) em todo pull request, e antes de todo deploy:

- **Backend** — build Release com `TreatWarningsAsErrors`, `dotnet format --verify-no-changes`,
  `dotnet ef migrations has-pending-model-changes` (falha se o modelo divergir das
  migrations) e `dotnet test`
- **Frontend** — `type-check`, `eslint`, `prettier --check`, `vitest`, `build`
- **E2E** — Playwright em chromium
- **Compose** — valida todas as stacks, a de produção inclusive, contra os `.env.example`
- **Deploy scripts** — ShellCheck e o bit de execução dos scripts que rodam na VPS

A cada push na `main`, [`release.yml`](.github/workflows/release.yml) roda o CI,
publica `storefront-backend` e `storefront-migrator` no GHCR (`sha-<commit>`),
passa o Trivy e chama [`deploy.yml`](.github/workflows/deploy.yml): a API vai para a
VPS por SSH, com dump do banco antes e rollback automático se ela não subir, e
depois a vitrine vai para o Pages. Para voltar a uma versão, rode o **Deploy** à
mão com o commit dela. Configuração em [`deploy/README.md`](deploy/README.md).

---

## Estado e roadmap

O plano completo, com os bugs encontrados e o que vem depois, está em
[`docs/PLANO_DE_MELHORIAS.md`](docs/PLANO_DE_MELHORIAS.md).

Limitações conhecidas, explicitamente:

- **Preview de link (Open Graph) é estático.** O crawler do WhatsApp não executa
  JavaScript, então um título vindo de `store_settings` depois do mount nunca é
  lido. Preview por promoção exige renderizar a página no servidor.
- **Uma stack por loja.** Multi-tenant real (`tenant_id` + resolução por
  subdomínio) só se paga com clientes suficientes; ver
  [ADR 0005](docs/adr/0005-white-label-antes-de-multi-tenant.md).
- **`name: pharmacy-system` no compose continua com o nome antigo.** Ele prefixa os
  volumes, então trocá-lo sem migrar os dados sobe a stack vazia. Procedimento em
  [`docs/OPERACOES.md`](docs/OPERACOES.md) §9; o ganho é só cosmético.
- **`ItemPromotion` é produto e promoção ao mesmo tempo.** Separar em `Product` +
  `Offer` é migração de dados, planejada e ainda não feita.
- **Busca usa `LIKE '%termo%'`**, que não usa índice. Correto neste tamanho;
  revisitar com dezenas de milhares de linhas.

---

## Sobre

Desenvolvido por **Eduardo Hipolito Anacleto** — Full-Stack Software Developer,
Auckland, Nova Zelândia.

- 📧 eduardohanacleto@gmail.com
- 💼 <https://linkedin.com/in/eduardohipolitoanacleto>
- 🐙 <https://github.com/EduardoHAnacleto>

Licença: todos os direitos reservados; o código está disponível só para avaliação (termos em [LICENSE](LICENSE)). Uso em produção ou comercial exige um acordo por escrito.
