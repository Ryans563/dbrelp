# DB Architect

Modelador visual de bancos de dados relacionais (inspirado no SQL Designer).

## Etapa 1 – Fundação (atual)

- Interface dark profissional
- Canvas interativo com React Flow
- Cartões de tabelas com PK / FK / UNIQUE / NOT NULL
- Sidebar com lista e busca de tabelas
- Criação de projetos e tabelas
- **Importação SQL básica** (CREATE TABLE + FK simples + ALTER TABLE)
- Suporte inicial a PostgreSQL / MySQL / MariaDB

## Próximas etapas

2. Parser AST robusto (node-sql-parser + melhorias Supabase)
3. Edição completa de colunas e relacionamentos
4. Exportação SQL multi-dialeto
5. Auto-layout, projetos (IndexedDB), undo/redo
6. Testes com SQLs reais do Supabase

## Como rodar

```bash
npm install
npm run dev
```

Abra http://localhost:5173

## Stack

- React 19 + TypeScript
- Tailwind CSS v4
- @xyflow/react (React Flow)
- Zustand
- Lucide React
- node-sql-parser (próxima etapa)

## Prioridade

A prioridade máxima continua sendo a **importação fiel de SQL existente** (especialmente exports do Supabase) e conversão automática em diagrama ER.
