# 📋 REQUIREMENTS — NotusLab LIMS

Documento técnico oficial de requisitos, arquitetura, inventário de dependências, regras de negócio, endpoints e guia de instalação local do **NotusLab LIMS** (*Laboratory Information Management System*), preparado para onboarding de novos desenvolvedores (em especial o **Cauna**) a partir de uma clonagem limpa do repositório GitHub.

---

## 1. Visão Geral e Arquitetura

### 1.1 Propósito do Sistema
O **NotusLab LIMS** é uma plataforma web B2B/clínica para gestão completa do ciclo laboratorial de análises clínicas — do atendimento na recepção e cálculo pré-analítico de tubos à triagem de bancada, recoleta atômica, rastreabilidade logística B2B, controle de qualidade e emissão de laudos.

O projeto foi desenhado em conformidade com:
- **Norma Internacional CLSI H3-A6:** ordenação obrigatória da coleta venosa (*Order of Draw*) e agrupamento inteligente de exames compatíveis no menor número possível de tubos físicos.
- **RDC 786/2023 da ANVISA:** rastreabilidade de amostras, gestão de não conformidades / Procedimentos Operacionais Padrão (POPs), controle de estoque/validade de reagentes e registro formal de contato médico em **Valores Críticos (Pânico)**.

### 1.2 Arquitetura em Camadas
O projeto segue uma arquitetura desacoplada entre **Backend REST (Node.js + Express + TypeScript + Prisma)** e **Frontend SPA (React + Vite + Tailwind CSS)**:

```text
┌────────────────────────────────────────────────────────────────────────┐
│                 FRONTEND SPA (frontend/ — Vite :5173)                  │
│  React 18 • TypeScript • Tailwind CSS • GSAP • Framer Motion • Axios   │
│  ThemeContext (Multi-Tenant) • AuthContext (RBAC Client-Side)          │
└───────────────────────────────┬────────────────────────────────────────┘
                                │ HTTP / REST + JSON
                                ▼
┌────────────────────────────────────────────────────────────────────────┐
│                 BACKEND API (Raiz src/ — Express :3333)                │
│  1. Camada de Rotas (src/routes/index.ts, src/routes/quality.routes.ts)│
│  2. Validação Fail-Fast (Zod) & Middlewares (CORS, errorHandler.ts)    │
│  3. Serviços de Domínio (src/services/):                               │
│     • PreAnalyticalEngineService (Agrupamento & Ordem CLSI H3-A6)      │
│     • SampleRecollectionService (Recoleta ACID & WhatsApp humanizado)  │
│     • FinancialQualityService (Perdas, Estoque Crítico & POPs)         │
│  4. Camada de Dados (src/prisma.ts + prisma/schema.prisma)             │
└───────────────────────────────┬────────────────────────────────────────┘
                                │ TCP :5432 (Prisma Client)
                                ▼
┌────────────────────────────────────────────────────────────────────────┐
│             BANCO RELACIONAL (Docker Compose — PostgreSQL 16)          │
│         postgres:16-alpine • Volume persistente notuslab_postgres_data │
└────────────────────────────────────────────────────────────────────────┘
```

### 1.3 Estrutura Real de Diretórios

> [!IMPORTANT]
> **Atenção sobre a localização do Backend Ativo:**
> O servidor backend executável do projeto reside na **raiz do repositório** (`src/`, `prisma/`, `package.json`, `tsconfig.json`, `nodemon.json`, `docker-compose.yml`).
> Existe também uma pasta auxiliar `backend/` contendo um `package.json` alternativo (`bcryptjs`, `jsonwebtoken`, `tsx`), um `backend/prisma/schema.prisma` expandido (modelos `Usuario`, `RemessaApoio`, `ItemRemessaApoio`) e `backend/prisma/seed.ts`, **porém sem diretório `backend/src/`**.
> **Para rodar a API localmente, execute sempre os comandos do backend na raiz do projeto**, e não dentro de `backend/`.

