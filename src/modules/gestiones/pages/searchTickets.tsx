import { useCallback, useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  PlusIcon, MagnifyingGlassIcon, TicketIcon,
  UserIcon, CalendarIcon,
  InboxIcon, UserPlusIcon, WrenchScrewdriverIcon,
  BuildingOfficeIcon, ChevronLeftIcon, ChevronRightIcon,
  ExclamationTriangleIcon, ClockIcon,
} from '@heroicons/react/24/outline';

import Toast, { useToast } from '../../../shared/components/common/toast';
import PageHeader from '../../../shared/components/common/pageHeader';
import Card from '../../../shared/components/ui/Card';

import {
  ticketsRecentesApi, ticketByIdApi,
  estadosTicketApi, nivelesTicketApi, colaboradoresApi,
  gestionesTicketApi, crearGestionApi,
  statsGlobalesApi,
} from '../api';
import {
  TicketResponse, RefItem, ColaboradorItem,
  StatsGlobales, PaginatedTickets,
} from '../types';

import NuevoTicketModal from './newTicket';
import AsignarTicketModal from './asignarTicket';
import GestionarTicketModal, { GestionItem } from './gestionarTicket';

// ─── Normaliza la respuesta del backend ───────────────────────────────────────
// El backend puede devolver el array plano (antes de migrar paginación)
// o el objeto PaginatedTickets (después). Esta función maneja ambos casos.
function normalizarRespuesta(data: unknown): PaginatedTickets {
  if (!data) {
    return { data: [], total: 0, pagina: 1, per_pagina: 25, paginas: 0 };
  }
  // Si ya viene en formato paginado con la clave "data" como array
  if (typeof data === 'object' && !Array.isArray(data) && 'data' in (data as object)) {
    const p = data as PaginatedTickets;
    return {
      data:      Array.isArray(p.data) ? p.data : [],
      total:     p.total     ?? 0,
      pagina:    p.pagina    ?? 1,
      per_pagina: p.per_pagina ?? 25,
      paginas:   p.paginas   ?? 0,
    };
  }
  // Si viene como array plano (backend sin paginación todavía)
  if (Array.isArray(data)) {
    return {
      data:      data as TicketResponse[],
      total:     data.length,
      pagina:    1,
      per_pagina: data.length || 25,
      paginas:   1,
    };
  }
  return { data: [], total: 0, pagina: 1, per_pagina: 25, paginas: 0 };
}

// ─── Tipos locales ────────────────────────────────────────────────────────────
interface FiltrosActivos {
  numero: string;
  id_estado: number;
  id_nivel: number;
  id_colaborador: number;
  solo_asignados: boolean;
  pagina: number;
  per_pagina: number;
}

const FILTROS_VACÍOS: FiltrosActivos = {
  numero: '', id_estado: 0, id_nivel: 0, id_colaborador: 0,
  solo_asignados: false, pagina: 1, per_pagina: 25,
};

