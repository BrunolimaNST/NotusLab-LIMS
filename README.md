# 🧪 NotusLab LIMS — Laboratory Information Management System

> **Projeto Final de Laboratório de Programação II**  
> **Professor:** Willen Leolatto Carneiro  
> **Instituição de Ensino Superior:** Ciência da Computação / Engenharia de Software  
> **Equipe (Dupla):**  
> - **Aluno 1:** Bruno Lima <!-- Adicione o RA se necessário -->
> - **Aluno 2:** Cauan da Costa <!-- Adicione o sobrenome e RA se necessário -->

> **Documentação Técnica & Guia Completo de Setup:**  
> Consulte [`REQUIREMENTS.md`](./REQUIREMENTS.md) (ou [`REQUIREMENTS.txt`](./REQUIREMENTS.txt)) para o inventário completo de dependências, regras de negócio, mapa completo de rotas, variáveis de ambiente e troubleshooting.  
> Consulte também [`arquitetura.md`](./arquitetura.md) e [`DOCUMENTACAO_IA.md`](./DOCUMENTACAO_IA.md).

---

## 📋 1. Apresentação do Projeto

O **NotusLab LIMS** é uma plataforma web multi-tenant de Gestão de Informações Laboratoriais (*Laboratory Information Management System*) desenvolvida para laboratórios de análises clínicas — com suporte nativo a identidade visual isolada para **Cinese Análises Clínicas** (`CINESI`) e **Vitality Diagnostics** (`VITALITY`).

O sistema atende às diretrizes da norma internacional **CLSI H3-A6** e da **RDC 786/2023 da ANVISA**, cobrindo:

1. **Inteligência Pré-Analítica (CLSI H3-A6):** Agrupamento determinístico de exames compatíveis no menor número de tubos físicos, ordenação internacional de flebotomia (Citrato Azul → Soro Amarelo/Vermelho → Heparina Verde → EDTA Roxo → Fluoreto Cinza) e cálculo de jejum máximo.
2. **Motor de Recoleta Atômica & WhatsApp:** Fluxo transacional ACID (`prisma.$transaction`) que invalida a amostra com falha pré-analítica, gera amostra substituta rastreável (`AMO-REC-...`) e redige notificação humanizada para WhatsApp.
3. **Bancada Analítica, Máquina de Estados & Valores Críticos (Pânico):** Transição de estados (`AGUARDANDO` → `EM_TRIAGEM` → `ACEITA` → `EM_PROCESSAMENTO` → `CONCLUIDA`) e painel de Valores Críticos com registro formal de contato médico (CRM e conduta).
4. **Multi-Tenancy & RBAC:** Smart Login em 4 etapas e controle de acesso entre **Recepção** (`RECEPCAO`), **Bancada/Laboratório** (`LABORATORIO`) e **Administração** (`ADMIN`).
5. **Qualidade, Estoque e Logística B2B:** Monitoramento de perdas financeiras por recoleta, alertas de estoque/validade de reagentes, registro de POPs, modo Kiosk para Sala de Coleta, Logística B2B (cadeia fria e SLA) e Laudo Autenticado.

---

## 🛠️ 2. Stack Tecnológica

| Componente | Tecnologia | Versão (`package.json`) | Finalidade |
| :--- | :--- | :--- | :--- |
| **Backend Runtime** | Node.js | `>= 22.0.0 <= 24.x` | Execução server-side |
| **Framework Web** | Express.js | `^4.19.2` | API RESTful (`/api/v1`) e middlewares |
| **Live Reload** | Nodemon + ts-node | `^3.1.14` / `^10.9.2` | Recarga automática em desenvolvimento |
| **Validação** | Zod | `^3.23.8` | Validação fail-fast de payloads e queries |
| **ORM & Banco** | Prisma ORM + PostgreSQL | `^5.22.0` / `postgres:16-alpine` | Modelagem relacional, migrations e seed |
| **Infraestrutura** | Docker & Docker Compose | `compose v2+` | Container PostgreSQL 16 com healthcheck |
| **Frontend SPA** | React + Vite + TypeScript | `^18.3.1` / `^5.4.10` / `~5.6.2` | Interface SPA reativa |
| **Roteamento & HTTP** | React Router DOM + Axios | `^7.18.4` / `^1.20.0` | Rotas protegidas RBAC e consumo da API |
| **Estilização & Animações** | Tailwind CSS + Lucide + GSAP + Framer Motion | `^3.4.17` / `^1.50.0` / `^3.15.0` / `^14.0.0` | Design multi-tenant por CSS variables e microinterações |

---

## 📁 3. Estrutura de Pastas

> **Importante:** O backend executável ativo fica na **raiz do repositório** (`src/`, `prisma/`, `package.json`). A pasta `backend/` contém apenas artefatos auxiliares/evolutivos (sem `backend/src/`).