```text
NotusLab LIMS/
├── src/                                  # [BACKEND ATIVO] Código-fonte Express + TypeScript
│   ├── errors/
│   │   └── AppError.ts                   # Classe de erro operacional padronizado
│   ├── middlewares/
│   │   └── errorHandler.ts               # Handler global (AppError, ZodError, HTTP 500)
│   ├── routes/
│   │   ├── index.ts                      # Rotas /api/v1 (health, exams, tubes, pre-analytical, samples)
│   │   └── quality.routes.ts             # Rotas /api/v1/quality (costs, stock-alerts, reagents, records)
│   ├── services/
│   │   ├── PreAnalyticalEngineService.ts # Motor de agrupamento e ordem CLSI H3-A6
│   │   ├── SampleRecollectionService.ts  # Transação ACID de recoleta + texto WhatsApp
│   │   └── FinancialQualityService.ts    # Cálculo de perdas, estoque crítico e POPs
│   ├── app.ts                            # Configuração do Express, CORS e rotas
│   ├── prisma.ts                         # Singleton do PrismaClient
│   └── server.ts                         # Boot HTTP na porta 3333 e Graceful Shutdown
├── prisma/                               # [BANCO ATIVO] Schema, migrations e seed
│   ├── migrations/
│   │   ├── migration_lock.toml
│   │   ├── 20261002191007_init/
│   │   └── 20261002193302_add_quality_stock_and_loss_module/
│   ├── schema.prisma                     # Schema PostgreSQL ativo (11 modelos, 4 enums)
│   └── seed.ts                           # Carga de 9 tubos/recipientes e 34 exames
├── frontend/                             # [FRONTEND SPA] Aplicação React + Vite + Tailwind
│   ├── public/                           # Imagens públicas (logos, landing-hero)
│   ├── src/
│   │   ├── assets/                       # Logos e fachadas (Cinesi e Vitality)
│   │   ├── components/
│   │   │   ├── ui/                       # Alert, Button, Card, Skeleton
│   │   │   ├── Header.tsx                # Cabeçalho + Barra de demonstração (Tenant/RBAC)
│   │   │   ├── Sidebar.tsx               # Menu lateral dinâmico por Tenant e RBAC
│   │   │   ├── PainelRecepcaoOperacional.tsx # Checklist domiciliar + Custódia de laudos
│   │   │   ├── PatientRegistrationForm.tsx   # Formulário completo de paciente + ViaCEP
│   │   │   └── TabletSalaColeta.tsx
│   │   ├── contexts/
│   │   │   ├── AuthContext.tsx           # Autenticação simulada & RBAC (Mariana, Lucas, Camila)
│   │   │   └── ThemeContext.tsx          # Multi-tenancy white-label (CINESI | VITALITY)
│   │   ├── data/
│   │   │   └── examesList.ts             # Catálogo local de fallback (42 exames + tubos CLSI)
│   │   ├── layouts/
│   │   │   └── MainLayout.tsx            # Layout padrão + modo Kiosk fullscreen na sala de coleta
│   │   ├── pages/                        # Telas: Landing, Login, WorkspaceAuth, Recepção, etc.
│   │   ├── services/
│   │   │   ├── api.ts                    # Instância Axios (baseURL: http://localhost:3333/api/v1)
│   │   │   └── pacientesStorage.ts       # Persistência local de pacientes (localStorage)
│   │   ├── types/index.ts                # Interfaces TypeScript do domínio LIMS
│   │   ├── utils/                        # formatters.ts, motion.ts, notificationHelper.ts
│   │   ├── App.tsx                       # Roteamento React Router e ProtectedRoute (RBAC)
│   │   └── index.css                     # Variáveis CSS por Tenant e microinterações
│   ├── package.json
│   ├── tailwind.config.js
│   └── vite.config.ts
├── backend/                              # [PASTA AUXILIAR / EVOLUÇÃO] Sem src/ executável
│   ├── prisma/                           # Schema estendido (Usuario, RemessaApoio) e seed
│   ├── .env.example
│   ├── package.json
│   └── tsconfig.json
├── docs/                                 # Documentação complementar
├── kanban-prints/                        # Evidências do quadro Kanban
├── .env.example                          # Modelo oficial de variáveis da raiz
├── .gitignore                            # Proteção de segredos e builds
├── docker-compose.yml                    # Container PostgreSQL 16-alpine
├── nodemon.json                          # Watcher TypeScript para npm run dev
├── package.json                          # Dependências e scripts do Backend Ativo
├── tsconfig.json                         # Compilador TS da raiz
├── arquitetura.md                        # Especificação arquitetural
├── DOCUMENTACAO_IA.md                    # Registro de uso de IA da disciplina
├── README.md                             # Apresentação e quickstart
├── REQUIREMENTS.md                       # Este documento
└── REQUIREMENTS.txt                      # Cópia idêntica para compatibilidade
```

### 1.4 Padrão Multi-Tenant (White-Label Dinâmico)
O frontend implementa isolamento visual multi-tenant em tempo de execução através do `ThemeContext` (`frontend/src/contexts/ThemeContext.tsx`) combinado com variáveis CSS customizadas (`frontend/src/index.css` e `frontend/tailwind.config.js`):
- Ao selecionar um laboratório no login (`LoginPage`) ou na barra superior (`Header`), o atributo `data-tenant` é aplicado em `document.documentElement` (`<html>`) e as variáveis `--color-primary`, `--color-primary-hover`, `--color-primary-light`, `--color-secondary`, `--color-secondary-hover` e `--color-secondary-light` são atualizadas dinamicamente.
- A escolha do tenant é persistida no navegador em `localStorage` nas chaves `@NotusLab:tenant` e `notuslab_tenant`.
- Os logos e imagens de fachada exibidos na interface alternam automaticamente entre **Cinese Análises Clínicas** (`CINESI`) e **Vitality Diagnostics** (`VITALITY`).

---

## 2. Pré-requisitos da Máquina

> [!NOTE]
> **Banco de Dados Oficial do Projeto:**
> Tanto `prisma/schema.prisma`, `backend/prisma/schema.prisma` quanto `docker-compose.yml` utilizam **PostgreSQL 16** (`postgres:16-alpine`). **O projeto não utiliza MySQL.**

| Ferramenta / Recurso | Versão Recomendada | Obrigatório | Observação |
| :--- | :--- | :---: | :--- |
| **Node.js** | `22.x` até `24.x` (`>=22.0.0 <=24.x`) | Sim | Definido em `engines.node` no `package.json` da raiz. Use `nvm` ou `fnm` se precisar alternar versões. |
| **npm** | `10.x` ou superior (testado com `11.19.0`) | Sim | Gerenciador de pacotes utilizado pelos `package-lock.json`. |
| **Docker & Docker Compose** | Docker Desktop / Engine com `compose v2+` | Sim* | Provisiona o **PostgreSQL 16 (`postgres:16-alpine`)** automaticamente. (*Opcional apenas se você instalar PostgreSQL 16 nativamente na porta `5432`). |
| **Git** | `2.40+` | Sim | Para clonar o repositório e manter commits semânticos. |
| **Navegador Moderno** | Chrome, Edge ou Firefox atualizado | Sim | Necessário para React SPA e ferramentas de impressão/CSS variables. |

