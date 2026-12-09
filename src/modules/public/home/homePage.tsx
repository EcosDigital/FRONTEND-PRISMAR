import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import mascotaCopiloto from '../../../assets/mascota-copiloto.png';

const WHATSAPP_URL =
  'https://wa.me/573217815529?text=' + encodeURIComponent('Hola, quiero conocer más sobre Prismar Copilot AI');

// ─── Pirámide 3D animada (marca Prismar) ───────────────────────────────────────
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
    const s  = size * 0.32;
    const h  = size * 0.72;

    const baseVerts = [
      { x: -s, y: 0, z: -s },
      { x:  s, y: 0, z: -s },
      { x:  s, y: 0, z:  s },
      { x: -s, y: 0, z:  s },
    ];
    const apex = { x: 0, y: -h, z: 0 };

    const faceColors = [
      { top: '#4d74ff', bot: '#2f56e8' },
      { top: '#6d8bff', bot: '#3d64ff' },
      { top: '#2f56e8', bot: '#1e3fc4' },
      { top: '#8c5cff', bot: '#4d74ff' },
    ];
    const baseColor = { top: '#1e3fc4', bot: '#2f56e8' };

    const project = (x: number, y: number, z: number, ry: number, rx: number) => {
      const cy_ = Math.cos(ry), sy_ = Math.sin(ry);
      const x1  = x * cy_ - z * sy_;
      const z1  = x * sy_ + z * cy_;
      const cx_ = Math.cos(rx), sx_ = Math.sin(rx);
      const y1  = y * cx_ - z1 * sx_;
      const z2  = y * sx_ + z1 * cx_;
      const fov = size * 3.2;
      const sc  = fov / (fov + z2 + size * 0.5);
      return { px: cx + x1 * sc, py: cy + y1 * sc, z: z2 };
    };

    const hexAlpha = (hex: string, a: number) => {
      const r = parseInt(hex.slice(1,3),16);
      const g = parseInt(hex.slice(3,5),16);
      const b = parseInt(hex.slice(5,7),16);
      return `rgba(${r},${g},${b},${a})`;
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
      ctx.strokeStyle = `rgba(255,255,255,${alpha * 0.18})`;
      ctx.lineWidth = 0.7;
      ctx.stroke();
    };

    const easeInOutQuart = (t: number) =>
      t < 0.5 ? 8 * t ** 4 : 1 - (-2 * t + 2) ** 4 / 2;

    let baseRY  = -0.4;
    let baseRX  = 0.32;
    let velRY   = 0.006;
    let phase   = 0;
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
        baseRY += velRY;
        baseRX  = 0.30 + Math.sin(frame * 0.009) * 0.10;
        if (frame >= nextSpin) { phase = 1; phaseT = 0; spinStartRY = baseRY; }
      } else if (phase === 1) {
        phaseT++;
        const p = phaseT / SPIN_WINDUP;
        const e = easeInOutQuart(p);
        velRY = 0.006 - e * 0.004;
        baseRY += velRY;
        baseRX  = 0.30 + Math.sin(frame * 0.009) * 0.10;
        if (phaseT >= SPIN_WINDUP) { phase = 2; phaseT = 0; spinStartRY = baseRY; }
      } else if (phase === 2) {
        phaseT++;
        const p = phaseT / SPIN_FRAMES;
        const e = easeInOutQuart(p);
        baseRY  = spinStartRY + e * Math.PI * 2;
        baseRX  = 0.30 + Math.sin(p * Math.PI) * 0.38;
        if (phaseT >= SPIN_FRAMES) { phase = 3; phaseT = 0; velRY = 0.006; }
      } else if (phase === 3) {
        phaseT++;
        const p = phaseT / SPIN_SETTLE;
        baseRY += velRY;
        baseRX  = (0.30 + Math.sin(frame * 0.009) * 0.10);
        if (p >= 1) {
          phase = 0;
          nextSpin = frame + 200 + Math.floor(Math.random() * 100);
        }
      }

      const ry = baseRY, rx = baseRX;
      const apexP = project(apex.x, apex.y, apex.z, ry, rx);
      const baseP = baseVerts.map(v => project(v.x, v.y, v.z, ry, rx));

      const triangles = baseVerts.map((_, i) => {
        const a = baseP[i];
        const b = baseP[(i + 1) % 4];
        const cross = (b.px - a.px) * (apexP.py - a.py) - (b.py - a.py) * (apexP.px - a.px);
        const zAvg  = (a.z + b.z + apexP.z) / 3;
        const light = 0.65 + (i % 2) * 0.2;
        return { pts: [apexP, a, b], color: faceColors[i], zAvg, visible: cross < 0, light };
      });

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

