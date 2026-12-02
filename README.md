# 🌤️ AgendaClima — Gestão Inteligente de Compromissos, Tarefas e Clima

> **Projeto Final – Programação Full Stack**  
> Aplicação web Full Stack desenvolvida para organizar compromissos, tarefas e eventos presenciais/ao ar livre, integrando preenchimento automático de endereço postal (**ViaCEP**) e inteligência meteorológica em tempo real (**Open-Meteo API**).

---

## 📌 1. Descrição do Projeto e Problema Resolvido

No dia a dia acadêmico, profissional e pessoal, compromissos presenciais e atividades ao ar livre (reuniões externas, treinos em parques, eventos, entregas ou viagens) frequentemente sofrem imprevistos causados por mudanças climáticas ou erros no registro de endereços.

O **AgendaClima** resolve esse problema unificando, em uma única plataforma moderna e responsiva:
- **Gestão completa de compromissos e tarefas (CRUD)** com categorias, prioridades, status, busca textual, filtros combinados e visualização tanto em **Lista** quanto em **Calendário Mensal Interativo**;
- **Cadastro automático de endereços por CEP** via integração com a API **ViaCEP**, aliado à **geocodificação automática** de coordenadas geográficas;
- **Previsão do tempo integrada por data e local** via **Open-Meteo API**, gerando **alertas proativos de chuva ou tempestade** antes mesmo de salvar o compromisso e destacando alertas para os próximos 7 dias no painel de indicadores;
- **Autenticação segura por usuário (JWT)** garantindo isolamento total da agenda de cada conta.

---

## ✅ 2. Atendimento aos Requisitos da Disciplina

| Requisito Mínimo | Implementação no Projeto |
| :--- | :--- |
| **Frontend moderno** | **React 19 + TypeScript + Vite + Tailwind CSS + React Router** (`frontend/`) |
| **Backend com API REST** | **Node.js + Express + TypeScript + Zod** (`backend/`) |
| **Operações CRUD completas** | Cadastro (`POST`), Consulta com filtros/estatísticas (`GET`), Alteração (`PUT`/`PATCH`) e Exclusão (`DELETE`) de compromissos |
| **Banco de Dados** | **Prisma ORM** com suporte híbrido automático: **SQLite** em desenvolvimento local (zero configuração) e **PostgreSQL** em produção |
| **Comunicação assíncrona** | Cliente HTTP assíncrono (`fetch` / `async-await`) com tratamento de erros e envio automático de token Bearer |
| **Autenticação de usuários** | Cadastro e Login com hash de senha (`bcryptjs`) e sessão autenticada via **JWT (`jsonwebtoken`)** |
| **Integração com API externa** | **ViaCEP** (consulta postal brasileira) + **Open-Meteo Geocoding & Forecast API** (coordenadas e previsão meteorológica) |
| **Deploy gratuito** | Configuração pronta para **Vercel** (`frontend/vercel.json`) e **Render + PostgreSQL / Neon** (`render.yaml`) |

---

## 🛠️ 3. Tecnologias Utilizadas

### Frontend (`frontend/`)
- **React 19** & **TypeScript**
- **Vite 6** (build tool de alta performance)
- **Tailwind CSS v4** (estilização responsiva)
- **React Router DOM v7** (rotas protegidas)
- **Lucide React** (iconografia)

### Backend (`backend/`)
- **Node.js** & **Express 4** com **TypeScript**
- **Prisma ORM v6** (modelagem relacional SQLite / PostgreSQL)
- **JSON Web Token (`jsonwebtoken`)** & **`bcryptjs`** (autenticação e criptografia de senhas)
- **Zod** (validação rigorosa de dados de entrada)
- **Helmet** & **CORS** (segurança HTTP)