// ─── Página ───────────────────────────────────────────────────────────────────
const TicketsPage: React.FC = () => {
  const [tickets, setTickets]             = useState<TicketResponse[]>([]);
  const [paginacion, setPaginacion]       = useState({ total: 0, paginas: 0, pagina: 1 });
  const [isLoading, setIsLoading]         = useState(false);
  const [modalOpen, setModalOpen]         = useState(false);
  const [asignarOpen, setAsignarOpen]     = useState(false);
  const [gestionarOpen, setGestionarOpen] = useState(false);
  const [ticketActivo, setTicketActivo]   = useState<TicketResponse | null>(null);
  const [gestiones, setGestiones]         = useState<GestionItem[]>([]);

  const [estados, setEstados]       = useState<RefItem[]>([]);
  const [niveles, setNiveles]       = useState<RefItem[]>([]);
  const [colaboradores, setColab]   = useState<ColaboradorItem[]>([]);
  const [filtros, setFiltros]       = useState<FiltrosActivos>(FILTROS_VACÍOS);

  // FIX: statsGlobales es completamente independiente de tickets filtrados.
  // Se carga una vez al iniciar y se refresca solo cuando se crea/modifica un ticket.
  const [statsGlobales, setStatsGlobales] = useState<StatsGlobales | null>(null);
  const [statsLoading, setStatsLoading]   = useState(false);

  const { toast, showToast, hideToast } = useToast();
  const hasLoadedRef = useRef(false);

  // ─── Cargar estadísticas globales (separado de la lista) ───────────────────
  const cargarStats = useCallback(async () => {
    setStatsLoading(true);
    try {
      const res = await statsGlobalesApi();
      const raw = res.data;
      // Si el endpoint todavía no existe en el backend, raw puede ser null/undefined
      if (raw && raw.por_estado) {
        setStatsGlobales(raw);
      }
    } catch {
      // Stats no críticas: si el endpoint aún no está desplegado, no bloquear la UI.
      // Simplemente no se muestran las tarjetas hasta que el backend esté listo.
    } finally {
      setStatsLoading(false);
    }
  }, []);

  // ─── Init ───────────────────────────────────────────────────────────────────
  useEffect(() => {
    if (hasLoadedRef.current) return;
    hasLoadedRef.current = true;
    (async () => {
      setIsLoading(true);
      try {
        const [tRes, eRes, nRes, cRes] = await Promise.all([
          ticketsRecentesApi({ pagina: 1, per_pagina: 25 }),
          estadosTicketApi(),
          nivelesTicketApi(),
          colaboradoresApi(),
        ]);
        const paginado = normalizarRespuesta(tRes.data);
        setTickets(paginado.data);
        setPaginacion({ total: paginado.total, paginas: paginado.paginas, pagina: paginado.pagina });
        setEstados(eRes.data ?? []);
        setNiveles(nRes.data ?? []);
        setColab(cRes.data ?? []);
      } catch {
        showToast('error', 'Error', 'No se pudieron cargar los tickets');
      } finally {
        setIsLoading(false);
      }
      // Stats globales se cargan en paralelo sin bloquear la lista
      cargarStats();
    })();
  }, []);

  // ─── FIX: "Asignados a mí" dispara búsqueda automáticamente ───────────────
  // Antes el usuario debía presionar "Buscar" manualmente tras activar el toggle.
  const prevSoloAsignados = useRef(filtros.solo_asignados);
  useEffect(() => {
    if (prevSoloAsignados.current === filtros.solo_asignados) return;
    prevSoloAsignados.current = filtros.solo_asignados;
    if (filtros.solo_asignados) {
      // Disparar búsqueda inmediata al activar el toggle
      buscarConFiltros({ ...filtros, pagina: 1 });
    }
  }, [filtros.solo_asignados]);

  // ─── Búsqueda con filtros y paginación ─────────────────────────────────────
  const buscarConFiltros = useCallback(async (f: FiltrosActivos) => {
    setIsLoading(true);
    try {
      const res = await ticketsRecentesApi({
        id_estado:      f.id_estado      || undefined,
        id_nivel:       f.id_nivel       || undefined,
        id_colaborador: f.id_colaborador || undefined,
        numero:         f.numero         || undefined,
        solo_asignados: f.solo_asignados || undefined,
        pagina:         f.pagina,
        per_pagina:     f.per_pagina,
      });
      const paginado = normalizarRespuesta(res.data);
      setTickets(paginado.data);
      setPaginacion({ total: paginado.total, paginas: paginado.paginas, pagina: paginado.pagina });
    } catch {
      showToast('error', 'Error', 'Error al filtrar');
    } finally {
      setIsLoading(false);
    }
  }, [showToast]);

  const aplicarFiltros = useCallback(() => {
    const f = { ...filtros, pagina: 1 }; // siempre volver a página 1 al filtrar
    setFiltros(f);
    buscarConFiltros(f);
  }, [filtros, buscarConFiltros]);

  const limpiar = () => {
    setFiltros(FILTROS_VACÍOS);
    buscarConFiltros(FILTROS_VACÍOS);
  };

  const irAPagina = (p: number) => {
    const f = { ...filtros, pagina: p };
    setFiltros(f);
    buscarConFiltros(f);
  };

  // ─── Click en tarjeta de estadística → filtra por ese estado ──────────────
  const filtrarPorEstado = (id: number) => {
    const nuevoEstado = filtros.id_estado === id ? 0 : id;
    const f = { ...filtros, id_estado: nuevoEstado, pagina: 1 };
    setFiltros(f);
    buscarConFiltros(f);
  };

  // ─── Abrir modal de gestión ─────────────────────────────────────────────────
  const handleGestionar = useCallback(async (ticket: TicketResponse) => {
    try {
      const [detalle, gRes] = await Promise.all([
        ticketByIdApi(ticket.id),
        gestionesTicketApi(ticket.id),
      ]);
      setTicketActivo(detalle[0] ?? detalle);
      setGestiones(gRes.data ?? []);
      setGestionarOpen(true);
    } catch {
      showToast('error', 'Error', 'No se pudo cargar el detalle del ticket');
    }
  }, [showToast]);

  // ─── Guardar gestión ────────────────────────────────────────────────────────
  const handleGuardarGestion = useCallback(async (
    ticketId: number,
    comentario: string,
    idEstado: number,
  ) => {
    await crearGestionApi(ticketId, { comentario, id_estado_nuevo: idEstado });

    const gRes = await gestionesTicketApi(ticketId);
    setGestiones(gRes.data ?? []);

    if (ticketActivo && idEstado !== ticketActivo.id_estado) {
      const estadoRef = estados.find(e => e.id === idEstado);
      if (estadoRef) {
        const ticketActualizado: TicketResponse = {
          ...ticketActivo,
          id_estado:    idEstado,
          estado:       estadoRef.nombre,
          color_estado: estadoRef.color_hex ?? '#6B7280',
        };
        setTicketActivo(ticketActualizado);
        setTickets(prev => prev.map(t => t.id === ticketId ? ticketActualizado : t));
      }
    }

    // Refrescar stats globales tras cambio de estado
    cargarStats();
    showToast('success', 'Gestión registrada', 'El comentario y estado se guardaron correctamente');
  }, [ticketActivo, estados, showToast, cargarStats]);

  // ─── Abrir modal de asignación ─────────────────────────────────────────────
  const handleAsignar = useCallback((ticket: TicketResponse) => {
    setTicketActivo(ticket);
    setAsignarOpen(true);
  }, []);

  // ─── Tras asignar exitosamente ──────────────────────────────────────────────
  const handleAsignado = useCallback((msg: string) => {
    showToast('success', 'Asignado', msg);
    // Refrescar la lista (el estado puede haber cambiado a "Asignado")
    buscarConFiltros(filtros);
    // Refrescar stats globales
    cargarStats();
  }, [filtros, buscarConFiltros, cargarStats]);

  // ─── Tras crear ticket ──────────────────────────────────────────────────────
  const handleCreado = useCallback((msg: string) => {
    showToast('success', '¡Creado!', msg);
    buscarConFiltros({ ...filtros, pagina: 1 });
    cargarStats(); // el total y "creados hoy" cambian
  }, [filtros, buscarConFiltros, cargarStats]);

  const hayFiltros = filtros.numero !== '' || filtros.id_estado !== 0 ||
    filtros.id_nivel !== 0 || filtros.id_colaborador !== 0 || filtros.solo_asignados;

  // ─── Render ───────────────────────────────────────────────────────────────
  return (
    <>
      <Toast isVisible={toast.isVisible} type={toast.type} title={toast.title}
        message={toast.message} onClose={hideToast} position="top-right" duration={5000} />

      <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3 }} className="space-y-5">

        <PageHeader
          title="Tickets de Soporte"
          subtitle="Casos reportados y en seguimiento"
          action={{ label: 'Reportar caso', icon: PlusIcon, onClick: () => setModalOpen(true), variant: 'primary' }}
        />

        {/* ── Tarjetas de estadísticas GLOBALES ──────────────────────────── */}
        {/* FIX: estas tarjetas usan statsGlobales, NO los tickets filtrados  */}
        {statsGlobales && (
          <div className="space-y-2.5">
            {/* Fila 1: contadores por estado */}
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-7 gap-2.5">
              {statsGlobales.por_estado.map((s, i) => {
                const activo = filtros.id_estado === s.id;
                const pct = statsGlobales.por_estado.reduce((acc, x) => acc + x.total, 0) > 0
                  ? (s.total / statsGlobales.por_estado.reduce((acc, x) => acc + x.total, 0)) * 100
                  : 0;
                return (
                  <motion.button key={s.id}
                    initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: i * 0.04 }}
                    onClick={() => filtrarPorEstado(s.id)}
                    whileTap={{ scale: 0.97 }}
                    className={`text-left w-full rounded-xl border p-3 transition-all duration-200 ${
                      activo
                        ? 'border-transparent shadow-md'
                        : 'border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 hover:shadow-sm'
                    }`}
                    style={activo ? {
                      backgroundColor: s.color_hex + '12',
                      borderColor: s.color_hex + '60',
                      boxShadow: `0 0 0 2px ${s.color_hex}40`,
                    } : {}}>
                    <p className="text-xl font-bold tabular-nums"
                      style={{ color: activo ? s.color_hex : undefined }}>{s.total}</p>
                    <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5 truncate leading-tight">{s.nombre}</p>
                    <div className="mt-2 h-0.5 rounded-full bg-gray-100 dark:bg-gray-700 overflow-hidden">
                      <div className="h-full rounded-full transition-all duration-700"
                        style={{ backgroundColor: s.color_hex, width: `${pct}%` }} />
                    </div>
                  </motion.button>
                );
              })}
            </div>

            {/* Fila 2: indicadores operativos */}
            <div className="grid grid-cols-3 gap-2.5">
              <IndicadorCard
                icon={<ExclamationTriangleIcon className="w-4 h-4" />}
                label="Vencidos"
                valor={statsGlobales.vencidos}
                color="#EF4444"
              />
              <IndicadorCard
                icon={<UserPlusIcon className="w-4 h-4" />}
                label="Sin asignar"
                valor={statsGlobales.sin_asignar}
                color="#F59E0B"
              />
              <IndicadorCard
                icon={<ClockIcon className="w-4 h-4" />}
                label="Creados hoy"
                valor={statsGlobales.creados_hoy}
                color="#3B82F6"
              />
            </div>
          </div>
        )}

        {/* Skeleton de stats mientras carga */}
        {!statsGlobales && statsLoading && (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-7 gap-2.5">
            {Array.from({ length: 7 }).map((_, i) => (
              <div key={i} className="rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 p-3 animate-pulse">
                <div className="h-6 w-8 bg-gray-200 dark:bg-gray-700 rounded mb-2" />
                <div className="h-3 w-14 bg-gray-100 dark:bg-gray-700 rounded" />
              </div>
            ))}
          </div>
        )}

        {/* ── Panel de filtros ───────────────────────────────────────────── */}
        <Card className="px-5 py-4">
          <div className="flex flex-wrap gap-3 items-end">
            <Fg label="N° Ticket">
              <div className="relative">
                <TicketIcon className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-400 pointer-events-none" />
                <input type="text" placeholder="00001" value={filtros.numero}
                  onChange={e => setFiltros(f => ({ ...f, numero: e.target.value }))}
                  onKeyDown={e => e.key === 'Enter' && aplicarFiltros()}
                  className={`${fi} pl-8`} style={{ width: '8rem' }} />
              </div>
            </Fg>
            <Fg label="Estado">
              <select value={filtros.id_estado}
                onChange={e => setFiltros(f => ({ ...f, id_estado: Number(e.target.value) }))}
                className={fi} style={{ minWidth: '10.5rem' }}>
                <option value={0}>Todos los estados</option>
                {estados.map(e => <option key={e.id} value={e.id}>{e.nombre}</option>)}
              </select>
            </Fg>
            <Fg label="Nivel">
              <select value={filtros.id_nivel}
                onChange={e => setFiltros(f => ({ ...f, id_nivel: Number(e.target.value) }))}
                className={fi} style={{ minWidth: '9.5rem' }}>
                <option value={0}>Todos los niveles</option>
                {niveles.map(n => <option key={n.id} value={n.id}>{n.nombre}</option>)}
              </select>
            </Fg>
            {/* FIX: renombrado de "Reportado por" a "Asignado a" para coincidir con la lógica */}
            <Fg label="Asignado a">
              <select value={filtros.id_colaborador}
                onChange={e => setFiltros(f => ({ ...f, id_colaborador: Number(e.target.value) }))}
                className={fi} style={{ minWidth: '11rem' }}>
                <option value={0}>Todos</option>
                {colaboradores.map(c => <option key={c.id} value={c.id}>{c.nombre}</option>)}
              </select>
            </Fg>
            <div className="self-end">
              {/* FIX: el toggle dispara búsqueda automáticamente (ver useEffect arriba) */}
              <button onClick={() => setFiltros(f => ({ ...f, solo_asignados: !f.solo_asignados }))}
                className={`h-8 px-3.5 inline-flex items-center gap-2 rounded-lg border text-xs font-medium transition-all duration-200 ${
                  filtros.solo_asignados
                    ? 'bg-blue-600 border-blue-600 text-white'
                    : 'bg-white dark:bg-gray-800 border-gray-300 dark:border-gray-600 text-gray-500 dark:text-gray-400 hover:border-blue-400 hover:text-blue-600 dark:hover:text-blue-400'
                }`}>
                <span className={`w-3.5 h-3.5 rounded-sm border-[1.5px] inline-flex items-center justify-center transition-colors flex-shrink-0 ${
                  filtros.solo_asignados ? 'border-white bg-transparent' : 'border-current'
                }`}>
                  <AnimatePresence>
                    {filtros.solo_asignados && (
                      <motion.svg key="ck" initial={{ scale: 0 }} animate={{ scale: 1 }} exit={{ scale: 0 }}
                        transition={{ duration: 0.12 }} viewBox="0 0 10 10" className="w-2.5 h-2.5" fill="none">
                        <polyline points="1.5,5 4,7.5 8.5,2.5" stroke="white" strokeWidth="1.8"
                          strokeLinecap="round" strokeLinejoin="round"/>
                      </motion.svg>
                    )}
                  </AnimatePresence>
                </span>
                Asignados a mí
              </button>
            </div>
            <div className="flex items-center gap-2 self-end ml-auto">
              {hayFiltros && (
                <button onClick={limpiar}
                  className="h-8 px-3 text-xs text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 transition-colors">
                  Limpiar
                </button>
              )}
              <motion.button whileTap={{ scale: 0.96 }} onClick={aplicarFiltros} disabled={isLoading}
                className="h-8 px-4 bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white text-xs font-semibold rounded-lg transition-colors flex items-center gap-1.5">
                {isLoading
                  ? <span className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  : <MagnifyingGlassIcon className="w-3.5 h-3.5" />}
                Buscar
              </motion.button>
            </div>
          </div>
        </Card>

        {/* ── Grid de cards ──────────────────────────────────────────────── */}
        {isLoading ? (
          <div className="flex flex-col gap-3">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="rounded-2xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 p-5 animate-pulse">
                <div className="flex justify-between items-start mb-4">
                  <div className="flex items-center gap-2">
                    <div className="h-3 w-16 bg-gray-200 dark:bg-gray-700 rounded" />
                    <div className="h-5 w-20 bg-gray-200 dark:bg-gray-700 rounded-full" />
                    <div className="h-5 w-16 bg-gray-200 dark:bg-gray-700 rounded-full" />
                  </div>
                  <div className="h-5 w-14 bg-gray-100 dark:bg-gray-700 rounded" />
                </div>
                <div className="h-4 w-3/4 bg-gray-200 dark:bg-gray-700 rounded mb-2" />
                <div className="h-3 w-full bg-gray-100 dark:bg-gray-700/60 rounded mb-1" />
                <div className="h-3 w-5/6 bg-gray-100 dark:bg-gray-700/60 rounded mb-4" />
                <div className="flex justify-between items-center pt-3 border-t border-gray-100 dark:border-gray-700">
                  <div className="flex gap-4">
                    <div className="h-3 w-24 bg-gray-200 dark:bg-gray-700 rounded" />
                    <div className="h-3 w-20 bg-gray-200 dark:bg-gray-700 rounded" />
                  </div>
                  <div className="flex gap-2">
                    <div className="h-8 w-28 bg-gray-200 dark:bg-gray-700 rounded-lg" />
                    <div className="h-8 w-24 bg-gray-200 dark:bg-gray-700 rounded-lg" />
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : tickets.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 text-center">
            <div className="w-16 h-16 rounded-2xl bg-gray-100 dark:bg-gray-800 flex items-center justify-center mb-4">
              <InboxIcon className="w-8 h-8 text-gray-400 dark:text-gray-500" />
            </div>
            <p className="text-sm font-semibold text-gray-600 dark:text-gray-300">No se encontraron tickets</p>
            <p className="text-xs text-gray-400 dark:text-gray-500 mt-1">Prueba ajustando los filtros o reporta un nuevo caso</p>
          </div>
        ) : (
          <div className="flex flex-col gap-3">
            <AnimatePresence>
              {tickets.map((t, i) => (
                <TicketCard key={t.id} ticket={t} index={i}
                  onGestionar={handleGestionar} onAsignar={handleAsignar} />
              ))}
            </AnimatePresence>
          </div>
        )}

        {/* ── Paginación ─────────────────────────────────────────────────── */}
        {paginacion.paginas > 1 && (
          <div className="flex items-center justify-between pt-2">
            <p className="text-xs text-gray-400 dark:text-gray-500">
              {paginacion.total} resultado{paginacion.total !== 1 ? 's' : ''}
              {' · '}página {paginacion.pagina} de {paginacion.paginas}
            </p>
            <div className="flex items-center gap-1.5">
              <button
                disabled={paginacion.pagina <= 1 || isLoading}
                onClick={() => irAPagina(paginacion.pagina - 1)}
                className="h-8 w-8 flex items-center justify-center rounded-lg border border-gray-200 dark:border-gray-700 text-gray-500 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-800 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
              >
                <ChevronLeftIcon className="w-4 h-4" />
              </button>

              {/* Páginas visibles */}
              {getPaginas(paginacion.pagina, paginacion.paginas).map((p, i) =>
                p === '...'
                  ? <span key={`dots-${i}`} className="px-1 text-xs text-gray-400">…</span>
                  : (
                    <button key={p}
                      onClick={() => irAPagina(Number(p))}
                      disabled={isLoading}
                      className={`h-8 min-w-[32px] px-2 rounded-lg text-xs font-semibold transition-colors ${
                        paginacion.pagina === p
                          ? 'bg-blue-600 text-white border border-blue-600'
                          : 'border border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-800'
                      }`}
                    >
                      {p}
                    </button>
                  )
              )}

              <button
                disabled={paginacion.pagina >= paginacion.paginas || isLoading}
                onClick={() => irAPagina(paginacion.pagina + 1)}
                className="h-8 w-8 flex items-center justify-center rounded-lg border border-gray-200 dark:border-gray-700 text-gray-500 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-800 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
              >
                <ChevronRightIcon className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

      </motion.div>

      <NuevoTicketModal isOpen={modalOpen} onClose={() => setModalOpen(false)}
        onSuccess={handleCreado} onError={msg => showToast('error', 'Error', msg)} />

      <AsignarTicketModal
        isOpen={asignarOpen}
        ticket={ticketActivo}
        colaboradores={colaboradores}
        onClose={() => setAsignarOpen(false)}
        onSuccess={handleAsignado}
        onError={msg => showToast('error', 'Error', msg)}
      />

      <GestionarTicketModal
        isOpen={gestionarOpen}
        ticket={ticketActivo}
        gestiones={gestiones}
        onClose={() => setGestionarOpen(false)}
        onGuardarGestion={handleGuardarGestion}
      />
    </>
  );
};

