import {
  Database,
  FilePlus,
  Upload,
  Download,
  Save,
  Settings,
  FileCode,
} from 'lucide-react';
import { useProjectStore } from '../../store/useProjectStore';

interface TopBarProps {
  onImportClick: () => void;
  onExportClick: () => void;
  onNewProject: () => void;
}

export default function TopBar({ onImportClick, onExportClick, onNewProject }: TopBarProps) {
  const project = useProjectStore((s) => s.project);

  return (
    <header className="h-12 bg-zinc-900 border-b border-zinc-700 flex items-center px-4 gap-3 shrink-0">
      {/* Logo */}
      <div className="flex items-center gap-2 mr-4">
        <div className="w-8 h-8 rounded-lg bg-blue-600 flex items-center justify-center">
          <Database className="w-5 h-5 text-white" />
        </div>
        <span className="font-semibold text-zinc-100 tracking-tight">DB Architect</span>
      </div>

      <div className="h-6 w-px bg-zinc-700" />

      {/* Actions */}
      <button
        onClick={onNewProject}
        className="flex items-center gap-1.5 px-3 py-1.5 rounded-md text-sm text-zinc-300 hover:bg-zinc-800 hover:text-white transition-colors"
        title="Novo projeto"
      >
        <FilePlus className="w-4 h-4" />
        <span className="hidden sm:inline">Novo</span>
      </button>

      <button
        onClick={onImportClick}
        className="flex items-center gap-1.5 px-3 py-1.5 rounded-md text-sm text-zinc-300 hover:bg-zinc-800 hover:text-white transition-colors"
        title="Importar SQL"
      >
        <Upload className="w-4 h-4" />
        <span className="hidden sm:inline">Importar SQL</span>
      </button>

      <button
        onClick={onExportClick}
        disabled={!project}
        className="flex items-center gap-1.5 px-3 py-1.5 rounded-md text-sm text-zinc-300 hover:bg-zinc-800 hover:text-white transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
        title="Exportar SQL"
      >
        <FileCode className="w-4 h-4" />
        <span className="hidden sm:inline">Exportar SQL</span>
      </button>

      <button
        disabled={!project}
        className="flex items-center gap-1.5 px-3 py-1.5 rounded-md text-sm text-zinc-300 hover:bg-zinc-800 hover:text-white transition-colors disabled:opacity-40"
        title="Salvar projeto"
      >
        <Save className="w-4 h-4" />
        <span className="hidden sm:inline">Salvar</span>
      </button>

      <div className="flex-1" />

      {/* Project name */}
      {project && (
        <div className="text-sm text-zinc-400 truncate max-w-[200px]">
          {project.name}
          <span className="ml-2 text-xs text-zinc-600 uppercase">{project.dialect}</span>
        </div>
      )}

      <button className="p-2 rounded-md text-zinc-400 hover:bg-zinc-800 hover:text-white">
        <Settings className="w-4 h-4" />
      </button>
    </header>
  );
}
