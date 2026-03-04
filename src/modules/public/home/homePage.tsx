import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';

// ─── Pirámide 3D animada ──────────────────────────────────────────────────────
const PrismaCanvas = ({ size = 40 }: { size?: number }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const frameRef = useRef<number>(0);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d')!;
    const dpr = window.devicePixelRatio || 1;
    canvas.width = size * dpr;
    canvas.height = size * dpr;
    canvas.style.width = `${size}px`;
    canvas.style.height = `${size}px`;
    ctx.scale(dpr, dpr);

    const cx = size / 2;
    const cy = size * 0.58;
    const s  = size * 0.32; // base half-size
    const h  = size * 0.72; // pyramid height

    // Base vertices (square base) and apex
    const baseVerts = [
      { x: -s, y: 0, z: -s },
      { x:  s, y: 0, z: -s },
      { x:  s, y: 0, z:  s },
      { x: -s, y: 0, z:  s },
    ];
    const apex = { x: 0, y: -h, z: 0 };

    // Colors that match the site palette
    const faceColors = [
      { top: '#2563eb', bot: '#1e40af' },   // front  — blue-600 → blue-800
      { top: '#3b82f6', bot: '#1d4ed8' },   // right  — blue-500 → blue-700
      { top: '#1d4ed8', bot: '#1e3a8a' },   // back   — blue-700 → blue-900
      { top: '#60a5fa', bot: '#2563eb' },   // left   — blue-400 → blue-600
    ];
    const baseColor = { top: '#1e3a8a', bot: '#1e40af' };

    const project = (x: number, y: number, z: number, ry: number, rx: number) => {
      // rotate Y
      const cy_ = Math.cos(ry), sy_ = Math.sin(ry);
      const x1  = x * cy_ - z * sy_;
      const z1  = x * sy_ + z * cy_;
      // rotate X
      const cx_ = Math.cos(rx), sx_ = Math.sin(rx);
      const y1  = y * cx_ - z1 * sx_;
      const z2  = y * sx_ + z1 * cx_;
      const fov = size * 3.2;
      const sc  = fov / (fov + z2 + size * 0.5);
      return { px: cx + x1 * sc, py: cy + y1 * sc, z: z2 };
    };

    const fillFace = (pts: {px:number,py:number}[], c: {top:string,bot:string}, alpha: number) => {
      if (pts.length < 3) return;
      const ys = pts.map(p => p.py);
      const minY = Math.min(...ys), maxY = Math.max(...ys);
      const grd = ctx.createLinearGradient(pts[0].px, minY, pts[0].px, maxY);
      grd.addColorStop(0, hexAlpha(c.top, alpha));
      grd.addColorStop(1, hexAlpha(c.bot, alpha));
      ctx.beginPath();
      ctx.moveTo(pts[0].px, pts[0].py);
      pts.slice(1).forEach(p => ctx.lineTo(p.px, p.py));
      ctx.closePath();
      ctx.fillStyle = grd;
      ctx.fill();
      // edge
      ctx.strokeStyle = `rgba(255,255,255,${alpha * 0.18})`;
      ctx.lineWidth = 0.7;
      ctx.stroke();
    };

    const hexAlpha = (hex: string, a: number) => {
      const r = parseInt(hex.slice(1,3),16);
      const g = parseInt(hex.slice(3,5),16);
      const b = parseInt(hex.slice(5,7),16);
      return `rgba(${r},${g},${b},${a})`;
    };

    // Smooth easing
    const easeInOutQuart = (t: number) =>
      t < 0.5 ? 8 * t ** 4 : 1 - (-2 * t + 2) ** 4 / 2;

    // State machine for organic motion
    let baseRY  = -0.4;
    let baseRX  = 0.32;
    let velRY   = 0.006;
    let velRX   = 0.0;
    let phase   = 0;   // 0=drift, 1=wind-up, 2=spin, 3=settle
    let phaseT  = 0;
    let spinStartRY = 0;
    let nextSpin = 180 + Math.floor(Math.random() * 80);
    let frame   = 0;

    const SPIN_WINDUP  = 35;
    const SPIN_FRAMES  = 75;
    const SPIN_SETTLE  = 40;

    const animate = () => {
      frame++;
      ctx.clearRect(0, 0, size, size);

      if (phase === 0) {
        // gentle drift
        baseRY += velRY;
        baseRX  = 0.30 + Math.sin(frame * 0.009) * 0.10;
        if (frame >= nextSpin) { phase = 1; phaseT = 0; spinStartRY = baseRY; }
      } else if (phase === 1) {
        // wind-up: tiny slow-down before spin
        phaseT++;
        const p = phaseT / SPIN_WINDUP;
        const e = easeInOutQuart(p);
        velRY = 0.006 - e * 0.004; // slow slightly
        baseRY += velRY;
        baseRX  = 0.30 + Math.sin(frame * 0.009) * 0.10;
        if (phaseT >= SPIN_WINDUP) { phase = 2; phaseT = 0; spinStartRY = baseRY; }
      } else if (phase === 2) {
        // dramatic spin: accelerate then decelerate over full rotation
        phaseT++;
        const p = phaseT / SPIN_FRAMES;
        const e = easeInOutQuart(p);
        baseRY  = spinStartRY + e * Math.PI * 2;
        baseRX  = 0.30 + Math.sin(p * Math.PI) * 0.38; // dip forward mid-spin
        if (phaseT >= SPIN_FRAMES) { phase = 3; phaseT = 0; velRY = 0.006; }
      } else if (phase === 3) {
        // settle back
        phaseT++;
        const p = phaseT / SPIN_SETTLE;
        const e = easeInOutQuart(p);
        baseRY += velRY;
        baseRX  = (0.30 + Math.sin(frame * 0.009) * 0.10);
        if (phaseT >= SPIN_SETTLE) {
          phase = 0;
          nextSpin = frame + 200 + Math.floor(Math.random() * 100);
        }
      }

      const ry = baseRY, rx = baseRX;
      const apexP = project(apex.x, apex.y, apex.z, ry, rx);
      const baseP = baseVerts.map(v => project(v.x, v.y, v.z, ry, rx));

      // Build triangular faces (apex + edge of base)
      const triangles = baseVerts.map((_, i) => {
        const a = baseP[i];
        const b = baseP[(i + 1) % 4];
        const cross = (b.px - a.px) * (apexP.py - a.py) - (b.py - a.py) * (apexP.px - a.px);
        const zAvg  = (a.z + b.z + apexP.z) / 3;
        // fake diffuse light
        const nx = (b.py - a.py) * (apexP.z - a.z) - (b.py - a.py) * (apexP.z - a.z);
        const light = 0.65 + (i % 2) * 0.2;
        return { pts: [apexP, a, b], color: faceColors[i], zAvg, visible: cross < 0, light };
      });

      // Base face
      const baseCross = (() => {
        const a = baseP[0], b = baseP[1], c = baseP[2];
        return (b.px-a.px)*(c.py-a.py)-(b.py-a.py)*(c.px-a.px);
      })();
      const baseZAvg = baseP.reduce((s,p)=>s+p.z,0)/4;

      const allFaces: {draw:()=>void, zAvg:number}[] = [];

      triangles.forEach(f => {
        allFaces.push({
          zAvg: f.zAvg,
          draw: () => { if (!f.visible) return; fillFace(f.pts.map(p=>({px:p.px,py:p.py})), f.color, f.light); }
        });
      });

      allFaces.push({
        zAvg: baseZAvg,
        draw: () => {
          if (baseCross >= 0) return;
          fillFace(baseP.map(p=>({px:p.px,py:p.py})), baseColor, 0.7);
        }
      });

      allFaces.sort((a,b) => b.zAvg - a.zAvg);
      allFaces.forEach(f => f.draw());

      // Specular glint on apex
      const glintA = 0.5 + 0.5 * Math.sin(frame * 0.04);
      ctx.beginPath();
      ctx.arc(apexP.px, apexP.py, 1.2, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(255,255,255,${glintA * 0.8})`;
      ctx.fill();

      frameRef.current = requestAnimationFrame(animate);
    };

    frameRef.current = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(frameRef.current);
  }, [size]);

  return <canvas ref={canvasRef} style={{ display: 'block' }} />;
};

// ─── Component ────────────────────────────────────────────────────────────────
const Index = () => {
  const navigate = useNavigate();
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [formData, setFormData] = useState({ nombre: '', email: '', empresa: '', mensaje: '' });
  const [openFaq, setOpenFaq] = useState<number | null>(null);

  const navLinks = [
    { name: 'Inicio', href: '#inicio' },
    { name: 'Soluciones', href: '#soluciones' },
    { name: 'Módulos', href: '#modulos' },
    { name: 'Testimonios', href: '#testimonios' },
    { name: 'Contacto', href: '#contacto' },
  ];

  const stats = [
    { valor: '30%+', label: 'Menos tareas' },
    { valor: '1', label: 'Plataforma' },
    { valor: 'Rápida', label: 'Implementación' },
    { valor: '24/7', label: 'Operación' },
  ];

  const beneficios = [
    { icon: (<svg className="w-7 h-7" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M4 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2V6zM14 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V6zM4 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2v-2zM14 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z" /></svg>), titulo: 'Gestión Centralizada', descripcion: 'Unifica todos tus procesos en una sola plataforma intuitiva y poderosa.', color: 'from-blue-500 to-blue-600' },
    { icon: (<svg className="w-7 h-7" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M13 10V3L4 14h7v7l9-11h-7z" /></svg>), titulo: 'Automatización Inteligente', descripcion: 'Reduce tareas manuales con flujos automatizados que trabajan por ti.', color: 'from-amber-500 to-orange-500' },
    { icon: (<svg className="w-7 h-7" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M4 5a1 1 0 011-1h14a1 1 0 011 1v2a1 1 0 01-1 1H5a1 1 0 01-1-1V5zM4 13a1 1 0 011-1h6a1 1 0 011 1v6a1 1 0 01-1 1H5a1 1 0 01-1-1v-6zM16 13a1 1 0 011-1h2a1 1 0 011 1v6a1 1 0 01-1 1h-2a1 1 0 01-1-1v-6z" /></svg>), titulo: 'Escalabilidad Modular', descripcion: 'Crece a tu ritmo activando módulos según tus necesidades.', color: 'from-emerald-500 to-teal-500' },
    { icon: (<svg className="w-7 h-7" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" /></svg>), titulo: 'Seguridad Avanzada', descripcion: 'Protección de datos con los más altos estándares de seguridad.', color: 'from-violet-500 to-purple-600' },
  ];

  const modulos = [
    { nombre: 'Ventas', descripcion: 'Controla y optimiza tu proceso comercial.', icon: (<svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8V7m0 1v8m0 0v1m9-5a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>), color: 'bg-blue-500' },
    { nombre: 'Facturación', descripcion: 'Facturación electrónica integrada y automática.', icon: (<svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 14l6-6m0 0l-6-6m6 6H3" /></svg>), color: 'bg-emerald-500' },
    { nombre: 'Inventario', descripcion: 'Stock y movimientos en tiempo real.', icon: (<svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M20 13V7a2 2 0 00-2-2H6a2 2 0 00-2 2v6m16 0l-8 5-8-5m16 0v6a2 2 0 01-2 2H6a2 2 0 01-2-2v-6" /></svg>), color: 'bg-indigo-500' },
    { nombre: 'Contabilidad', descripcion: 'Finanzas claras y centralizadas.', icon: (<svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M3 10h18M7 15h10M5 6h14a2 2 0 012 2v8a2 2 0 01-2 2H5a2 2 0 01-2-2V8a2 2 0 012-2z" /></svg>), color: 'bg-cyan-500' },
    { nombre: 'CRM', descripcion: 'Clientes, oportunidades y seguimiento.', icon: (<svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M17 20h5v-2a3 3 0 00-5.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M12 12a4 4 0 100-8 4 4 0 000 8z" /></svg>), color: 'bg-purple-500' },
    { nombre: 'Talento Humano', descripcion: 'Gestión simple de tu equipo.', icon: (<svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 14a4 4 0 100-8 4 4 0 000 8zM6 20v-1a6 6 0 0112 0v1" /></svg>), color: 'bg-pink-500' },
  ];

  const pasos = [
    { numero: '01', titulo: 'Elige tus módulos', descripcion: 'Selecciona solo los módulos que tu negocio necesita.', icon: '🧩' },
    { numero: '02', titulo: 'Registra tu cuenta', descripcion: 'Crea tu cuenta en menos de 2 minutos sin tarjeta de crédito.', icon: '👤' },
    { numero: '03', titulo: 'Configura tu espacio', descripcion: 'Personaliza flujos de trabajo según tus procesos.', icon: '⚙️' },
    { numero: '04', titulo: 'Escala sin límites', descripcion: 'Añade módulos y usuarios cuando lo necesites.', icon: '🚀' },
  ];

  const testimonios = [
    { nombre: 'María García', cargo: 'CEO, TechStart', avatar: 'MG', testimonio: 'Implementar este ecosistema transformó completamente nuestra operación. Redujimos costos operativos en un 40% en solo 3 meses.', rating: 5 },
    { nombre: 'Carlos Rodríguez', cargo: 'Director de Operaciones, Logística Express', avatar: 'CR', testimonio: 'La modularidad es increíble. Empezamos con finanzas y CRM, y ahora usamos 5 módulos. El soporte técnico es excepcional.', rating: 5 },
    { nombre: 'Ana Martínez', cargo: 'CFO, Grupo Industrial Norte', avatar: 'AM', testimonio: 'Por fin tenemos visibilidad en tiempo real de toda la operación. Los reportes automatizados nos ahorran 20 horas semanales.', rating: 5 },
  ];

  const faqs = [
    { pregunta: '¿Cuánto tiempo toma implementar el ecosistema?', respuesta: 'La implementación básica toma entre 1-2 semanas dependiendo de la complejidad. Ofrecemos acompañamiento completo durante todo el proceso de onboarding.' },
    { pregunta: '¿Puedo integrar con sistemas que ya uso?', respuesta: 'Sí, contamos con APIs abiertas y conectores pre-construidos para las principales herramientas del mercado. Nuestro equipo puede desarrollar integraciones personalizadas.' },
    { pregunta: '¿Qué pasa si necesito un módulo que no existe?', respuesta: 'Desarrollamos módulos personalizados según las necesidades específicas de tu negocio. Contáctanos para evaluar tu caso.' },
    { pregunta: '¿Mis datos están seguros?', respuesta: 'Utilizamos encriptación de grado bancario, servidores con certificación ISO 27001, y cumplimos con GDPR y regulaciones locales de protección de datos.' },
    { pregunta: '¿Ofrecen periodo de prueba?', respuesta: 'Sí, ofrecemos 14 días de prueba gratuita con acceso completo a todos los módulos. No se requiere tarjeta de crédito.' },
  ];

  const tecnologia = [
    { titulo: 'Alto Rendimiento', descripcion: 'Optimizado para millones de transacciones simultáneas.', icon: (<svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M13 10V3L4 14h7v7l9-11h-7z" /></svg>) },
    { titulo: 'Arquitectura Cloud', descripcion: 'Infraestructura distribuida globalmente.', icon: (<svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M3 15a4 4 0 004 4h9a5 5 0 10-.1-9.999 5.002 5.002 0 10-9.78 2.096A4.001 4.001 0 003 15z" /></svg>) },
    { titulo: 'Seguridad Bancaria', descripcion: 'Encriptación end-to-end y certificación ISO 27001.', icon: (<svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" /></svg>) },
    { titulo: 'Uptime 99.99%', descripcion: 'SLA garantizado con monitoreo 24/7.', icon: (<svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>) },
  ];

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    alert('¡Gracias por contactarnos! Te responderemos pronto.');
    setFormData({ nombre: '', email: '', empresa: '', mensaje: '' });
  };

  return (
    <div className="min-h-screen bg-white overflow-x-hidden">
      {/* Animated Background Elements */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden">
        <div className="absolute top-20 left-10 w-72 h-72 bg-blue-400/10 rounded-full blur-3xl animate-pulse"></div>
        <div className="absolute top-40 right-20 w-96 h-96 bg-emerald-400/10 rounded-full blur-3xl animate-pulse" style={{ animationDelay: '1s' }}></div>
        <div className="absolute bottom-40 left-1/3 w-80 h-80 bg-purple-400/10 rounded-full blur-3xl animate-pulse" style={{ animationDelay: '2s' }}></div>
      </div>

      {/* ── HEADER ─────────────────────────────────────────────────────────── */}
      <header className="fixed top-0 left-0 right-0 z-50 bg-white/80 backdrop-blur-xl border-b border-gray-100/50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16 lg:h-20">

            {/* Wordmark con pirámide 3D */}
            <a href="#inicio" className="flex items-center gap-2.5 group">
              <div className="relative flex-shrink-0">
                <div className="absolute inset-0 rounded-xl bg-blue-500/20 blur-md scale-125 opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
                <div className="relative w-10 h-10 flex items-center justify-center">
                  <PrismaCanvas size={40} />
                </div>
              </div>
              <span className="text-xl font-bold tracking-tight bg-gradient-to-r from-gray-900 via-blue-800 to-gray-900 bg-clip-text text-transparent">
                Prismar
              </span>
            </a>

            {/* Nav */}
            <nav className="hidden lg:flex items-center gap-1">
              {navLinks.map(l => (
                <a key={l.name} href={l.href} className="text-gray-600 hover:text-blue-600 hover:bg-blue-50 px-4 py-2 rounded-lg transition-all font-medium">
                  {l.name}
                </a>
              ))}
            </nav>

            {/* Actions */}
            <div className="hidden lg:flex items-center gap-3">
              <button onClick={() => navigate('/login')} className="text-gray-600 hover:text-blue-600 px-4 py-2 font-medium transition-colors">
                Iniciar sesión
              </button>
              <button onClick={() => navigate('/onboarding')} className="bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 text-white px-6 py-2.5 rounded-xl font-medium transition-all shadow-lg shadow-blue-600/30 hover:shadow-blue-600/50 hover:-translate-y-0.5">
                Comenzar gratis
              </button>
            </div>

            {/* Mobile toggle */}
            <button className="lg:hidden p-2 text-gray-900 hover:bg-gray-100 rounded-lg" onClick={() => setIsMenuOpen(!isMenuOpen)}>
              {isMenuOpen
                ? (<svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>)
                : (<svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" /></svg>)
              }
            </button>
          </div>
        </div>

        {isMenuOpen && (
          <div className="lg:hidden bg-white/95 backdrop-blur-xl border-b border-gray-100">
            <nav className="max-w-7xl mx-auto px-4 py-4 flex flex-col gap-2">
              {navLinks.map(l => (
                <a key={l.name} href={l.href} className="text-gray-600 hover:text-blue-600 hover:bg-blue-50 px-4 py-3 rounded-lg transition-all font-medium" onClick={() => setIsMenuOpen(false)}>
                  {l.name}
                </a>
              ))}
              <hr className="my-2 border-gray-100" />
              <button className="text-gray-600 hover:text-blue-600 px-4 py-3 font-medium text-left">Iniciar sesión</button>
              <button className="bg-gradient-to-r from-blue-600 to-blue-700 text-white px-6 py-3 rounded-xl font-medium mt-2">Comenzar gratis</button>
            </nav>
          </div>
        )}
      </header>

      {/* ── HERO ───────────────────────────────────────────────────────────── */}
      <section id="inicio" className="relative pt-32 lg:pt-40 pb-20 lg:pb-32">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          <div className="grid lg:grid-cols-2 gap-12 lg:gap-20 items-center">
            <div className="text-center lg:text-left">
              <div className="inline-flex items-center gap-2 bg-gradient-to-r from-blue-50 to-emerald-50 border border-blue-100 text-blue-700 px-4 py-2 rounded-full text-sm font-medium mb-6">
                <span className="relative flex h-2 w-2">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-blue-400 opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-blue-600"></span>
                </span>
                Plataforma empresarial #1 en Latinoamérica
              </div>
              <h1 className="text-4xl sm:text-5xl lg:text-6xl xl:text-7xl font-bold text-gray-900 leading-[1.1] mb-6">
                Visualiza,{' '}
                <span className="bg-gradient-to-r from-blue-600 via-blue-700 to-emerald-600 bg-clip-text text-transparent">
                  tu empresa desde todos los ángulos
                </span>
              </h1>
              <p className="text-lg lg:text-xl text-gray-600 mb-8 max-w-xl mx-auto lg:mx-0 leading-relaxed">
                Prismar transforma tus procesos en un sistema conectado que te permite analizar, automatizar y optimizar cada área con claridad total.
              </p>
              <div className="flex flex-col sm:flex-row gap-4 justify-center lg:justify-start mb-12">
                <button className="group bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 text-white px-8 py-4 rounded-xl font-semibold text-lg transition-all shadow-xl shadow-blue-600/30 hover:shadow-2xl hover:shadow-blue-600/40 hover:-translate-y-1 flex items-center justify-center gap-2">
                  Comenzar gratis
                  <svg className="w-5 h-5 group-hover:translate-x-1 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 8l4 4m0 0l-4 4m4-4H3" /></svg>
                </button>
                <button className="group border-2 border-gray-200 hover:border-blue-300 bg-white hover:bg-blue-50 text-gray-700 hover:text-blue-700 px-8 py-4 rounded-xl font-semibold text-lg transition-all flex items-center justify-center gap-2">
                  <div className="w-10 h-10 rounded-full bg-gradient-to-br from-blue-100 to-blue-50 flex items-center justify-center group-hover:from-blue-200 group-hover:to-blue-100 transition-colors">
                    <svg className="w-5 h-5 text-blue-600" fill="currentColor" viewBox="0 0 24 24"><path d="M8 5v14l11-7z" /></svg>
                  </div>
                  Ver demostración
                </button>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-6 lg:gap-8">
                {stats.map((stat, i) => (
                  <div key={i} className="text-center lg:text-left">
                    <div className="text-2xl lg:text-3xl font-bold bg-gradient-to-r from-gray-900 to-gray-700 bg-clip-text text-transparent">{stat.valor}</div>
                    <div className="text-sm text-gray-500">{stat.label}</div>
                  </div>
                ))}
              </div>
            </div>

            {/* Hero Visual */}
            <div className="relative">
              <div className="relative bg-gradient-to-br from-gray-50 to-white rounded-3xl shadow-2xl border border-gray-100 p-6 lg:p-8">
                <div className="flex items-center gap-2 mb-6 pb-4 border-b border-gray-100">
                  <div className="flex gap-1.5">
                    <div className="w-3 h-3 rounded-full bg-red-400"></div>
                    <div className="w-3 h-3 rounded-full bg-amber-400"></div>
                    <div className="w-3 h-3 rounded-full bg-emerald-400"></div>
                  </div>
                  <div className="flex-1 mx-4">
                    <div className="bg-gray-100 rounded-lg h-8 flex items-center px-3">
                      <svg className="w-4 h-4 text-gray-400 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" /></svg>
                      <span className="text-sm text-gray-400">app.prismar.io/dashboard</span>
                    </div>
                  </div>
                </div>
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <div className="h-6 bg-gray-200 rounded w-32"></div>
                    <div className="flex gap-2">
                      <div className="h-8 w-8 bg-blue-100 rounded-lg"></div>
                      <div className="h-8 w-8 bg-gray-100 rounded-lg"></div>
                    </div>
                  </div>
                  <div className="grid grid-cols-3 gap-3">
                    {[
                      { color: 'from-blue-500 to-blue-600', label: 'Ventas', value: '$48.2K' },
                      { color: 'from-emerald-500 to-teal-500', label: 'Usuarios', value: '2,847' },
                      { color: 'from-violet-500 to-purple-600', label: 'Tareas', value: '94%' },
                    ].map((card, i) => (
                      <div key={i} className="bg-white rounded-xl p-4 border border-gray-100 shadow-sm">
                        <div className={`w-8 h-8 rounded-lg bg-gradient-to-br ${card.color} mb-2`}></div>
                        <div className="text-xs text-gray-500">{card.label}</div>
                        <div className="text-lg font-bold text-gray-900">{card.value}</div>
                      </div>
                    ))}
                  </div>
                  <div className="bg-white rounded-xl p-4 border border-gray-100">
                    <div className="flex justify-between items-end h-24">
                      {[40, 65, 45, 80, 55, 70, 85, 60, 75, 90, 65, 80].map((height, i) => (
                        <div key={i} className="w-4 lg:w-6 bg-gradient-to-t from-blue-500 to-blue-400 rounded-t" style={{ height: `${height}%` }}></div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
              <div className="absolute -top-4 -right-4 lg:-right-8 bg-white rounded-xl p-4 shadow-xl border border-gray-100 animate-bounce" style={{ animationDuration: '3s' }}>
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-gradient-to-br from-emerald-400 to-emerald-600 flex items-center justify-center text-white">
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6" /></svg>
                  </div>
                  <div>
                    <p className="text-sm font-bold text-gray-900">+127%</p>
                    <p className="text-xs text-gray-500">Productividad</p>
                  </div>
                </div>
              </div>
              <div className="absolute -bottom-4 -left-4 lg:-left-8 bg-white rounded-xl p-4 shadow-xl border border-gray-100 animate-bounce" style={{ animationDuration: '4s', animationDelay: '1s' }}>
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-gradient-to-br from-blue-400 to-blue-600 flex items-center justify-center">
                    <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" /></svg>
                  </div>
                  <div>
                    <p className="text-sm font-bold text-gray-900">Sistema activo</p>
                    <p className="text-xs text-gray-500">Operando 24/7</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── SOLUCIONES ─────────────────────────────────────────────────────── */}
      <section id="soluciones" className="py-20 lg:py-32 bg-white relative">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <span className="inline-block text-blue-600 font-semibold text-sm uppercase tracking-wider bg-blue-50 px-4 py-1 rounded-full mb-4">Soluciones</span>
            <h2 className="text-3xl lg:text-5xl font-bold text-gray-900 mb-6">Todo lo que necesitas para crecer</h2>
            <p className="text-gray-600 text-lg lg:text-xl max-w-3xl mx-auto">Herramientas diseñadas para impulsar la productividad y el crecimiento de tu organización.</p>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6 lg:gap-8">
            {beneficios.map((b, i) => (
              <div key={i} className="group relative p-8 rounded-2xl bg-white border border-gray-100 hover:border-transparent hover:shadow-2xl transition-all duration-500 overflow-hidden">
                <div className={`absolute inset-0 bg-gradient-to-br ${b.color} opacity-0 group-hover:opacity-5 transition-opacity duration-500`}></div>
                <div className={`w-14 h-14 bg-gradient-to-br ${b.color} text-white rounded-2xl flex items-center justify-center mb-6 shadow-lg group-hover:scale-110 transition-transform duration-300`}>{b.icon}</div>
                <h3 className="text-xl font-bold text-gray-900 mb-3">{b.titulo}</h3>
                <p className="text-gray-600 leading-relaxed">{b.descripcion}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── MÓDULOS ────────────────────────────────────────────────────────── */}
      <section id="modulos" className="py-20 lg:py-32 bg-gradient-to-b from-gray-50 to-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <span className="inline-block text-blue-600 font-semibold text-sm uppercase tracking-wider bg-blue-50 px-4 py-1 rounded-full mb-4">Ecosistema Modular</span>
            <h2 className="text-3xl lg:text-5xl font-bold text-gray-900 mb-6">Activa solo lo que necesitas</h2>
            <p className="text-gray-600 text-lg lg:text-xl max-w-3xl mx-auto">Cada módulo se integra perfectamente, creando un ecosistema personalizado para tu negocio.</p>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {modulos.map((m, i) => (
              <div key={i} className="group bg-white rounded-2xl p-6 border border-gray-100 hover:border-gray-200 hover:shadow-xl transition-all duration-300 cursor-pointer">
                <div className="flex items-start gap-4">
                  <div className={`${m.color} text-white w-12 h-12 rounded-xl flex items-center justify-center flex-shrink-0 group-hover:scale-110 transition-transform`}>{m.icon}</div>
                  <div className="flex-1">
                    <h3 className="text-lg font-bold text-gray-900 mb-2 group-hover:text-blue-600 transition-colors">{m.nombre}</h3>
                    <p className="text-gray-600 text-sm mb-4">{m.descripcion}</p>
                    <button className="text-blue-600 font-medium text-sm flex items-center gap-1 group-hover:gap-2 transition-all">
                      Explorar
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" /></svg>
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
          <div className="text-center mt-12">
            <p className="text-gray-500 mb-4">¿Necesitas algo específico?</p>
            <button className="text-blue-600 font-semibold hover:text-blue-700 transition-colors inline-flex items-center gap-2">
              Solicitar módulo personalizado
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 8l4 4m0 0l-4 4m4-4H3" /></svg>
            </button>
          </div>
        </div>
      </section>

      {/* ── CÓMO FUNCIONA ──────────────────────────────────────────────────── */}
      <section className="py-20 lg:py-32 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <span className="inline-block text-blue-600 font-semibold text-sm uppercase tracking-wider bg-blue-50 px-4 py-1 rounded-full mb-4">Cómo funciona</span>
            <h2 className="text-3xl lg:text-5xl font-bold text-gray-900 mb-6">Comienza en minutos</h2>
            <p className="text-gray-600 text-lg lg:text-xl max-w-2xl mx-auto">Un proceso simple para transformar la gestión de tu negocio.</p>
          </div>
          <div className="relative">
            <div className="hidden lg:block absolute top-24 left-[12%] right-[12%] h-1 bg-gradient-to-r from-blue-200 via-blue-400 to-blue-200 rounded-full"></div>
            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-8 lg:gap-6">
              {pasos.map((p, i) => (
                <div key={i} className="relative text-center group">
                  <div className="relative z-10 w-20 h-20 bg-gradient-to-br from-blue-600 to-blue-700 text-white rounded-2xl flex items-center justify-center mx-auto mb-6 text-3xl shadow-xl shadow-blue-600/30 group-hover:scale-110 group-hover:rotate-3 transition-all duration-300">{p.icon}</div>
                  <div className="text-sm font-bold text-blue-600 mb-2">{p.numero}</div>
                  <h3 className="text-xl font-bold text-gray-900 mb-3">{p.titulo}</h3>
                  <p className="text-gray-600">{p.descripcion}</p>
                </div>
              ))}
            </div>
          </div>
          <div className="text-center mt-16">
            <button className="group bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 text-white px-8 py-4 rounded-xl font-semibold text-lg transition-all shadow-xl shadow-blue-600/30 hover:shadow-2xl hover:shadow-blue-600/40 hover:-translate-y-1 inline-flex items-center gap-2">
              Comenzar ahora — es gratis
              <svg className="w-5 h-5 group-hover:translate-x-1 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 8l4 4m0 0l-4 4m4-4H3" /></svg>
            </button>
            <p className="text-sm text-gray-500 mt-4">No se requiere tarjeta de crédito</p>
          </div>
        </div>
      </section>

      {/* ── TESTIMONIOS ────────────────────────────────────────────────────── */}
      <section id="testimonios" className="py-20 lg:py-32 bg-gradient-to-b from-gray-50 to-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <span className="inline-block text-blue-600 font-semibold text-sm uppercase tracking-wider bg-blue-50 px-4 py-1 rounded-full mb-4">Testimonios</span>
            <h2 className="text-3xl lg:text-5xl font-bold text-gray-900 mb-6">Lo que dicen nuestros clientes</h2>
            <p className="text-gray-600 text-lg lg:text-xl max-w-2xl mx-auto">Empresas de todos los tamaños confían en nuestra plataforma para crecer.</p>
          </div>
          <div className="grid md:grid-cols-3 gap-8">
            {testimonios.map((t, i) => (
              <div key={i} className="bg-white rounded-2xl p-8 border border-gray-100 shadow-lg hover:shadow-xl transition-shadow">
                <div className="flex gap-1 mb-6">
                  {[...Array(t.rating)].map((_, j) => (
                    <svg key={j} className="w-5 h-5 text-amber-400" fill="currentColor" viewBox="0 0 20 20"><path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" /></svg>
                  ))}
                </div>
                <p className="text-gray-700 mb-6 leading-relaxed italic">"{t.testimonio}"</p>
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 rounded-full bg-gradient-to-br from-blue-500 to-blue-600 flex items-center justify-center text-white font-bold">{t.avatar}</div>
                  <div>
                    <p className="font-bold text-gray-900">{t.nombre}</p>
                    <p className="text-sm text-gray-500">{t.cargo}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── TECNOLOGÍA ─────────────────────────────────────────────────────── */}
      <section className="py-20 lg:py-32 bg-gray-900 text-white relative overflow-hidden">
        <div className="absolute inset-0 opacity-10">
          <div className="absolute inset-0" style={{ backgroundImage: 'radial-gradient(circle at 1px 1px, white 1px, transparent 0)', backgroundSize: '40px 40px' }}></div>
        </div>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          <div className="text-center mb-16">
            <span className="inline-block text-blue-400 font-semibold text-sm uppercase tracking-wider bg-blue-500/10 px-4 py-1 rounded-full mb-4">Tecnología</span>
            <h2 className="text-3xl lg:text-5xl font-bold mb-6">Infraestructura de clase mundial</h2>
            <p className="text-gray-400 text-lg lg:text-xl max-w-2xl mx-auto">Construido sobre tecnología moderna para garantizar el mejor rendimiento.</p>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-8">
            {tecnologia.map((item, i) => (
              <div key={i} className="text-center group">
                <div className="w-16 h-16 bg-gradient-to-br from-blue-500/20 to-blue-600/20 border border-blue-500/30 rounded-2xl flex items-center justify-center mx-auto mb-6 text-blue-400 group-hover:scale-110 group-hover:bg-blue-500/30 transition-all duration-300">{item.icon}</div>
                <h3 className="text-xl font-bold mb-2">{item.titulo}</h3>
                <p className="text-gray-400">{item.descripcion}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── FAQ ────────────────────────────────────────────────────────────── */}
      <section className="py-20 lg:py-32 bg-white">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <span className="inline-block text-blue-600 font-semibold text-sm uppercase tracking-wider bg-blue-50 px-4 py-1 rounded-full mb-4">FAQ</span>
            <h2 className="text-3xl lg:text-5xl font-bold text-gray-900 mb-6">Preguntas frecuentes</h2>
            <p className="text-gray-600 text-lg">Resolvemos tus dudas más comunes.</p>
          </div>
          <div className="space-y-4">
            {faqs.map((f, i) => (
              <div key={i} className="border border-gray-200 rounded-2xl overflow-hidden">
                <button onClick={() => setOpenFaq(openFaq === i ? null : i)} className="w-full flex items-center justify-between p-6 text-left bg-white hover:bg-gray-50 transition-colors">
                  <span className="font-semibold text-gray-900 pr-4">{f.pregunta}</span>
                  <svg className={`w-5 h-5 text-gray-500 flex-shrink-0 transition-transform duration-300 ${openFaq === i ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" /></svg>
                </button>
                <div className={`overflow-hidden transition-all duration-300 ${openFaq === i ? 'max-h-48' : 'max-h-0'}`}>
                  <p className="px-6 pb-6 text-gray-600">{f.respuesta}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── CTA BANNER ─────────────────────────────────────────────────────── */}
      <section className="py-20 lg:py-24 bg-gradient-to-r from-blue-600 via-blue-700 to-blue-800 relative overflow-hidden">
        <div className="absolute inset-0 opacity-20">
          <div className="absolute inset-0" style={{ backgroundImage: 'radial-gradient(circle at 1px 1px, white 1px, transparent 0)', backgroundSize: '32px 32px' }}></div>
        </div>
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center relative z-10">
          <h2 className="text-3xl lg:text-5xl font-bold text-white mb-6">¿Listo para transformar tu negocio?</h2>
          <p className="text-blue-100 text-lg lg:text-xl mb-10 max-w-2xl mx-auto">Únete a más de 500 empresas que ya optimizaron sus procesos con nuestra plataforma.</p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <button className="group bg-white text-blue-700 px-8 py-4 rounded-xl font-semibold text-lg transition-all shadow-xl hover:shadow-2xl hover:-translate-y-1 inline-flex items-center justify-center gap-2">
              Comenzar gratis
              <svg className="w-5 h-5 group-hover:translate-x-1 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 8l4 4m0 0l-4 4m4-4H3" /></svg>
            </button>
            <button className="border-2 border-white/30 hover:border-white/50 text-white px-8 py-4 rounded-xl font-semibold text-lg transition-all hover:bg-white/10">
              Hablar con ventas
            </button>
          </div>
        </div>
      </section>

      {/* ── CONTACTO ───────────────────────────────────────────────────────── */}
      <section id="contacto" className="py-20 lg:py-32 bg-gray-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid lg:grid-cols-2 gap-12 lg:gap-20">
            <div>
              <span className="inline-block text-blue-600 font-semibold text-sm uppercase tracking-wider bg-blue-50 px-4 py-1 rounded-full mb-4">Contacto</span>
              <h2 className="text-3xl lg:text-5xl font-bold text-gray-900 mb-6">Hablemos sobre tu ecosistema digital</h2>
              <p className="text-gray-600 text-lg mb-8">Cuéntanos sobre tu proyecto y te ayudaremos a encontrar la mejor solución para tu negocio.</p>
              <div className="space-y-6">
                {[
                  { label: 'Email', value: 'info@prismar.io', icon: 'M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z' },
                  { label: 'Teléfono', value: '+57 3217815529', icon: 'M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z' },
                ].map((c, i) => (
                  <div key={i} className="flex items-center gap-4">
                    <div className="w-12 h-12 bg-blue-100 rounded-xl flex items-center justify-center text-blue-600">
                      <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d={c.icon} /></svg>
                    </div>
                    <div>
                      <p className="text-sm text-gray-500">{c.label}</p>
                      <p className="font-semibold text-gray-900">{c.value}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
            <form onSubmit={handleSubmit} className="bg-white rounded-3xl p-8 lg:p-10 shadow-xl border border-gray-100">
              <div className="grid sm:grid-cols-2 gap-6 mb-6">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Nombre</label>
                  <input type="text" value={formData.nombre} onChange={e => setFormData({ ...formData, nombre: e.target.value })} className="w-full px-4 py-3.5 rounded-xl border border-gray-200 focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 outline-none transition-all bg-gray-50 focus:bg-white" placeholder="Tu nombre" required />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Email</label>
                  <input type="email" value={formData.email} onChange={e => setFormData({ ...formData, email: e.target.value })} className="w-full px-4 py-3.5 rounded-xl border border-gray-200 focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 outline-none transition-all bg-gray-50 focus:bg-white" placeholder="tu@email.com" required />
                </div>
              </div>
              <div className="mb-6">
                <label className="block text-sm font-medium text-gray-700 mb-2">Empresa</label>
                <input type="text" value={formData.empresa} onChange={e => setFormData({ ...formData, empresa: e.target.value })} className="w-full px-4 py-3.5 rounded-xl border border-gray-200 focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 outline-none transition-all bg-gray-50 focus:bg-white" placeholder="Nombre de tu empresa" />
              </div>
              <div className="mb-6">
                <label className="block text-sm font-medium text-gray-700 mb-2">Mensaje</label>
                <textarea value={formData.mensaje} onChange={e => setFormData({ ...formData, mensaje: e.target.value })} rows={4} className="w-full px-4 py-3.5 rounded-xl border border-gray-200 focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 outline-none transition-all resize-none bg-gray-50 focus:bg-white" placeholder="Cuéntanos sobre tu proyecto..." required />
              </div>
              <button type="submit" className="w-full bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 text-white py-4 rounded-xl font-semibold text-lg transition-all shadow-lg shadow-blue-600/30 hover:shadow-xl hover:shadow-blue-600/40">
                Enviar mensaje
              </button>
            </form>
          </div>
        </div>
      </section>

      {/* ── FOOTER ─────────────────────────────────────────────────────────── */}
      <footer className="bg-gray-900 text-white pt-20 pb-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-12 mb-16">
            <div className="lg:col-span-2">
              <div className="flex items-center gap-3 mb-6">
                <div className="w-10 h-10 flex items-center justify-center"><PrismaCanvas size={36} /></div>
                <span className="text-xl font-bold">prismar</span>
              </div>
              <p className="text-gray-400 mb-6 max-w-sm">Transformando la gestión empresarial con tecnología modular e inteligente. Tu negocio, un solo ecosistema.</p>
              <div className="flex gap-3">
                {['twitter','linkedin','github'].map(s => (
                  <a key={s} href="#" className="w-10 h-10 bg-gray-800 hover:bg-blue-600 rounded-lg flex items-center justify-center transition-colors">
                    <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
                      {s==='twitter'&&<path d="M24 4.557c-.883.392-1.832.656-2.828.775 1.017-.609 1.798-1.574 2.165-2.724-.951.564-2.005.974-3.127 1.195-.897-.957-2.178-1.555-3.594-1.555-3.179 0-5.515 2.966-4.797 6.045-4.091-.205-7.719-2.165-10.148-5.144-1.29 2.213-.669 5.108 1.523 6.574-.806-.026-1.566-.247-2.229-.616-.054 2.281 1.581 4.415 3.949 4.89-.693.188-1.452.232-2.224.084.626 1.956 2.444 3.379 4.6 3.419-2.07 1.623-4.678 2.348-7.29 2.04 2.179 1.397 4.768 2.212 7.548 2.212 9.142 0 14.307-7.721 13.995-14.646.962-.695 1.797-1.562 2.457-2.549z"/>}
                      {s==='linkedin'&&<path d="M19 0h-14c-2.761 0-5 2.239-5 5v14c0 2.761 2.239 5 5 5h14c2.762 0 5-2.239 5-5v-14c0-2.761-2.238-5-5-5zm-11 19h-3v-11h3v11zm-1.5-12.268c-.966 0-1.75-.79-1.75-1.764s.784-1.764 1.75-1.764 1.75.79 1.75 1.764-.783 1.764-1.75 1.764zm13.5 12.268h-3v-5.604c0-3.368-4-3.113-4 0v5.604h-3v-11h3v1.765c1.396-2.586 7-2.777 7 2.476v6.759z"/>}
                      {s==='github'&&<path d="M12 0c-6.626 0-12 5.373-12 12 0 5.302 3.438 9.8 8.207 11.387.599.111.793-.261.793-.577v-2.234c-3.338.726-4.033-1.416-4.033-1.416-.546-1.387-1.333-1.756-1.333-1.756-1.089-.745.083-.729.083-.729 1.205.084 1.839 1.237 1.839 1.237 1.07 1.834 2.807 1.304 3.492.997.107-.775.418-1.305.762-1.604-2.665-.305-5.467-1.334-5.467-5.931 0-1.311.469-2.381 1.236-3.221-.124-.303-.535-1.524.117-3.176 0 0 1.008-.322 3.301 1.23.957-.266 1.983-.399 3.003-.404 1.02.005 2.047.138 3.006.404 2.291-1.552 3.297-1.23 3.297-1.23.653 1.653.242 2.874.118 3.176.77.84 1.235 1.911 1.235 3.221 0 4.609-2.807 5.624-5.479 5.921.43.372.823 1.102.823 2.222v3.293c0 .319.192.694.801.576 4.765-1.589 8.199-6.086 8.199-11.386 0-6.627-5.373-12-12-12z"/>}
                    </svg>
                  </a>
                ))}
              </div>
            </div>
            {[
              { title: 'Producto', links: ['Características','Módulos','Precios','Integraciones','API'] },
              { title: 'Empresa',  links: ['Sobre nosotros','Blog','Carreras','Prensa','Contacto'] },
              { title: 'Soporte',  links: ['Centro de ayuda','Documentación','Comunidad','Estado del servicio'] },
            ].map((col,i) => (
              <div key={i}>
                <h4 className="font-bold mb-4">{col.title}</h4>
                <ul className="space-y-3 text-gray-400">
                  {col.links.map(l => <li key={l}><a href="#" className="hover:text-white transition-colors">{l}</a></li>)}
                </ul>
              </div>
            ))}
          </div>
          <div className="border-t border-gray-800 pt-8 flex flex-col sm:flex-row justify-between items-center gap-4">
            <p className="text-gray-500 text-sm">© 2025 Prismar. Todos los derechos reservados.</p>
            <div className="flex gap-6 text-sm text-gray-500">
              {['Privacidad','Términos','Cookies'].map(l => <a key={l} href="#" className="hover:text-white transition-colors">{l}</a>)}
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default Index;