**Portas locais utilizadas (mantenha-as livres):**
- `5432` — Banco de Dados PostgreSQL 16
- `3333` — Backend API Express (`http://localhost:3333`)
- `5173` — Frontend Vite Dev Server (`http://localhost:5173`)

---

## 3. Inventário Completo de Dependências

Todas as versões abaixo foram extraídas diretamente dos respectivos arquivos `package.json`.

### 3.1 Backend Ativo (`/package.json` — Raiz)

#### Dependências de Produção (`dependencies`)
| Pacote | Versão (`package.json`) | Finalidade |
| :--- | :--- | :--- |
| `@gsap/react` | `^2.1.2` | Registrado no manifesto raiz (utilizado efetivamente na camada React do frontend) |
| `@prisma/client` | `^5.22.0` | Cliente ORM tipado gerado a partir de `prisma/schema.prisma` |
| `cors` | `^2.8.5` | Middleware Express para habilitação de Cross-Origin Resource Sharing |
| `dotenv` | `^16.4.5` | Carregamento das variáveis do arquivo `.env` em `process.env` |
| `express` | `^4.19.2` | Framework HTTP e roteamento RESTful (`/api/v1`) |
| `gsap` | `^3.15.0` | Registrado no manifesto raiz (utilizado efetivamente no frontend) |
| `zod` | `^3.23.8` | Validação de payloads, query strings e parâmetros com fail-fast |

#### Dependências de Desenvolvimento (`devDependencies`)
| Pacote | Versão (`package.json`) | Finalidade |
| :--- | :--- | :--- |
| `@types/cors` | `^2.8.17` | Tipagens TypeScript para `cors` |
| `@types/express` | `^4.17.21` | Tipagens TypeScript para `express` |
| `@types/node` | `^20.14.0` | Tipagens TypeScript para APIs do Node.js |
| `nodemon` | `^3.1.14` | Live-reload do servidor em `npm run dev` (configurado via `nodemon.json`) |
| `prisma` | `^5.22.0` | CLI do Prisma (`generate`, `migrate`, `studio`) |
| `ts-node` | `^10.9.2` | Execução direta de TypeScript (`nodemon.json` e `prisma:seed`) |
| `ts-node-dev` | `^2.0.0` | Runner alternativo configurado no script `npm run dev:tsnode` |
| `typescript` | `^5.5.4` | Compilador TypeScript (`npm run build`) |

---

### 3.2 Frontend (`/frontend/package.json`)

#### Dependências de Produção (`dependencies`)
| Pacote | Versão (`package.json`) | Finalidade |
| :--- | :--- | :--- |
| `@gsap/react` | `^2.1.2` | Hook `useGSAP` para animações declarativas com cleanup automático |
| `axios` | `^1.20.0` | Cliente HTTP configurado em `frontend/src/services/api.ts` |
| `framer-motion` | `^14.0.0` | Transições de rotas, modais e listas (`MainLayout.tsx`, `RecepcaoPage.tsx`, `LogisticaPage.tsx`) |
| `gsap` | `^3.15.0` | Motor de animação da bancada analítica e modais (`ColetaPage.tsx`) |
| `lucide-react` | `^1.50.0` | Biblioteca de ícones SVG clínicos e operacionais |
| `react` | `^18.3.1` | Biblioteca base de UI reativa |
| `react-dom` | `^18.3.1` | Renderização DOM do React 18 |
| `react-router-dom` | `^7.18.4` | Roteamento SPA, rotas aninhadas e guardas RBAC (`ProtectedRoute`) |

#### Dependências de Desenvolvimento (`devDependencies`)
| Pacote | Versão (`package.json`) | Finalidade |
| :--- | :--- | :--- |
| `@eslint/js` | `^9.13.0` | Configuração base do ESLint |
| `@types/react` | `^18.3.12` | Tipagens TypeScript para React 18 |
| `@types/react-dom` | `^18.3.1` | Tipagens TypeScript para ReactDOM |
| `@vitejs/plugin-react` | `^4.3.3` | Plugin oficial React + Fast Refresh no Vite |
| `autoprefixer` | `^10.6.1` | Prefixação automática de CSS via PostCSS |
| `eslint` | `^9.13.0` | Linter JavaScript/TypeScript (`npm run lint`) |
| `eslint-plugin-react-hooks` | `^5.0.0` | Validação das regras de Hooks do React |
| `eslint-plugin-react-refresh` | `^0.4.14` | Validação de compatibilidade com Fast Refresh |
| `globals` | `^15.11.0` | Definições de variáveis globais para ESLint |
| `postcss` | `^8.5.28` | Processador CSS para Tailwind e Autoprefixer |
| `tailwindcss` | `^3.4.17` | Framework utility-first com tokens `primary` e `secondary` ligados às CSS vars |
| `typescript` | `~5.6.2` | Compilador e checagem de tipos (`tsc -b`) |
| `typescript-eslint` | `^8.11.0` | Regras ESLint para TypeScript |
| `vite` | `^5.4.10` | Bundler e dev server em `http://localhost:5173` |

---

### 3.3 Pasta Auxiliar (`/backend/package.json`)
Listada para referência documental (esta pasta não contém `src/` executável atualmente):
- **Dependencies:** `@prisma/client` (`^5.22.0`), `bcryptjs` (`^2.4.3`), `cors` (`^2.8.5`), `dotenv` (`^16.4.5`), `express` (`^4.19.2`), `jsonwebtoken` (`^9.0.2`), `zod` (`^3.23.8`).
- **DevDependencies:** `@types/bcryptjs` (`^2.4.6`), `@types/cors` (`^2.8.17`), `@types/express` (`^4.17.21`), `@types/jsonwebtoken` (`^9.0.6`), `@types/node` (`^20.14.0`), `prisma` (`^5.22.0`), `tsx` (`^4.19.1`), `typescript` (`^5.5.4`).

