export type Dialect = 'postgresql' | 'mysql' | 'mariadb';

export type Cardinality = '1:1' | '1:N' | 'N:1' | 'N:N';

export interface Column {
  id: string;
  name: string;
  type: string;
  length?: number | null;
  precision?: number | null;
  scale?: number | null;
  isPrimaryKey: boolean;
  isForeignKey: boolean;
  isUnique: boolean;
  isNullable: boolean;
  isAutoIncrement: boolean;
  defaultValue?: string | null;
  comment?: string | null;
  // FK reference
  references?: {
    tableId: string;
    columnId: string;
    onDelete?: string;
    onUpdate?: string;
  } | null;
}

export interface Index {
  id: string;
  name: string;
  columns: string[]; // column ids
  isUnique: boolean;
  type?: string; // btree, hash, etc.
}

export interface Table {
  id: string;
  name: string;
  schema?: string; // default 'public' for PostgreSQL
  columns: Column[];
  indexes: Index[];
  comment?: string | null;
  color?: string; // header color
  position: { x: number; y: number };
  width?: number;
  collapsed?: boolean;
}

export interface Relationship {
  id: string;
  name?: string;
  sourceTableId: string;
  sourceColumnId: string;
  targetTableId: string;
  targetColumnId: string;
  cardinality: Cardinality;
  onDelete?: string;
  onUpdate?: string;
}

export interface Project {
  id: string;
  name: string;
  dialect: Dialect;
  tables: Table[];
  relationships: Relationship[];
  createdAt: string;
  updatedAt: string;
  viewport?: {
    x: number;
    y: number;
    zoom: number;
  };
}

export interface ImportWarning {
  message: string;
  sqlSnippet?: string;
  line?: number;
}

export interface ImportResult {
  tables: Table[];
  relationships: Relationship[];
  warnings: ImportWarning[];
  dialect: Dialect;
}
