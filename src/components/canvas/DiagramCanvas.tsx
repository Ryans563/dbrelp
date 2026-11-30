import { useCallback, useMemo } from 'react';
import {
  ReactFlow,
  Background,
  Controls,
  MiniMap,
  BackgroundVariant,
  useNodesState,
  useEdgesState,
  addEdge,
  type Connection,
  type Node,
  type Edge,
  type OnNodesChange,
  applyNodeChanges,
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';

import TableNode, { type TableNodeType } from './TableNode';
import { useProjectStore } from '../../store/useProjectStore';
import type { Relationship } from '../../types';

const nodeTypes = {
  table: TableNode,
};

function relationshipToEdge(rel: Relationship): Edge {
  return {
    id: rel.id,
    source: rel.sourceTableId,
    target: rel.targetTableId,
    sourceHandle: `${rel.sourceTableId}-${rel.sourceColumnId}-source`,
    targetHandle: `${rel.targetTableId}-${rel.targetColumnId}-target`,
    type: 'smoothstep',
    animated: false,
    style: { stroke: '#64748b', strokeWidth: 1.5 },
    label: rel.cardinality,
    labelStyle: { fill: '#94a3b8', fontSize: 10 },
    labelBgStyle: { fill: '#1e1e24', fillOpacity: 0.8 },
  };
}

export default function DiagramCanvas() {
  const project = useProjectStore((s) => s.project);
  const setTablePosition = useProjectStore((s) => s.setTablePosition);
  const addRelationship = useProjectStore((s) => s.addRelationship);
  const setSelectedTable = useProjectStore((s) => s.setSelectedTable);

  const initialNodes: TableNodeType[] = useMemo(() => {
    if (!project) return [];
    return project.tables.map((table) => ({
      id: table.id,
      type: 'table',
      position: table.position,
      data: { table },
      dragHandle: undefined,
    }));
  }, [project?.tables]);

  const initialEdges: Edge[] = useMemo(() => {
    if (!project) return [];
    return project.relationships.map(relationshipToEdge);
  }, [project?.relationships]);

  const [nodes, setNodes, onNodesChange] = useNodesState(initialNodes);
  const [edges, setEdges, onEdgesChange] = useEdgesState(initialEdges);

  // Sync nodes when project tables change
  useMemo(() => {
    setNodes(initialNodes);
  }, [initialNodes, setNodes]);

  useMemo(() => {
    setEdges(initialEdges);
  }, [initialEdges, setEdges]);

  const handleNodesChange: OnNodesChange = useCallback(
    (changes) => {
      onNodesChange(changes);

      // Persist position changes
      changes.forEach((change) => {
        if (change.type === 'position' && change.position && change.id) {
          setTablePosition(change.id, change.position);
        }
      });
    },
    [onNodesChange, setTablePosition]
  );

  const onConnect = useCallback(
    (connection: Connection) => {
      if (!connection.source || !connection.target || !connection.sourceHandle || !connection.targetHandle) {
        return;
      }

      // Extract column ids from handles: `${tableId}-${columnId}-source`
      const sourceParts = connection.sourceHandle.split('-');
      const targetParts = connection.targetHandle.split('-');

      // handles are like: tableId-columnId-source
      // We need a more robust way, but for now:
      const sourceColId = sourceParts.slice(1, -1).join('-');
      const targetColId = targetParts.slice(1, -1).join('-');

      addRelationship({
        sourceTableId: connection.source,
        sourceColumnId: sourceColId,
        targetTableId: connection.target,
        targetColumnId: targetColId,
        cardinality: '1:N',
      });

      setEdges((eds) => addEdge({ ...connection, type: 'smoothstep' }, eds));
    },
    [addRelationship, setEdges]
  );

  const onNodeClick = useCallback(
    (_: React.MouseEvent, node: Node) => {
      setSelectedTable(node.id);
    },
    [setSelectedTable]
  );

  const onPaneClick = useCallback(() => {
    setSelectedTable(null);
  }, [setSelectedTable]);

  if (!project) {
    return (
      <div className="flex-1 flex items-center justify-center bg-zinc-900 text-zinc-500">
        <div className="text-center">
          <p className="text-lg mb-2">Nenhum projeto aberto</p>
          <p className="text-sm">Crie um novo projeto ou importe um SQL</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 h-full">
      <ReactFlow
        nodes={nodes}
        edges={edges}
        onNodesChange={handleNodesChange}
        onEdgesChange={onEdgesChange}
        onConnect={onConnect}
        onNodeClick={onNodeClick}
        onPaneClick={onPaneClick}
        nodeTypes={nodeTypes}
        fitView
        fitViewOptions={{ padding: 0.2 }}
        minZoom={0.1}
        maxZoom={2}
        defaultEdgeOptions={{
          type: 'smoothstep',
        }}
        proOptions={{ hideAttribution: true }}
      >
        <Background
          variant={BackgroundVariant.Dots}
          gap={20}
          size={1}
          color="#3f3f46"
          style={{ backgroundColor: '#18181b' }}
        />
        <Controls
          className="!bg-zinc-800 !border-zinc-700 !shadow-lg [&>button]:!bg-zinc-800 [&>button]:!border-zinc-700 [&>button]:!text-zinc-300 [&>button:hover]:!bg-zinc-700"
        />
        <MiniMap
          nodeColor={(node) => {
            const t = (node.data as any)?.table;
            return t?.color || '#3b82f6';
          }}
          maskColor="rgba(0,0,0,0.6)"
          className="!bg-zinc-900 !border-zinc-700"
        />
      </ReactFlow>
    </div>
  );
}
