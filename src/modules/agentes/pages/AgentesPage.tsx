import React, { useEffect, useState } from "react";
import AgentesSidebar from "../components/AgentesSidebar";
import ChatPanel from "../components/ChatPanel";
import AgenteFormModal from "../components/AgenteFormModal";
import { ListAgentesApi } from "../api";
import type { Agente } from "../types";

const AgentesPage: React.FC = () => {
  const [agentes, setAgentes] = useState<Agente[]>([]);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);

  // null = cerrado · "nuevo" = crear · Agente = editar
  const [form, setForm] = useState<Agente | "nuevo" | null>(null);

  const cargarAgentes = async () => {
    try {
      const data = await ListAgentesApi();
      setAgentes(data);
      setSelectedId((prev) => prev ?? data[0]?.id ?? null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    cargarAgentes();
  }, []);

  const seleccionado = agentes.find((a) => a.id === selectedId) ?? null;

  return (
    <div className="-m-4 sm:-m-6 lg:-m-8 flex h-[calc(100vh-8rem)] overflow-hidden rounded-xl border border-slate-300 shadow-md dark:border-gray-700">
      <AgentesSidebar
        agentes={agentes}
        selectedId={selectedId}
        loading={loading}
        onSelect={setSelectedId}
        onNuevo={() => setForm("nuevo")}
      />

      <ChatPanel agente={seleccionado} onConfigurar={() => seleccionado && setForm(seleccionado)} />

      {form && (
        <AgenteFormModal
          agente={form === "nuevo" ? null : form}
          onClose={() => setForm(null)}
          onSaved={async () => {
            setForm(null);
            await cargarAgentes();
          }}
        />
      )}
    </div>
  );
};

export default AgentesPage;