// ─── TicketCard ───────────────────────────────────────────────────────────────

const TicketCard: React.FC<{
  ticket: TicketResponse;
  index: number;
  onGestionar: (t: TicketResponse) => void;
  onAsignar: (t: TicketResponse) => void;
}> = ({ ticket, index, onGestionar, onAsignar }) => {
  const propuesto = ticket.id_estado === 1;
  const esExterno = ticket.id_origen === 2;

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.97 }}
      transition={{ delay: index * 0.04, duration: 0.22 }}
      className="group relative bg-white dark:bg-gray-900 rounded-2xl border border-gray-200/80 dark:border-gray-700/80 hover:border-gray-300 dark:hover:border-gray-600 hover:shadow-[0_4px_24px_-4px_rgba(0,0,0,0.08)] dark:hover:shadow-[0_4px_24px_-4px_rgba(0,0,0,0.3)] transition-all duration-200 overflow-hidden"
    >
      <div className="absolute left-0 top-0 bottom-0 w-[3px] rounded-l-2xl"
        style={{ backgroundColor: ticket.color_nivel }} />

      <div className="pl-5 pr-5 pt-4 pb-4 flex flex-col gap-0">

        {/* Fila 1: número + badges + origen */}
        <div className="flex items-center justify-between gap-3 mb-3">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="font-mono text-[11px] font-bold text-gray-400 dark:text-gray-500 tracking-widest bg-gray-50 dark:bg-gray-800 px-2 py-0.5 rounded-md border border-gray-200 dark:border-gray-700">
              #{String(ticket.id).padStart(5, '0')}
            </span>
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold tracking-wide"
              style={{ backgroundColor: ticket.color_nivel + '18', color: ticket.color_nivel }}>
              <span className="w-1.5 h-1.5 rounded-full flex-shrink-0" style={{ backgroundColor: ticket.color_nivel }} />
              {ticket.nivel}
            </span>
            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold tracking-wide"
              style={{ backgroundColor: ticket.color_estado + '18', color: ticket.color_estado }}>
              {ticket.estado}
            </span>
          </div>
          {esExterno && (
            <span className="inline-flex items-center gap-1 text-[11px] font-medium text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-900/20 px-2.5 py-0.5 rounded-full border border-amber-200 dark:border-amber-800/50 flex-shrink-0">
              <BuildingOfficeIcon className="w-3 h-3" />
              Proveedor
            </span>
          )}
        </div>

        {/* Título */}
        <h3 className="text-sm font-semibold text-gray-800 dark:text-gray-100 leading-snug line-clamp-1 mb-1.5">
          {ticket.titulo}
        </h3>

        {/* Descripción */}
        {ticket.descripcion && (
          <p className="text-xs text-gray-500 dark:text-gray-400 leading-relaxed line-clamp-2 mb-3">
            {ticket.descripcion}
          </p>
        )}

        {/* Footer */}
        <div className="flex items-center justify-between gap-3 pt-3 border-t border-gray-100 dark:border-gray-800">
          <div className="flex items-center gap-4 min-w-0">
            <span className="flex items-center gap-1.5 text-[11px] text-gray-400 dark:text-gray-500 min-w-0">
              <UserIcon className="w-3.5 h-3.5 flex-shrink-0 text-gray-300 dark:text-gray-600" />
              <span className="truncate font-medium">{ticket.contacto_nombre || '—'}</span>
            </span>
            {ticket.created_at && (
              <span className="hidden sm:flex items-center gap-1.5 text-[11px] text-gray-400 dark:text-gray-500 flex-shrink-0">
                <CalendarIcon className="w-3.5 h-3.5 flex-shrink-0 text-gray-300 dark:text-gray-600" />
                {fmtDate(ticket.created_at)}
              </span>
            )}
          </div>

          <div className="flex items-center gap-2 flex-shrink-0">
            <AnimatePresence>
              {propuesto && (
                <motion.button
                  initial={{ opacity: 0, scale: 0.85, x: 8 }}
                  animate={{ opacity: 1, scale: 1, x: 0 }}
                  exit={{ opacity: 0, scale: 0.85, x: 8 }}
                  transition={{ duration: 0.18, type: 'spring', stiffness: 340, damping: 24 }}
                  whileTap={{ scale: 0.96 }}
                  onClick={() => onAsignar(ticket)}
                  className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg text-xs font-semibold transition-all duration-150
                    bg-emerald-50 dark:bg-emerald-900/25 text-emerald-700 dark:text-emerald-400
                    border border-emerald-200 dark:border-emerald-700/60
                    hover:bg-emerald-600 hover:text-white hover:border-emerald-600 dark:hover:bg-emerald-600 dark:hover:text-white dark:hover:border-emerald-600
                    shadow-sm hover:shadow-emerald-200/60 dark:hover:shadow-emerald-900/40 hover:shadow-md"
                >
                  <UserPlusIcon className="w-3.5 h-3.5" />
                  Asignar
                </motion.button>
              )}
            </AnimatePresence>

            <motion.button
              whileTap={{ scale: 0.96 }}
              onClick={() => onGestionar(ticket)}
              className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg text-xs font-semibold transition-all duration-150
                bg-gray-50 dark:bg-gray-800 text-gray-600 dark:text-gray-400
                border border-gray-200 dark:border-gray-700
                hover:bg-blue-600 hover:text-white hover:border-blue-600 dark:hover:bg-blue-600 dark:hover:text-white dark:hover:border-blue-600
                shadow-sm hover:shadow-blue-200/60 dark:hover:shadow-blue-900/40 hover:shadow-md"
            >
              <WrenchScrewdriverIcon className="w-3.5 h-3.5" />
              Gestionar
            </motion.button>
          </div>
        </div>
      </div>
    </motion.div>
  );
};

