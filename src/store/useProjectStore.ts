import { create } from 'zustand';
import { v4 as uuidv4 } from 'uuid';
import type { Project, Table, Column, Relationship, Dialect, ImportResult } from '../types';

interface ProjectState {
  project: Project | null;
  selectedTableId: string | null;
  selectedColumnId: string | null;
  selectedRelationshipId: string | null;

  // Actions
  createProject: (name: string, dialect?: Dialect) => void;
  loadProject: (project: Project) => void;
  updateProjectName: (name: string) => void;
  setDialect: (dialect: Dialect) => void;

  addTable: (partial?: Partial<Table>) => string;
  updateTable: (id: string, updates: Partial<Table>) => void;
  deleteTable: (id: string) => void;
  setTablePosition: (id: string, position: { x: number; y: number }) => void;

  addColumn: (tableId: string, partial?: Partial<Column>) => string;
  updateColumn: (tableId: string, columnId: string, updates: Partial<Column>) => void;
  deleteColumn: (tableId: string, columnId: string) => void;

  addRelationship: (rel: Omit<Relationship, 'id'>) => string;
  updateRelationship: (id: string, updates: Partial<Relationship>) => void;
  deleteRelationship: (id: string) => void;

  setSelectedTable: (id: string | null) => void;
  setSelectedColumn: (id: string | null) => void;
  setSelectedRelationship: (id: string | null) => void;

  applyImportResult: (result: ImportResult) => void;
  clearProject: () => void;
}

const createEmptyProject = (name: string, dialect: Dialect = 'postgresql'): Project => ({
  id: uuidv4(),
  name,
  dialect,
  tables: [],
  relationships: [],
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
});