---

## 4. Módulos, Regras de Negócio e Fluxos Implementados

### 4.1 Isolamento de Tenants e Temas (`ThemeContext.tsx`)
O sistema suporta dois laboratórios distintos configurados em `TENANTS`:

| Tenant ID | Nome do Laboratório | Unidade / Cidade | CNPJ (Exemplo) | Cor Primária (`--color-primary`) | Cor Secundária (`--color-secondary`) | Fachada & Logo |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `CINESI` | **Cinese Análises Clínicas** | São Paulo - SP | `12.345.678/0001-90` | `#371E54` (Roxo Profundo) | `#78C4A4` (Verde Menta) | `logoCinesi`, `fachadaCinesi` |
| `VITALITY` | **Vitality Diagnostics** | Campinas - SP | `98.765.432/0001-10` | `#004B66` (Azul Petróleo) | `#8B0000` (Vermelho Sangue) | `logoVitality`, `fachadaVitality` |

- Na `LoginPage.tsx` (Etapa 1), digitar um domínio contendo `cinesi` ou `vitality` (mais um PIN não-vazio) ativa o tenant correspondente.
- Dentro do `/workspace`, o `Header.tsx` oferece botões rápidos para alternar entre **Cinesi** e **Vitality** em tempo real.

---

### 4.2 Autenticação (Smart Login) e Controle de Acesso RBAC
O controle de acesso baseado em papéis (**RBAC**) é implementado no frontend (`AuthContext.tsx`, `ProtectedRoute` em `App.tsx`, `Sidebar.tsx` e `WorkspaceAuth.tsx`).

> [!NOTE]
> **Nota Arquitetural:** No estado atual do sistema, a autenticação e o RBAC operam no lado do cliente (**client-side** via `AuthContext` e `localStorage`). O backend ativo (`src/routes/`) ainda não exige token JWT nas requisições REST.

#### Fluxo do Smart Login (`/login`)
1. **Etapa 1 — Workspace do Laboratório:** Informar domínio (`cinesi` ou `vitality`) + PIN de acesso (qualquer valor não vazio).
2. **Etapa 2 — Seleção do Módulo:** Escolher entre **Recepção** (vai direto para a Etapa 4) ou **Laboratório** (vai para a Etapa 3).
3. **Etapa 3 — Categoria / Conselho (apenas Laboratório):** Biomédico(a) (`CRBM`), Biólogo(a) (`CRBio`), Farmacêutico(a) (`CRF`), Téc. Enfermagem (`COREN`) ou Médico(a) (`CRM`).
4. **Etapa 4 — Credenciais:** E-mail e senha, com botões de preenchimento rápido de demonstração (`cinesi2026@demo` / `lab2026@demo`) e redirecionamento automático conforme o módulo.

#### Contas Simuladas (`CONTAS_SIMULADAS`) e Matriz RBAC

| Colaborador | E-mail | Cargo | Perfil Principal (`UserRole`) | Rotas Permitidas no Workspace |
| :--- | :--- | :--- | :--- | :--- |
| **Mariana Souza** | `mariana.recepcao@cinesi.com.br` | Recepcionista e Triagem de Pacientes | `RECEPCAO` | `/workspace/recepcao`, `/workspace/pacientes`, `/workspace/catalogo`, `/workspace/laudo`, `/totem/sala-coleta` |
| **Dr. Lucas Prado** | `lucas.prado@cinesi.com.br` | Biomédico Analista de Bancada | `LABORATORIO` | `/workspace/coleta`, `/workspace/sala-coleta`, `/workspace/logistica`, `/workspace/qualidade`, `/workspace/laudo`, `/totem/sala-coleta` |
| **Dra. Camila Vasconcelos** | `camila.admin@cinesi.com.br` | Responsável Técnica & Gestora Geral | `ADMIN` | **Acesso irrestrito** a todos os módulos (`RECEPCAO`, `LABORATORIO` e `ADMIN`) |

- **Regra Estrita:** `RECEPCAO` não acessa Bancada/Recoletas, Sala de Coleta, Logística B2B nem Qualidade. `LABORATORIO` não acessa Cadastro de Pacientes, Orçamento/Recepção nem Catálogo de Atendimento. Tentativas de acesso direto pela URL são redirecionadas para `/workspace` (`WorkspaceHomeRedirect`).
- **Barra de Demonstração (`Header.tsx`):** Permite trocar instantaneamente entre Mariana, Dr. Lucas e Dra. Camila, redirecionando automaticamente caso a rota atual não seja permitida ao novo perfil.

---

### 4.3 Motor Pré-Analítico — Ordem CLSI H3-A6
Implementado no backend em `src/services/PreAnalyticalEngineService.ts` (`POST /api/v1/pre-analytical/calculate-tubes`) e de forma reativa no frontend em `RecepcaoPage.tsx`:
1. Recebe a lista de exames selecionados (eliminando IDs duplicados).
2. Agrupa exames compatíveis que compartilham o mesmo `tuboColetaId` físico.
3. Ordena os tubos estritamente pela sequência internacional **CLSI H3-A6** (`ordemCLSI` crescente):
   - **1:** Citrato de Sódio — Tampa Azul (`CITRATO_AZUL`)
   - **2:** Soro com Gel Separador / Tubo Seco — Tampa Amarela ou Vermelha (`SORO_GEL_AMARELO`, `TUBO_VERMELHO_SECO`)
   - **3:** Heparina de Lítio — Tampa Verde (`HEPARINA_VERDE`)
   - **4:** EDTA K2/K3 — Tampa Roxa / Preta (`EDTA_ROXO`, `EDTA_VHS_ROXO_PRETO`)
   - **5:** Fluoreto de Sódio — Tampa Cinza (`FLUORETO_CINZA`)
   - **6:** Recipientes especiais não-venosos (Frasco Estéril, Frasco Coletor, Tubo Viral, Envelope de Coleta)