### APIs Externas Integradas (Gratuitas e sem necessidade de chave paga)
1. **[ViaCEP](https://viacep.com.br/)**: preenchimento automático de logradouro, bairro, cidade e UF a partir do CEP.
2. **[Open-Meteo Forecast & Geocoding API](https://open-meteo.com/)**: conversão geográfica de cidades em latitude/longitude e previsão diária de temperatura mínima/máxima, código meteorológico WMO, vento e probabilidade de chuva.

---

## 📂 4. Estrutura de Pastas

```text
projFinal/
├── backend/
│   ├── prisma/
│   │   ├── schema.prisma           # Schema SQLite (execução local imediata)
│   │   ├── schema.postgres.prisma  # Schema PostgreSQL (produção/deploy)
│   │   └── seed.ts                 # Dados iniciais e conta de demonstração
│   ├── scripts/
│   │   └── prisma-sync.mjs         # Seleciona automaticamente SQLite ou PostgreSQL
│   ├── src/
│   │   ├── config/env.ts           # Variáveis de ambiente
│   │   ├── lib/prisma.ts           # Instância do Prisma Client
│   │   ├── middlewares/auth.ts     # Middleware de validação JWT
│   │   ├── routes/
│   │   │   ├── auth.routes.ts          # Registro, Login e Perfil (/api/auth)
│   │   │   ├── events.routes.ts        # CRUD e Estatísticas (/api/events)
│   │   │   └── integrations.routes.ts  # ViaCEP e Open-Meteo (/api/integrations)
│   │   ├── services/externalApis.ts    # Consumo assíncrono das APIs externas
│   │   ├── app.ts                  # Configuração Express
│   │   └── server.ts               # Inicialização HTTP
│   └── tests/api.test.ts           # Testes automatizados de integração (Node Test Runner)
├── frontend/
│   ├── src/
│   │   ├── components/             # Cards, Calendário, Modal CRUD, Widget de Clima
│   │   ├── contexts/AuthContext.tsx# Estado global de autenticação
│   │   ├── pages/                  # AuthPage (Login/Cadastro) e DashboardPage
│   │   ├── services/api.ts         # Comunicação assíncrona com a API REST
│   │   ├── types/                  # Tipagens TypeScript
│   │   └── utils/formatters.ts     # Formatação de datas, máscaras e badges
│   └── vercel.json                 # Regra SPA para deploy na Vercel
├── render.yaml                     # Blueprint para deploy gratuito no Render
└── README.md
```

---

## 🔌 5. Principais Endpoints da API REST

| Método | Rota | Autenticação | Descrição |
| :--- | :--- | :---: | :--- |
| `GET` | `/api/health` | Pública | Verificação de disponibilidade da API |
| `POST` | `/api/auth/register` | Pública | Cadastro de novo usuário + retorno de token JWT |
| `POST` | `/api/auth/login` | Pública | Autenticação de usuário + retorno de token JWT |
| `GET` | `/api/auth/me` | Bearer JWT | Dados do usuário autenticado |
| `GET` | `/api/events` | Bearer JWT | Lista eventos com filtros (`search`, `status`, `category`, `priority`) |
| `GET` | `/api/events/stats` | Bearer JWT | Indicadores consolidados e alertas climáticos |
| `POST` | `/api/events` | Bearer JWT | Cria evento/tarefa (enriquece CEP e clima automaticamente) |
| `PUT` | `/api/events/:id` | Bearer JWT | Atualiza todos os dados de um evento/tarefa |
| `PATCH` | `/api/events/:id/status` | Bearer JWT | Alterna rapidamente o status (`COMPLETED`, `PENDING`, etc.) |
| `POST` | `/api/events/:id/refresh-weather` | Bearer JWT | Atualiza a previsão meteorológica do evento em tempo real |
| `DELETE` | `/api/events/:id` | Bearer JWT | Exclui um evento/tarefa |
| `GET` | `/api/integrations/cep/:cep` | Bearer JWT | Consulta CEP no ViaCEP + coordenadas geográficas |
| `GET` | `/api/integrations/cities?q=...` | Bearer JWT | Busca cidades e coordenadas via Open-Meteo Geocoding |
| `GET` | `/api/integrations/weather?lat=..&lon=..&date=..` | Bearer JWT | Previsão meteorológica e recomendação para atividades ao ar livre |

---

## 🚀 6. Instruções para Execução Local

### Pré-requisitos
- **Node.js 18+** instalado
- **Git** instalado

> 💡 **Dica para Windows PowerShell**: Caso o PowerShell exiba erro de `ExecutionPolicy` ao rodar `npm`, utilize `npm.cmd` (ou execute `Set-ExecutionPolicy -Scope CurrentUser RemoteSigned`).

### Passo 1 — Clonar o repositório
```bash
git clone <URL_DO_SEU_REPOSITORIO_GITHUB>
cd projFinal
```

### Passo 2 — Configurar e iniciar o Backend (`porta 3333`)
```bash
cd backend
cp .env.example .env
npm install
npm run db:push
npm run db:seed
npm run dev
```
O servidor REST iniciará em `http://localhost:3333`.

### Passo 3 — Configurar e iniciar o Frontend (`porta 5173`)
Em um **novo terminal**, na pasta `frontend`:
```bash
cd frontend
cp .env.example .env
npm install
npm run dev
```
Acesse no navegador: **`http://localhost:5173`**

### Conta de Demonstração Pré-cadastrada (Seed)
Você pode criar uma nova conta na tela inicial ou clicar no botão **"Acessar Conta de Demonstração (1 clique)"**:
- **E-mail:** `demo@agendaclima.com`
- **Senha:** `123456`

### Executando os Testes Automatizados da API
```bash
cd backend
npm test
```

---

## ☁️ 7. Guia de Publicação (Deploy Gratuito)

O projeto já está preparado para hospedagem 100% gratuita utilizando **Neon / Render** (Banco PostgreSQL + Backend Node.js) e **Vercel** (Frontend React):

### Etapa A — Banco PostgreSQL + Backend no Render (Gratuito)
1. Suba este projeto para um repositório no seu **GitHub**.
2. Crie uma conta gratuita em [Render.com](https://render.com/) (ou crie um banco PostgreSQL gratuito permanente em [Neon.tech](https://neon.tech/)).
3. **Opção automática (Blueprint)**: No Render, clique em **New +** -> **Blueprint** e selecione seu repositório GitHub. O arquivo `render.yaml` na raiz criará automaticamente o banco PostgreSQL e o Web Service `agendaclima-api`.
4. **Opção manual no Render**:
   - Clique em **New +** -> **Web Service** -> selecione o repositório.
   - **Root Directory**: `backend`
   - **Build Command**: `npm install && npm run build:prod`
   - **Start Command**: `npm start`
   - Adicione as variáveis de ambiente:
     - `DATABASE_URL`: string de conexão PostgreSQL (`postgresql://...`) do Neon ou Render PostgreSQL
     - `JWT_SECRET`: uma chave secreta forte qualquer
     - `FRONTEND_URL`: `*` (ou a URL gerada pela Vercel após o passo seguinte)
5. Copie a URL pública gerada pelo Render (ex.: `https://agendaclima-api.onrender.com`).

### Etapa B — Frontend na Vercel (Gratuito)
1. Acesse [Vercel.com](https://vercel.com/) com sua conta GitHub e clique em **Add New... -> Project**.
2. Importe o repositório do projeto.
3. Configure:
   - **Framework Preset**: `Vite`
   - **Root Directory**: `frontend`
   - **Environment Variables**:
     - Nome: `VITE_API_URL`
     - Valor: `https://agendaclima-api.onrender.com/api` *(substitua pela URL do seu backend no Render seguida de `/api`)*
4. Clique em **Deploy**. Em menos de 1 minuto sua aplicação Full Stack estará publicada online!

---

## 👥 8. Integrantes

- **Integrante 1:Artur Raguse
- **Integrante 2:Nathan Castiglio