export const useProjectStore = create<ProjectState>((set, get) => ({
  project: null,
  selectedTableId: null,
  selectedColumnId: null,
  selectedRelationshipId: null,

  createProject: (name, dialect = 'postgresql') => {
    set({
      project: createEmptyProject(name, dialect),
      selectedTableId: null,
      selectedColumnId: null,
      selectedRelationshipId: null,
    });
  },

  loadProject: (project) => {
    set({
      project,
      selectedTableId: null,
      selectedColumnId: null,
      selectedRelationshipId: null,
    });
  },

  updateProjectName: (name) => {
    const { project } = get();
    if (!project) return;
    set({
      project: { ...project, name, updatedAt: new Date().toISOString() },
    });
  },

  setDialect: (dialect) => {
    const { project } = get();
    if (!project) return;
    set({
      project: { ...project, dialect, updatedAt: new Date().toISOString() },
    });
  },

  addTable: (partial = {}) => {
    const { project } = get();
    if (!project) return '';

    const id = uuidv4();
    const newTable: Table = {
      id,
      name: partial.name || `table_${project.tables.length + 1}`,
      schema: partial.schema || 'public',
      columns: partial.columns || [
        {
          id: uuidv4(),
          name: 'id',
          type: project.dialect === 'postgresql' ? 'uuid' : 'int',
          isPrimaryKey: true,
          isForeignKey: false,
          isUnique: true,
          isNullable: false,
          isAutoIncrement: project.dialect !== 'postgresql',
        },
      ],
      indexes: [],
      color: partial.color || getRandomTableColor(),
      position: partial.position || { x: 100 + Math.random() * 200, y: 100 + Math.random() * 200 },
      ...partial,
    };

    set({
      project: {
        ...project,
        tables: [...project.tables, newTable],
        updatedAt: new Date().toISOString(),
      },
      selectedTableId: id,
    });

    return id;
  },

  updateTable: (id, updates) => {
    const { project } = get();
    if (!project) return;
    set({
      project: {
        ...project,
        tables: project.tables.map((t) => (t.id === id ? { ...t, ...updates } : t)),
        updatedAt: new Date().toISOString(),
      },
    });
  },

  deleteTable: (id) => {
    const { project } = get();
    if (!project) return;
    set({
      project: {
        ...project,
        tables: project.tables.filter((t) => t.id !== id),
        relationships: project.relationships.filter(
          (r) => r.sourceTableId !== id && r.targetTableId !== id
        ),
        updatedAt: new Date().toISOString(),
      },
      selectedTableId: get().selectedTableId === id ? null : get().selectedTableId,
    });
  },

  setTablePosition: (id, position) => {
    const { project } = get();
    if (!project) return;
    set({
      project: {
        ...project,
        tables: project.tables.map((t) => (t.id === id ? { ...t, position } : t)),
      },
    });
  },

  addColumn: (tableId, partial = {}) => {
    const { project } = get();
    if (!project) return '';
    const colId = uuidv4();
    const newCol: Column = {
      id: colId,
      name: partial.name || 'new_column',
      type: partial.type || 'varchar',
      isPrimaryKey: false,
      isForeignKey: false,
      isUnique: false,
      isNullable: true,
      isAutoIncrement: false,
      ...partial,
    };

    set({
      project: {
        ...project,
        tables: project.tables.map((t) =>
          t.id === tableId ? { ...t, columns: [...t.columns, newCol] } : t
        ),
        updatedAt: new Date().toISOString(),
      },
    });
    return colId;
  },

  updateColumn: (tableId, columnId, updates) => {
    const { project } = get();
    if (!project) return;
    set({
      project: {
        ...project,
        tables: project.tables.map((t) =>
          t.id === tableId
            ? {
                ...t,
                columns: t.columns.map((c) => (c.id === columnId ? { ...c, ...updates } : c)),
              }
            : t
        ),
        updatedAt: new Date().toISOString(),
      },
    });
  },

  deleteColumn: (tableId, columnId) => {
    const { project } = get();
    if (!project) return;
    set({
      project: {
        ...project,
        tables: project.tables.map((t) =>
          t.id === tableId
            ? { ...t, columns: t.columns.filter((c) => c.id !== columnId) }
            : t
        ),
        relationships: project.relationships.filter(
          (r) => r.sourceColumnId !== columnId && r.targetColumnId !== columnId
        ),
        updatedAt: new Date().toISOString(),
      },
    });
  },

  addRelationship: (rel) => {
    const { project } = get();
    if (!project) return '';
    const id = uuidv4();
    set({
      project: {
        ...project,
        relationships: [...project.relationships, { ...rel, id }],
        updatedAt: new Date().toISOString(),
      },
    });
    return id;
  },

  updateRelationship: (id, updates) => {
    const { project } = get();
    if (!project) return;
    set({
      project: {
        ...project,
        relationships: project.relationships.map((r) =>
          r.id === id ? { ...r, ...updates } : r
        ),
        updatedAt: new Date().toISOString(),
      },
    });
  },

  deleteRelationship: (id) => {
    const { project } = get();
    if (!project) return;
    set({
      project: {
        ...project,
        relationships: project.relationships.filter((r) => r.id !== id),
        updatedAt: new Date().toISOString(),
      },
    });
  },

  setSelectedTable: (id) => set({ selectedTableId: id, selectedColumnId: null }),
  setSelectedColumn: (id) => set({ selectedColumnId: id }),
  setSelectedRelationship: (id) => set({ selectedRelationshipId: id }),

  applyImportResult: (result) => {
    const { project } = get();
    const base = project || createEmptyProject('Imported Project', result.dialect);

    // Simple auto-layout: place tables in a grid
    const tablesWithPosition = result.tables.map((t, i) => ({
      ...t,
      position: t.position || {
        x: 80 + (i % 4) * 320,
        y: 80 + Math.floor(i / 4) * 280,
      },
    }));

    set({
      project: {
        ...base,
        dialect: result.dialect,
        tables: tablesWithPosition,
        relationships: result.relationships,
        updatedAt: new Date().toISOString(),
      },
      selectedTableId: null,
    });
  },

  clearProject: () => {
    set({
      project: null,
      selectedTableId: null,
      selectedColumnId: null,
      selectedRelationshipId: null,
    });
  },
}));

const TABLE_COLORS = [
  '#3b82f6', // blue
  '#10b981', // emerald
  '#f59e0b', // amber
  '#ef4444', // red
  '#8b5cf6', // violet
  '#ec4899', // pink
  '#06b6d4', // cyan
  '#84cc16', // lime
];

function getRandomTableColor() {
  return TABLE_COLORS[Math.floor(Math.random() * TABLE_COLORS.length)];
}
