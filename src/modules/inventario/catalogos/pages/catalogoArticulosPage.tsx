import { useEffect, useState, useCallback } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import {
  PlusIcon,
  TrashIcon,
  MagnifyingGlassIcon,
  CheckCircleIcon,
  ExclamationCircleIcon,
  XMarkIcon,
  ArrowLeftIcon,
} from "@heroicons/react/24/outline";
import { CheckCircleIcon as CheckCircleSolid } from "@heroicons/react/24/solid";

import Toast, { useToast } from "../../../../shared/components/common/toast.tsx";
import Card from "../../../../shared/components/ui/Card.tsx";
import PageHeader from "../../../../shared/components/common/pageHeader.tsx";
import DataTable from "../../../../shared/components/common/dataTable.tsx";
import { searchArticulosApi } from "../../search/search.api.ts";
import {
  CatalogoArticulosRecentsApi,
  DeleteCatalogoArticuloApi,
  GetCatalogoByIDApi,
  RegisterCatalogoArticuloApi,
} from "../api.ts";
import { CatalogoArticuloResponse, CatalogoResponseFull } from "../type.ts";

// Línea pendiente de guardar (todavía no existe en el backend)
interface LineaPendiente {
  id_articulo: number;
  codigo: string;
  nombre: string;
  imagen_url: string;
  precio_publico: number;
  aplica_domicilio: boolean;
}

const inputCls = [
  "w-full h-9 px-3 text-sm rounded-lg transition-colors",
  "border border-gray-300 dark:border-gray-700",
  "bg-gray-50 dark:bg-gray-800",
  "text-gray-800 dark:text-gray-200",
  "placeholder-gray-400 dark:placeholder-gray-600",
  "focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400",
].join(" ");

const labelCls = "text-xs font-medium text-gray-600 dark:text-gray-400";

const formatCOP = (v: number) =>
  new Intl.NumberFormat("es-CO", {
    style: "currency",
    currency: "COP",
    minimumFractionDigits: 0,
  }).format(v);

const CatalogoArticulosPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const idCatalogo = parseInt(id || "0");
  const navigate = useNavigate();
  const { toast, showToast, hideToast } = useToast();

  const [catalogo, setCatalogo] = useState<CatalogoResponseFull | null>(null);
  const [publicados, setPublicados] = useState<CatalogoArticuloResponse[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  // ── Búsqueda de artículos ──────────────────────────────────────
  const [termino, setTermino] = useState("");
  const [resultados, setResultados] = useState<any[]>([]);
  const [buscando, setBuscando] = useState(false);
  const [hasBuscado, setHasBuscado] = useState(false);

  // ── Artículo seleccionado, pendiente de precio/domicilio ───────
  const [seleccionado, setSeleccionado] = useState<any | null>(null);
  const [precioPublico, setPrecioPublico] = useState<number | "">("");
  const [aplicaDomicilio, setAplicaDomicilio] = useState(false);
  const [errorLinea, setErrorLinea] = useState("");

  // ── Líneas pendientes de guardar ───────────────────────────────
  const [pendientes, setPendientes] = useState<LineaPendiente[]>([]);
  const [guardando, setGuardando] = useState(false);

  const fetchDatos = useCallback(async () => {
    try {
      setIsLoading(true);
      const [cat, res] = await Promise.all([
        GetCatalogoByIDApi(idCatalogo),
        CatalogoArticulosRecentsApi(idCatalogo),
      ]);
      setCatalogo(cat);
      setPublicados(res.data);
    } catch {
      showToast("error", "Error", "No se pudo cargar el catálogo");
    } finally {
      setIsLoading(false);
    }
  }, [idCatalogo]);

  useEffect(() => {
    fetchDatos();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [idCatalogo]);

  // ── Buscar artículos ────────────────────────────────────────────
  const handleBuscar = async () => {
    const term = termino.trim();
    if (term.length < 2) return;
    setBuscando(true);
    setResultados([]);
    setHasBuscado(false);
    try {
      const res = await searchArticulosApi(term);
      setResultados(Array.isArray(res.data) ? res.data : []);
      setHasBuscado(true);
    } catch (error: any) {
      console.error("Error buscando artículos:", error);
      setResultados([]);
      setHasBuscado(true);
      const errorMsg =
        error.response?.data?.error ||
        `No se pudo buscar (HTTP ${error.response?.status || "?"})`;
      showToast("error", "Error al buscar", errorMsg);
    } finally {
      setBuscando(false);
    }
  };

  const yaAgregado = (idArticulo: number) =>
    publicados.some((p) => p.id_articulo === idArticulo) ||
    pendientes.some((p) => p.id_articulo === idArticulo);

  const handleSeleccionar = (row: any) => {
    setResultados([]);
    setHasBuscado(false);
    setTermino("");
    setErrorLinea("");

    if (yaAgregado(row.id)) {
      setErrorLinea("Este artículo ya está publicado o en la lista pendiente");
      return;
    }

    setSeleccionado(row);
    setPrecioPublico("");
    setAplicaDomicilio(false);
  };

  const handleLimpiarSeleccion = () => {
    setSeleccionado(null);
    setPrecioPublico("");
    setAplicaDomicilio(false);
    setErrorLinea("");
  };

  const handleAgregarALaLista = () => {
    setErrorLinea("");
    if (!seleccionado) return setErrorLinea("Selecciona un artículo");
    if (precioPublico === "" || Number(precioPublico) < 0)
      return setErrorLinea("Ingresa el precio público");

    setPendientes((prev) => [
      ...prev,
      {
        id_articulo: seleccionado.id,
        codigo: seleccionado.codigo,
        nombre: seleccionado.nombre,
        imagen_url: seleccionado.imagen_url || "",
        precio_publico: Number(precioPublico),
        aplica_domicilio: aplicaDomicilio,
      },
    ]);

    handleLimpiarSeleccion();
  };

  const handleQuitarPendiente = (idArticulo: number) => {
    setPendientes((prev) => prev.filter((p) => p.id_articulo !== idArticulo));
  };

  const handleQuitarPublicado = async (item: CatalogoArticuloResponse) => {
    try {
      await DeleteCatalogoArticuloApi(item.id);
      showToast("success", "Listo", `${item.nombre_articulo} se quitó del catálogo`);
      fetchDatos();
    } catch (error: any) {
      const msg =
        error.response?.data?.error || "No se pudo quitar el artículo";
      showToast("error", "Error", msg);
    }
  };

  // ── Guardar todas las líneas pendientes ─────────────────────────
  const handleGuardar = async () => {
    if (pendientes.length === 0) return;
    setGuardando(true);
    let errores = 0;

    for (const linea of pendientes) {
      try {
        await RegisterCatalogoArticuloApi(idCatalogo, {
          id_articulo: linea.id_articulo,
          precio_publico: linea.precio_publico,
          aplica_domicilio: linea.aplica_domicilio,
        });
      } catch {
        errores++;
      }
    }

    setGuardando(false);

    if (errores === 0) {
      showToast("success", "¡Éxito!", "Artículos publicados exitosamente");
      setPendientes([]);
    } else {
      showToast(
        "error",
        "Algunos artículos fallaron",
        `${pendientes.length - errores} publicados, ${errores} con error`,
      );
    }

    fetchDatos();
  };

  const columnasResultados = [
    { key: "codigo", label: "Código" },
    { key: "nombre", label: "Artículo" },
    { key: "unidad_medida", label: "Unidad" },
    { key: "grupo_articulo", label: "Grupo" },
  ];

  return (
    <>
      <Toast
        isVisible={toast.isVisible}
        type={toast.type}
        title={toast.title}
        message={toast.message}
        onClose={hideToast}
        position="top-right"
        duration={5000}
      />

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="space-y-5"
      >
        <div className="flex items-start justify-between">
          <PageHeader
            title={catalogo ? `Artículos — ${catalogo.nombre}` : "Artículos del catálogo"}
            subtitle={catalogo ? `Sede: ${catalogo.sede} · Código: ${catalogo.codigo}` : ""}
          />
          <button
            onClick={() => navigate("/inventario/search-catalogos")}
            className="flex items-center gap-1.5 h-8 px-3 text-xs font-semibold rounded-lg bg-red-600 hover:bg-red-700 text-white transition-colors shadow-sm flex-shrink-0 mt-1"
          >
            <ArrowLeftIcon className="w-3.5 h-3.5" />
            Volver
          </button>
        </div>

        {/* ── Ya publicados ── */}
        <Card className="overflow-hidden">
          <div className="px-5 py-3 border-b border-gray-200 dark:border-gray-800 bg-gray-50 dark:bg-gray-800/50">
            <p className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider">
              Artículos publicados
              {publicados.length > 0 && (
                <span className="ml-2 px-2 py-0.5 bg-green-100 dark:bg-green-900/40 text-green-600 dark:text-green-400 rounded-full text-xs font-medium">
                  {publicados.length}
                </span>
              )}
            </p>
          </div>
          <DataTable
            columns={[
              {
                key: "imagen_url",
                label: "",
                render: (value: string) =>
                  value ? (
                    <img
                      src={value}
                      alt=""
                      className="w-10 h-10 rounded-lg object-cover border border-gray-200 dark:border-gray-700"
                    />
                  ) : (
                    <div className="w-10 h-10 rounded-lg bg-gray-100 dark:bg-gray-800 border border-gray-200 dark:border-gray-700" />
                  ),
              },
              { key: "codigo_articulo", label: "Código" },
              { key: "nombre_articulo", label: "Artículo" },
              {
                key: "precio_publico",
                label: "Precio público",
                render: (value: number) => (
                  <span className="font-semibold">{formatCOP(value)}</span>
                ),
              },
              {
                key: "aplica_domicilio",
                label: "Domicilio",
                render: (value: boolean) => (
                  <span
                    className={`px-3 py-1 text-xs rounded-full font-medium ${
                      value
                        ? "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300"
                        : "bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-400"
                    }`}
                  >
                    {value ? "Sí" : "No"}
                  </span>
                ),
              },
            ]}
            data={publicados}
            isLoading={isLoading}
            emptyMessage="Aún no hay artículos publicados en este catálogo"
            actions={[
              {
                label: "Quitar",
                icon: TrashIcon,
                variant: "danger",
                onClick: handleQuitarPublicado,
              },
            ]}
          />
        </Card>

        {/* ── Agregar artículo ── */}
        <Card className="p-5 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 shadow-sm">
          <p className="text-xs font-semibold text-gray-400 dark:text-gray-500 uppercase tracking-wider pb-1 border-b border-gray-100 dark:border-gray-800 mb-4">
            Agregar artículo
          </p>

          <div className="space-y-2">
            <label className={labelCls}>Artículo *</label>

            <AnimatePresence>
              {seleccionado && (
                <motion.div
                  initial={{ opacity: 0, y: -4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  className="flex items-center justify-between gap-3 px-4 py-3 rounded-lg bg-blue-50 dark:bg-blue-950/30 border-2 border-blue-200 dark:border-blue-800"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="flex-shrink-0 w-8 h-8 rounded-full bg-blue-100 dark:bg-blue-900/50 flex items-center justify-center">
                      <CheckCircleSolid className="w-5 h-5 text-blue-600 dark:text-blue-400" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-blue-700 dark:text-blue-300 uppercase tracking-wide leading-none mb-0.5">
                        Artículo seleccionado
                      </p>
                      <p className="text-sm font-bold text-blue-900 dark:text-blue-100 truncate">
                        {seleccionado.nombre}
                      </p>
                      <span className="text-xs text-blue-600 dark:text-blue-400 font-medium font-mono">
                        {seleccionado.codigo}
                      </span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={handleLimpiarSeleccion}
                    className="flex-shrink-0 p-1.5 rounded-md text-blue-500 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors"
                  >
                    <XMarkIcon className="w-4 h-4" />
                  </button>
                </motion.div>
              )}
            </AnimatePresence>

            {!seleccionado && (
              <div className="flex gap-2">
                <input
                  type="text"
                  value={termino}
                  onChange={(e) => setTermino(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      handleBuscar();
                    }
                  }}
                  placeholder="Nombre o código del artículo..."
                  className={inputCls}
                />
                <button
                  type="button"
                  onClick={handleBuscar}
                  disabled={buscando || termino.trim().length < 2}
                  className={[
                    "flex-shrink-0 flex items-center gap-2 px-4 h-9 rounded-lg text-sm font-semibold transition-all duration-200",
                    buscando || termino.trim().length < 2
                      ? "bg-gray-100 dark:bg-gray-800 text-gray-400 dark:text-gray-600 cursor-not-allowed border-2 border-gray-200 dark:border-gray-700"
                      : "bg-blue-600 hover:bg-blue-700 text-white border-2 border-transparent shadow-sm",
                  ].join(" ")}
                >
                  {buscando ? (
                    <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  ) : (
                    <MagnifyingGlassIcon className="w-4 h-4" />
                  )}
                  <span className="hidden sm:inline">
                    {buscando ? "Buscando..." : "Buscar"}
                  </span>
                </button>
              </div>
            )}

            <AnimatePresence>
              {!seleccionado && hasBuscado && (
                <motion.div
                  initial={{ opacity: 0, y: -6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  className="border-2 border-gray-200 dark:border-gray-700 rounded-lg overflow-hidden"
                >
                  <div className="px-4 py-2.5 bg-gray-50 dark:bg-gray-800/60 border-b border-gray-200 dark:border-gray-700 flex items-center justify-between">
                    <p className="text-xs font-semibold text-gray-600 dark:text-gray-400 uppercase tracking-wide">
                      {buscando
                        ? "Buscando..."
                        : resultados.length === 0
                          ? "Sin resultados"
                          : `${resultados.length} resultado${resultados.length !== 1 ? "s" : ""} encontrado${resultados.length !== 1 ? "s" : ""}`}
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        setResultados([]);
                        setHasBuscado(false);
                      }}
                      className="text-xs text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 transition-colors flex items-center gap-1"
                    >
                      <XMarkIcon className="w-3.5 h-3.5" />
                      Cerrar
                    </button>
                  </div>
                  <div className="bg-white dark:bg-gray-900 max-h-72 overflow-y-auto">
                    <DataTable
                      columns={columnasResultados}
                      data={resultados}
                      isLoading={buscando}
                      emptyMessage="No se encontraron artículos con ese criterio"
                      showPagination={resultados.length > 5}
                      itemsPerPage={5}
                      pageSizeOptions={[5, 10]}
                      actions={[
                        {
                          label: "Seleccionar",
                          variant: "primary",
                          icon: CheckCircleIcon,
                          onClick: (row: any) => handleSeleccionar(row),
                        },
                      ]}
                    />
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Precio + domicilio del artículo seleccionado */}
          <AnimatePresence>
            {seleccionado && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: "auto" }}
                exit={{ opacity: 0, height: 0 }}
                className="mt-4 overflow-hidden"
              >
                <div className="flex gap-3 items-end">
                  <div className="w-48 space-y-1">
                    <label className={labelCls}>Precio público *</label>
                    <input
                      type="number"
                      min={0}
                      value={precioPublico}
                      onChange={(e) => {
                        setPrecioPublico(parseFloat(e.target.value) || "");
                        setErrorLinea("");
                      }}
                      placeholder="0"
                      className={inputCls}
                    />
                  </div>

                  <div className="flex items-center gap-2 h-9">
                    <input
                      id="aplica_domicilio"
                      type="checkbox"
                      checked={aplicaDomicilio}
                      onChange={(e) => setAplicaDomicilio(e.target.checked)}
                      className="w-4 h-4 rounded border-gray-300 dark:border-gray-700 text-blue-600 focus:ring-blue-500"
                    />
                    <label htmlFor="aplica_domicilio" className={labelCls}>
                      Aplica para domicilio
                    </label>
                  </div>

                  <motion.button
                    whileTap={{ scale: 0.97 }}
                    type="button"
                    onClick={handleAgregarALaLista}
                    className="h-9 px-5 flex items-center gap-2 text-sm font-semibold rounded-lg bg-blue-600 hover:bg-blue-700 text-white transition-colors shadow-sm flex-shrink-0"
                  >
                    <PlusIcon className="w-4 h-4" />
                    Agregar a la lista
                  </motion.button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          <AnimatePresence>
            {errorLinea && (
              <motion.p
                initial={{ opacity: 0, y: -4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                className="mt-2 text-xs text-red-500 dark:text-red-400 flex items-center gap-1"
              >
                <ExclamationCircleIcon className="w-3.5 h-3.5 flex-shrink-0" />
                {errorLinea}
              </motion.p>
            )}
          </AnimatePresence>
        </Card>

        {/* ── Pendientes de guardar ── */}
        <Card className="overflow-hidden bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 shadow-sm">
          <div className="flex items-center justify-between px-5 py-3 border-b border-gray-200 dark:border-gray-800 bg-gray-50 dark:bg-gray-800/50">
            <p className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider">
              Por agregar
              {pendientes.length > 0 && (
                <span className="ml-2 px-2 py-0.5 bg-blue-100 dark:bg-blue-900/40 text-blue-600 dark:text-blue-400 rounded-full text-xs font-medium">
                  {pendientes.length}
                </span>
              )}
            </p>
          </div>

          {pendientes.length === 0 ? (
            <div className="py-12 flex flex-col items-center gap-2 text-gray-300 dark:text-gray-600">
              <PlusIcon className="w-8 h-8" />
              <p className="text-sm">Busca un artículo arriba para agregarlo a la lista</p>
            </div>
          ) : (
            <>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="bg-gray-100 dark:bg-gray-800/80">
                      {["Código", "Artículo", "Precio público", "Domicilio", ""].map((h) => (
                        <th
                          key={h}
                          className="px-4 py-2.5 text-left text-xs font-semibold text-gray-600 dark:text-gray-400"
                        >
                          {h}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                    <AnimatePresence>
                      {pendientes.map((p) => (
                        <motion.tr
                          key={p.id_articulo}
                          initial={{ opacity: 0, x: -10 }}
                          animate={{ opacity: 1, x: 0 }}
                          exit={{ opacity: 0, x: 10 }}
                          className="hover:bg-gray-50 dark:hover:bg-gray-800/40 transition-colors"
                        >
                          <td className="px-4 py-2.5 font-mono text-xs text-gray-500 dark:text-gray-400">
                            {p.codigo}
                          </td>
                          <td className="px-4 py-2.5 font-medium text-gray-800 dark:text-gray-200">
                            {p.nombre}
                          </td>
                          <td className="px-4 py-2.5 font-semibold text-gray-800 dark:text-gray-200">
                            {formatCOP(p.precio_publico)}
                          </td>
                          <td className="px-4 py-2.5">
                            <span
                              className={`px-3 py-1 text-xs rounded-full font-medium ${
                                p.aplica_domicilio
                                  ? "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300"
                                  : "bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-400"
                              }`}
                            >
                              {p.aplica_domicilio ? "Sí" : "No"}
                            </span>
                          </td>
                          <td className="px-4 py-2.5">
                            <button
                              onClick={() => handleQuitarPendiente(p.id_articulo)}
                              className="w-7 h-7 flex items-center justify-center rounded-lg text-gray-400 hover:text-red-500 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors"
                            >
                              <TrashIcon className="w-3.5 h-3.5" />
                            </button>
                          </td>
                        </motion.tr>
                      ))}
                    </AnimatePresence>
                  </tbody>
                </table>
              </div>

              <div className="flex items-center justify-end gap-3 px-5 py-4 border-t border-gray-200 dark:border-gray-800 bg-gray-50 dark:bg-gray-800/30">
                <motion.button
                  whileTap={{ scale: 0.97 }}
                  onClick={handleGuardar}
                  disabled={guardando}
                  className="h-9 px-5 flex items-center gap-2 text-sm font-semibold rounded-lg bg-blue-600 hover:bg-blue-700 text-white disabled:opacity-60 disabled:cursor-not-allowed transition-colors shadow-sm"
                >
                  {guardando ? (
                    <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  ) : (
                    <CheckCircleIcon className="w-4 h-4" />
                  )}
                  {guardando ? "Guardando..." : "Guardar cambios"}
                </motion.button>
              </div>
            </>
          )}
        </Card>
      </motion.div>
    </>
  );
};

export default CatalogoArticulosPage;