// ─── Mascota del copiloto ───────────────────────────────────────────────────
const CopilotMascot = () => (
  <div className="absolute left-1/2 bottom-16 -translate-x-1/2 w-[260px] animate-float">
    <div className="absolute left-1/2 top-1/4 -translate-x-1/2 w-[220px] h-[220px] rounded-full bg-violet-500/25 blur-2xl -z-10" />
    <div className="absolute left-1/2 bottom-2 -translate-x-1/2 w-[110px] h-4 rounded-full bg-black/50 blur-md -z-10" />
    <img
      src={mascotaCopiloto}
      alt="Mascota Copilot AI de Prismar"
      className="w-full h-auto mix-blend-screen select-none pointer-events-none"
      draggable={false}
    />
  </div>
);

// ─── Component ────────────────────────────────────────────────────────────────
const Index = () => {
  const navigate = useNavigate();
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  const navLinks = [
    { name: 'Producto', href: '#inicio' },
    { name: 'Copilot AI', href: '#copilot' },
    { name: 'Módulos', href: '#modulos' },
    { name: 'Precios', href: '#precio' },
  ];

  const beneficios = [
    {
      titulo: 'Ahorra tiempo',
      descripcion: 'Automatiza tareas repetitivas de ventas, facturación e inventario para que tu equipo se enfoque en crecer.',
      gradient: 'from-brand-blue to-brand-blue-dark',
      icon: (<svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><circle cx="12" cy="12" r="9" strokeWidth={2} /><path strokeLinecap="round" strokeWidth={2} d="M12 7v5l3 3" /></svg>),
    },
    {
      titulo: 'Menos errores',
      descripcion: 'Datos conectados entre módulos: lo que registras en ventas ya está listo en contabilidad.',
      gradient: 'from-brand-violet to-violet-700',
      icon: (<svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><circle cx="12" cy="12" r="9" strokeWidth={2} /><circle cx="12" cy="12" r="4.2" strokeWidth={2} /><circle cx="12" cy="12" r=".6" fill="currentColor" /></svg>),
    },
    {
      titulo: 'Más crecimiento',
      descripcion: 'Reportes claros y al instante para decidir con información real, no con intuición.',
      gradient: 'from-emerald-600 to-emerald-700',
      icon: (<svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 17l6-6 4 4 8-8" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 7h6v6" /></svg>),
    },
  ];

  const modulos = [
    { nombre: 'Ventas', descripcion: 'Controla y optimiza tu proceso comercial de punta a punta.', color: 'bg-blue-500', icon: (<svg className="w-[19px] h-[19px]" fill="none" stroke="#fff" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M3 3h2l2.4 12.4a2 2 0 002 1.6h7.2a2 2 0 002-1.9L20 8H6" /><circle cx="9" cy="20" r="1" /><circle cx="17" cy="20" r="1" /></svg>) },
    { nombre: 'Facturación electrónica', descripcion: 'Emisión automática, integrada y siempre al día con la DIAN.', color: 'bg-emerald-500', icon: (<svg className="w-[19px] h-[19px]" fill="none" stroke="#fff" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M7 3h10v18l-2.5-1.5L12 21l-2.5-1.5L7 21V3z" /><path strokeLinecap="round" strokeWidth={1.8} d="M9 8h6M9 12h6" /></svg>) },
    { nombre: 'Inventario', descripcion: 'Stock y movimientos entre bodegas en tiempo real.', color: 'bg-amber-500', icon: (<svg className="w-[19px] h-[19px]" fill="none" stroke="#fff" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M20 13V7a2 2 0 00-2-2H6a2 2 0 00-2 2v6m16 0l-8 5-8-5m16 0v6a2 2 0 01-2 2H6a2 2 0 01-2-2v-6" /></svg>) },
    { nombre: 'Talento humano', descripcion: 'Nómina, asistencia y gestión de tu equipo sin hojas de cálculo.', color: 'bg-pink-500', icon: (<svg className="w-[19px] h-[19px]" fill="none" stroke="#fff" viewBox="0 0 24 24"><circle cx="12" cy="8" r="3.4" strokeWidth={1.8} /><path strokeLinecap="round" strokeWidth={1.8} d="M5.5 20a6.5 6.5 0 0113 0" /></svg>) },
    { nombre: 'Contabilidad', descripcion: 'Finanzas claras y centralizadas, listas para tu contador.', color: 'bg-violet-500', icon: (<svg className="w-[19px] h-[19px]" fill="none" stroke="#fff" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M3 10h18M7 15h10M5 6h14a2 2 0 012 2v8a2 2 0 01-2 2H5a2 2 0 01-2-2V8a2 2 0 012-2z" /></svg>) },
    { nombre: 'Reportes inteligentes', descripcion: 'Analiza tu negocio en segundos, sin armar tablas a mano.', color: 'bg-cyan-500', icon: (<svg className="w-[19px] h-[19px]" fill="none" stroke="#fff" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M4 19V9m6 10V4m6 15v-7" /></svg>) },
  ];

  const capChips = [
    { label: 'Responde al instante', icon: (<svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><circle cx="12" cy="12" r="9" strokeWidth={2} /><path strokeLinecap="round" strokeWidth={2} d="M12 7v5l3 3" /></svg>) },
    { label: 'Automatiza tareas', icon: (<svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 3L4 14h7v7l9-11h-7z" /></svg>) },
    { label: 'Te avisa a tiempo', icon: (<svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M18 8a6 6 0 00-12 0c0 3.2-1 4.6-2 6h16c-1-1.4-2-2.8-2-6z" /></svg>) },
  ];

  const planes = [
    {
      nombre: 'Prismar Emprendedor',
      precioAnterior: '180.000',
      precio: '150.000',
      descripcion: 'Pensado para pequeños negocios que necesitan organizar su operación.',
      destacado: false,
      icon: (<svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><circle cx="12" cy="8" r="3.4" strokeWidth={1.8} /><path strokeLinecap="round" strokeWidth={1.8} d="M5.5 20a6.5 6.5 0 0113 0" /></svg>),
      beneficios: [
        'Hasta 3 usuarios',
        'Inventario, ventas y facturación electrónica',
        'Cotizaciones, clientes y proveedores',
        'Compras y reportes básicos',
      ],
    },
    {
      nombre: 'Prismar Pyme',
      precioAnterior: '500.000',
      precio: '420.000',
      descripcion: 'Pensado para negocios en crecimiento que necesitan mayor capacidad y control.',
      destacado: true,
      icon: (<svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><circle cx="9" cy="8" r="3" strokeWidth={1.8} /><path strokeLinecap="round" strokeWidth={1.8} d="M3.5 20a5.5 5.5 0 0111 0" /><path strokeLinecap="round" strokeWidth={1.8} d="M16 8.5a2.6 2.6 0 100-5.2M15 14.2c2.6.3 4.6 2.2 5 5.6" /></svg>),
      beneficios: [
        'Hasta 12 usuarios',
        'Inventario, ventas y facturación electrónica',
        'Cotizaciones, clientes y proveedores',
        'Compras y reportes avanzados',
        'Gestión de usuarios y permisos',
      ],
    },
    {
      nombre: 'Prismar Empresas',
      precioAnterior: '900.000',
      precio: '750.000',
      descripcion: 'Pensado para empresas con operaciones más amplias y necesidad de mayor escalabilidad.',
      destacado: false,
      icon: (<svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M4 21V8l7-4 7 4v13" /><path strokeLinecap="round" strokeWidth={1.8} d="M9 21v-5h4v5M9 11h.01M13 11h.01M9 15h.01M13 15h.01" /></svg>),
      beneficios: [
        'Usuarios ilimitados',
        'Inventario, ventas y facturación electrónica',
        'Cotizaciones, clientes y proveedores',
        'Compras y reportes avanzados',
        'Gestión de usuarios y permisos',
        'Personalización y mayor capacidad operativa',
      ],
    },
  ];

  const meshBg = {
    backgroundImage:
      'radial-gradient(64% 55% at 82% 8%, rgba(140,92,255,.28), transparent 60%), ' +
      'radial-gradient(50% 45% at 8% 15%, rgba(77,116,255,.22), transparent 60%), ' +
      'radial-gradient(40% 40% at 50% 100%, rgba(77,116,255,.12), transparent 60%)',
  };
  const grainBg = {
    backgroundImage:
      "url(\"data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='120' height='120'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='2' stitchTiles='stitch'/></filter><rect width='100%25' height='100%25' filter='url(%23n)' opacity='0.5'/></svg>\")",
  };
  const dotBg = {
    backgroundImage: 'radial-gradient(circle at 1px 1px, rgba(255,255,255,.35) 1px, transparent 0)',
    backgroundSize: '26px 26px',
  };

  return (
    <div className="min-h-screen bg-white overflow-x-hidden font-plex">

      {/* ── HEADER ─────────────────────────────────────────────────────────── */}
      <header className="fixed top-0 left-0 right-0 z-50 bg-brand-ink/75 backdrop-blur-xl border-b border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16 lg:h-20">
            <a href="#inicio" className="flex items-center gap-2.5 group">
              <div className="relative w-9 h-9 flex items-center justify-center flex-shrink-0">
                <PrismaCanvas size={36} />
              </div>
              <span className="font-display text-xl font-extrabold tracking-tight text-white">Prismar</span>
            </a>

            <nav className="hidden lg:flex items-center gap-1">
              {navLinks.map(l => (
                <a key={l.name} href={l.href} className="text-white/70 hover:text-white hover:bg-white/5 px-4 py-2 rounded-lg transition-all text-sm font-medium">
                  {l.name}
                </a>
              ))}
            </nav>

            <div className="hidden lg:flex items-center gap-3">
              <button onClick={() => navigate('/login')} className="text-white/85 hover:text-white border border-white/20 hover:border-white/40 hover:bg-white/5 px-4 py-2 rounded-xl text-sm font-semibold transition-all">
                Iniciar sesión
              </button>
              <button onClick={() => navigate('/onboarding')} className="inline-flex items-center gap-2 bg-gradient-to-r from-brand-blue to-brand-violet hover:brightness-110 text-white px-5 py-2.5 rounded-xl text-sm font-bold transition-all shadow-lg shadow-brand-blue/30">
                Comenzar gratis
                <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.4} d="M5 12h14M13 6l6 6-6 6" /></svg>
              </button>
            </div>

            <button className="lg:hidden p-2 text-white hover:bg-white/10 rounded-lg" onClick={() => setIsMenuOpen(!isMenuOpen)}>
              {isMenuOpen
                ? (<svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>)
                : (<svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" /></svg>)
              }
            </button>
          </div>
        </div>

        {isMenuOpen && (
          <div className="lg:hidden bg-brand-ink/95 backdrop-blur-xl border-b border-white/10">
            <nav className="max-w-7xl mx-auto px-4 py-4 flex flex-col gap-2">
              {navLinks.map(l => (
                <a key={l.name} href={l.href} className="text-white/70 hover:text-white hover:bg-white/5 px-4 py-3 rounded-lg transition-all text-sm font-medium" onClick={() => setIsMenuOpen(false)}>
                  {l.name}
                </a>
              ))}
              <hr className="my-2 border-white/10" />
              <button onClick={() => navigate('/login')} className="text-white/70 hover:text-white px-4 py-3 text-sm font-medium text-left">Iniciar sesión</button>
              <button onClick={() => navigate('/onboarding')} className="bg-gradient-to-r from-brand-blue to-brand-violet text-white px-6 py-3 rounded-xl text-sm font-bold mt-2">Comenzar gratis</button>
            </nav>
          </div>
        )}
      </header>

      {/* ── HERO ───────────────────────────────────────────────────────────── */}
      <section id="inicio" className="relative bg-brand-ink overflow-hidden pt-32 lg:pt-40">
        <div className="absolute inset-0 pointer-events-none" style={meshBg} />
        <div className="absolute inset-0 pointer-events-none opacity-30 mix-blend-overlay" style={grainBg} />

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10 pb-14">
          <div className="grid lg:grid-cols-2 gap-10 lg:gap-14 items-center">
            <div>
              <div className="inline-flex items-center gap-2 bg-white/5 border border-white/10 text-white pl-2 pr-4 py-1.5 rounded-full text-xs font-semibold mb-6">
                <span className="w-5 h-5 rounded-full bg-gradient-to-br from-brand-blue to-brand-violet flex items-center justify-center flex-shrink-0">
                  <svg className="w-2.5 h-2.5" fill="none" stroke="#fff" strokeWidth={2.4} viewBox="0 0 24 24"><path d="M12 3l1.9 5.8L20 11l-6.1 2.2L12 19l-1.9-5.8L4 11l6.1-2.2L12 3z" /></svg>
                </span>
                Nuevo · Copilot AI incluido en tu plan
              </div>

              <h1 className="font-display text-4xl sm:text-5xl lg:text-6xl font-extrabold text-white leading-[1.05] tracking-tight mb-6">
                Un solo lugar para dirigir todo tu negocio.
              </h1>

              <p className="text-white/65 text-lg leading-relaxed max-w-xl mb-8">
                Prismar une ventas, facturación, inventario, nómina y contabilidad en una sola plataforma
                — y ahora incluye <span className="text-violet-200 font-medium">Copilot AI</span>, el asistente
                que responde, automatiza y te avisa qué hacer antes de que preguntes.
              </p>

              <div className="flex flex-wrap gap-3 mb-4">
                <button onClick={() => navigate('/onboarding')} className="group inline-flex items-center gap-2 bg-gradient-to-r from-brand-blue to-brand-violet hover:brightness-110 text-white px-6 py-3.5 rounded-xl font-bold text-[15px] transition-all shadow-xl shadow-brand-blue/30 hover:-translate-y-0.5">
                  Comenzar gratis
                  <svg className="w-4 h-4 group-hover:translate-x-1 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.4} d="M5 12h14M13 6l6 6-6 6" /></svg>
                </button>
                <a href={WHATSAPP_URL} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 bg-emerald-500/10 border border-emerald-400/30 hover:bg-emerald-500/20 text-emerald-200 px-5 py-3.5 rounded-xl font-semibold text-sm transition-all">
                  <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24"><path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.87.5 3.62 1.44 5.13L2 22l5.13-1.55a9.87 9.87 0 004.91 1.3h.01c5.46 0 9.9-4.45 9.9-9.91C21.96 6.45 17.5 2 12.04 2zm0 1.67c4.56 0 8.24 3.68 8.24 8.24 0 4.55-3.68 8.24-8.24 8.24a8.2 8.2 0 01-4.19-1.15l-.3-.18-3.05.92.92-3-.19-.3a8.16 8.16 0 01-1.26-4.4c0-4.56 3.68-8.24 8.24-8.24z" /></svg>
                  Hablar por WhatsApp
                </a>
              </div>
              <p className="text-white/35 text-xs">Sin tarjeta de crédito · configuras tu cuenta en 5 minutos</p>
            </div>

            {/* Hero visual */}
            <div className="relative h-[420px] lg:h-[460px]">
              <div className="absolute inset-0 flex items-center justify-center">

                <div className="absolute left-[2%] top-[6%] w-[270px] bg-white/5 backdrop-blur-xl border border-white/10 rounded-2xl p-4 shadow-2xl">
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-[10px] uppercase tracking-wider text-white/40">Dashboard</span>
                    <span className="flex items-center gap-1.5 text-[10px] text-emerald-300">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 shadow-[0_0_6px_#25d366]" />
                      En vivo
                    </span>
                  </div>
                  <div className="grid grid-cols-3 gap-2 mb-3">
                    <div className="bg-white/[0.04] border border-white/5 rounded-lg p-2">
                      <div className="text-[9px] text-white/40 mb-0.5">Ventas mes</div>
                      <div className="text-[13px] font-bold text-white tabular-nums">$128,7M</div>
                    </div>
                    <div className="bg-white/[0.04] border border-white/5 rounded-lg p-2">
                      <div className="text-[9px] text-white/40 mb-0.5">Facturas</div>
                      <div className="text-[13px] font-bold text-emerald-300 tabular-nums">+8.2%</div>
                    </div>
                    <div className="bg-white/[0.04] border border-white/5 rounded-lg p-2">
                      <div className="text-[9px] text-white/40 mb-0.5">Inventario</div>
                      <div className="text-[13px] font-bold text-white tabular-nums">1.245</div>
                    </div>
                  </div>
                  <div className="flex items-end gap-1 h-9 mb-3">
                    {[38,60,44,78,52,68,88,58,72,48,82,64].map((h, i) => (
                      <div key={i} className="flex-1 rounded-t-sm bg-gradient-to-t from-brand-blue to-brand-violet opacity-80" style={{ height: `${h}%` }} />
                    ))}
                  </div>
                  <div className="flex items-center gap-2 bg-violet-500/10 border border-violet-400/25 rounded-lg px-2.5 py-2">
                    <span className="w-[18px] h-[18px] rounded-md bg-gradient-to-br from-brand-blue to-brand-violet flex-shrink-0" />
                    <span className="text-[11px] text-violet-100/80 flex-1">¿Qué necesitas hoy?</span>
                    <svg className="w-3.5 h-3.5 text-white/40" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24"><path d="M22 2L11 13M22 2l-7 20-4-9-9-4 20-7z" /></svg>
                  </div>
                </div>

                <div className="absolute right-0 bottom-[10%] w-[180px] bg-brand-surface-2 border border-white/10 rounded-tl-xl rounded-tr-xl rounded-br-xl rounded-bl-[4px] p-3 shadow-2xl z-10">
                  <div className="flex items-center gap-1.5 mb-1.5">
                    <span className="w-3 h-3 rounded-[4px] bg-gradient-to-br from-brand-blue to-brand-violet inline-block" />
                    <span className="text-[9px] font-bold uppercase tracking-wide text-violet-200">Copilot AI</span>
                  </div>
                  <p className="text-[11.5px] text-white/70 leading-snug">Vendiste 18% más que la semana pasada. ¿Quieres el detalle por producto?</p>
                </div>

                <CopilotMascot />
              </div>
            </div>
          </div>
        </div>

        <div className="relative z-10 border-t border-white/10 bg-white/[0.02]">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5 flex flex-wrap gap-x-8 gap-y-3 justify-center">
            {[
              { t: 'Seguridad de nivel bancario', d: 'M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z' },
              { t: 'Hecho en Colombia', d: 'M12 21s-7-5.05-7-10.5A7 7 0 0112 3a7 7 0 017 7.5C19 15.95 12 21 12 21z' },
              { t: 'Soporte local', d: 'M18 10a6 6 0 00-12 0c0 3.5-1 5-2 6.5h16c-1-1.5-2-3-2-6.5z' },
              { t: 'Escala sin límites', d: 'M4 5a1 1 0 011-1h14a1 1 0 011 1v2a1 1 0 01-1 1H5a1 1 0 01-1-1V5zM4 13a1 1 0 011-1h6a1 1 0 011 1v6a1 1 0 01-1 1H5a1 1 0 01-1-1v-6zM16 13a1 1 0 011-1h2a1 1 0 011 1v6a1 1 0 01-1 1h-2a1 1 0 01-1-1v-6z' },
            ].map((item, i) => (
              <div key={i} className="flex items-center gap-2 text-xs text-white/45">
                <svg className="w-4 h-4 text-white/60 flex-shrink-0" fill="none" stroke="currentColor" strokeWidth={1.6} viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d={item.d} /></svg>
                {item.t}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── BENEFICIOS ─────────────────────────────────────────────────────── */}
      <section className="py-20 lg:py-28 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-xl mb-12">
            <span className="inline-block text-violet-700 font-bold text-xs uppercase tracking-wider bg-violet-50 px-3.5 py-1.5 rounded-full mb-4">Por qué Prismar</span>
            <h2 className="font-display text-3xl lg:text-4xl font-extrabold text-gray-900 tracking-tight mb-3">Menos operación manual. Más decisiones claras.</h2>
            <p className="text-gray-500 text-base">Tres cosas que cambian desde la primera semana de uso.</p>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {beneficios.map((b, i) => (
              <div key={i} className="p-6 rounded-2xl bg-white border border-gray-200">
                <div className={`w-11 h-11 bg-gradient-to-br ${b.gradient} text-white rounded-[11px] flex items-center justify-center mb-4`}>{b.icon}</div>
                <h3 className="font-display text-lg font-bold text-gray-900 mb-2">{b.titulo}</h3>
                <p className="text-gray-500 text-sm leading-relaxed">{b.descripcion}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── MÓDULOS ────────────────────────────────────────────────────────── */}
      <section id="modulos" className="py-20 lg:py-28 bg-[#f7f6fc]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-xl mb-12">
            <span className="inline-block text-violet-700 font-bold text-xs uppercase tracking-wider bg-violet-50 px-3.5 py-1.5 rounded-full mb-4">La plataforma</span>
            <h2 className="font-display text-3xl lg:text-4xl font-extrabold text-gray-900 tracking-tight mb-3">Seis módulos. Un solo Prismar.</h2>
            <p className="text-gray-500 text-base">Actívalos todos o solo los que tu negocio necesita hoy — todos hablan entre sí desde el primer día.</p>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {modulos.map((m, i) => (
              <div key={i} className="bg-white rounded-2xl p-5 border border-gray-200 flex gap-3.5">
                <div className={`${m.color} w-[38px] h-[38px] rounded-[10px] flex items-center justify-center flex-shrink-0`}>{m.icon}</div>
                <div>
                  <h4 className="font-display text-[15px] font-bold text-gray-900 mb-1">{m.nombre}</h4>
                  <p className="text-gray-500 text-[13px] leading-relaxed">{m.descripcion}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── COPILOT AI (spotlight) ────────────────────────────────────────── */}
      <section id="copilot" className="relative py-20 lg:py-28 bg-brand-ink overflow-hidden">
        <div className="absolute inset-0 pointer-events-none" style={{ backgroundImage: 'radial-gradient(55% 60% at 85% 20%, rgba(140,92,255,.2), transparent 60%), radial-gradient(45% 50% at 10% 80%, rgba(77,116,255,.16), transparent 60%)' }} />
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          <div className="grid lg:grid-cols-2 gap-12 items-center">
            <div>
              <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-violet-200 bg-violet-500/10 border border-violet-400/25 px-3.5 py-1.5 rounded-full mb-5">
                <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth={2.2} viewBox="0 0 24 24"><path d="M12 3l1.9 5.8L20 11l-6.1 2.2L12 19l-1.9-5.8L4 11l6.1-2.2L12 3z" /></svg>
                Copilot AI · incluido, no un plan aparte
              </div>
              <h2 className="font-display text-3xl lg:text-4xl font-extrabold text-white tracking-tight mb-4">Tu copiloto ya está dentro de Prismar.</h2>
              <p className="text-white/65 text-[15px] leading-relaxed max-w-md mb-7">
                No es una aplicación nueva que aprender. Es una capa de inteligencia sobre los datos que ya tienes
                en Prismar: pregúntale y responde con tus cifras reales, al momento.
              </p>
              <div className="flex flex-wrap gap-2.5">
                {capChips.map((c, i) => (
                  <div key={i} className="flex items-center gap-2 bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-xs text-white/70">
                    <span className="text-violet-300">{c.icon}</span>
                    {c.label}
                  </div>
                ))}
              </div>
            </div>

            <div className="bg-brand-surface border border-white/10 rounded-2xl p-5 shadow-2xl">
              <div className="flex items-center gap-2.5 pb-3.5 mb-3.5 border-b border-white/10">
                <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-brand-blue to-brand-violet flex items-center justify-center flex-shrink-0">
                  <svg className="w-3.5 h-3.5" fill="none" stroke="#fff" strokeWidth={2.4} viewBox="0 0 24 24"><path d="M12 3l1.9 5.8L20 11l-6.1 2.2L12 19l-1.9-5.8L4 11l6.1-2.2L12 3z" /></svg>
                </div>
                <div>
                  <div className="text-[12.5px] font-semibold text-white">Copilot AI</div>
                  <div className="text-[10.5px] text-white/40">Conectado a tus datos de Prismar</div>
                </div>
              </div>

              <div className="flex justify-end mb-3">
                <div className="max-w-[78%] bg-brand-surface-2 text-white text-[13px] leading-relaxed px-3.5 py-2.5 rounded-xl rounded-br-[3px]">¿Cuánto vendí esta semana?</div>
              </div>
              <div className="flex justify-start mb-3">
                <div className="max-w-[78%] bg-violet-500/10 border border-violet-400/20 text-violet-100 text-[13px] leading-relaxed px-3.5 py-2.5 rounded-xl rounded-bl-[3px]">
                  Vendiste <strong>$12,4M</strong> — 18% más que la semana pasada. Tus productos top fueron Camisa Oxford y Pantalón Chino.
                </div>
              </div>
              <div className="flex justify-end mb-3">
                <div className="max-w-[78%] bg-brand-surface-2 text-white text-[13px] leading-relaxed px-3.5 py-2.5 rounded-xl rounded-br-[3px]">Avísame si baja de 50 unidades en bodega norte</div>
              </div>
              <div className="flex justify-start mb-4">
                <div className="max-w-[78%] bg-violet-500/10 border border-violet-400/20 text-violet-100 text-[13px] leading-relaxed px-3.5 py-2.5 rounded-xl rounded-bl-[3px]">Listo. Te aviso por WhatsApp apenas pase.</div>
              </div>

              <div className="flex items-center gap-2 bg-brand-surface-2 border border-white/10 rounded-lg px-3 py-2.5">
                <span className="text-xs text-white/35 flex-1">Pregúntale a tu copiloto…</span>
                <div className="w-6 h-6 rounded-md bg-gradient-to-br from-brand-blue to-brand-violet flex items-center justify-center flex-shrink-0">
                  <svg className="w-3 h-3" fill="none" stroke="#fff" strokeWidth={2.4} viewBox="0 0 24 24"><path d="M22 2L11 13M22 2l-7 20-4-9-9-4 20-7z" /></svg>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── PRECIO ─────────────────────────────────────────────────────────── */}
      <section id="precio" className="py-20 lg:py-28 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-xl mx-auto text-center mb-14">
            <span className="inline-block text-violet-700 font-bold text-xs uppercase tracking-wider bg-violet-50 px-3.5 py-1.5 rounded-full mb-4">Planes</span>
            <h2 className="font-display text-3xl lg:text-4xl font-extrabold text-gray-900 tracking-tight mb-3">Un plan para cada etapa de tu negocio.</h2>
            <p className="text-gray-500 text-base">Elige según el tamaño de tu equipo — sin módulos con costo aparte.</p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 lg:gap-6 max-w-5xl mx-auto">
            {planes.map((p, i) => (
              <div
                key={i}
                className={
                  p.destacado
                    ? 'relative flex flex-col h-full bg-brand-ink border border-white/10 rounded-3xl p-8 shadow-2xl shadow-brand-violet/25'
                    : 'relative flex flex-col h-full bg-white border border-gray-200 rounded-3xl p-8 hover:border-gray-300 hover:-translate-y-1 transition-all duration-300'
                }
              >
                {p.destacado && (
                  <div className="absolute -top-3.5 left-1/2 -translate-x-1/2 inline-flex items-center gap-1.5 bg-gradient-to-r from-brand-gold to-amber-600 text-amber-950 text-xs font-bold px-4 py-1.5 rounded-full shadow-lg whitespace-nowrap">
                    <svg className="w-3.5 h-3.5" fill="currentColor" viewBox="0 0 24 24"><path d="M5 18l-2-9 5.5 3L12 5l3.5 7L21 9l-2 9H5z" /></svg>
                    Plan recomendado
                  </div>
                )}

                <div className={`w-11 h-11 rounded-[11px] flex items-center justify-center mb-5 ${p.destacado ? 'bg-gradient-to-br from-brand-blue to-brand-violet text-white' : 'bg-violet-50 text-violet-700'}`}>
                  {p.icon}
                </div>

                <h3 className={`font-display text-lg font-bold mb-1.5 ${p.destacado ? 'text-white' : 'text-gray-900'}`}>{p.nombre}</h3>
                <p className={`text-sm leading-relaxed mb-6 ${p.destacado ? 'text-white/60' : 'text-gray-500'}`}>{p.descripcion}</p>

                <div className={`text-sm font-semibold tabular-nums line-through decoration-2 mb-0.5 ${p.destacado ? 'text-white/35 decoration-white/35' : 'text-gray-400 decoration-gray-400'}`}>${p.precioAnterior}</div>
                <div className="flex items-baseline gap-1.5 mb-1">
                  <span className={`font-display text-4xl sm:text-[2.75rem] font-extrabold tabular-nums ${p.destacado ? 'text-white' : 'text-gray-900'}`}>${p.precio}</span>
                </div>
                <div className={`text-xs font-semibold uppercase tracking-wide mb-6 ${p.destacado ? 'text-white/40' : 'text-gray-400'}`}>COP / mes</div>

                <ul className="flex flex-col gap-2.5 mb-7 flex-1">
                  {p.beneficios.map((b, j) => (
                    <li key={j} className={`flex items-start gap-2.5 text-sm ${p.destacado ? 'text-white/80' : 'text-gray-700'}`}>
                      <svg className={`w-4 h-4 flex-shrink-0 mt-0.5 ${p.destacado ? 'text-violet-300' : 'text-emerald-600'}`} fill="none" stroke="currentColor" strokeWidth={2.4} viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" /></svg>
                      {b}
                    </li>
                  ))}
                </ul>

                <button
                  onClick={() => navigate('/onboarding')}
                  className={
                    p.destacado
                      ? 'w-full text-center bg-gradient-to-r from-brand-blue to-brand-violet hover:brightness-110 text-white font-bold text-[15px] py-3.5 rounded-xl transition-all shadow-lg shadow-brand-blue/30'
                      : 'w-full text-center bg-gray-900 hover:bg-black text-white font-bold text-[15px] py-3.5 rounded-xl transition-colors'
                  }
                >
                  Comenzar gratis
                </button>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── WHATSAPP CTA ───────────────────────────────────────────────────── */}
      <section className="relative py-14 bg-gradient-to-r from-brand-blue to-brand-violet overflow-hidden">
        <div className="absolute inset-0 opacity-40" style={dotBg} />
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10 flex flex-wrap items-center justify-between gap-6">
          <div>
            <h3 className="text-white text-xl font-bold mb-1">¿Prefieres hablar con alguien primero?</h3>
            <p className="text-white/85 text-sm">Te ayudamos a elegir tus módulos por WhatsApp — sin compromiso.</p>
          </div>
          <a href={WHATSAPP_URL} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2.5 bg-white text-gray-900 font-bold text-sm px-6 py-3.5 rounded-xl whitespace-nowrap">
            <svg className="w-[18px] h-[18px] text-emerald-500" fill="currentColor" viewBox="0 0 24 24"><path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.87.5 3.62 1.44 5.13L2 22l5.13-1.55a9.87 9.87 0 004.91 1.3h.01c5.46 0 9.9-4.45 9.9-9.91C21.96 6.45 17.5 2 12.04 2z" /></svg>
            321 781 5529
          </a>
        </div>
      </section>

      {/* ── FOOTER ─────────────────────────────────────────────────────────── */}
      <footer className="bg-brand-ink pt-16 pb-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-10 pb-10 border-b border-white/10">
            <div className="lg:col-span-1">
              <div className="flex items-center gap-2.5 mb-4">
                <div className="w-8 h-8 flex items-center justify-center"><PrismaCanvas size={32} /></div>
                <span className="font-display text-lg font-extrabold text-white">Prismar</span>
              </div>
              <p className="text-white/40 text-sm leading-relaxed max-w-xs">Un ecosistema, todos los ángulos de tu negocio — con Copilot AI incluido.</p>
            </div>
            <div>
              <h5 className="text-white/70 text-xs uppercase tracking-wider font-semibold mb-4">Producto</h5>
              <ul className="space-y-2.5">
                <li><a href="#modulos" className="text-white/40 hover:text-white text-sm transition-colors">Módulos</a></li>
                <li><a href="#copilot" className="text-white/40 hover:text-white text-sm transition-colors">Copilot AI</a></li>
                <li><a href="#precio" className="text-white/40 hover:text-white text-sm transition-colors">Precios</a></li>
              </ul>
            </div>
            <div>
              <h5 className="text-white/70 text-xs uppercase tracking-wider font-semibold mb-4">Empresa</h5>
              <ul className="space-y-2.5">
                <li><a href={WHATSAPP_URL} target="_blank" rel="noopener noreferrer" className="text-white/40 hover:text-white text-sm transition-colors">Contacto</a></li>
                <li><a href="/privacidad" className="text-white/40 hover:text-white text-sm transition-colors">Política de privacidad</a></li>
                <li><button onClick={() => navigate('/login')} className="text-white/40 hover:text-white text-sm transition-colors text-left">Iniciar sesión</button></li>
              </ul>
            </div>
          </div>
          <div className="flex flex-wrap justify-between items-center gap-3 pt-6">
            <span className="text-white/40 text-xs">© 2026 Ecosistema Digital S.A.S. Todos los derechos reservados.</span>
            <span className="text-white/40 text-xs flex items-center gap-1.5">🇨🇴 Hecho en Colombia</span>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default Index;
