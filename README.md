# Tech Pro Assist - Módulo ERP (Refatoração Infocell)

Este projeto é a refatoração completa do módulo **ERP** do sistema `infocell_php` (originalmente em Laravel 12 + Keycloak), migrado para uma arquitetura moderna, desacoplada e de alta performance:

- **Backend**: [NestJS](https://nestjs.com/) (TypeScript) + [TypeORM](https://typeorm.io/) + [SQLite3](https://www.sqlite.org/)
- **Frontend**: [Vue 3](https://vuejs.org/) (Composition API, `<script setup>`, TypeScript) + [Vite](https://vitejs.dev/) + [Tailwind CSS v4](https://tailwindcss.com/) + [Pinia](https://pinia.vuejs.org/) + [Vue Router](https://router.vuejs.org/)
- **Autenticação**: Remoção total do **Keycloak**, substituído por autenticação nativa JWT local com senhas criptografadas via `bcrypt` no SQLite.

---

## 🚀 Arquitetura e Estrutura

```
tech_pro_assist/
├── backend/                  # API NestJS + TypeORM + SQLite
│   ├── data/                 # Banco de dados SQLite (database.sqlite)
│   ├── src/
│   │   ├── modules/
│   │   │   ├── auth/         # Autenticação JWT local (Login, Me, Guards)
│   │   │   ├── users/        # Gestão de Usuários no SQLite
│   │   │   ├── branches/     # Gestão de Filiais (Multi-branch)
│   │   │   ├── erp/
│   │   │   │   ├── categories/          # Categorias hierárquicas
│   │   │   │   ├── brands/              # Marcas
│   │   │   │   ├── suppliers/           # Fornecedores
│   │   │   │   ├── product-conditions/  # Condições de produto (Novo, Seminovo...)
│   │   │   │   ├── product-attributes/  # Atributos dinâmicos
│   │   │   │   ├── products/            # Produtos e atributos fiscais (NCM, CEST...)
│   │   │   │   ├── stock/               # Estoque, localizações, movimentações e IMEIs
│   │   │   │   ├── purchase-orders/     # Pedidos de compra e recebimento de mercadorias
│   │   │   │   └── stock-transfers/     # Transferências entre filiais/locais
│   │   │   └── seed/         # Carga inicial automática de dados essenciais
│   │   └── main.ts
│   └── test-e2e.js           # Suíte de testes E2E automatizados
│
├── frontend/                 # SPA Vue 3 + Tailwind CSS v4
│   ├── src/
│   │   ├── api/              # Cliente Axios configurado com interceptor JWT
│   │   ├── stores/           # Stores Pinia (auth, filial ativa)
│   │   ├── components/       # Componentes reutilizáveis (DataGrid, Combobox, Modais rápidos)
│   │   ├── layouts/          # Layout principal (Sidebar, Header, seletor de Filial)
│   │   ├── pages/            # Telas completas do ERP
│   │   └── router/           # Rotas e guards de navegação
│   └── vite.config.ts
│
└── package.json              # Scripts raiz para orquestração
```

---

## 🛠️ Funcionalidades do Módulo ERP

1. **Catálogo & Produtos**:
   - Cadastro detalhado de produtos com SKU, código de barras EAN, preço de custo/venda, margem de lucro e controle de estoque mínimo.
   - Suporte a produtos normais e serializados (rastreamento de aparelhos por IMEI/Número de Série).
   - Consulta rápida por código de barras (`/api/v1/erp/products/by-barcode/:code`).
   - Importação em massa de produtos via CSV / JSON.
   - Categorias em árvore hierárquica, marcas, fornecedores e condições de produtos.
   - Atributos dinâmicos e atributos fiscais por produto (NCM, CEST, Origem, CFOP, CSOSN).

2. **Gestão de Estoque & Localizações**:
   - Controle multi-filial com suporte a múltiplas localizações de estoque por filial (ex: *Estoque Central*, *Vitrine Loja*, *Assistência*).
   - Movimentações de estoque com tipagem: Entrada, Saída, Transferência e Ajuste/Balanço.
   - Rastreamento individualizado de unidades serializadas (IMEI 1, IMEI 2, status de disponibilidade).
   - Consulta de saldo consolidado em tempo real por produto e localização.

3. **Compras & Recebimento**:
   - Fluxo completo de Pedidos de Compra: Rascunho (`draft`) ➔ Aprovado (`approved`) ➔ Recebido (`received`) ou Cancelado (`cancelled`).
   - Geração automática sequencial de número de pedido (`PO-YYYYMMDD-XXXX`).
   - Tela de recebimento físico no estoque: entrada automática das quantidades no estoque de destino e cadastramento dos IMEIs dos itens recebidos.

4. **Transferências de Estoque**:
   - Transferências entre filiais e/ou localizações com fluxo de status: Pendente ➔ Enviado ➔ Recebido ou Cancelado.
   - Baixa e crédito atômicos de saldo de estoque com rastreamento das movimentações.

5. **Auditoria e Inventário**:
   - Painel para contagem física e ajuste manual de estoque com justificativa.

6. **Usuários e Filiais (Local)**:
   - Gerenciamento de filiais e usuários locais no SQLite.
   - Seletor de filial ativa no cabeçalho do sistema.

---

## 🔑 Credenciais Padrão (Seed Automático)

Ao iniciar o backend pela primeira vez, o banco SQLite é inicializado e populado automaticamente com os dados básicos:

- **E-mail:** `admin@infocell.com`
- **Senha:** `admin123`
- **Filial Padrão:** Matriz
- **Localizações Padrão:** Estoque Central, Vitrine Loja
- **Produtos de Exemplo:** iPhone 13 128GB (com IMEIs), Cabo USB-C Original, etc.

---

## 💻 Como Executar o Projeto

### 1. Pré-requisitos
- Node.js 18+ (recomendado Node 20+)
- npm ou pnpm

### 2. Instalação das Dependências
Na raiz do projeto:
```bash
npm run install:all
```

### 3. Rodar em Modo de Desenvolvimento
Você pode iniciar o backend e o frontend em terminais separados ou em paralelo:

**Backend (NestJS):**
```bash
npm run dev:backend
# Inicia em http://localhost:3000
```

**Frontend (Vue 3 + Vite):**
```bash
npm run dev:frontend
# Inicia em http://localhost:5173
```
*O frontend já está configurado com proxy reverso no Vite para redirecionar chamadas `/api` diretamente para o backend na porta 3000.*

---

## 🧪 Testes E2E Automatizados

Foi desenvolvida uma suíte de testes ponta a ponta que valida:
- Autenticação e emissão de JWT local
- Criação e listagem de usuários e filiais
- Criação de produtos e atributos
- Movimentação de estoque e persistência de IMEIs
- Ciclo de vida de Pedido de Compra (criação, aprovação e recebimento em estoque)
- Transferência de estoque entre filiais/localizações

Para executar os testes:
```bash
npm run test:e2e
```

---

## 📦 Compilação para Produção

Para validar a tipagem TypeScript e gerar as versões de distribuição (`dist/`):
```bash
npm run build
```
Ou individualmente:
- `npm run build:backend`
- `npm run build:frontend`