4. Calcula o **tempo máximo de jejum** entre todos os exames selecionados e consolida as orientações de preparo ao paciente.

---

### 4.4 Fluxo de Estados das Amostras (Bancada Central — `ColetaPage.tsx`)
A bancada analítica gerencia o ciclo de vida das amostras por meio de uma **Máquina de Estados**:

```text
AGUARDANDO ──▶ EM_TRIAGEM ──▶ ACEITA ──▶ EM_PROCESSAMENTO ──▶ CONCLUIDA
                   │
                   ▼ (Falha Pré-Analítica)
         REJEITADA / INVALIDADA_RECOLETA
```

- **Estados Principais na UI (`ColetaPage.tsx`):**
  1. `AGUARDANDO` — Amostra coletada aguardando entrada na triagem.
  2. `EM_TRIAGEM` — Verificação de volume, integridade, identificação e ausência de interferentes.
  3. `ACEITA` — Aprovada na triagem pré-analítica e liberada para a bancada.
  4. `EM_PROCESSAMENTO` — Em execução nos analisadores laboratoriais.
  5. `CONCLUIDA` — Análise finalizada, pronta para conferência/visualização em `/workspace/laudo`.
  6. `REJEITADA` / `INVALIDADA_RECOLETA` — Rejeitada na triagem, disparando fluxo de recoleta.
- **No Banco de Dados (`prisma/schema.prisma`):** o enum `StatusAmostra` prevê 13 estados granulares (`PENDENTE_COLETA`, `COLETADA`, `EM_TRIAGEM`, `APROVADA_TRIAGEM`, `INVALIDADA_RECOLETA`, `EM_ANALISE_INTERNA`, `AGUARDANDO_ENVIO_APOIO`, `ENVIADA_APOIO`, `RESULTADO_RECEBIDO_APOIO`, `ANALISADA`, `LAUDADA_LIBERADA`, `ARQUIVADA_SOROTECA`, `DESCARTADA`).

---

### 4.5 Recoleta Atômica (ACID) e Notificação Humanizada via WhatsApp
Implementado em `src/services/SampleRecollectionService.ts` (`POST /api/v1/samples/:id/recollection`) e acionado pelo modal de rejeição em `ColetaPage.tsx`:
- **Motivos Técnicos Suportados:**
  - `HEMOLISE`, `COAGULACAO`, `VOLUME_INSUFICIENTE`, `LIPEMIA_ACENTUADA`, `TUBO_INADEQUADO`, `IDENTIFICACAO_ILEGIVEL`, `MATERIAL_EXTRAVIADO` (no enum Prisma `MotivoRejeicaoAmostra`; na UI de `ColetaPage.tsx` constam 6 opções pré-configuradas com gravidade e custo padrão estimado, usando `ERRO_IDENTIFICACAO` como rótulo local de identificação).
- **Transação Atômica (`prisma.$transaction`):**
  1. Valida que a amostra existe e ainda não está `INVALIDADA_RECOLETA`.
  2. Atualiza a amostra original para `INVALIDADA_RECOLETA`.
  3. Gera nova amostra substituta com código de barras `AMO-REC-<timestamp>-<4digitos>`, status `PENDENTE_COLETA`, `isRecoleta: true` e `amostraOriginalId` apontando para a amostra rejeitada.
  4. Reassocia os `ItemAtendimento` vinculados para a nova amostra (limpando resultado e `laudoLiberado: false`).
  5. Retorna o `Atendimento` para `AGUARDANDO_COLETA`.
  6. Registra `OcorrenciaAmostra` com o motivo, descrição técnica, `custoDesperdicio` e mensagem humanizada formatada para **WhatsApp**.
- Caso o backend esteja indisponível ou receba um ID mock da bancada (ex.: `amo-1`), a `ColetaPage.tsx` aplica fallback local para manter o fluxo demonstrável na UI.

---

### 4.6 Rastreamento de Valores Críticos (Pânico) — RDC 786/2023
Implementado em `ColetaPage.tsx`:
- Exibe um banner de alerta crítico (`gsap-panic-banner`) para resultados com risco imediato à vida (ex.: *Potássio Sérico K+ = 7.5 mEq/L*, referência `3.5 a 5.0 mEq/L`, risco de hipercalemia grave).
- Exige abertura do modal de **Registro de Contato Médico** com preenchimento obrigatório de **Nome do Médico Contatado**, **CRM**, **Telefone/Ramal**, **Conduta Clínica Registrada** e identificação automática do **Responsável Técnico** (`Dr. Lucas Prado`), arquivando a rastreabilidade de auditoria e removendo o pânico da fila ativa.

---

### 4.7 Demais Módulos e Estado Atual de Integração

