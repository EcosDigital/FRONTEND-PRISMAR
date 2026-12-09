import { useCallback, useEffect, useMemo, useState } from "react";
import {
  ClipboardDocumentCheckIcon,
  MagnifyingGlassIcon,
  MinusIcon,
  PaperAirplaneIcon,
  PhotoIcon,
  PlusIcon,
  TableCellsIcon,
} from "@heroicons/react/24/outline";
import { motion } from "framer-motion";

import Toast, { useToast } from "../../../../shared/components/common/toast.tsx";
import Card from "../../../../shared/components/ui/Card.tsx";
import { CambiarEstadoMesaApi, MesasActivasApi } from "../../../core/estructura_fisica/api";
import { MesaListItem } from "../../../core/estructura_fisica/types";
import { EstadoMesaApi } from "../../../core/referenciales/api";
import { CatalogoArticulosRecentsApi, CatalogosRecentsApi } from "../../../inventario/catalogos/api";
import { CatalogoArticuloResponse, CatalogoResponse } from "../../../inventario/catalogos/type";
import { OrdenesPorEstadoApi, RegisterOrdenApi, UpdateEstadoOrdenApi } from "../api";
import { CODIGO_ENTREGADO, CODIGO_LISTO_PARA_SERVIR, OrdenListItem, OrdenRequest } from "../type";
import OrdenesListasPanel from "../components/OrdenesListasPanel";

interface EstadoMesa {
  id: number;
  nombre: string;
}

const formatCOP = (v: number) =>
  new Intl.NumberFormat("es-CO", {
    style: "currency",
    currency: "COP",
    minimumFractionDigits: 0,
  }).format(v);

type MesaModo = "mesa" | "libre";

