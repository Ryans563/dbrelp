import { memo } from 'react';
import { Handle, Position, type NodeProps, type Node } from '@xyflow/react';
import { Key, Link2, Hash } from 'lucide-react';
import type { Table, Column } from '../../types';
import { useProjectStore } from '../../store/useProjectStore';

export type TableNodeData = {
  table: Table;
};

export type TableNodeType = Node<TableNodeData, 'table'>;

function ColumnRow({ column, tableId }: { column: Column; tableId: string }) {
  const setSelectedColumn = useProjectStore((s) => s.setSelectedColumn);
  const selectedColumnId = useProjectStore((s) => s.selectedColumnId);

  const isSelected = selectedColumnId === column.id;

  return (
    <div
      className={`flex items-center gap-1.5 px-2 py-1 text-xs border-b border-zinc-700/50 last:border-0 cursor-pointer hover:bg-zinc-700/40 transition-colors ${
        isSelected ? 'bg-blue-600/30' : ''
      }`}
      onClick={(e) => {
        e.stopPropagation();
        setSelectedColumn(column.id);
      }}
    >
      {/* Handles for connections */}
      <Handle
        type="target"
        position={Position.Left}
        id={`${tableId}-${column.id}-target`}
        className="!w-2 !h-2 !bg-zinc-400 !border-zinc-600 -left-1"
        style={{ top: '50%' }}
      />
      <Handle
        type="source"
        position={Position.Right}
        id={`${tableId}-${column.id}-source`}
        className="!w-2 !h-2 !bg-zinc-400 !border-zinc-600 -right-1"
        style={{ top: '50%' }}
      />

      <div className="flex items-center gap-1 min-w-0 flex-1">
        {column.isPrimaryKey && <Key className="w-3 h-3 text-amber-400 shrink-0" />}
        {column.isForeignKey && !column.isPrimaryKey && (
          <Link2 className="w-3 h-3 text-blue-400 shrink-0" />
        )}
        {column.isUnique && !column.isPrimaryKey && (
          <Hash className="w-3 h-3 text-emerald-400 shrink-0" />
        )}
        <span
          className={`truncate font-medium ${
            column.isPrimaryKey ? 'text-amber-200' : 'text-zinc-200'
          }`}
        >
          {column.name}
        </span>
      </div>

      <span className="text-zinc-500 shrink-0 font-mono text-[10px]">
        {column.type}
        {column.length ? `(${column.length})` : ''}
      </span>

      {!column.isNullable && (
        <span className="text-red-400/80 text-[9px] font-bold shrink-0">NN</span>
      )}
    </div>
  );
}

function TableNodeComponent({ data, selected }: NodeProps<TableNodeType>) {
  const { table } = data;
  const setSelectedTable = useProjectStore((s) => s.setSelectedTable);
  const selectedTableId = useProjectStore((s) => s.selectedTableId);

  const isSelected = selected || selectedTableId === table.id;

  return (
    <div
      className={`min-w-[220px] max-w-[280px] rounded-lg border shadow-xl overflow-hidden transition-all ${
        isSelected
          ? 'border-blue-500 ring-2 ring-blue-500/40'
          : 'border-zinc-600 hover:border-zinc-500'
      }`}
      style={{ backgroundColor: '#1e1e24' }}
      onClick={() => setSelectedTable(table.id)}
    >
      {/* Header */}
      <div
        className="px-3 py-2 flex items-center justify-between gap-2"
        style={{ backgroundColor: table.color || '#3b82f6' }}
      >
        <div className="min-w-0">
          {table.schema && table.schema !== 'public' && (
            <div className="text-[10px] text-white/70 font-medium truncate">
              {table.schema}
            </div>
          )}
          <div className="font-semibold text-white text-sm truncate">{table.name}</div>
        </div>
        <div className="text-[10px] text-white/80 bg-black/20 px-1.5 py-0.5 rounded">
          {table.columns.length}
        </div>
      </div>

      {/* Columns */}
      <div className="max-h-[320px] overflow-y-auto">
        {table.columns.map((col) => (
          <ColumnRow key={col.id} column={col} tableId={table.id} />
        ))}
      </div>
    </div>
  );
}

export default memo(TableNodeComponent);