| Módulo / Tela | Rota Frontend | Funcionalidades Implementadas | Fonte de Dados / Integração Atual |
| :--- | :--- | :--- | :--- |
| **Recepção & Cockpit** | `/workspace/recepcao` | Aba Cockpit (`PainelRecepcaoOperacional`: checklist domiciliar Urina/Fezes/Escarro + cadeia de custódia de laudos); Aba Orçamento (seleção de exames, agrupamento CLSI, cálculo de jejum/preço, vínculo de paciente, modal de etiquetas térmicas) | **Híbrido:** busca exames em `GET /api/v1/exams` com fallback local em `examesList.ts` (42 exames); pacientes via `localStorage` |
| **Cadastro de Pacientes** | `/workspace/pacientes` | Listagem com busca debounced, cadastro/edição com nome civil/social, pronomes, identidade de gênero, filiação, busca automática de CEP via **ViaCEP** (`https://viacep.com.br`), faturamento particular/convênio | **Local (`localStorage`):** chave `notuslab_pacientes_db` (`pacientesStorage.ts`) |
| **Catálogo de Exames** | `/workspace/catalogo` | Busca por nome, mnemônico ou código TUSS, filtro por setor e modal de preparo/tubo | **Híbrido:** consome `GET /api/v1/exams` com fallback offline para `examesList.ts` |
| **Bancada & Recoletas** | `/workspace/coleta` | Máquina de estados das amostras, animações GSAP, rejeição/recoleta + WhatsApp e painel de Valores Críticos (Pânico) | **Híbrido:** dispara `POST /api/v1/samples/:id/recollection` no modal de rejeição com fallback local |
| **Tablet Sala de Coleta** | `/workspace/sala-coleta` e `/totem/sala-coleta` | Modo Kiosk fullscreen (sem Sidebar/Header), fila de senhas, cronômetro de punção e checklist tátil de tubos CLSI | **Demonstrativo local** (fila em memória `FILA_PACIENTES_SALA`) |
| **Logística B2B** | `/workspace/logistica` | Monitoramento de remessas para laboratórios de apoio (DB, Fleury B2B, Hermes Pardini, Sabin), SLA (`NO_PRAZO`, `ALERTA_PROXIMIDADE`, `ATRASADO`) e alerta de excursão térmica (2 °C–8 °C) | **Demonstrativo local** (`REMESSAS_INICIAIS`) |
| **Gestão da Qualidade** | `/workspace/qualidade` | 3 seções: Perdas Pré-Analíticas, Controle Analítico (CIQ / Regras de Westgard `1:3s` e `4:1s` / calibrações) e Estoque/Validade de Reagentes | **UI demonstrativa local** (backend já possui endpoints reais completos em `/api/v1/quality/*`) |
| **Laudo Autenticado** | `/workspace/laudo` | Busca por protocolo, visualização formatada com identidade do Tenant, hash SHA-256 simulado, impressão e compartilhamento WhatsApp | **Demonstrativo local** (`MOCK_LAUDOS` e `GRUPOS_PADRAO`) |

---

## 5. Modelagem de Dados (Prisma Schema Ativo — `prisma/schema.prisma`)

O banco PostgreSQL ativo possui **4 enums** (`SexoBiologico`, `StatusAtendimento`, `StatusAmostra`, `MotivoRejeicaoAmostra`) e **11 modelos relacionais**:

1. `Paciente` (`pacientes`) — dados demográficos, CPF único e WhatsApp E.164.
2. `TuboColeta` (`tubos_coleta`) — código, cor hex da tampa, aditivo, volume mínimo e `ordemCLSI`.
3. `Exame` (`exames`) — código, mnemônico, TUSS, setor, jejum, prazo, preço, vínculo com `TuboColeta` e `LaboratorioApoio`.
4. `Atendimento` (`atendimentos`) — protocolo único (`ATD-...`), vínculo com `Paciente` e `StatusAtendimento`.
5. `Amostra` (`amostras`) — código de barras único, `StatusAmostra`, auto-relacionamento `HistoricoRecoleta` (`isRecoleta`, `amostraOriginalId`).
6. `ItemAtendimento` (`itens_atendimentos`) — ligação `Atendimento` x `Exame` x `Amostra`, preço cobrado, resultado e `laudoLiberado`.
7. `OcorrenciaAmostra` (`ocorrencias_amostras`) — motivo da rejeição, descrição, texto WhatsApp e `custoDesperdicio`.
8. `LaboratorioApoio` (`laboratorios_apoio`) — parceiros terceirizados B2B e SLA padrão.
9. `ReagenteEstoque` (`reagentes_estoque`) — lote, validade, quantidade atual, quantidade mínima e custo unitário.
10. `ConsumoReagente` (`consumos_reagentes`) — baixa vinculada a `Exame`, `ReagenteEstoque` e `ItemAtendimento`.
11. `RegistroQualidade` (`registros_qualidade`) — título do POP, descrição da falha, ação corretiva e responsável técnico.

**Carga Inicial (`prisma/seed.ts`):**
Ao executar `npm run prisma:seed`, o script limpa `consumoReagente`, `itemAtendimento` e `exame`, realiza upsert de **9 tipos de tubos/recipientes** (`EDTA_ROXO`, `EDTA_VHS_ROXO_PRETO`, `CITRATO_AZUL`, `SORO_GEL_AMARELO`, `TUBO_VERMELHO_SECO`, `FRASCO_ESTERIL`, `FRASCO_COLETOR`, `TUBO_VIRAL`, `ENVELOPE_COLETA`) e insere **34 exames** com preços, tempos de jejum e regras de apoio externo.

---

## 6. Mapa Completo de Rotas

### 6.1 Endpoints da API REST (Backend — `http://localhost:3333`)

Todas as respostas seguem o envelope JSON padrão `{ success: boolean, data: ..., error: ... }`.

