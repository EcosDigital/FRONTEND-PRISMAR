import React, { useState } from "react";
import { Search, Plus, X } from "lucide-react";
import type { Agente } from "../types";

interface Props {
  agentes: Agente[];
  selectedId: number | null;
  loading: boolean;
  onSelect: (id: number) => void;
  onNuevo: () => void;
}

const AgentesSidebar: React.FC<Props> = ({ agentes, selectedId, loading, onSelect, onNuevo }) => {
  const [buscando, setBuscando] = useState(false);
  const [filtro, setFiltro] = useState("");

  const visibles = agentes.filter((a) =>
    a.nombre.toLowerCase().includes(filtro.trim().toLowerCase())
  );

  const cerrarBusqueda = () => {
    setBuscando(false);
    setFiltro("");
  };

  return (
    <aside className="w-72 shrink-0 flex flex-col bg-slate-200 dark:bg-gray-800/60 border-r border-slate-300 dark:border-gray-700">
      {/* Acciones */}
      <div className="flex items-center justify-end gap-2 p-3 border-b border-slate-300 dark:border-gray-700">
        {!buscando && (
          <span className="mr-auto pl-2 text-sm font-semibold text-gray-900 dark:text-gray-100">
            Agentes <span className="text-gray-400 font-normal">· {agentes.length}</span>
          </span>
        )}
        {buscando ? (
          <div className="flex flex-1 items-center gap-2 rounded-full bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 px-3 py-1.5">
            <Search className="w-4 h-4 text-gray-400" />
            <input
              autoFocus
              value={filtro}
              onChange={(e) => setFiltro(e.target.value)}
              placeholder="Buscar agente"
              className="flex-1 bg-transparent text-sm outline-none text-gray-800 dark:text-gray-100"
            />
            <button onClick={cerrarBusqueda} className="text-gray-400 hover:text-gray-600">
              <X className="w-4 h-4" />
            </button>
          </div>
        ) : (
          <button
            onClick={() => setBuscando(true)}
            title="Buscar"
            className="w-9 h-9 flex items-center justify-center rounded-full bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800"
          >
            <Search className="w-4 h-4" />
          </button>
        )}

        <button
          onClick={onNuevo}
          title="Nuevo agente"
          className="w-9 h-9 flex items-center justify-center rounded-full bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800"
        >
          <Plus className="w-4 h-4" />
        </button>
      </div>

      {/* Lista */}
      <div className="flex-1 overflow-y-auto px-2 py-3 space-y-1">
        {loading && <p className="px-3 py-2 text-sm text-gray-400">Cargando...</p>}

        {!loading && visibles.length === 0 && (
          <p className="px-3 py-2 text-sm text-gray-400">
            {agentes.length === 0 ? "Aún no tienes agentes. Crea uno con el +" : "Sin resultados"}
          </p>
        )}

        {visibles.map((a) => (
          <button
            key={a.id}
            onClick={() => onSelect(a.id)}
            className={`w-full flex items-center gap-3 rounded-xl px-3 py-2.5 text-left transition-colors ${
              a.id === selectedId
                ? "bg-white shadow-sm ring-2 ring-indigo-400 dark:bg-gray-700 dark:ring-0"
                : "hover:bg-white/70 dark:hover:bg-gray-700/50"
            }`}
          >
            <span className="relative w-10 h-10 shrink-0 flex items-center justify-center rounded-full bg-gradient-to-br from-indigo-500 to-violet-500 text-white font-semibold">
              {a.nombre.charAt(0).toUpperCase()}
              {a.is_active && (
                <span className="absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full bg-green-500 ring-2 ring-white dark:ring-gray-800" />
              )}
            </span>
            <span className="min-w-0">
              <span className="block text-sm font-semibold text-gray-900 dark:text-gray-100 truncate">
                {a.nombre}
              </span>
              <span className="block text-xs text-gray-500 dark:text-gray-400 truncate">
                {a.modulo ? `Encargado de ${a.modulo}` : a.instrucciones}
              </span>
            </span>
          </button>
        ))}
      </div>
    </aside>
  );
};

export default AgentesSidebar;
