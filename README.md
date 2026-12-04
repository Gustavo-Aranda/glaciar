# 🏔️ Glaciar E-Commerce — Artigos & Equipamentos Técnicos Outdoor

> **Painel Central do Projeto** — Plataforma de comércio eletrônico voltada a equipamentos e vestuário térmico de alta performance para montanhismo, trekking e expedições, com arquitetura limpa, core transacional robusto e suíte automatizada de testes E2E e API.

---

## 📌 1. Resumo do Projeto

O **Glaciar** é uma plataforma completa de e-commerce desenvolvida com foco em robustez transacional, experiência fluida de usuário e conformidade rigorosa com regras de negócio complexas. 

O fluxo de compras segue uma esteira orientada a estados:

```
[ Catálogo / Produto ] ➔ [ Carrinho Local ] ➔ [ Checkout Multimeios ] ➔ [ Confirmação / Pedido ]
```

### Principais Destaques Funcionais
* **Catálogo & Estoque em Tempo Real:** Validação de disponibilidade por SKU (tamanho, cor) e temporizador regressivo de reserva temporária de estoque no carrinho (janela de 15 minutos).
* **Gestão de Carrinho com Batch Diff:** Manipulação ágil em memória pelo cliente e sincronização atômica diferencial com o banco de dados antes de ir ao checkout.
* **Checkout Multimeios & Cupons:** Seleção/cadastro de múltiplos endereços com apelidos, frete dinâmico por UF, aplicação de cupons (máximo 1 promocional e múltiplos de troca) e rateio flexível do pagamento em múltiplos cartões de crédito.
* **Geração de Troco em Cupom:** Quitação integral da compra via cupons excedentes gerando automaticamente um novo cupom de troca com o valor residual.
* **Ciclo Operacional & Logística Reversa:** Máquina de estados finita blindada para aprovação/recusa de pagamentos, despacho, confirmação de entrega e protocolo completo de trocas/devoluções com reentrada física em estoque.

---

## 🎓 2. Para Que Foi Feito

O projeto foi concebido e implementado para a disciplina de **LES (Laboratório de Engenharia de Software)** da **FATEC**, sob orientação acadêmica.

### Propósitos e Objetivos de Engenharia:
1. **Modelagem de Domínio Rico (DDD):** Abandonar modelos anêmicos, encapsulando invariantes, setters privados e a máquina de estados diretamente na entidade `Pedido`.
2. **Separação Estrita de Conceitos (Clean Architecture):** Garantir independência total do núcleo de negócios em relação a frameworks web, bancos de dados e interfaces visuais.
3. **Resolução de Regras de Negócio Críticas:** Implementar regras complexas de e-commerce corporativo (piso mínimo de R$ 10,00 por cartão, exceção de resíduo pós-cupom, integridade referencial em inativações vs. exclusões físicas).
4. **Blindagem Transacional e de Concorrência:** Emprego de **Concurrency Tokens** (Optimistic Concurrency) no Entity Framework Core para evitar processamento duplicado (*double spending*), além de isolamento estrito contra vulnerabilidades IDOR.
5. **Automação Integral de Qualidade (QA / SDET):** Validação sistemática de todas as regras com testes ponta a ponta (E2E) e de contrato de API com Cypress.

---

## 🛠️ 3. Stacks Tecnológicas

