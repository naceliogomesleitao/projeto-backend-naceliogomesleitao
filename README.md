# Drip Store - API

API RESTful desenvolvida em **Node.js** para gerenciamento de um e-commerce, contemplando cadastro e autenticação de usuários com **JWT**, CRUD completo de **Categorias** e **Produtos** (com suporte a imagens, opções personalizadas, paginação e filtros avançados) e persistência em banco de dados **MySQL** utilizando **Sequelize ORM**.

---

## Tecnologias Utilizadas

* **Node.js** & **Express.js** — Construção do servidor e rotas REST
* **MySQL** & **Sequelize ORM** — Modelagem, relacionamentos e persistência de dados
* **JWT (JSON Web Token)** & **Bcrypt** — Criptografia de senhas e autenticação nas rotas protegidas
* **Dotenv** — Gerenciamento seguro de variáveis de ambiente
* **Nodemon** — Ambiente de desenvolvimento com reinicialização automática
* **Jest** & **Supertest** — Testes automatizados de integração (E2E)

---

## Estrutura do Projeto

```text
project-root/
├── src/
│   ├── config/         # Configuração e conexão com o banco de dados MySQL
│   ├── controllers/    # Regras de negócio, validações e respostas HTTP
│   ├── middleware/     # Validação de token JWT nas rotas protegidas
│   ├── models/         # Modelos Sequelize e definição dos relacionamentos
│   ├── routes/         # Definição dos endpoints da API (/v1/...)
│   ├── app.js          # Configuração principal do Express
│   └── server.js       # Inicialização do servidor e sincronização do banco
├── tests/              # Suíte de testes automatizados (Jest + Supertest)
├── .env.example        # Exemplo das variáveis de ambiente necessárias
├── .gitignore          # Arquivos ignorados pelo Git
└── package.json        # Dependências e scripts do projeto
```

---

## Como Executar o Projeto Localmente

### 1. Pré-requisitos
* **Node.js** (v18 ou superior)
* **MySQL Server** ativo localmente

### 2. Clonar o repositório e instalar dependências
```bash
git clone <URL_DO_SEU_REPOSITORIO>
cd projeto-backend-naceliogomes
npm install
```

### 3. Configurar o Banco de Dados e Variáveis de Ambiente
1. Crie um banco de dados vazio no seu MySQL:
   ```sql
   CREATE DATABASE dripstore;
   ```
2. Crie um arquivo `.env` na raiz do projeto baseado no `.env.example`:
   ```env
   PORT=3000
   DB_HOST=localhost
   DB_USER=root
   DB_PASS=sua_senha_do_mysql
   DB_NAME=dripstore
   JWT_SECRET=sua_chave_secreta
   ```

### 4. Iniciar o servidor
```bash
npm run dev
```
O servidor iniciará em `http://localhost:3000` e criará automaticamente todas as tabelas no MySQL.

---

## Endpoints da API

> **Nota:** Todas as rotas de criação (`POST`), atualização (`PUT`) e exclusão (`DELETE`) — exceto cadastro de usuário e login — exigem o cabeçalho `Authorization: Bearer <token>`.

### Usuários e Autenticação

| Método | Rota | Descrição | Autenticação |
| :--- | :--- | :--- | :---: |
| `POST` | `/v1/user` | Cadastra um novo usuário | Não |
| `POST` | `/v1/user/token` | Autentica o usuário e retorna o token JWT | Não |
| `GET` | `/v1/user/:id` | Retorna os dados de um usuário pelo ID | Não |
| `PUT` | `/v1/user/:id` | Atualiza os dados de um usuário | Sim |
| `DELETE` | `/v1/user/:id` | Remove um usuário pelo ID | Sim |

### Categorias

| Método | Rota | Descrição | Autenticação |
| :--- | :--- | :--- | :---: |
| `GET` | `/v1/category/search` | Lista categorias com filtros (`limit`, `page`, `fields`, `use_in_menu`) | Não |
| `GET` | `/v1/category/:id` | Retorna os detalhes de uma categoria pelo ID | Não |
| `POST` | `/v1/category` | Cria uma nova categoria | Sim |
| `PUT` | `/v1/category/:id` | Atualiza uma categoria existente | Sim |
| `DELETE` | `/v1/category/:id` | Remove uma categoria pelo ID | Sim |

### Produtos

| Método | Rota | Descrição | Autenticação |
| :--- | :--- | :--- | :---: |
| `GET` | `/v1/product/search` | Lista produtos com filtros (`limit`, `page`, `fields`, `match`, `category_ids`, `price-range`, `option[id]`) | Não |
| `GET` | `/v1/product/:id` | Retorna os detalhes completos de um produto pelo ID | Não |
| `POST` | `/v1/product` | Cadastra um novo produto com categorias, imagens e opções | Sim |
| `PUT` | `/v1/product/:id` | Atualiza um produto, suas imagens e opções | Sim |
| `DELETE` | `/v1/product/:id` | Remove um produto pelo ID | Sim |

---

## Autor

Desenvolvido por **Nacélio Gomes Leitão**.