```text
NotusLab LIMS/
├── src/                  # [Backend Ativo] Express, rotas (/api/v1), serviços de domínio e middlewares
├── prisma/               # [Banco Ativo] schema.prisma, migrations e seed.ts (9 tubos + 34 exames)
├── frontend/             # [Frontend SPA] React + Vite + Tailwind CSS + RBAC + Multi-Tenant
├── backend/              # Artefatos auxiliares/evolutivos (sem src/ executável)
├── docs/                 # Documentação suplementar
├── kanban-prints/        # Prints do quadro Kanban da disciplina
├── .env.example          # Modelo de variáveis de ambiente da raiz
├── docker-compose.yml    # Banco PostgreSQL 16 (porta 5432)
├── package.json          # Dependências e scripts do Backend Ativo
├── REQUIREMENTS.md       # Documentação técnica completa e guia detalhado
├── REQUIREMENTS.txt      # Cópia espelho do REQUIREMENTS.md
├── arquitetura.md        # Especificação arquitetural
└── DOCUMENTACAO_IA.md    # Registro de engenharia assistida por IA
```

---

## 🚀 4. Quickstart — Passo a Passo Rápido (Setup do Cauna)

Pré-requisitos: **Node.js `22.x–24.x`**, **npm**, **Docker Desktop** (em execução) e **Git**.  
Para detalhes completos e resolução de problemas, veja [`REQUIREMENTS.md`](./REQUIREMENTS.md#8-guia-passo-a-passo-de-instala%C3%A7%C3%A3o-e-execu%C3%A7%C3%A3o-para-o-cauna).

### 1. Clonar o repositório e configurar o `.env` na raiz
```bash
git clone https://github.com/BrunolimaNST/NotusLab-LIMS.git
cd "NotusLab LIMS"
```
- **Windows (PowerShell):** `Copy-Item .env.example .env`
- **Linux / macOS:** `cp .env.example .env`

### 2. Subir o PostgreSQL 16 via Docker, instalar dependências e rodar migrations + seed (na raiz)
```bash
docker compose up -d
npm install
npx prisma generate
npx prisma migrate dev
npm run prisma:seed
```

### 3. Iniciar o Backend (`http://localhost:3333`)
```bash
npm run dev
```
Verifique o health check em: **`http://localhost:3333/api/v1/health`**

### 4. Iniciar o Frontend em um novo terminal (`http://localhost:5173`)
```bash
cd frontend
npm install
npm run dev
```
> O frontend não requer arquivo `.env` próprio (conecta-se diretamente a `http://localhost:3333/api/v1`). No Smart Login (`/login`), utilize o domínio **`cinesi`** ou **`vitality`** com qualquer PIN não vazio.

---

## 📡 5. Principais Endpoints da API REST

| Método | Endpoint | Descrição |
| :--- | :--- | :--- |
| `GET` | `/api/v1/health` | Health check e status do serviço |
| `GET` | `/api/v1/exams` | Catálogo de exames, mnemônicos, tubos e laboratórios de apoio |
| `GET` | `/api/v1/tubes` | Catálogo mestre de tubos ordenados por CLSI H3-A6 |
| `POST` | `/api/v1/pre-analytical/calculate-tubes` | Agrupamento inteligente de tubos e ordem de flebotomia |
| `POST` | `/api/v1/samples/:id/recollection` | Recoleta atômica (ACID) e geração de alerta WhatsApp |
| `GET` | `/api/v1/quality/costs` | Relatório consolidado de perdas financeiras (`?mes=&ano=`) |
| `GET` | `/api/v1/quality/stock-alerts` | Alertas de estoque abaixo do mínimo, validade crítica e vencidos |
| `GET` | `/api/v1/quality/reagents` | Lista reagentes cadastrados em estoque |
| `POST` | `/api/v1/quality/reagents` | Cadastra novo reagente em estoque |
| `GET` | `/api/v1/quality/records` | Lista histórico de registros de qualidade / POPs |
| `POST` | `/api/v1/quality/records` | Registra nova não conformidade e ação corretiva de POP |

*(Lista completa com schemas Zod e parâmetros em [`REQUIREMENTS.md`](./REQUIREMENTS.md#6-mapa-completo-de-rotas)).*

---

## 🏷️ 6. Convenção de Commits Semânticos (Semantic Commits)

O repositório adota a convenção do **Conventional Commits**:

- `feat:` Nova funcionalidade no sistema (ex: `feat: implementa motor pre-analitico com ordenacao clsi`)
- `fix:` Correção de bug ou falha de tipagem (ex: `fix: corrige validacao de null safety no servico de tubos`)
- `docs:` Alterações em documentação (ex: `docs: adiciona REQUIREMENTS.md e guia de setup local`)
- `style:` Ajustes visuais ou formatação sem alteração de lógica
- `refactor:` Refatoração de código sem alteração de comportamento
- `chore:` Tarefas de configuração, Docker, `.env.example` ou dependências

---

## 📊 7. Gestão Ágil e Quadro Kanban

O desenvolvimento do NotusLab LIMS é gerenciado através de fluxo Kanban (**Backlog** → **To Do** → **In Progress** → **Review / QA** → **Done**), com evidências arquivadas na pasta [`kanban-prints/`](./kanban-prints/).
