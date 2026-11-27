# Deploy: Cloudflare na frente, EC2 com a API e o banco

O porquê de cada escolha está no
[ADR 0009](../docs/adr/0009-cloudflare-na-frente-ec2-so-com-api-e-banco.md). Aqui
fica o como.

```
loja.<domínio>  → Cloudflare Pages   (o SPA; estático, servido da borda)
api.<domínio>   → cache da Cloudflare → Tunnel → EC2: API + MySQL
img.<domínio>   → Cloudflare R2      (imagens das promoções, imutáveis)
```

Troque `<domínio>` pelo seu domínio, que precisa estar na Cloudflare (registrado
lá ou com os nameservers apontados para ela).

---

## Custo esperado

| Peça | Custo |
|---|---|
| Pages | gratuito (arquivos estáticos não são cobrados por requisição) |
| Cache da Cloudflare, Tunnel | gratuitos |
| R2 | 10 GB e as operações de leitura iniciais gratuitos; **sem cobrança de saída** |
| EC2 t4g.small (2 vCPU ARM, 2 GB) | o maior item — ~US$ 12/mês sob demanda em us-east-1; São Paulo (sa-east-1) custa bem mais; menos com Savings Plan |
| EBS gp3 20 GB | ~US$ 1,60/mês em us-east-1 |
| IPv4 público | ~US$ 3,60/mês (a AWS cobra todo IPv4 público, mesmo sem porta aberta) |

Confira os preços da sua região na calculadora da AWS antes de decidir: a
latência até a EC2 pesa pouco aqui, porque quase toda leitura sai da borda da
Cloudflare, e a região mais barata pode ser a escolha certa.

O IPv4 só é necessário para a instância sair para a internet (puxar imagens,
falar com a Cloudflare). Nenhuma porta de entrada é aberta.

---

## 1. Cloudflare

### 1.1 R2 — imagens

1. **R2 › Create bucket**: `storefront-images` (ou o nome que preferir).
2. No bucket, **Settings › Custom Domains › Connect Domain**: `img.<domínio>`.
   É o domínio público das imagens, com o cache da Cloudflare na frente. Não use o
   endereço `r2.dev` em produção: ele é limitado e não passa pelo cache.
3. **R2 › Manage API tokens › Create API token**: permissão **Object Read &
   Write**, restrita a esse bucket. Guarde o *Access Key ID* e o *Secret Access
   Key* (aparecem uma vez só) e anote o **Account ID** da página do R2.

Imagens não precisam de Cache Rule: a extensão `.png/.jpg/.webp` já é cacheável
por padrão, e cada objeto sai da API com `Cache-Control: public, max-age=31536000,
immutable`.

### 1.2 Tunnel — acesso à EC2 sem porta aberta

1. **Networking › Tunnels › Create a tunnel** (tipo *cloudflared*), nome
   `storefront`. Copie o **token** do comando de instalação para Docker.
2. No tunnel, **Routes › Add route › Published application**:
   - Hostname: `api` · domínio `<domínio>`
   - Service URL: `http://api:80` (o nome do serviço no compose da EC2)

   O painel cria sozinho o registro DNS de `api.<domínio>`.

### 1.3 Cache Rule — leituras públicas da API

**Caching › Cache Rules › Create rule**:

- Expressão (*Edit expression*):

  ```
  (http.host eq "api.<domínio>" and starts_with(http.request.uri.path, "/api/v1/") and http.request.method eq "GET")
  ```

- **Cache eligibility:** *Eligible for cache*
- **Edge TTL:** *Use cache-control header if present, bypass cache if not*
- **Browser TTL:** *Respect origin*

A regra só torna as rotas *elegíveis*. Quem decide o que é guardado, e por
quanto tempo, é a API: as leituras públicas saem com
`Cache-Control: public, max-age=15, s-maxage=45`, e todo o resto — admin, login,
erros — sai `no-store`. Sem a regra, a Cloudflare não guarda JSON nenhum.

### 1.4 Pages — o SPA

**Workers & Pages › Create › Pages › Connect to Git** (ou envio manual, abaixo):