| Método | Endpoint | Origem | Validação / Parâmetros | Descrição |
| :--- | :--- | :--- | :--- | :--- |
| `GET` | `/` | `src/app.ts` | — | Identificação do serviço (`NotusLab LIMS`, versão `1.0.0`) |
| `GET` | `/api/v1/health` | `src/routes/index.ts` | — | Health check (`status: "UP"` e `timestamp`) |
| `GET` | `/api/v1/exams` | `src/routes/index.ts` | — | Lista exames ordenados por nome com `tuboColeta` e `laboratorioApoio` |
| `GET` | `/api/v1/tubes` | `src/routes/index.ts` | — | Lista tubos de coleta ordenados por `ordemCLSI` crescente |
| `POST` | `/api/v1/pre-analytical/calculate-tubes` | `src/routes/index.ts` | Body JSON: `{ examesIds: string[] (uuid, min 1) }` | Agrupa exames por tubo, ordena por CLSI H3-A6 e calcula jejum máximo e orientações |
| `POST` | `/api/v1/samples/:id/recollection` | `src/routes/index.ts` | Param `:id`; Body JSON: `{ motivo: MotivoRejeicaoAmostra, descricaoDetalhada?: string, custoDesperdicio?: number }` | Invalida a amostra original, gera amostra substituta (`AMO-REC-...`), reatribui itens, retorna atendimento a `AGUARDANDO_COLETA`, grava ocorrência e gera texto WhatsApp |
| `GET` | `/api/v1/quality/costs` | `src/routes/quality.routes.ts` | Query opcional: `?mes=1..12&ano=2000..2100` | Consolida perdas financeiras por recoletas no mês/ano, agrupadas por motivo |
| `GET` | `/api/v1/quality/stock-alerts` | `src/routes/quality.routes.ts` | — | Retorna reagentes com estoque abaixo/igual ao mínimo, vencendo em até 30 dias ou já vencidos |
| `GET` | `/api/v1/quality/reagents` | `src/routes/quality.routes.ts` | — | Lista todos os reagentes cadastrados em `reagentes_estoque` |
| `POST` | `/api/v1/quality/reagents` | `src/routes/quality.routes.ts` | Body JSON: `{ nome, lote, dataValidade, quantidadeAtual, quantidadeMinima, custoUnitario }` | Cadastra novo reagente no estoque |
| `GET` | `/api/v1/quality/records` | `src/routes/quality.routes.ts` | — | Lista histórico de registros de POP / não conformidades |
| `POST` | `/api/v1/quality/records` | `src/routes/quality.routes.ts` | Body JSON: `{ tituloPop, descricaoFalha, acaoCorretiva, responsavelId, dataRegistro? }` | Registra nova ocorrência de qualidade / ação corretiva de POP |

> Nota: `qualityRoutes` é montado tanto em `src/app.ts` (`/api/v1/quality`) quanto em `src/routes/index.ts` (`/quality` sob `/api/v1`), mantendo os mesmos caminhos finais `/api/v1/quality/*`.

---

### 6.2 Rotas do Frontend SPA (`frontend/src/App.tsx`)

| Rota | Componente | Acesso / Perfis Permitidos | Observação |
| :--- | :--- | :--- | :--- |
| `/` | `LandingPage` | Público | Página institucional do NotusLab LIMS |
| `/login` | `LoginPage` | Público | Smart Login em 4 etapas (reseta sessão/tenant ao montar) |
| `/workspace/auth` | `WorkspaceAuth` | Público | Seletor visual de perfil ("Quem está acessando?") |
| `/workspace` | `WorkspaceHomeRedirect` | Autenticado | Redireciona `LABORATORIO` para `/workspace/coleta` e os demais para `/workspace/recepcao` |
| `/workspace/recepcao` | `RecepcaoPage` | `RECEPCAO`, `ADMIN` | Cockpit operacional + Orçamento & CLSI H3-A6 |
| `/workspace/pacientes` | `CadastroPacientePage` | `RECEPCAO`, `ADMIN` | Gestão de pacientes + ViaCEP |
| `/workspace/catalogo` | `CatalogoExamesPage` | `RECEPCAO`, `ADMIN` | Consulta ao catálogo de exames |
| `/workspace/coleta` | `ColetaPage` | `LABORATORIO`, `ADMIN` | Bancada Central, máquina de estados, recoletas e Valores Críticos |
| `/workspace/sala-coleta` | `TabletSalaColeta` | `LABORATORIO`, `ADMIN` | Modo Kiosk fullscreen dentro do workspace |
| `/totem/sala-coleta` | `TabletSalaColeta` | `RECEPCAO`, `LABORATORIO`, `ADMIN` | Atalho direto Kiosk fullscreen |
| `/workspace/logistica` | `LogisticaPage` | `LABORATORIO`, `ADMIN` | Logística B2B e monitor de cadeia fria |
| `/workspace/qualidade` | `GestaoQualidadePage` | `LABORATORIO`, `ADMIN` | Qualidade pré-analítica, CIQ/Westgard e estoque |
| `/workspace/laudo` | `LaudoPage` | `RECEPCAO`, `LABORATORIO`, `ADMIN` | Visualização e impressão de laudo autenticado |
| `/recepcao`, `/coleta`, `/pacientes`, `/catalogo`, `/logistica`, `/qualidade`, `/laudo` | `Navigate` | — | Redirecionamentos legados para `/workspace/*` |

---

## 7. Variáveis de Ambiente

### 7.1 Raiz (`.env` / `.env.example`) — Backend Ativo, Prisma e Docker Compose

