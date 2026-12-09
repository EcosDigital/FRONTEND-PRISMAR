import React, { useState } from "react";
import { QueueListIcon, FilmIcon, Cog6ToothIcon } from "@heroicons/react/24/outline";
import PlaylistsTab from "./tabs/PlaylistsTab";
import PublicidadTab from "./tabs/PublicidadTab";
import AjustesTab from "./tabs/AjustesTab";

type TabKey = "playlists" | "publicidad" | "ajustes";

const TABS: { key: TabKey; label: string; icon: React.ElementType }[] = [
  { key: "playlists", label: "Playlists", icon: QueueListIcon },
  { key: "publicidad", label: "Publicidad", icon: FilmIcon },
  { key: "ajustes", label: "Ajustes", icon: Cog6ToothIcon },
];

const EspacioComercialPage: React.FC = () => {
  const [tab, setTab] = useState<TabKey>("playlists");

  return (
    <div className="p-4 sm:p-6 max-w-5xl mx-auto">
      <div className="mb-6">
        <h1 className="text-xl font-semibold text-gray-900 dark:text-gray-100">
          Espacio Comercial
        </h1>
        <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
          Pantalla de videos musicales con publicidad intercalada, para el TV o monitor de tu negocio.
        </p>
      </div>

      <div className="flex gap-1 border-b border-gray-200 dark:border-gray-700 mb-5">
        {TABS.map(({ key, label, icon: Icon }) => (
          <button
            key={key}
            onClick={() => setTab(key)}
            className={`flex items-center gap-1.5 px-4 py-2.5 text-sm font-medium border-b-2 transition-colors ${
              tab === key
                ? "border-brand-blue text-brand-blue"
                : "border-transparent text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200"
            }`}
          >
            <Icon className="w-4 h-4" />
            {label}
          </button>
        ))}
      </div>

      {tab === "playlists" && <PlaylistsTab />}
      {tab === "publicidad" && <PublicidadTab />}
      {tab === "ajustes" && <AjustesTab />}
    </div>
  );
};

export default EspacioComercialPage;