| Campo | Valor |
|---|---|
| Root directory | `frontend` |
| Build command | `npm run build-only` |
| Build output | `dist` |
| Variável de ambiente | `VITE_API_BASE_URL` = `https://api.<domínio>` |
| Variável de ambiente | `VITE_ENABLED_LOCALES` = o mesmo valor de `ENABLED_LOCALES` no `.env` da EC2 (vazio = todos) |
| Variável de ambiente | `NODE_VERSION` = `22` |

`VITE_ENABLED_LOCALES` deixa a página no idioma padrão desde a primeira pintura —
`<html lang>`, título, prévia de link e nome do app instalado — em vez de português
até a API responder. Um idioma sem tradução faz o build falhar, com o motivo. A
API continua decidindo em tempo de execução: se as duas listas divergirem, vale a
dela assim que as configurações chegam, e só a primeira pintura fica errada.

Depois, **Custom domains**: `loja.<domínio>`.

Sem Git (nada de CI por enquanto), dá para publicar da sua máquina:

```powershell
cd frontend
$env:VITE_API_BASE_URL = 'https://api.<domínio>'; $env:VITE_ENABLED_LOCALES = 'pt-BR'; npm run build-only
Remove-Item Env:VITE_API_BASE_URL, Env:VITE_ENABLED_LOCALES
npx --yes wrangler@4.168.0 pages deploy dist --project-name storefront
```

A remoção das duas variáveis não é cosmética: deixadas na sessão, elas entram no
próximo build ou teste rodado ali.

Rotas do SPA (`/cart`, `/admin`...) funcionam sem configuração: sem um `404.html`,
o Pages devolve o `index.html`. O `public/_headers` deixa os arquivos de
`/assets/` cacheáveis por um ano no navegador.

---

## 2. EC2

### 2.1 Instância

- **AMI:** Amazon Linux 2023 (arm64) · **tipo:** `t4g.small`
- **Disco:** gp3, 20 GB
- **Security group:** **nenhuma regra de entrada.** Administre pelo *Session
  Manager* (SSM), ou libere SSH só para o seu IP.

Instale o Docker e o plugin compose:

```bash
sudo dnf install -y docker
sudo systemctl enable --now docker
sudo mkdir -p /usr/local/lib/docker/cli-plugins
sudo curl -fsSL "https://github.com/docker/compose/releases/latest/download/docker-compose-linux-aarch64" \
  -o /usr/local/lib/docker/cli-plugins/docker-compose
sudo chmod +x /usr/local/lib/docker/cli-plugins/docker-compose
```

### 2.2 Imagens

Sem CI, as imagens são construídas na sua máquina, para ARM. Os estágios que
compilam rodam na arquitetura da sua máquina e só o resultado sai arm64, então
não há emulação lenta:

```powershell
docker buildx build --platform linux/arm64 --target api      -t local/storefront-backend:latest  --load backend
docker buildx build --platform linux/arm64 --target migrator -t local/storefront-migrator:latest --load backend
docker save local/storefront-backend:latest local/storefront-migrator:latest -o storefront-images.tar
```

Copie o `.tar` para a instância, carregue com `docker load -i storefront-images.tar`
e use `IMAGE_PREFIX=local` no `.env` da EC2. Alternativa: marcar com o nome do
GHCR, `docker push`, e manter `IMAGE_PREFIX` apontando para lá.

### 2.3 Subir

Copie `deploy/ec2/` para a instância (por exemplo, `/opt/storefront`), então:

```bash
cd /opt/storefront
cp .env.example .env
nano .env                 # preencha tudo; gere segredos com openssl rand -base64 48
docker compose up -d      # na primeira vez também constrói a imagem do MySQL
docker compose ps         # api (healthy), cloudflared (running), migrator (exited 0)
```

O MySQL é a imagem oficial com o `mysql/low-memory.cnf` copiado para dentro
(`mysql/Dockerfile`), e não montado: o MySQL ignora, com só um aviso no próprio
log, um arquivo de configuração que qualquer usuário pode alterar, e um arquivo
vindo de um checkout no Windows chega assim. Depois de editar o `.cnf`,
`docker compose up -d --build db`.

Cada serviço guarda no máximo três arquivos de log de 10 MB (`x-logging` no
compose); sem isso, o Docker deixa os logs crescerem até lotar o disco.

---

## 3. Conferir

