import { useState } from 'react';
import { Search, Plus, Table2, ChevronRight, ChevronDown } from 'lucide-react';
import { useProjectStore } from '../../store/useProjectStore';

export default function Sidebar() {
  const project = useProjectStore((s) => s.project);
  const selectedTableId = useProjectStore((s) => s.selectedTableId);
  const setSelectedTable = useProjectStore((s) => s.setSelectedTable);
  const addTable = useProjectStore((s) => s.addTable);
  const [search, setSearch] = useState('');
  const [schemasOpen, setSchemasOpen] = useState(true);

  if (!project) {
    return (
      <aside className="w-64 bg-zinc-900 border-r border-zinc-700 flex flex-col shrink-0">
        <div className="p-4 text-zinc-500 text-sm">Nenhum projeto</div>
      </aside>
    );
  }

  const filteredTables = project.tables.filter((t) =>
    t.name.toLowerCase().includes(search.toLowerCase())
  );

  // Group by schema
  const schemas = Array.from(
    new Set(filteredTables.map((t) => t.schema || 'public'))
  ).sort();

  return (
    <aside className="w-64 bg-zinc-900 border-r border-zinc-700 flex flex-col shrink-0">
      {/* Search */}
      <div className="p-3 border-b border-zinc-800">
        <div className="relative">
          <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-zinc-500" />
          <input
            type="text"
            placeholder="Buscar tabelas..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full bg-zinc-800 border border-zinc-700 rounded-md pl-8 pr-3 py-1.5 text-sm text-zinc-200 placeholder-zinc-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
          />
        </div>
      </div>

      {/* Actions */}
      <div className="p-2 border-b border-zinc-800">
        <button
          onClick={() => addTable()}
          className="w-full flex items-center gap-2 px-3 py-1.5 rounded-md text-sm text-zinc-300 hover:bg-zinc-800 hover:text-white transition-colors"
        >
          <Plus className="w-4 h-4" />
          Nova tabela
        </button>
      </div>

      {/* Tables list */}
      <div className="flex-1 overflow-y-auto p-2">
        <button
          onClick={() => setSchemasOpen(!schemasOpen)}
          className="flex items-center gap-1 w-full px-2 py-1 text-xs font-medium text-zinc-500 uppercase tracking-wider hover:text-zinc-300"
        >
          {schemasOpen ? (
            <ChevronDown className="w-3.5 h-3.5" />
          ) : (
            <ChevronRight className="w-3.5 h-3.5" />
          )}
          Tabelas ({filteredTables.length})
        </button>

        {schemasOpen &&
          schemas.map((schema) => (
            <div key={schema} className="mt-1">
              {schemas.length > 1 && (
                <div className="px-2 py-0.5 text-[10px] text-zinc-600 font-medium">
                  {schema}
                </div>
              )}
              {filteredTables
                .filter((t) => (t.schema || 'public') === schema)
                .map((table) => (
                  <button
                    key={table.id}
                    onClick={() => setSelectedTable(table.id)}
                    className={`w-full flex items-center gap-2 px-2 py-1.5 rounded-md text-sm transition-colors ${
                      selectedTableId === table.id
                        ? 'bg-blue-600/20 text-blue-300'
                        : 'text-zinc-300 hover:bg-zinc-800'
                    }`}
                  >
                    <div
                      className="w-2.5 h-2.5 rounded-sm shrink-0"
                      style={{ backgroundColor: table.color || '#3b82f6' }}
                    />
                    <Table2 className="w-3.5 h-3.5 shrink-0 opacity-60" />
                    <span className="truncate">{table.name}</span>
                    <span className="ml-auto text-[10px] text-zinc-600">
                      {table.columns.length}
                    </span>
                  </button>
                ))}
            </div>
          ))}
      </div>
    </aside>
  );
}
