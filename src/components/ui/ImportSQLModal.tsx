import { useState, useRef } from 'react';
import { X, Upload, FileCode, AlertTriangle } from 'lucide-react';
import { useProjectStore } from '../../store/useProjectStore';
import type { Dialect, ImportResult, Table, Column, Relationship } from '../../types';
import { v4 as uuidv4 } from 'uuid';

interface Props {
  open: boolean;
  onClose: () => void;
}

export default function ImportSQLModal({ open, onClose }: Props) {
  const [sql, setSql] = useState('');
  const [dialect, setDialect] = useState<Dialect>('postgresql');
  const [loading, setLoading] = useState(false);
  const [warnings, setWarnings] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const applyImportResult = useProjectStore((s) => s.applyImportResult);

  if (!open) return null;

  const handleFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      setSql(String(ev.target?.result || ''));
    };
    reader.readAsText(file);
  };

  const parseSQL = async () => {
    if (!sql.trim()) {
      setError('Cole ou carregue um SQL válido.');
      return;
    }

    setLoading(true);
    setError(null);
    setWarnings([]);

    try {
      const result = basicSQLParser(sql, dialect);
      setWarnings(result.warnings.map((w) => w.message));

      if (result.tables.length === 0) {
        setError('Nenhuma tabela encontrada no SQL. Verifique o dialeto e o conteúdo.');
        setLoading(false);
        return;
      }

      applyImportResult(result);
      onClose();
      setSql('');
    } catch (err: any) {
      setError(err.message || 'Erro ao analisar o SQL');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
      <div className="bg-zinc-900 border border-zinc-700 rounded-xl w-full max-w-3xl max-h-[90vh] flex flex-col shadow-2xl">
        <div className="flex items-center justify-between px-5 py-4 border-b border-zinc-800">
          <div className="flex items-center gap-2">
            <FileCode className="w-5 h-5 text-blue-400" />
            <h2 className="text-lg font-semibold text-zinc-100">Importar SQL</h2>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-md text-zinc-400 hover:bg-zinc-800 hover:text-white"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          <div className="flex gap-3">
            <div className="flex-1">
              <label className="block text-xs font-medium text-zinc-400 mb-1.5">
                Dialeto
              </label>
              <select
                value={dialect}
                onChange={(e) => setDialect(e.target.value as Dialect)}
                className="w-full bg-zinc-800 border border-zinc-700 rounded-md px-3 py-2 text-sm text-zinc-200 focus:outline-none focus:ring-1 focus:ring-blue-500"
              >
                <option value="postgresql">PostgreSQL / Supabase</option>
                <option value="mysql">MySQL</option>
                <option value="mariadb">MariaDB</option>
              </select>
            </div>
            <div className="flex items-end">
              <button
                onClick={() => fileRef.current?.click()}
                className="flex items-center gap-2 px-4 py-2 bg-zinc-800 border border-zinc-700 rounded-md text-sm text-zinc-300 hover:bg-zinc-700"
              >
                <Upload className="w-4 h-4" />
                Carregar .sql
              </button>
              <input
                ref={fileRef}
                type="file"
                accept=".sql,.txt"
                className="hidden"
                onChange={handleFile}
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-zinc-400 mb-1.5">
              Código SQL
            </label>
            <textarea
              value={sql}
              onChange={(e) => setSql(e.target.value)}
              placeholder="Cole aqui o CREATE TABLE, ALTER TABLE, etc..."
              className="w-full h-64 bg-zinc-950 border border-zinc-700 rounded-md px-3 py-2 text-sm font-mono text-zinc-200 placeholder-zinc-600 focus:outline-none focus:ring-1 focus:ring-blue-500 resize-none"
            />
          </div>

          {error && (
            <div className="flex items-start gap-2 p-3 bg-red-950/50 border border-red-800 rounded-md text-sm text-red-300">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
              {error}
            </div>
          )}

          {warnings.length > 0 && (
            <div className="p-3 bg-amber-950/40 border border-amber-800/60 rounded-md text-sm text-amber-200 space-y-1">
              <div className="font-medium flex items-center gap-1.5">
                <AlertTriangle className="w-4 h-4" />
                Avisos ({warnings.length})
              </div>
              <ul className="list-disc list-inside text-xs text-amber-300/80">
                {warnings.slice(0, 8).map((w, i) => (
                  <li key={i}>{w}</li>
                ))}
              </ul>
            </div>
          )}
        </div>

        <div className="flex justify-end gap-3 px-5 py-4 border-t border-zinc-800">
          <button onClick={onClose} className="px-4 py-2 text-sm text-zinc-400 hover:text-white">
            Cancelar
          </button>
          <button
            onClick={parseSQL}
            disabled={loading || !sql.trim()}
            className="px-5 py-2 bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white text-sm font-medium rounded-md transition-colors"
          >
            {loading ? 'Analisando...' : 'Analisar e gerar diagrama'}
          </button>
        </div>
      </div>
    </div>
  );
}