| Camada | Tecnologia | Detalhes e Justificativas |
| :--- | :--- | :--- |
| **Frontend** | Vanilla JavaScript (ES6+), HTML5 Semântico, Vanilla CSS | Zero dependências ou frameworks pesados; componentização nativa (Toast, Loading Overlay); máxima velocidade de carregamento e controle total sobre o DOM. |
| **Backend** | .NET 10 (C#) & ASP.NET Core Web API | **Clean Architecture** e **DDD**; separação estrita em 4 camadas (`Domain`, `Application`, `Infrastructure`, `API`); mapeamento com AutoMapper; validação fluida com Domain Exceptions. |
| **Persistência** | PostgreSQL (Supabase) & Entity Framework Core | Migrações versionadas, transações atômicas com **Unit of Work**, `ExecuteUpdate` para concorrência de estoque e `AsSplitQuery` para leitura eficiente de agregados. |
| **IA Generativa Local** | Ollama (`glaciar-assistant` / `hf.co/GustavoAranda/glauciar:Q4_K_M`) | Inferência local para o chatbot consultivo (**Glaucia**), usando modelo GGUF customizado via `ollama/Modelfile` sem dependência de APIs pagas. |
| **Contêineres** | Docker & Docker Compose | Ambientes reprodutíveis e isolados; API conteinerizada em imagem .NET 10, Frontend via Nginx Alpine e servidor Ollama com provisionamento automático do modelo. |
| **Qualidade & QA** | Cypress 16+ (JavaScript) | Suíte automatizada cobrindo jornadas E2E completas no navegador e testes diretos de contrato HTTP (`cy.request()`). |

---

## 📁 4. Divisões do Projeto

A organização de diretórios do repositório reflete a separação de responsabilidades da aplicação:

```
glaciar/
├── frontend/                   # Interface web do cliente e do administrador
│   ├── admin/                  # Painéis operacionais (pedidos, clientes, devoluções)
│   ├── css/                    # Folhas de estilo modulares e Design System
│   ├── js/                     # Componentes nativos, carrinho, checkout e serviços UI
│   ├── Dockerfile              # Imagem Nginx Alpine para servir o frontend
│   └── *.html                  # Telas públicas (index, catálogo, carrinho, checkout, login)
│
├── src/                        # Solução Backend em .NET 10 (Clean Architecture)
│   ├── glaciar.Domain/         # Entidades puras, agregados, regras de cupons e máquina de estados
│   ├── glaciar.Application/    # Casos de uso, DTOs, interfaces de serviços e regras de negócio
│   ├── glaciar.Infrastructure/ # EF Core DbContext, mapeamentos, repositórios e serviços de dados
│   ├── glaciar.API/            # Controllers REST, middlewares de erro, DI e Program.cs
│   └── Dockerfile              # Build multi-stage e runtime da API .NET
│
├── ollama/                     # Provisionamento do modelo de IA local (Ollama)
│   ├── Modelfile               # Definição do modelo customizado `glaciar-assistant` (template, parâmetros e prompt base)
│   └── entrypoint.sh           # Script de inicialização: baixa o modelo base e cria o `glaciar-assistant`
│
├── scripts/                    # Script SQL único de implantação e carga (RNF0013)
│   └── glaciar_completo.sql    # DDL das tabelas + domínios (produtos, SKUs, cupons) + clientes e pedidos da apresentação
│
├── tests/                      # Automação de testes de qualidade (Cypress)
│   ├── cypress/e2e/            # Especificações de teste organizadas por domínio/módulo
│   ├── cypress.config.js       # Configurações do Cypress (baseUrls, timeouts, projetos)
│   └── package.json            # Dependências e scripts de execução de teste
│
├── docker-compose.yml          # Orquestração local dos serviços API e Frontend
└── *.md                        # Documentações técnicas especializadas da aplicação
```

---

## 🚀 5. Guia Completo: Ambiente, Banco, Variáveis, Execução e Publicação

### 5.1 Pré-requisitos (Ambiente de Desenvolvimento)
Antes de iniciar, instale na máquina:
* **.NET 10 SDK** — para compilar e executar a API localmente (`dotnet run` / `dotnet publish`).
* **Docker e Docker Compose** — para subir os contêineres da aplicação (`api`, `frontend` Nginx e `ollama`).
* **Node.js (v18+) e npm** — para executar a suíte de testes Cypress em `tests/` (ou servir o frontend localmente).
* **Banco PostgreSQL / Supabase** — instância PostgreSQL acessível via string de conexão (ou projeto no Supabase).

---

### 5.2 Configurar Variáveis de Ambiente, Chaves de API e Senhas
O projeto não utiliza chaves pagas de APIs externas (a IA generativa roda localmente com **Ollama**).

> ⚠️ **Nota acadêmica:** As credenciais, senhas de acesso e dados de conexão com o banco abaixo estão detalhados neste `README.md` **por solicitação expressa do professor**, exclusivamente para facilitar a execução e avaliação do projeto na disciplina de LES. Em ambientes reais de produção, esses valores nunca devem ser versionados.

1. **Arquivo `.env` na raiz do projeto** *(usado pelo `docker-compose.yml`)*:
   ```env
   SUPABASE_CONNECTION=Host=aws-1-sa-east-1.pooler.supabase.com;Port=5432;Database=postgres;Username=postgres.izgsumhbskqzuowxttyx;Password=nIlBJHhLf1033tKb;Pooling=false;CommandTimeout=1000
   OLLAMA_BASE_MODEL=hf.co/GustavoAranda/glauciar:Q4_K_M
   OLLAMA_MODEL=glaciar-assistant
   ```
   Variáveis opcionais aceitas pelo `docker-compose.yml`: `OLLAMA_BASE_URL` (padrão `http://ollama:11434`), `OLLAMA_TEMPERATURE` (`0.1`), `OLLAMA_MAX_TOKENS` (`160`), `OLLAMA_KEEP_ALIVE` (`15m`) e `OLLAMA_TIMEOUT_SECONDS` (`180`).

2. **Arquivo `src/glaciar.API/appsettings.Development.json`** *(usado ao rodar a API localmente com `dotnet run`)*:
   ```json
   {
     "ConnectionStrings": {
       "DefaultConnection": "Host=aws-1-sa-east-1.pooler.supabase.com;Port=5432;Database=postgres;Username=postgres.izgsumhbskqzuowxttyx;Password=nIlBJHhLf1033tKb;Pooling=false;CommandTimeout=1000"
     },
     "Ollama": {
       "BaseUrl": "http://localhost:11434",
       "Model": "glaciar-assistant",
       "Temperature": 0.1,
       "MaxTokens": 160,
       "KeepAlive": "15m",
       "TimeoutSeconds": 180
     }
   }
   ```

3. **Credenciais de Acesso ao Sistema (Contas Seed — `scripts/glaciar_completo.sql`):**
   Todas as contas pré-cadastradas utilizam a mesma senha padrão **`Senha123!`**:

   | Perfil | E-mail | Senha | Observação |
   | :--- | :--- | :--- | :--- |
   | **Administrador (`ADM`)** | `admin@glaciar.com` | `Senha123!` | Acesso ao painel administrativo (`/frontend/admin/`) |
   | **Cliente (`CLI`)** | `cliente@glaciar.com` | `Senha123!` | Cliente padrão com endereço, cartão e cupom `TROCA-APR-150` |
   | **Cliente (`CLI`)** | `mariana.silva@glaciar.com` | `Senha123!` | Cliente de apresentação com cupom `TROCA-APR-80` |
   | **Cliente (`CLI`)** | `lucas.oliveira@glaciar.com` | `Senha123!` | Cliente de apresentação (`RJ`) |
   | **Cliente (`CLI`)** | `camila.santos@glaciar.com` | `Senha123!` | Cliente de apresentação (`MG`) |
   | **Cliente (`CLI`)** | `rafael.costa@glaciar.com` | `Senha123!` | Cliente de apresentação (`RS`) |

---

### 5.3 Criar e Popular o Banco de Dados
A API não aplica migrations automaticamente na inicialização (`Program.cs`). Em um banco PostgreSQL/Supabase limpo:

1. Acesse o **SQL Editor** do Supabase (ou conecte via `psql`).
2. Execute o script único e idempotente [`scripts/glaciar_completo.sql`](./scripts/glaciar_completo.sql):
   ```bash
   psql "postgresql://USUARIO:SENHA@HOST:5432/postgres" -f scripts/glaciar_completo.sql
   ```
   Ele cria todas as 19 tabelas, índices, categorias, 13 produtos, 26 SKUs, usuários (`admin@glaciar.com` e `cliente@glaciar.com`, além de 4 clientes extras — todos com senha `Senha123!`), endereços, cartões, cupons e pedidos de `06/2026` a `12/2026` para popular o gráfico de análise.

*(Opcional: caso prefira criar o schema via EF Core, execute `dotnet ef database update --project src/glaciar.Infrastructure --startup-project src/glaciar.API` e, em seguida, rode o `scripts/glaciar_completo.sql` para carregar os dados.)*

---

### 5.4 Rodar em Ambiente de Desenvolvimento (Local)
Para desenvolver e depurar sem buildar imagens da API e do frontend a cada alteração:

1. **(Opcional) Subir o Ollama localmente para o chatbot:**
   * **Opção 1 — Via Docker (recomendado):**
     ```bash
     docker compose up -d ollama
     ```
     Na **primeira execução**, o `ollama/entrypoint.sh` baixa automaticamente o modelo base (`hf.co/GustavoAranda/glauciar:Q4_K_M` no Hugging Face) e cria o modelo customizado `glaciar-assistant` a partir de `ollama/Modelfile`, persistindo tudo no volume `ollama_data`. Esse processo exige acesso à internet e pode levar alguns minutos dependendo da conexão. Acompanhe o andamento com:
     ```bash
     docker compose logs -f ollama
     ```
     Quando aparecer `Modelo 'glaciar-assistant' pronto para inferência!` (ou `ollama list` exibir `glaciar-assistant`), a porta `11434` estará pronta para uso.
   * **Opção 2 — Ollama instalado nativamente na máquina (sem Docker):**
     Com o [Ollama](https://ollama.com/) instalado e em execução (`ollama serve` na porta `11434`), baixe o modelo base e crie o modelo customizado manualmente na raiz do projeto:
     ```bash
     ollama pull hf.co/GustavoAranda/glauciar:Q4_K_M
     ollama create glaciar-assistant -f ollama/Modelfile
     ```
     *(Sem o `ollama create`, a API falhará ao tentar consultar o modelo `glaciar-assistant` configurado em `appsettings.Development.json`.)*
2. **Subir a API .NET 10:**
   ```bash
   dotnet run --project src/glaciar.API
   ```
   A API ficará disponível em `http://localhost:5205` (e `https://localhost:7015` no perfil `https`).
3. **Servir o Frontend na porta `5500`** *(porta liberada no CORS da API)*:
   Use a extensão **Live Server** do VS Code ou via Node:
   ```bash
   npx http-server frontend -p 5500
   ```
   Acesse `http://localhost:5500` (ou `http://127.0.0.1:5500`).

> ℹ️ **Sobre desempenho e limites da IA local:** por padrão o contêiner `ollama` executa em CPU (sem passthrough de GPU configurado no `docker-compose.yml`), portanto cada resposta pode levar dezenas de segundos. A API aplica timeout padrão de `180s` e rate limit no endpoint `/api/chatbot/mensagem` (máximo de 2 inferências simultâneas com fila de 4, e 10 requisições/minuto por IP).

---

### 5.5 Publicar e Rodar a Aplicação (Docker Compose & Build Manual)

#### Opção A — Publicação completa com Docker Compose (Recomendado)
Na raiz do projeto (com o `.env` configurado):
```bash
# Construir as imagens e iniciar os serviços (ollama, api e frontend)
docker compose up --build -d
```
* 🌐 **Frontend (Nginx):** [http://localhost:5500](http://localhost:5500) (porta interna `80`)
* ⚙️ **Backend API (.NET 10):** [http://localhost:5205/api](http://localhost:5205/api) (porta interna `8080`)
* 🤖 **Ollama (IA Local):** `http://127.0.0.1:11434`

> ⏳ **Importante na primeira inicialização:** O serviço `api` possui `depends_on: ollama (condition: service_healthy)` com `start_period` de até `15m`. Na primeira subida, a API e o Frontend aguardarão o Ollama concluir o download de `hf.co/GustavoAranda/glauciar:Q4_K_M` e criar o modelo `glaciar-assistant`. Acompanhe com `docker compose logs -f ollama`.

Para encerrar os contêineres:
```bash
docker compose down
```

#### Opção B — Build / Publish manual para servidor próprio
* **Backend (.NET 10):**
  ```bash
  dotnet publish src/glaciar.API/glaciar.API.csproj -c Release -o ./publish
  ```
  No servidor de destino, defina `ConnectionStrings__DefaultConnection` (e `Ollama__BaseUrl`, se aplicável) nas variáveis de ambiente e execute:
  ```bash
  dotnet ./publish/glaciar.API.dll
  ```
* **Frontend (Estático):**
  Publique o conteúdo da pasta `frontend/` em qualquer servidor web (Nginx, Caddy, Apache ou hospedagem estática). Caso a API esteja em outro domínio/porta diferente de `http://localhost:5205/api`, atualize a URL base nos scripts de `frontend/` e libere a nova origem no CORS em `src/glaciar.API/Program.cs`.

---

### 5.6 Instalando e Executando os Testes (Cypress)

A suíte de testes de ponta a ponta e contrato HTTP é gerenciada na pasta `tests/`.

#### 1. Instalar as dependências do Cypress
```bash
cd tests
npm install
```

#### 2. Executar toda a suíte completa no terminal (Headless)
```bash
# Executa todos os testes E2E e de API
npm test

# Ou diretamente pelo npx:
npx cypress run
```

#### 3. Executar suítes específicas por módulo
```bash
# Executar apenas testes de Checkout e Vendas
npx cypress run --spec "cypress/e2e/checkout-vendas-clientes/**"

# Executar apenas testes de CRUD de Clientes
npx cypress run --spec "cypress/e2e/crud-clientes/**"

# Executar apenas testes do Ciclo Logístico, Trocas e Estados
npx cypress run --spec "cypress/e2e/troca-estados/**,cypress/e2e/devolucoes-trocas/**"
```

#### 4. Abrir no modo interativo (com interface visual)
```bash
npx cypress open
# ou: npm run cypress:open
```

---

## 📚 6. Central de Documentação Técnica

Para aprofundar nos detalhes de cada módulo, consulte as documentações dedicadas:

| Tópico | Documento | Conteúdo Detalhado |
| :--- | :--- | :--- |
| 🏗️ **Arquitetura de Software** | [`ARQUITETURA.md`](./ARQUITETURA.md) | Organização em **Clean Architecture**, DDD, divisão e dependências entre camadas (.NET 10), persistência com EF Core e arquitetura de Front-end (Batch Diff e UI Services). |
| ⚙️ **Regras de Negócio e Checkout** | [`REGRAS_CHECKOUT.md`](./REGRAS_CHECKOUT.md) | Regras de pagamento multimeios (**RN0034**), flexibilização de resíduo (**RN0035**), limite de cupom promocional (**RN0033**), troco em cupom de troca (**RN0036**) e diagrama de sequência. |
| 🔁 **Máquina de Estados e Logística** | [`MAQUINA_DE_ESTADOS.md`](./MAQUINA_DE_ESTADOS.md) | Ciclo de vida completo do pedido, diagrama visual de estados, matriz de transições e atores autorizados (Admin vs. Cliente), logística reversa e pilares de blindagem contra burlas. |
| 📡 **Contratos de API** | [`CONTRATOS_API.md`](./CONTRATOS_API.md) | Especificação das rotas REST, headers de contexto (`X-Usuario-Id`), exemplos completos de payloads JSON de envio e retorno, e catálogo de códigos de erro HTTP. |
| 🧪 **Catálogo de Casos de Teste** | [`CASOS_DE_TESTE.md`](./CASOS_DE_TESTE.md) | Inventário exaustivo de todos os testes automatizados Cypress método a método, nomes dos testes (`it`), descritivo funcional, requisitos cobertos (DRS) e guia de execução. |


---

## 👨‍💻 Autoria e Informações Acadêmicas
Projeto desenvolvido para a disciplina de **LES (Laboratório de Engenharia de Software)** — **FATEC**.
