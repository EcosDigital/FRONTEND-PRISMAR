import React, { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import {
  EyeIcon,
  EyeSlashIcon,
  EnvelopeIcon,
  LockClosedIcon,
} from "@heroicons/react/24/outline";

import { useAuth } from "../../../shared/context/AuthContext";
import { useNavigate } from "react-router-dom";

// ─── Pirámide 3D (misma lógica del header, paleta Copilot AI) ─────────────────
const PrismaCanvas = ({ size = 48 }: { size?: number }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const frameRef = useRef<number>(0);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d")!;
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
      { top: "#4d74ff", bot: "#2f56e8" },
      { top: "#6d8bff", bot: "#3d64ff" },
      { top: "#2f56e8", bot: "#1e3fc4" },
      { top: "#8c5cff", bot: "#4d74ff" },
    ];
    const baseColor = { top: "#1e3fc4", bot: "#2f56e8" };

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
      const r = parseInt(hex.slice(1, 3), 16);
      const g = parseInt(hex.slice(3, 5), 16);
      const b = parseInt(hex.slice(5, 7), 16);
      return `rgba(${r},${g},${b},${a})`;
    };

    const fillFace = (pts: { px: number; py: number }[], c: { top: string; bot: string }, alpha: number) => {
      if (pts.length < 3) return;
      const ys = pts.map((p) => p.py);
      const minY = Math.min(...ys), maxY = Math.max(...ys);
      const grd = ctx.createLinearGradient(pts[0].px, minY, pts[0].px, maxY);
      grd.addColorStop(0, hexAlpha(c.top, alpha));
      grd.addColorStop(1, hexAlpha(c.bot, alpha));
      ctx.beginPath();
      ctx.moveTo(pts[0].px, pts[0].py);
      pts.slice(1).forEach((p) => ctx.lineTo(p.px, p.py));
      ctx.closePath();
      ctx.fillStyle = grd;
      ctx.fill();
      ctx.strokeStyle = `rgba(255,255,255,${alpha * 0.18})`;
      ctx.lineWidth = 0.7;
      ctx.stroke();
    };

    const easeInOutQuart = (t: number) =>
      t < 0.5 ? 8 * t ** 4 : 1 - (-2 * t + 2) ** 4 / 2;

    let baseRY = -0.4, baseRX = 0.32, velRY = 0.006;
    let phase = 0, phaseT = 0, spinStartRY = 0;
    let nextSpin = 180 + Math.floor(Math.random() * 80);
    let frame = 0;
    const SPIN_WINDUP = 35, SPIN_FRAMES = 75, SPIN_SETTLE = 40;

    const animate = () => {
      frame++;
      ctx.clearRect(0, 0, size, size);

      if (phase === 0) {
        baseRY += velRY;
        baseRX = 0.30 + Math.sin(frame * 0.009) * 0.10;
        if (frame >= nextSpin) { phase = 1; phaseT = 0; spinStartRY = baseRY; }
      } else if (phase === 1) {
        phaseT++;
        const e = easeInOutQuart(phaseT / SPIN_WINDUP);
        velRY = 0.006 - e * 0.004;
        baseRY += velRY;
        baseRX = 0.30 + Math.sin(frame * 0.009) * 0.10;
        if (phaseT >= SPIN_WINDUP) { phase = 2; phaseT = 0; spinStartRY = baseRY; }
      } else if (phase === 2) {
        phaseT++;
        const e = easeInOutQuart(phaseT / SPIN_FRAMES);
        baseRY = spinStartRY + e * Math.PI * 2;
        baseRX = 0.30 + Math.sin((phaseT / SPIN_FRAMES) * Math.PI) * 0.38;
        if (phaseT >= SPIN_FRAMES) { phase = 3; phaseT = 0; velRY = 0.006; }
      } else if (phase === 3) {
        phaseT++;
        baseRY += velRY;
        baseRX = 0.30 + Math.sin(frame * 0.009) * 0.10;
        if (phaseT >= SPIN_SETTLE) { phase = 0; nextSpin = frame + 200 + Math.floor(Math.random() * 100); }
      }

      const ry = baseRY, rx = baseRX;
      const apexP = project(apex.x, apex.y, apex.z, ry, rx);
      const baseP = baseVerts.map((v) => project(v.x, v.y, v.z, ry, rx));

      const triangles = baseVerts.map((_, i) => {
        const a = baseP[i], b = baseP[(i + 1) % 4];
        const cross = (b.px - a.px) * (apexP.py - a.py) - (b.py - a.py) * (apexP.px - a.px);
        const zAvg = (a.z + b.z + apexP.z) / 3;
        const light = 0.65 + (i % 2) * 0.2;
        return { pts: [apexP, a, b], color: faceColors[i], zAvg, visible: cross < 0, light };
      });

      const baseCross = (() => {
        const a = baseP[0], b = baseP[1], c = baseP[2];
        return (b.px - a.px) * (c.py - a.py) - (b.py - a.py) * (c.px - a.px);
      })();
      const baseZAvg = baseP.reduce((s, p) => s + p.z, 0) / 4;

      const allFaces: { draw: () => void; zAvg: number }[] = [];
      triangles.forEach((f) => {
        allFaces.push({
          zAvg: f.zAvg,
          draw: () => { if (!f.visible) return; fillFace(f.pts.map((p) => ({ px: p.px, py: p.py })), f.color, f.light); },
        });
      });
      allFaces.push({
        zAvg: baseZAvg,
        draw: () => { if (baseCross >= 0) return; fillFace(baseP.map((p) => ({ px: p.px, py: p.py })), baseColor, 0.7); },
      });

      allFaces.sort((a, b) => b.zAvg - a.zAvg);
      allFaces.forEach((f) => f.draw());

      const glintA = 0.5 + 0.5 * Math.sin(frame * 0.04);
      ctx.beginPath();
      ctx.arc(apexP.px, apexP.py, 1.4, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(255,255,255,${glintA * 0.9})`;
      ctx.fill();

      frameRef.current = requestAnimationFrame(animate);
    };

    frameRef.current = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(frameRef.current);
  }, [size]);

  return <canvas ref={canvasRef} style={{ display: "block" }} />;
};

// ─── Login ────────────────────────────────────────────────────────────────────
const Login: React.FC = () => {
  const [showPassword, setShowPassword] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loadingForm, setLoadingForm] = useState(false);

  const { signin, user } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (user) navigate("/dashboard");
  }, [user, navigate]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoadingForm(true);
    try {
      await signin(email, password);
      navigate("/verify-access", { replace: true });
    } catch {
      setError("Credenciales incorrectas o error de servidor.");
    } finally {
      setLoadingForm(false);
    }
  };

  const inputBase =
    "w-full pl-10 pr-3.5 py-3 rounded-xl border border-gray-200 bg-gray-50 text-sm text-gray-900 placeholder-gray-400 " +
    "focus:outline-none focus:bg-white focus:border-brand-violet focus:ring-4 focus:ring-brand-violet/10 transition-all";

  return (
    <div className="min-h-screen bg-white flex font-plex">

      {/* ── Panel izquierdo (decorativo, paleta Copilot AI) ── */}
      <div className="hidden lg:flex lg:w-1/2 relative overflow-hidden bg-brand-ink flex-col items-center justify-center p-16">
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            backgroundImage:
              "radial-gradient(60% 50% at 80% 10%, rgba(140,92,255,.25), transparent 60%), " +
              "radial-gradient(45% 45% at 10% 85%, rgba(77,116,255,.2), transparent 60%)",
          }}
        />
        <div
          className="absolute inset-0 pointer-events-none opacity-30 mix-blend-overlay"
          style={{
            backgroundImage:
              "url(\"data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='120' height='120'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='2' stitchTiles='stitch'/></filter><rect width='100%25' height='100%25' filter='url(%23n)' opacity='0.5'/></svg>\")",
          }}
        />

        <div className="relative z-10 text-center">
          <div className="inline-flex items-center gap-2 bg-white/5 border border-white/10 text-white pl-2 pr-4 py-1.5 rounded-full text-xs font-semibold mb-8">
            <span className="w-5 h-5 rounded-full bg-gradient-to-br from-brand-blue to-brand-violet flex items-center justify-center flex-shrink-0">
              <svg className="w-2.5 h-2.5" fill="none" stroke="#fff" strokeWidth={2.4} viewBox="0 0 24 24"><path d="M12 3l1.9 5.8L20 11l-6.1 2.2L12 19l-1.9-5.8L4 11l6.1-2.2L12 3z" /></svg>
            </span>
            Copilot AI incluido
          </div>

          <div className="flex justify-center mb-7">
            <PrismaCanvas size={92} />
          </div>
          <h2 className="font-display text-3xl font-extrabold text-white tracking-tight mb-4">Prismar</h2>
          <p className="text-white/60 text-base leading-relaxed max-w-xs mx-auto">
            Un solo lugar para dirigir todo tu negocio — con un copiloto de IA que trabaja contigo.
          </p>

          <div className="mt-12 grid grid-cols-3 gap-6">
            {[
              { v: "500+", l: "Empresas" },
              { v: "24/7", l: "Operación" },
              { v: "99.99%", l: "Uptime" },
            ].map((s, i) => (
              <div key={i} className="text-center">
                <div className="font-display text-xl font-bold text-white tabular-nums">{s.v}</div>
                <div className="text-xs text-white/40 mt-0.5">{s.l}</div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* ── Panel derecho (formulario) ── */}
      <div className="w-full lg:w-1/2 flex items-center justify-center p-8">
        <motion.div
          className="w-full max-w-sm"
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
        >
          {/* Logo mobile */}
          <div className="flex lg:hidden items-center gap-2.5 justify-center mb-10">
            <PrismaCanvas size={36} />
            <span className="font-display text-xl font-extrabold tracking-tight text-gray-900">Prismar</span>
          </div>

          {/* Heading */}
          <div className="mb-8">
            <h1 className="font-display text-2xl font-extrabold text-gray-900 mb-1">Bienvenido de vuelta</h1>
            <p className="text-sm text-gray-400">Accede a tu cuenta de Prismar</p>
          </div>

          {/* Form */}
          <form className="space-y-5" onSubmit={handleSubmit}>
            <div>
              <label htmlFor="email" className="block text-sm font-medium text-gray-700 mb-1.5">Correo electrónico</label>
              <div className="relative">
                <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-gray-400">
                  <EnvelopeIcon className="w-[18px] h-[18px]" />
                </span>
                <input
                  id="email"
                  name="email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="tu@ejemplo.com"
                  className={inputBase}
                  required
                />
              </div>
            </div>

            <div>
              <label htmlFor="password" className="block text-sm font-medium text-gray-700 mb-1.5">Contraseña</label>
              <div className="relative">
                <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-gray-400">
                  <LockClosedIcon className="w-[18px] h-[18px]" />
                </span>
                <input
                  id="password"
                  name="password"
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className={`${inputBase} pr-10`}
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3.5 inset-y-0 flex items-center text-gray-400 hover:text-gray-600 transition-colors"
                >
                  {showPassword ? <EyeSlashIcon className="w-[18px] h-[18px]" /> : <EyeIcon className="w-[18px] h-[18px]" />}
                </button>
              </div>
            </div>

            {error && (
              <p className="text-red-600 text-xs text-center bg-red-50 border border-red-100 rounded-lg py-2 px-3">
                {error}
              </p>
            )}

            <div className="flex items-center justify-between">
              <label className="flex items-center gap-2 cursor-pointer">
                <input type="checkbox" className="rounded border-gray-300 text-brand-violet focus:ring-brand-violet w-3.5 h-3.5" />
                <span className="text-xs text-gray-500">Recordarme</span>
              </label>
              <a href="#" className="text-xs text-brand-blue hover:text-brand-violet transition-colors font-medium">
                ¿Olvidaste tu contraseña?
              </a>
            </div>

            <button
              type="submit"
              disabled={loadingForm}
              className="w-full inline-flex items-center justify-center gap-2 bg-gradient-to-r from-brand-blue to-brand-violet hover:brightness-110 text-white font-bold text-[15px] py-3.5 rounded-xl transition-all shadow-lg shadow-brand-blue/25 hover:-translate-y-0.5 disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:translate-y-0"
            >
              {loadingForm ? "Ingresando..." : "Iniciar sesión"}
            </button>
          </form>

          {/* Footer */}
          <p className="mt-8 text-center text-xs text-gray-400">
            ¿No tienes cuenta?{" "}
            <a href="#" className="text-brand-blue hover:text-brand-violet font-medium transition-colors">
              Contacta con soporte
            </a>
          </p>
        </motion.div>
      </div>
    </div>
  );
};

export default Login;
