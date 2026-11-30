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
  const tableMap = new Map<string, Table>(); // lowercase name -> table

  const cleaned = sql
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/--.*$/gm, '');

  // ========== 1. CREATE TABLE ==========
  const createTableRegex =
    /CREATE\s+TABLE\s+(?:IF\s+NOT\s+EXISTS\s+)?(?:(?:"?(\w+)"?\.)?"?(\w+)"?)\s*\(([\s\S]+?)\)/gi;

  let match;
  while ((match = createTableRegex.exec(cleaned)) !== null) {
    const schema = match[1] || 'public';
    const tableName = match[2];
    const body = match[3];

    const columns: Column[] = [];
    const lines = body.split(/,(?![^(]*\))/).map((l) => l.trim()).filter(Boolean);

    for (const line of lines) {
      if (/^(PRIMARY\s+KEY|FOREIGN\s+KEY|UNIQUE|CONSTRAINT|CHECK|INDEX|KEY\s)/i.test(line)) {
        const pkMatch = line.match(/PRIMARY\s+KEY\s*\(([^)]+)\)/i);
        if (pkMatch) {
          const pkCols = pkMatch[1].split(',').map((c) => c.replace(/["`]/g, '').trim());
          (columns as any)._pendingPKs = pkCols;
        }

        // Inline FOREIGN KEY inside CREATE TABLE
        const fkMatch = line.match(
          /FOREIGN\s+KEY\s*\(\s*["`]?(\w+)["`]?\s*\)\s*REFERENCES\s+(?:["`]?(\w+)["`]?\.)?["`]?(\w+)["`]?\s*\(\s*["`]?(\w+)["`]?\s*\)/i
        );
        if (fkMatch) {
          (columns as any)._pendingFKs = (columns as any)._pendingFKs || [];
          (columns as any)._pendingFKs.push({
            sourceCol: fkMatch[1],
            targetTable: fkMatch[3],
            targetCol: fkMatch[4],
          });
        }
        continue;
      }

      const colMatch = line.match(
        /^["`]?(\w+)["`]?\s+([a-zA-Z0-9_]+)(?:\s*\(([^)]+)\))?/i
      );
      if (!colMatch) continue;

      const colName = colMatch[1];
      let colType = colMatch[2].toLowerCase();
      const lengthStr = colMatch[3];

      const col: Column = {
        id: uuidv4(),
        name: colName,
        type: colType,
        length: lengthStr ? parseInt(lengthStr.split(',')[0]) || null : null,
        isPrimaryKey: /PRIMARY\s+KEY/i.test(line),
        isForeignKey: /REFERENCES/i.test(line),
        isUnique: /UNIQUE/i.test(line),
        isNullable: !/NOT\s+NULL/i.test(line),
        isAutoIncrement:
          /AUTO_INCREMENT|SERIAL|BIGSERIAL|GENERATED\s+.*IDENTITY/i.test(line),
        defaultValue: extractDefault(line),
      };

      if (colType === 'serial' || colType === 'bigserial') {
        col.isAutoIncrement = true;
        col.isPrimaryKey = true;
        col.type = colType === 'serial' ? 'integer' : 'bigint';
      }

      // Capture inline REFERENCES on the column itself
      const inlineRef = line.match(
        /REFERENCES\s+(?:["`]?(\w+)["`]?\.)?["`]?(\w+)["`]?\s*\(\s*["`]?(\w+)["`]?\s*\)/i
      );
      if (inlineRef) {
        col.isForeignKey = true;
        (col as any)._ref = {
          targetTable: inlineRef[2],
          targetCol: inlineRef[3],
        };
      }

      columns.push(col);
    }

    // Apply pending PKs
    const pendingPKs = (columns as any)._pendingPKs as string[] | undefined;
    if (pendingPKs) {
      for (const pkName of pendingPKs) {
        const c = columns.find((col) => col.name === pkName);
        if (c) {
          c.isPrimaryKey = true;
          c.isNullable = false;
        }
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

    tables.push(table);
    tableMap.set(tableName.toLowerCase(), table);
    tableMap.set(`${schema}.${tableName}`.toLowerCase(), table);
  }

  // ========== 2. Explicit REFERENCES (from columns and ALTER TABLE) ==========
  function addRelationship(
    sourceTable: Table,
    sourceCol: Column,
    targetTableName: string,
    targetColName: string
  ) {
    const targetTable =
      tableMap.get(targetTableName.toLowerCase()) ||
      tableMap.get(`public.${targetTableName.toLowerCase()}`);

    if (!targetTable) {
      warnings.push({ message: `Tabela referenciada não encontrada: ${targetTableName}` });
      return;
    }

    const targetCol =
      targetTable.columns.find((c) => c.name.toLowerCase() === targetColName.toLowerCase()) ||
      targetTable.columns.find((c) => c.isPrimaryKey);

    if (!targetCol) {
      warnings.push({
        message: `Coluna referenciada não encontrada: ${targetTableName}.${targetColName}`,
      });
      return;
    }

    // Avoid duplicates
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

  // From inline _ref stored on columns
  for (const table of tables) {
    for (const col of table.columns) {
      const ref = (col as any)._ref;
      if (ref) {
        addRelationship(table, col, ref.targetTable, ref.targetCol);
      }
    }
  }

  // From pending FKs stored on columns array
  for (const table of tables) {
    const pendingFKs = (table.columns as any)._pendingFKs as
      | { sourceCol: string; targetTable: string; targetCol: string }[]
      | undefined;
    if (pendingFKs) {
      for (const fk of pendingFKs) {
        const sourceCol = table.columns.find((c) => c.name === fk.sourceCol);
        if (sourceCol) {
          addRelationship(table, sourceCol, fk.targetTable, fk.targetCol);
        }
      }
    }
  }

  // ALTER TABLE ... ADD FOREIGN KEY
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
      const sourceCol = sourceTable.columns.find((c) => c.name === sourceColName);
      if (sourceCol) {
        addRelationship(sourceTable, sourceCol, targetTableName, targetColName);
      }
    }
  }

  // ========== 3. Infer from column names ending with _id (very important for real schemas) ==========
  // Examples: usuario_id → usuarios, produto_id → produtos, vendedor_id → vendedores
  for (const table of tables) {
    for (const col of table.columns) {
      if (col.isPrimaryKey) continue;
      if (col.isForeignKey) continue; // already handled

      const colName = col.name.toLowerCase();
      if (!colName.endsWith('_id') && !colName.endsWith('id')) continue;

      // Try to find the referenced table
      let candidateName = colName.replace(/_id$/, '').replace(/id$/, '');
      if (!candidateName) continue;

      // Try plural forms common in Portuguese / English
      const candidates = [
        candidateName,
        candidateName + 's',
        candidateName + 'es',
        candidateName.replace(/ao$/, 'oes'), // cupom → cupons already handled by +s sometimes
        candidateName.replace(/m$/, 'ns'), // item → itens? less common
        candidateName.replace(/l$/, 'is'),
        // common mappings
        candidateName === 'usuario' ? 'usuarios' : '',
        candidateName === 'produto' ? 'produtos' : '',
        candidateName === 'vendedor' ? 'vendedores' : '',
        candidateName === 'pedido' ? 'pedidos' : '',
        candidateName === 'categoria' ? 'categorias' : '',
        candidateName === 'cupom' ? 'cupons' : '',
        candidateName === 'endereco' ? 'enderecos_usuario' : '',
      ].filter(Boolean);

      let targetTable: Table | undefined;
      for (const cand of candidates) {
        targetTable = tableMap.get(cand.toLowerCase());
        if (targetTable) break;
      }

      // Also try exact match of the base name against any table
      if (!targetTable) {
        for (const [name, t] of tableMap) {
          if (name === candidateName || name.startsWith(candidateName) || candidateName.startsWith(name.replace(/s$/, ''))) {
            // Prefer exact or close match
            if (name === candidateName || name === candidateName + 's') {
              targetTable = t;
              break;
            }
          }
        }
      }

      if (targetTable && targetTable.id !== table.id) {
        const targetCol =
          targetTable.columns.find((c) => c.isPrimaryKey) ||
          targetTable.columns.find((c) => c.name.toLowerCase() === 'id');

        if (targetCol) {
          addRelationship(table, col, targetTable.name, targetCol.name);
        }
      }
    }
  }

  if (tables.length === 0) {
    warnings.push({
      message:
        'Nenhuma tabela encontrada. Na próxima etapa usaremos um parser AST completo.',
    });
  }

  if (relationships.length === 0 && tables.length > 1) {
    warnings.push({
      message:
        'Nenhum relacionamento detectado automaticamente. Verifique se o SQL contém FOREIGN KEY ou REFERENCES.',
    });
  }

  return {
    tables,
    relationships,
    warnings,
    dialect,
  };
}

function extractDefault(line: string): string | null {
  const m = line.match(/DEFAULT\s+((?:'[^']*')|(?:"[^"]*")|(?:\w+)|(?:\([^)]+\)))/i);
  return m ? m[1] : null;
}