```bash
# A leitura pública vem da borda depois da primeira vez:
curl -sI https://api.<domínio>/api/v1/store-settings | grep -i -E 'cf-cache-status|cache-control'
#   cache-control: public, max-age=15, s-maxage=45
#   cf-cache-status: MISS   (primeira)  →  HIT  (repetindo dentro de 45 s)

# O admin nunca:
curl -sI https://api.<domínio>/api/v1/categories | grep -i -E 'cf-cache-status|cache-control'
#   cache-control: no-store
#   cf-cache-status: DYNAMIC

# O MySQL leu o low-memory.cnf (256, 0, 40). 128, 1, 151 são os padrões:
# o arquivo foi ignorado.
echo 'SELECT @@innodb_buffer_pool_size DIV 1048576, @@performance_schema, @@max_connections' \
  | docker compose exec -T db sh -c 'mysql -uroot -p"$MYSQL_ROOT_PASSWORD" -N 2>/dev/null'
```

Depois, abra `https://loja.<domínio>`, entre no admin, crie uma promoção com
imagem e confirme que a URL da imagem começa por `https://img.<domínio>/`.

---

## 4. Migrar uma instalação existente

**Banco.** No servidor antigo:
`docker compose exec db mysqldump -uroot -p --single-transaction <banco> > dump.sql`;
na EC2, depois do primeiro `up`:
`docker compose exec -T db mysql -uroot -p <banco> < dump.sql`.

**Imagens.** O caminho no banco não muda — o objeto no R2 usa a mesma chave
(`images/promotions/<arquivo>`). Copie a pasta do volume antigo para o bucket com
qualquer cliente S3, por exemplo:

```bash
aws s3 sync ./images/promotions s3://storefront-images/images/promotions \
  --endpoint-url https://<account-id>.r2.cloudflarestorage.com \
  --cache-control "public, max-age=31536000, immutable"
```

---

## 5. Backup

O banco agora mora na EC2, então o backup é seu. O mínimo: um `mysqldump` diário
compactado, enviado ao mesmo R2 (num prefixo `backups/` ou noutro bucket), e um
snapshot semanal do volume EBS pelo *Data Lifecycle Manager*. Teste a
restauração antes de precisar dela.

**Uma imagem apagada do bucket** é percebida pela própria API: a cada 6 horas, e
sempre que ela sobe, cada arquivo é conferido (`Media__AuditIntervalHours` muda o
intervalo; zero desliga). O que sumiu ganha o selo "sem imagem" no admin e entra
no alerta, e o log diz qual arquivo foi. Para restaurar, edite a promoção e use
**Trocar imagem** com o mesmo arquivo: a API reconhece os bytes, grava o objeto
outra vez com uma chave nova e move para ela todas as promoções que usavam a
imagem. Com um arquivo diferente, só a promoção editada muda. Na vitrine, a troca aparece em até ~1 minuto, o tempo do cache da borda.
Se o bucket for restaurado de uma cópia, a checagem seguinte tira os selos sozinha.

---

## 6. Simular tudo isso na máquina

```powershell
.\scripts\cloud-local-up.ps1
```

`deploy/local-cloud/` sobe a mesma divisão sem conta na Cloudflare: API e MySQL
(com o mesmo `low-memory.cnf`), MinIO no lugar do R2 e o emulador oficial do
Pages servindo o SPA em outra origem.

| | Local | Produção |
|---|---|---|
| Vitrine | http://127.0.0.1:8788 | https://loja.&lt;domínio&gt; |
| API | http://127.0.0.1:5101 | https://api.&lt;domínio&gt; |
| Imagens | http://127.0.0.1:9100/storefront-images/... | https://img.&lt;domínio&gt;/... |

O que **não** dá para simular é o cache da borda em si; os testes de integração
(`EdgeCachingTests`) fixam os cabeçalhos que o dirigem.

Nem o login do admin no Safari ao recarregar a página: o cookie de sessão é
`Secure` e a simulação roda em http. O Chromium abre exceção para `127.0.0.1`
e manda o cookie; o WebKit o guarda, mas só o envia por HTTPS, então no
Safari (e no projeto `mobile-safari` do Playwright) recarregar o admin na
simulação volta para o login. Em produção, tudo é HTTPS.