function basicSQLParser(sql: string, dialect: Dialect): ImportResult {
  const warnings: { message: string }[] = [];
  const tables: Table[] = [];
  const relationships: Relationship[] = [];
  const tableMap = new Map<string, Table>();

  const cleaned = sql
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/--.*$/gm, '');

  // Explicit FK map for this project + common patterns
  const FK_MAP: Record<string, string> = {
    usuario_id: 'usuarios',
    vendedor_id: 'vendedores',
    produto_id: 'produtos',
    categoria_id: 'categorias',
    categoria_pai_id: 'categorias',
    pedido_id: 'pedidos',
    cupom_id: 'cupons',
    endereco_id: 'enderecos_usuario',
    variacao_id: 'produto_variacoes',
  };

  function registerTable(table: Table) {
    tables.push(table);
    tableMap.set(table.name.toLowerCase(), table);
    if (table.schema) {
      tableMap.set(`${table.schema}.${table.name}`.toLowerCase(), table);
    }
  }

  function addRelationship(
    sourceTable: Table,
    sourceCol: Column,
    targetTableName: string,
    targetColName: string
  ) {
    const key = targetTableName.toLowerCase().replace(/^public\./, '');
    const targetTable =
      tableMap.get(key) ||
      tableMap.get(`public.${key}`) ||
      tableMap.get(targetTableName.toLowerCase());

    if (!targetTable) {
      warnings.push({ message: `Tabela referenciada não encontrada: ${targetTableName}` });
      return;
    }

    const targetCol =
      targetTable.columns.find((c) => c.name.toLowerCase() === targetColName.toLowerCase()) ||
      targetTable.columns.find((c) => c.isPrimaryKey) ||
      targetTable.columns.find((c) => c.name.toLowerCase() === 'id');

    if (!targetCol) {
      warnings.push({
        message: `Coluna PK não encontrada em ${targetTableName}`,
      });
      return;
    }

    const exists = relationships.some(
      (r) =>
        r.sourceTableId === sourceTable.id &&
        r.sourceColumnId === sourceCol.id &&
        r.targetTableId === targetTable.id
    );
    if (exists) return;

    sourceCol.isForeignKey = true;

    relationships.push({
      id: uuidv4(),
      sourceTableId: sourceTable.id,
      sourceColumnId: sourceCol.id,
      targetTableId: targetTable.id,
      targetColumnId: targetCol.id,
      cardinality: '1:N',
    });
  }

  // ========== CREATE TABLE ==========
  const createTableRegex =
    /CREATE\s+TABLE\s+(?:IF\s+NOT\s+EXISTS\s+)?(?:(?:"?(\w+)"?\.)?"?(\w+)"?)\s*\(([\s\S]+?)\)\s*(?:;|$)/gi;

  let match;
  while ((match = createTableRegex.exec(cleaned)) !== null) {
    const schema = match[1] || 'public';
    const tableName = match[2];
    const body = match[3];

    const columns: Column[] = [];
    const pendingFKs: { sourceCol: string; targetTable: string; targetCol: string }[] = [];

    // Split columns / constraints more carefully
    const parts: string[] = [];
    let depth = 0;
    let current = '';
    for (let i = 0; i < body.length; i++) {
      const ch = body[i];
      if (ch === '(') depth++;
      if (ch === ')') depth--;
      if (ch === ',' && depth === 0) {
        parts.push(current.trim());
        current = '';
      } else {
        current += ch;
      }
    }
    if (current.trim()) parts.push(current.trim());

    for (const line of parts) {
      const upper = line.toUpperCase();

      // PRIMARY KEY (col)
      const pkMatch = line.match(/PRIMARY\s+KEY\s*\(\s*["`]?(\w+)["`]?\s*\)/i);
      if (pkMatch && !/^[`"']?\w+[`"']?\s+/i.test(line.split(/PRIMARY/i)[0].trim() || 'x')) {
        // table-level PK
        const pkName = pkMatch[1];
        const existing = columns.find((c) => c.name === pkName);
        if (existing) {
          existing.isPrimaryKey = true;
          existing.isNullable = false;
        }
        continue;
      }

      // FOREIGN KEY / CONSTRAINT ... FOREIGN KEY
      const fkMatch = line.match(
        /FOREIGN\s+KEY\s*\(\s*["`]?(\w+)["`]?\s*\)\s*REFERENCES\s+(?:["`]?(\w+)["`]?\.)?["`]?(\w+)["`]?\s*\(\s*["`]?(\w+)["`]?\s*\)/i
      );
      if (fkMatch) {
        pendingFKs.push({
          sourceCol: fkMatch[1],
          targetTable: fkMatch[3],
          targetCol: fkMatch[4],
        });
        continue;
      }

      // Skip pure constraint lines without column def
      if (/^(CONSTRAINT|CHECK|UNIQUE|PRIMARY\s+KEY|FOREIGN\s+KEY|INDEX|KEY\s)/i.test(line)) {
        continue;
      }

      // Column definition
      const colMatch = line.match(
        /^["`]?(\w+)["`]?\s+([a-zA-Z0-9_]+)(?:\s*\(([^)]+)\))?/i
      );
      if (!colMatch) continue;

      const colName = colMatch[1];
      let colType = colMatch[2].toLowerCase();
      const lengthStr = colMatch[3];

      // USER-DEFINED / enum types
      if (colType === 'user-defined' || upper.includes('USER-DEFINED')) {
        const enumMatch = line.match(/::(\w+)/);
        colType = enumMatch ? enumMatch[1] : 'enum';
      }

      const col: Column = {
        id: uuidv4(),
        name: colName,
        type: colType,
        length: lengthStr ? parseInt(lengthStr.split(',')[0]) || null : null,
        isPrimaryKey: /PRIMARY\s+KEY/i.test(line),
        isForeignKey: false,
        isUnique: /UNIQUE/i.test(line),
        isNullable: !/NOT\s+NULL/i.test(line),
        isAutoIncrement:
          /GENERATED\s+ALWAYS\s+AS\s+IDENTITY|AUTO_INCREMENT|SERIAL|BIGSERIAL/i.test(line),
        defaultValue: extractDefault(line),
      };

      // Inline REFERENCES on column
      const inlineRef = line.match(
        /REFERENCES\s+(?:["`]?(\w+)["`]?\.)?["`]?(\w+)["`]?\s*\(\s*["`]?(\w+)["`]?\s*\)/i
      );
      if (inlineRef) {
        col.isForeignKey = true;
        pendingFKs.push({
          sourceCol: colName,
          targetTable: inlineRef[2],
          targetCol: inlineRef[3],
        });
      }

      columns.push(col);
    }

    // Mark identity columns as PK if not already
    for (const c of columns) {
      if (c.isAutoIncrement && !columns.some((x) => x.isPrimaryKey)) {
        c.isPrimaryKey = true;
        c.isNullable = false;
      }
    }

    const table: Table = {
      id: uuidv4(),
      name: tableName,
      schema,
      columns,
      indexes: [],
      position: { x: 0, y: 0 },
    };

    // Attach pending FKs temporarily
    (table as any)._pendingFKs = pendingFKs;
    registerTable(table);
  }

  // ========== Apply explicit FKs from CREATE TABLE ==========
  for (const table of tables) {
    const pendingFKs = (table as any)._pendingFKs as
      | { sourceCol: string; targetTable: string; targetCol: string }[]
      | undefined;
    if (!pendingFKs) continue;
    for (const fk of pendingFKs) {
      const sourceCol = table.columns.find(
        (c) => c.name.toLowerCase() === fk.sourceCol.toLowerCase()
      );
      if (sourceCol) {
        addRelationship(table, sourceCol, fk.targetTable, fk.targetCol);
      }
    }
    delete (table as any)._pendingFKs;
  }

  // ========== ALTER TABLE FKs ==========
  const alterFkRegex =
    /ALTER\s+TABLE\s+(?:["`]?(\w+)["`]?\.)?["`]?(\w+)["`]?\s+ADD\s+(?:CONSTRAINT\s+["`]?\w+["`]?\s+)?FOREIGN\s+KEY\s*\(\s*["`]?(\w+)["`]?\s*\)\s*REFERENCES\s+(?:["`]?(\w+)["`]?\.)?["`]?(\w+)["`]?\s*\(\s*["`]?(\w+)["`]?\s*\)/gi;

  let alterMatch;
  while ((alterMatch = alterFkRegex.exec(cleaned)) !== null) {
    const sourceTableName = alterMatch[2];
    const sourceColName = alterMatch[3];
    const targetTableName = alterMatch[5];
    const targetColName = alterMatch[6];

    const sourceTable = tableMap.get(sourceTableName.toLowerCase());
    if (sourceTable) {
      const sourceCol = sourceTable.columns.find(
        (c) => c.name.toLowerCase() === sourceColName.toLowerCase()
      );
      if (sourceCol) {
        addRelationship(sourceTable, sourceCol, targetTableName, targetColName);
      }
    }
  }

  // ========== Infer from _id column names (fallback + reinforcement) ==========
  for (const table of tables) {
    for (const col of table.columns) {
      if (col.isPrimaryKey) continue;

      const colName = col.name.toLowerCase();
      if (!colName.endsWith('_id')) continue;

      let targetTableName = FK_MAP[colName];

      if (!targetTableName) {
        const base = colName.replace(/_id$/, '');
        const candidates = [base, base + 's', base + 'es', base.replace(/ao$/, 'oes')];
        for (const cand of candidates) {
          if (tableMap.has(cand)) {
            targetTableName = cand;
            break;
          }
        }
      }

      if (!targetTableName) continue;
      addRelationship(table, col, targetTableName, 'id');
    }
  }

  if (tables.length === 0) {
    warnings.push({ message: 'Nenhuma tabela encontrada no SQL.' });
  }
  if (relationships.length === 0 && tables.length > 1) {
    warnings.push({
      message: 'Nenhum relacionamento detectado. Verifique FOREIGN KEY no SQL.',
    });
  }

  return { tables, relationships, warnings, dialect };
}


function extractDefault(line: string): string | null {
  const m = line.match(/DEFAULT\s+((?:'[^']*')|(?:"[^"]*")|(?:\w+)|(?:\([^)]+\)))/i);
  return m ? m[1] : null;
}