const NuevaOrdenPage: React.FC = () => {
  const { toast, showToast, hideToast } = useToast();

  const [mesas, setMesas] = useState<MesaListItem[]>([]);
  const [estadosMesa, setEstadosMesa] = useState<EstadoMesa[]>([]);
  const [catalogo, setCatalogo] = useState<CatalogoArticuloResponse[]>([]);
  const [cargandoCatalogo, setCargandoCatalogo] = useState(false);

  const [mesaModo, setMesaModo] = useState<MesaModo>("mesa");
  const [idMesaSeleccionada, setIdMesaSeleccionada] = useState<number | null>(null);
  const [identificadorLibre, setIdentificadorLibre] = useState("");

  const [busqueda, setBusqueda] = useState("");
  const [cantidades, setCantidades] = useState<Record<number, number>>({});
  const [observaciones, setObservaciones] = useState("");
  const [enviando, setEnviando] = useState(false);

  const [listas, setListas] = useState<OrdenListItem[]>([]);
  const [cargandoListas, setCargandoListas] = useState(false);
  const [panelListas, setPanelListas] = useState(false);
  const [entregandoId, setEntregandoId] = useState<number | null>(null);

  const fetchMesas = async () => {
    try {
      const res = await MesasActivasApi();
      const todas = res.data as MesaListItem[];
      setMesas(todas);
      if (!todas.some((m) => m.estado === "Disponible")) setMesaModo("libre");
    } catch {
      setMesas([]);
      setMesaModo("libre");
    }
  };

  useEffect(() => {
    fetchMesas();

    (async () => {
      try {
        const res = await EstadoMesaApi();
        setEstadosMesa(res.data as EstadoMesa[]);
      } catch {
        setEstadosMesa([]);
      }
    })();

    (async () => {
      setCargandoCatalogo(true);
      try {
        const resCatalogos = await CatalogosRecentsApi();
        const catalogos = resCatalogos.data as CatalogoResponse[];
        const activo = catalogos.find((c) => c.is_active) || catalogos[0];

        if (!activo) {
          setCatalogo([]);
          return;
        }

        const resArticulos = await CatalogoArticulosRecentsApi(activo.id);
        setCatalogo(resArticulos.data as CatalogoArticuloResponse[]);
      } catch {
        setCatalogo([]);
      } finally {
        setCargandoCatalogo(false);
      }
    })();
  }, []);

  const articulosFiltrados = useMemo(() => {
    const texto = busqueda.trim().toLowerCase();
    if (!texto) return catalogo;
    return catalogo.filter((a) => a.nombre_articulo.toLowerCase().includes(texto));
  }, [catalogo, busqueda]);

  const itemsSeleccionados = useMemo(
    () => catalogo.filter((a) => (cantidades[a.id_articulo] || 0) > 0),
    [catalogo, cantidades],
  );

  const totalOrden = useMemo(
    () =>
      itemsSeleccionados.reduce((sum, a) => sum + a.precio_publico * (cantidades[a.id_articulo] || 0), 0),
    [itemsSeleccionados, cantidades],
  );

  const cantidadTotalItems = useMemo(
    () => Object.values(cantidades).reduce((sum, c) => sum + c, 0),
    [cantidades],
  );

  const fetchListas = useCallback(async () => {
    setCargandoListas(true);
    try {
      const res = await OrdenesPorEstadoApi(CODIGO_LISTO_PARA_SERVIR);
      setListas(res.data.data as OrdenListItem[]);
    } catch {
      // si falla, se conserva lo último que se alcanzó a ver
    } finally {
      setCargandoListas(false);
    }
  }, []);

  // el aviso en tiempo real solo llega con órdenes nuevas, así que el
  // contador se refresca solo cada 30 segundos mientras la pantalla esté abierta
  useEffect(() => {
    fetchListas();
    const intervalo = setInterval(fetchListas, 30000);
    return () => clearInterval(intervalo);
  }, [fetchListas]);

  const handleEntregar = async (orden: OrdenListItem) => {
    setEntregandoId(orden.id);
    try {
      await UpdateEstadoOrdenApi(orden.id, { codigo_estado: CODIGO_ENTREGADO });
      showToast("success", "¡Entregada!", `La orden #${orden.id} (${orden.identificador_mesa}) quedó entregada`);
      await fetchListas();
    } catch (error: any) {
      showToast("error", "Error", error.response?.data?.error || "No se pudo marcar la orden como entregada");
    } finally {
      setEntregandoId(null);
    }
  };

  const handleCantidad = (idArticulo: number, delta: number) => {
    setCantidades((prev) => {
      const actual = prev[idArticulo] || 0;
      const nueva = Math.max(0, actual + delta);
      return { ...prev, [idArticulo]: nueva };
    });
  };

  const handleToggleEstadoMesa = async (mesa: MesaListItem) => {
    const otroEstado = estadosMesa.find((e) => e.id !== mesa.id_estado);
    if (!otroEstado) {
      showToast("error", "Error", "No se pudo determinar el otro estado de la mesa");
      return;
    }

    try {
      await CambiarEstadoMesaApi(mesa.id, { id_estado: otroEstado.id });
      showToast(
        "success",
        "Mesa actualizada",
        `${mesa.nombre} ahora está ${otroEstado.nombre.toLowerCase()}`,
      );
      fetchMesas();
    } catch (error: any) {
      showToast(
        "error",
        "Error",
        error.response?.data?.error || "No se pudo actualizar el estado de la mesa",
      );
    }
  };

  const handleEnviar = async () => {
    if (itemsSeleccionados.length === 0) {
      showToast("error", "Faltan artículos", "Agrega al menos un artículo a la orden");
      return;
    }

    let identificador = "";
    if (mesaModo === "mesa") {
      const mesa = mesas.find((m) => m.id === idMesaSeleccionada);
      if (!mesa) {
        showToast("error", "Falta la mesa", "Selecciona una mesa");
        return;
      }
      identificador = mesa.nombre;
    } else {
      identificador = identificadorLibre.trim();
      if (!identificador) {
        showToast("error", "Falta la referencia", "Escribe un nombre o referencia para el pedido");
        return;
      }
    }

    const payload: OrdenRequest = {
      id_mesa: mesaModo === "mesa" ? idMesaSeleccionada : null,
      identificador_mesa: identificador,
      observaciones: observaciones.trim() || undefined,
      detalle: itemsSeleccionados.map((a) => ({
        id_articulo_origen: a.id_articulo,
        codigo: a.codigo_articulo,
        nombre: a.nombre_articulo,
        cantidad: cantidades[a.id_articulo],
        precio_unitario: a.precio_publico,
      })),
    };

    setEnviando(true);
    try {
      await RegisterOrdenApi(payload);
      showToast("success", "¡Orden enviada!", "El pedido se envió a preparación");
      setCantidades({});
      setObservaciones("");
      setIdMesaSeleccionada(null);
      setIdentificadorLibre("");
      fetchListas();
    } catch (error: any) {
      showToast("error", "Error", error.response?.data?.error || "No se pudo registrar la orden");
    } finally {
      setEnviando(false);
    }
  };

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
        className="space-y-5 pb-4"
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <h1 className="text-xl sm:text-2xl font-bold text-gray-900 dark:text-gray-100">Nueva Orden</h1>
            <p className="text-sm text-gray-500 dark:text-gray-400">
              Toma el pedido en la mesa y envíalo a preparación
            </p>
          </div>

          <button
            type="button"
            onClick={() => { setPanelListas(true); fetchListas(); }}
            className="relative h-10 px-4 flex items-center gap-2 text-sm font-semibold rounded-lg bg-green-600 hover:bg-green-700 text-white transition-colors flex-shrink-0"
          >
            <ClipboardDocumentCheckIcon className="w-5 h-5" />
            <span className="hidden sm:inline">Listas para servir</span>
            {listas.length > 0 && (
              <span className="min-w-[20px] h-5 px-1 flex items-center justify-center rounded-full bg-white text-green-700 text-xs font-bold">
                {listas.length}
              </span>
            )}
          </button>
        </div>

        {/* ── Mesa ── */}
        <Card className="p-4 sm:p-5 space-y-3">
          <p className="text-xs font-semibold text-gray-400 dark:text-gray-500 uppercase tracking-wider">
            Mesa
          </p>

          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setMesaModo("mesa")}
              className={`flex-1 h-10 rounded-lg text-sm font-semibold transition-colors ${
                mesaModo === "mesa"
                  ? "bg-blue-600 text-white"
                  : "bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-300"
              }`}
            >
              Mesa registrada
            </button>
            <button
              type="button"
              onClick={() => setMesaModo("libre")}
              className={`flex-1 h-10 rounded-lg text-sm font-semibold transition-colors ${
                mesaModo === "libre"
                  ? "bg-blue-600 text-white"
                  : "bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-300"
              }`}
            >
              Sin mesa disponible
            </button>
          </div>

          {mesaModo === "mesa" ? (
            mesas.length > 0 ? (
              <div className="flex flex-wrap gap-2">
                {mesas.map((mesa) => {
                  const ocupada = mesa.estado === "Ocupada";
                  return (
                    <div key={mesa.id} className="relative">
                      <button
                        type="button"
                        onClick={() => setIdMesaSeleccionada(mesa.id)}
                        title={ocupada ? "Mesa ocupada" : "Mesa disponible"}
                        className={`pl-3.5 pr-9 h-10 rounded-lg text-sm font-semibold border transition-colors ${
                          idMesaSeleccionada === mesa.id
                            ? "bg-teal-600 border-teal-600 text-white"
                            : ocupada
                            ? "bg-amber-50 dark:bg-amber-900/20 border-amber-300 dark:border-amber-700 text-amber-800 dark:text-amber-300"
                            : "bg-white dark:bg-gray-800 border-gray-200 dark:border-gray-700 text-gray-700 dark:text-gray-300"
                        }`}
                      >
                        {mesa.nombre}
                      </button>
                      <button
                        type="button"
                        title={ocupada ? "Marcar como disponible" : "Marcar como ocupada"}
                        onClick={() => handleToggleEstadoMesa(mesa)}
                        className="absolute right-1 top-1/2 -translate-y-1/2 w-7 h-7 flex items-center justify-center rounded-md text-current opacity-70 hover:opacity-100"
                      >
                        <TableCellsIcon className="w-4 h-4" />
                      </button>
                    </div>
                  );
                })}
              </div>
            ) : (
              <p className="text-xs text-gray-500 dark:text-gray-400">
                No hay mesas registradas todavía — usa "Sin mesa disponible" para tomar el pedido
                igual.
              </p>
            )
          ) : (
            <input
              type="text"
              value={identificadorLibre}
              onChange={(e) => setIdentificadorLibre(e.target.value)}
              placeholder="Ej. Cliente Andrés / Silla extra 2"
              className="w-full h-10 px-3 text-sm rounded-lg border border-gray-300 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 text-gray-800 dark:text-gray-200 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400"
            />
          )}
        </Card>

        {/* ── Artículos ── */}
        <Card className="p-4 sm:p-5 space-y-3">
          <p className="text-xs font-semibold text-gray-400 dark:text-gray-500 uppercase tracking-wider">
            Artículos
          </p>

          <div className="relative">
            <MagnifyingGlassIcon className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            <input
              type="text"
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
              placeholder="Buscar artículo..."
              className="w-full h-10 pl-9 pr-3 text-sm rounded-lg border border-gray-300 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 text-gray-800 dark:text-gray-200 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400"
            />
          </div>

          <div className="max-h-[52vh] overflow-y-auto pr-1 -mr-1">
            {cargandoCatalogo && (
              <p className="text-sm text-gray-400 text-center py-6">Cargando catálogo...</p>
            )}

            {!cargandoCatalogo && articulosFiltrados.length === 0 && (
              <p className="text-sm text-gray-400 text-center py-6">No se encontraron artículos</p>
            )}

            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
              {articulosFiltrados.map((a) => {
              const cantidad = cantidades[a.id_articulo] || 0;
              return (
                <div
                  key={a.id}
                  className={`rounded-2xl overflow-hidden border transition-colors ${
                    cantidad > 0
                      ? "border-blue-300 dark:border-blue-700"
                      : "border-gray-200 dark:border-gray-700"
                  } bg-white dark:bg-gray-800`}
                >
                  <div className="relative aspect-square bg-gray-100 dark:bg-gray-700">
                    {a.imagen_url ? (
                      <img
                        src={a.imagen_url}
                        alt={a.nombre_articulo}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center">
                        <PhotoIcon className="w-8 h-8 text-gray-400" />
                      </div>
                    )}

                    <div className="absolute bottom-2 right-2">
                      {cantidad === 0 ? (
                        <button
                          type="button"
                          onClick={() => handleCantidad(a.id_articulo, 1)}
                          className="w-9 h-9 flex items-center justify-center rounded-full bg-blue-600 hover:bg-blue-700 text-white shadow-lg"
                        >
                          <PlusIcon className="w-5 h-5" />
                        </button>
                      ) : (
                        <div className="flex items-center gap-0.5 rounded-full bg-blue-600 text-white shadow-lg pl-1 pr-1 h-9">
                          <button
                            type="button"
                            onClick={() => handleCantidad(a.id_articulo, -1)}
                            className="w-7 h-7 flex items-center justify-center flex-shrink-0"
                          >
                            <MinusIcon className="w-4 h-4" />
                          </button>
                          <span className="w-4 text-center text-xs font-bold">{cantidad}</span>
                          <button
                            type="button"
                            onClick={() => handleCantidad(a.id_articulo, 1)}
                            className="w-7 h-7 flex items-center justify-center flex-shrink-0"
                          >
                            <PlusIcon className="w-4 h-4" />
                          </button>
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="p-2.5">
                    <p className="text-xs font-bold text-gray-800 dark:text-gray-200 uppercase leading-tight truncate">
                      {a.nombre_articulo}
                    </p>
                    <p className="text-sm font-semibold text-gray-900 dark:text-gray-100 mt-0.5">
                      {formatCOP(a.precio_publico)}
                    </p>
                  </div>
                </div>
              );
              })}
            </div>
          </div>
        </Card>

        {/* ── Observaciones ── */}
        <Card className="p-4 sm:p-5 space-y-2">
          <p className="text-xs font-semibold text-gray-400 dark:text-gray-500 uppercase tracking-wider">
            Indicaciones para preparación
          </p>
          <textarea
            value={observaciones}
            onChange={(e) => setObservaciones(e.target.value)}
            placeholder="Ej. sin cebolla, término medio, alergia al maní..."
            rows={3}
            className="w-full px-3 py-2 text-sm rounded-lg border border-gray-300 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 text-gray-800 dark:text-gray-200 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400"
          />
        </Card>

        {/* ── Resumen / enviar ── */}
        <div className="sticky bottom-0 py-3 bg-white/95 dark:bg-gray-900/95 backdrop-blur border-t border-gray-200 dark:border-gray-800 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 rounded-b-xl">
          <div>
            <p className="text-xs text-gray-500 dark:text-gray-400">{cantidadTotalItems} artículo(s)</p>
            <p className="text-lg font-bold text-gray-900 dark:text-gray-100">{formatCOP(totalOrden)}</p>
          </div>
          <button
            type="button"
            onClick={handleEnviar}
            disabled={enviando}
            className="h-11 px-6 flex items-center justify-center gap-2 text-sm font-semibold rounded-lg bg-blue-600 hover:bg-blue-700 text-white disabled:opacity-60 disabled:cursor-not-allowed transition-colors shadow-sm"
          >
            {enviando ? (
              <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
            ) : (
              <PaperAirplaneIcon className="w-4 h-4" />
            )}
            Enviar a preparación
          </button>
        </div>
      </motion.div>

      <OrdenesListasPanel
        abierto={panelListas}
        ordenes={listas}
        cargando={cargandoListas}
        entregandoId={entregandoId}
        onEntregar={handleEntregar}
        onCerrar={() => setPanelListas(false)}
      />
    </>
  );
};

export default NuevaOrdenPage;