// ─── IndicadorCard ────────────────────────────────────────────────────────────

const IndicadorCard: React.FC<{
  icon: React.ReactNode;
  label: string;
  valor: number;
  color: string;
}> = ({ icon, label, valor, color }) => (
  <div className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl p-3 flex items-center gap-3">
    <div className="w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0"
      style={{ backgroundColor: color + '18', color }}>
      {icon}
    </div>
    <div>
      <p className="text-lg font-bold tabular-nums leading-none" style={{ color }}>{valor}</p>
      <p className="text-xs text-gray-400 dark:text-gray-500 mt-0.5">{label}</p>
    </div>
  </div>
);

// ─── Sub-components ───────────────────────────────────────────────────────────

const Fg: React.FC<{ label: string; children: React.ReactNode }> = ({ label, children }) => (
  <div className="flex flex-col gap-1.5">
    <span className="text-xs font-medium text-gray-500 dark:text-gray-400 leading-none">{label}</span>
    {children}
  </div>
);

// ─── Helpers ─────────────────────────────────────────────────────────────────

const fi = [
  'h-8 px-3 text-sm rounded-lg border',
  'border-gray-300 dark:border-gray-600',
  'bg-white dark:bg-gray-800',
  'text-gray-800 dark:text-gray-100',
  'focus:outline-none focus:ring-2 focus:ring-blue-500/25 focus:border-blue-500',
  'transition-colors',
].join(' ');

const fmtDate = (raw: string) => {
  if (!raw) return '—';
  try {
    return new Intl.DateTimeFormat('es-CO', { day: '2-digit', month: 'short', year: 'numeric' }).format(new Date(raw));
  } catch { return raw; }
};

/** Genera el array de páginas visibles con "..." para rangos grandes */
const getPaginas = (actual: number, total: number): (number | '...')[] => {
  const t = total || 0;
  const a = actual || 1;
  if (t <= 1) return [];
  if (t <= 7) return Array.from({ length: t }, (_, i) => i + 1);
  if (a <= 4) return [1, 2, 3, 4, 5, '...', t];
  if (a >= t - 3) return [1, '...', t - 4, t - 3, t - 2, t - 1, t];
  return [1, '...', a - 1, a, a + 1, '...', t];
};

export default TicketsPage;