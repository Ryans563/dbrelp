import { useState } from 'react';
import TopBar from './components/layout/TopBar';
import Sidebar from './components/layout/Sidebar';
import DiagramCanvas from './components/canvas/DiagramCanvas';
import ImportSQLModal from './components/ui/ImportSQLModal';
import { useProjectStore } from './store/useProjectStore';

export default function App() {
  const [importOpen, setImportOpen] = useState(false);
  const createProject = useProjectStore((s) => s.createProject);
  const project = useProjectStore((s) => s.project);

  const handleNewProject = () => {
    const name = prompt('Nome do projeto:', 'Novo Projeto');
    if (name) {
      createProject(name, 'postgresql');
    }
  };

  const handleExport = () => {
    alert('Exportação SQL completa será implementada na Etapa 4.\nPor enquanto use o modelo visual.');
  };

  return (
    <div className="h-screen w-screen flex flex-col bg-zinc-950 text-zinc-100 overflow-hidden">
      <TopBar
        onImportClick={() => setImportOpen(true)}
        onExportClick={handleExport}
        onNewProject={handleNewProject}
      />

      <div className="flex flex-1 overflow-hidden">
        <Sidebar />
        <DiagramCanvas />
      </div>

      <ImportSQLModal open={importOpen} onClose={() => setImportOpen(false)} />

      {!project && (
        <div className="absolute inset-0 top-12 flex items-center justify-center bg-zinc-950/80 z-10 pointer-events-none">
          <div className="text-center pointer-events-auto">
            <h1 className="text-2xl font-semibold text-zinc-200 mb-2">DB Architect</h1>
            <p className="text-zinc-500 mb-6 max-w-md">
              Modelador visual de bancos de dados relacionais.<br />
              Importe SQL do Supabase, PostgreSQL, MySQL ou MariaDB.
            </p>
            <div className="flex gap-3 justify-center">
              <button
                onClick={handleNewProject}
                className="px-5 py-2.5 bg-blue-600 hover:bg-blue-500 text-white rounded-lg text-sm font-medium"
              >
                Criar novo projeto
              </button>
              <button
                onClick={() => setImportOpen(true)}
                className="px-5 py-2.5 bg-zinc-800 hover:bg-zinc-700 text-zinc-200 rounded-lg text-sm font-medium border border-zinc-700"
              >
                Importar SQL
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
