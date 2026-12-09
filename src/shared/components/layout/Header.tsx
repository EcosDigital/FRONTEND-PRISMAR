import React, { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import {
  Bars3Icon,
  MagnifyingGlassIcon,
  SunIcon,
  MoonIcon,
  UserCircleIcon,
  Cog6ToothIcon,
  ArrowRightOnRectangleIcon,
  Squares2X2Icon
} from '@heroicons/react/24/outline';
import { Menu, Transition } from '@headlessui/react';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { useModule } from '../../context/ModuleContext';
import ModuleSelector from './ModuleSelector';
import CampanaNotificaciones from '../../../modules/core/notificaciones/components/CampanaNotificaciones';

// ─── Pirámide 3D animada (logo Prismar) ───────────────────────────────────────
const PrismaCanvas = ({ size = 32 }: { size?: number }) => {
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

interface HeaderProps {
  onOpenMenu?: () => void;
}

const Header: React.FC<HeaderProps> = ({ onOpenMenu }) => {
  const { user, logout } = useAuth();
  const { darkMode, toggleDarkMode } = useTheme();
  const { moduloActivo } = useModule();
  const [isModuleSelectorOpen, setIsModuleSelectorOpen] = useState(false);

  return (
    <>
      <header className="fixed top-0 left-0 right-0 z-50 h-16 bg-white/85 dark:bg-gray-900/85 backdrop-blur-xl border-b border-gray-200 dark:border-gray-800">
        <div className="h-full px-4 sm:px-6 flex items-center gap-4">

          {/* Mobile menu trigger */}
          <button
            onClick={onOpenMenu}
            className="md:hidden -ml-1.5 p-2 rounded-lg text-gray-500 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors flex-shrink-0"
            aria-label="Abrir menú"
          >
            <Bars3Icon className="w-5 h-5" />
          </button>

          {/* Logo */}
          <div className="flex items-center gap-2.5 flex-shrink-0">
            <div className="w-8 h-8 flex items-center justify-center flex-shrink-0">
              <PrismaCanvas size={30} />
            </div>
            <span className="hidden sm:inline font-display text-[15px] font-extrabold tracking-tight text-gray-900 dark:text-white">
              Prismar
            </span>
          </div>

          {/* Search Bar */}
          <div className="flex-1 max-w-md">
            <div className="relative">
              <MagnifyingGlassIcon className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 dark:text-gray-500" />
              <input
                type="text"
                placeholder="Buscar clientes, productos, facturas…"
                className="w-full pl-9 pr-4 py-2 text-sm border border-gray-200 dark:border-gray-700 rounded-lg bg-gray-50 dark:bg-gray-800 text-gray-900 dark:text-gray-100 placeholder-gray-400 dark:placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-brand-blue/25 focus:border-brand-blue transition-colors"
              />
            </div>
          </div>

          {/* Right Side Controls */}
          <div className="flex items-center gap-2 sm:gap-3 ml-auto">
            {/* Module Selector Button */}
            <button
              onClick={() => setIsModuleSelectorOpen(true)}
              className="hidden lg:flex items-center gap-2 px-3.5 py-2 rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 hover:border-brand-blue/40 hover:shadow-sm transition-all"
            >
              <span
                className="w-2.5 h-2.5 rounded-[3px] flex-shrink-0"
                style={{ background: moduloActivo?.bg_color || '#4d74ff' }}
              />
              <span className="text-sm font-medium text-gray-700 dark:text-gray-200">
                {moduloActivo ? moduloActivo.title : 'Seleccionar módulo'}
              </span>
            </button>

            {/* Mobile Module Selector */}
            <button
              onClick={() => setIsModuleSelectorOpen(true)}
              className="lg:hidden p-2 rounded-lg text-gray-500 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
            >
              <Squares2X2Icon className="w-5 h-5" />
            </button>

            {/* Dark Mode Toggle */}
            <motion.button
              onClick={toggleDarkMode}
              whileTap={{ scale: 0.9 }}
              className="p-2 rounded-lg text-gray-500 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
              aria-label="Cambiar tema"
            >
              {darkMode ? <SunIcon className="w-5 h-5" /> : <MoonIcon className="w-5 h-5" />}
            </motion.button>

            {/* Notifications */}
            <CampanaNotificaciones />

            {/* User Menu */}
            <Menu as="div" className="relative">
              <Menu.Button className="flex items-center gap-2.5 p-1.5 pr-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors">
                <div className="w-8 h-8 rounded-full bg-gradient-to-br from-brand-blue to-brand-violet flex items-center justify-center flex-shrink-0">
                  <span className="text-white font-semibold text-xs">
                    {(user?.nombre || user?.email || '?').charAt(0).toUpperCase()}
                  </span>
                </div>
                <div className="text-left hidden sm:block">
                  <p className="text-xs font-semibold text-gray-900 dark:text-gray-100 leading-tight max-w-[110px] truncate">
                    {user?.nombre || 'Mi cuenta'}
                  </p>
                </div>
              </Menu.Button>

              <Transition
                as={React.Fragment}
                enter="transition ease-out duration-100"
                enterFrom="transform opacity-0 scale-95"
                enterTo="transform opacity-100 scale-100"
                leave="transition ease-in duration-75"
                leaveFrom="transform opacity-100 scale-100"
                leaveTo="transform opacity-0 scale-95"
              >
                <Menu.Items className="absolute right-0 mt-2 w-48 origin-top-right bg-white dark:bg-gray-800 rounded-lg shadow-lg border border-gray-200 dark:border-gray-700 focus:outline-none z-50">
                  <div className="py-1">
                    <Menu.Item>
                      {({ active }) => (
                        <button
                          className={`${active ? 'bg-gray-100 dark:bg-gray-700' : ''} flex items-center w-full px-4 py-2 text-sm text-gray-700 dark:text-gray-300`}
                        >
                          <UserCircleIcon className="w-4 h-4 mr-3" />
                          Perfil
                        </button>
                      )}
                    </Menu.Item>
                    <Menu.Item>
                      {({ active }) => (
                        <button
                          className={`${active ? 'bg-gray-100 dark:bg-gray-700' : ''} flex items-center w-full px-4 py-2 text-sm text-gray-700 dark:text-gray-300`}
                        >
                          <Cog6ToothIcon className="w-4 h-4 mr-3" />
                          Configuración
                        </button>
                      )}
                    </Menu.Item>
                    <div className="border-t border-gray-200 dark:border-gray-600" />
                    <Menu.Item>
                      {({ active }) => (
                        <button
                          onClick={logout}
                          className={`${active ? 'bg-gray-100 dark:bg-gray-700' : ''} flex items-center w-full px-4 py-2 text-sm text-red-600 dark:text-red-400`}
                        >
                          <ArrowRightOnRectangleIcon className="w-4 h-4 mr-3" />
                          Cerrar sesión
                        </button>
                      )}
                    </Menu.Item>
                  </div>
                </Menu.Items>
              </Transition>
            </Menu>
          </div>
        </div>
      </header>

      <ModuleSelector
        isOpen={isModuleSelectorOpen}
        onClose={() => setIsModuleSelectorOpen(false)}
      />
    </>
  );
};

export default Header;