| Chave | Obrigatória | Valor Exemplo (Dev) | Onde é Utilizada no Código |
| :--- | :---: | :--- | :--- |
| `DATABASE_URL` | **Sim** | `postgresql://admin:admin@localhost:5432/notuslab_lims?schema=public` | `prisma/schema.prisma` (`env("DATABASE_URL")`) |
| `POSTGRES_USER` | Sim (Docker) | `admin` | `docker-compose.yml` (default `admin`) |
| `POSTGRES_PASSWORD` | Sim (Docker) | `admin` | `docker-compose.yml` (default `admin`) |
| `POSTGRES_DB` | Sim (Docker) | `notuslab_lims` | `docker-compose.yml` (default `notuslab_lims`) |
| `POSTGRES_PORT` | Opcional | `5432` | `docker-compose.yml` (default `5432`) |
| `PORT` | Opcional | `3333` | `src/server.ts` (`process.env.PORT \|\| 3333`) |
| `NODE_ENV` | Opcional | `development` | `src/prisma.ts` (logs SQL em dev) e `src/middlewares/errorHandler.ts` (stack trace em dev) |

### 7.2 Pasta Auxiliar (`backend/.env.example`)
Contém as mesmas variáveis acima mais `JWT_SECRET="substitua_por_uma_chave_secreta_jwt_forte"`, utilizada apenas caso venha a evoluir a pasta auxiliar `backend/`.

### 7.3 Frontend (`frontend/`)
**Nenhuma variável de ambiente (`import.meta.env.VITE_*`) é consumida no código atual do frontend.**
O cliente Axios em `frontend/src/services/api.ts` aponta diretamente para `http://localhost:3333/api/v1`. Portanto, **não é necessário criar `.env` dentro de `frontend/`**.

---

## 8. Guia Passo a Passo de Instalação e Execução (Para o Cauna)

Siga os passos na ordem exata abaixo para rodar o sistema completo na sua máquina:

### Passo 1 — Clonar o Repositório
```bash
git clone https://github.com/BrunolimaNST/NotusLab-LIMS.git
cd "NotusLab LIMS"
```
> *(Se ao clonar a pasta criada se chamar `NotusLab-LIMS`, entre com `cd NotusLab-LIMS`.)*

### Passo 2 — Criar o arquivo `.env` na raiz
**Windows (PowerShell):**
```powershell
Copy-Item .env.example .env
```
**Linux / macOS (Bash):**
```bash
cp .env.example .env
```

### Passo 3 — Subir o Banco de Dados PostgreSQL 16 (Docker Compose)
Certifique-se de que o **Docker Desktop** está aberto e em execução, depois rode na **raiz do projeto**:
```bash
docker compose up -d
```
Verifique se o container `notuslab_postgres` está com status `healthy`:
```bash
docker compose ps
```

### Passo 4 — Instalar Dependências do Backend (na raiz)
```bash
npm install
```

### Passo 5 — Gerar Prisma Client, Aplicar Migrations e Popular o Banco (Seed)
Ainda na **raiz do projeto**:
```bash
npx prisma generate
npx prisma migrate dev
npm run prisma:seed
```
> Ao final do seed, você deverá ver a confirmação de **9 tipos de recipientes/tubos** vinculados e **34 exames cadastrados**.

### Passo 6 — Iniciar o Servidor Backend
Ainda na **raiz do projeto**:
```bash
npm run dev
```
O servidor iniciará em `http://localhost:3333`. Teste no navegador ou via terminal:
```bash
curl http://localhost:3333/api/v1/health
```
Resposta esperada: `"status": "UP"`.

### Passo 7 — Instalar e Iniciar o Frontend (em um novo terminal)
Abra um **segundo terminal**, mantenha o backend rodando no primeiro, entre na pasta `frontend/` e execute:
```bash
cd frontend
npm install
npm run dev
```
A aplicação estará disponível em: **`http://localhost:5173`**.

### Passo 8 — Como Acessar e Testar no Navegador
1. Acesse `http://localhost:5173` (Landing Page) e clique para entrar no sistema (`/login`).
2. Na **Etapa 1** do Smart Login:
   - **Domínio:** digite `cinesi` (para *Cinese Análises Clínicas*) ou `vitality` (para *Vitality Diagnostics*).
   - **PIN:** digite qualquer código não vazio (ex.: `1234`).
3. Escolha **Recepção** ou **Laboratório**, avance até a tela de credenciais e use os botões de preenchimento rápido de demonstração (ou qualquer senha não vazia) para entrar.
4. Dentro do `/workspace`, use a **barra amarela superior (`[MODO DE DEMONSTRAÇÃO ATIVO]`)** para alternar instantaneamente entre os laboratórios **Cinesi / Vitality** e os colaboradores **Mariana (Recepção)**, **Dr. Lucas (Lab)** e **Dra. Camila (Admin)**.

---

### Troubleshooting Rápido
- **Erro de conexão com o banco (`P1001: Can't reach database server at localhost:5432`):**
  Verifique se o Docker Desktop está ligado e se `docker compose ps` mostra `notuslab_postgres` ativo e `healthy`. Confirme também que `DATABASE_URL` no `.env` da raiz usa `admin:admin@localhost:5432/notuslab_lims` (combinando com `POSTGRES_USER` e `POSTGRES_PASSWORD` do `.env`).
- **Erro `PrismaClientInitializationError` ou tipos não encontrados:**
  Rode `npx prisma generate` na raiz do projeto.
- **Rodei `npm run dev` dentro de `backend/` e falhou:**
  O backend ativo fica na **raiz** (`src/`), não dentro de `backend/`. Volte para a raiz (`cd ..`) e rode `npm run dev`.
- **Erro de versão do Node.js:**
  Confira `node -v`. O projeto exige Node `>=22.0.0 <=24.x`.
- **Catálogo no frontend mostra aviso de "contingência local" ou "modo offline":**
  Verifique se o backend na raiz (`npm run dev`) está ativo na porta `3333` e respondendo em `http://localhost:3333/api/v1/exams`.
