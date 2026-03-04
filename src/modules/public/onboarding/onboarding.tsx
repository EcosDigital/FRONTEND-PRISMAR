import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  ArrowRight, ArrowLeft, Check, Building2, Mail, Lock, User, 
  Globe, Loader2, Sparkles, CheckCircle2, Package, ShoppingCart,
  Calculator, Wallet, Users, FileText, LayoutGrid, Phone, MapPin,
  Workflow, Calendar, Receipt, Building, PiggyBank, Target,
  FileBarChart, Headphones, FolderKanban, Clock, UserCircle,
  DollarSign, Fingerprint, Palmtree, Award, UserPlus, BarChart3,
  FileSearch, Brain, Bell, Settings, Home
} from 'lucide-react';
import { getModulesApi, registerTnant } from './api';
import { TenantRequest, CategoriaBackend, ModuloBackend, Category, Module } from './types';

// Mapeo completo de iconos
const iconMap: Record<string, any> = {
  Building2, Mail, Lock, User, Globe, Package, ShoppingCart,
  Calculator, Wallet, Users, FileText, LayoutGrid, Phone, MapPin,
  Workflow, Calendar, Receipt, Building, PiggyBank, Target,
  FileBarChart, Headphones, FolderKanban, Clock, UserCircle,
  DollarSign, Fingerprint, Palmtree, Award, UserPlus, BarChart3,
  FileSearch, Brain, Bell, Settings, Home,
};

// ── Color system ─────────────────────────────────────────────────────────────
// Tailwind no puede generar clases dinámicas en runtime, usamos hex directos.
const colorHexMap: Record<string, { primary: string; light: string }> = {
  slate:   { primary: '#64748b', light: '#94a3b8' },
  gray:    { primary: '#6b7280', light: '#9ca3af' },
  red:     { primary: '#ef4444', light: '#f87171' },
  orange:  { primary: '#f97316', light: '#fb923c' },
  amber:   { primary: '#f59e0b', light: '#fbbf24' },
  yellow:  { primary: '#eab308', light: '#facc15' },
  lime:    { primary: '#84cc16', light: '#a3e635' },
  green:   { primary: '#22c55e', light: '#4ade80' },
  emerald: { primary: '#10b981', light: '#34d399' },
  teal:    { primary: '#14b8a6', light: '#2dd4bf' },
  cyan:    { primary: '#06b6d4', light: '#22d3ee' },
  sky:     { primary: '#0ea5e9', light: '#38bdf8' },
  blue:    { primary: '#3b82f6', light: '#60a5fa' },
  indigo:  { primary: '#6366f1', light: '#818cf8' },
  violet:  { primary: '#8b5cf6', light: '#a78bfa' },
  purple:  { primary: '#a855f7', light: '#c084fc' },
  fuchsia: { primary: '#d946ef', light: '#e879f9' },
  pink:    { primary: '#ec4899', light: '#f472b6' },
  rose:    { primary: '#f43f5e', light: '#fb7185' },
};

const fallbackColors = [
  { primary: '#3b82f6', light: '#60a5fa' },
  { primary: '#10b981', light: '#34d399' },
  { primary: '#8b5cf6', light: '#a78bfa' },
  { primary: '#f97316', light: '#fb923c' },
  { primary: '#f43f5e', light: '#fb7185' },
  { primary: '#6366f1', light: '#818cf8' },
  { primary: '#06b6d4', light: '#22d3ee' },
  { primary: '#eab308', light: '#facc15' },
  { primary: '#ef4444', light: '#f87171' },
  { primary: '#14b8a6', light: '#2dd4bf' },
];

/**
 * Extrae colores hex a partir de las clases Tailwind que devuelve el backend.
 * color       → "bg-green-500"  (color fuerte del icono)
 * bgColor     → "bg-green-50"   (fondo suave)
 * borderColor → "border-green-300"
 */
const getModuleColors = (modulo: Module, index: number): { primary: string; light: string } => {
  const source = modulo.color || modulo.bgColor || '';
  const match = source.match(/(?:bg-|border-)([a-zA-Z]+)-\d+/);
  if (match && colorHexMap[match[1].toLowerCase()]) {
    return colorHexMap[match[1].toLowerCase()];
  }
  return fallbackColors[index % fallbackColors.length];
};

const OnboardingFlow = () => {
  const navigate = useNavigate();
  const [step, setStep] = useState(1);
  const [categorias, setCategorias] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState(false);
  const [selectedModules, setSelectedModules] = useState<string[]>([]);
  const [subdomainEdited, setSubdomainEdited] = useState(false);

  const [formData, setFormData] = useState({
    empresa: {
      razon_social: '',
      nit: '',
      dv: '',
      id_tipo_empresa: 1,
      id_pais: 1,
      id_departamento: 10,
      id_ciudad: 429,
      direccion: '',
      telefono: '',
      email_contacto: '',
      subdominio: ''
    },
    admin: {
      primer_nombre: '',
      segundo_nombre: '',
      primer_apellido: '',
      segundo_apellido: '',
      email: '',
      numero_documento: '',
      password: ''
    },
    licencia: {
      tipo: 'trial',
      duracion_dias: 15
    },
    modulos: [] as string[]
  });

  const getIconComponent = (iconName: string) => {
    const IconComponent = iconMap[iconName] || LayoutGrid;
    return <IconComponent className="w-6 h-6" />;
  };

  const generateSubdomain = (razonSocial: string) => {
    if (subdomainEdited) return;
    
    const subdomain = razonSocial
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]/g, '')
      .substring(0, 20);
    
    setFormData(prev => ({
      ...prev,
      empresa: { ...prev.empresa, subdominio: subdomain }
    }));
  };

  useEffect(() => {
    const fetchModules = async () => {
      try {
        const response = await getModulesApi();
        const categoriasTransformadas: Category[] = response.data.map((cat: CategoriaBackend) => ({
          id: cat.id_categoria,
          nombre: cat.nombre_categoria,
          descripcion: cat.descripcion_categoria,
          modulos: cat.modulos.map((mod: ModuloBackend) => ({
            id: mod.id,
            codigo: mod.codigo,
            nombre: mod.nombre || 'Módulo',
            descripcion: mod.descripcion,
            icon: getIconComponent(mod.icono),
            color: mod.color,
            bgColor: mod.bg_color,
            borderColor: mod.border_color
          }))
        }));
        setCategorias(categoriasTransformadas);
        setLoading(false);
      } catch (err) {
        console.error(err);
        setLoading(false);
      }
    };
    fetchModules();
  }, []);

  const toggleModule = (moduleCode: string) => {
    setSelectedModules(prev => 
      prev.includes(moduleCode)
        ? prev.filter(code => code !== moduleCode)
        : [...prev, moduleCode]
    );
  };

  const handleSubmit = async () => {
    setProcessing(true);
    
    try {
      const payload = {
        ...formData,
        modulos: selectedModules
      };

      await registerTnant(payload);
      
      const SubDominio = formData.empresa.subdominio;
      const Dominio = import.meta.env.VITE_TENANT_DOMAIN
      
      const protocol = import.meta.env.DEV ? 'http' : 'https';
    
      window.location.href = `${protocol}://${SubDominio}.${Dominio}`;

      
    } catch (error: any) {
      console.error('Error:', error);
      alert(error.response?.data?.error || 'Error al crear la cuenta');
      setProcessing(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-white flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-gray-600">Cargando módulos...</p>
        </div>
      </div>
    );
  }

  if (processing) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-600 via-blue-700 to-indigo-900 flex items-center justify-center p-4">
        <motion.div 
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          className="text-center max-w-lg"
        >
          <motion.div
            animate={{ rotate: 360 }}
            transition={{ duration: 2, repeat: Infinity, ease: "linear" }}
            className="w-24 h-24 mx-auto mb-8"
          >
            <Sparkles className="w-full h-full text-white" />
          </motion.div>
          
          <h2 className="text-4xl font-bold text-white mb-4">
            Estamos construyendo tu espacio de trabajo
          </h2>
          
          <p className="text-blue-100 text-lg mb-8">
            Configurando tu cuenta y módulos seleccionados...
          </p>

          <div className="flex flex-col gap-4 text-left bg-white/10 backdrop-blur-sm rounded-2xl p-6">
            <ProcessStep completed text="Creando base de datos" />
            <ProcessStep text="Instalando módulos seleccionados" />
            <ProcessStep text="Configurando usuario administrador" />
          </div>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-white">
      {/* Header */}
      <header className="border-b border-gray-100 sticky top-0 z-50 bg-white/95 backdrop-blur-sm">
        <div className="max-w-7xl mx-auto px-6 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-blue-600 flex items-center justify-center">
                <span className="text-white font-bold text-lg">E</span>
              </div>
              <span className="font-semibold text-xl text-gray-900">Ecoos</span>
            </div>
            
            <div className="flex items-center gap-8">
              <StepIndicator number={1} label="Módulos" active={step === 1} completed={step > 1} />
              <div className="w-12 h-px bg-gray-200" />
              <StepIndicator number={2} label="Empresa" active={step === 2} completed={step > 2} />
              <div className="w-12 h-px bg-gray-200" />
              <StepIndicator number={3} label="Usuario" active={step === 3} completed={step > 3} />
            </div>

            <button 
              onClick={() => navigate('/')}
              className="text-sm text-gray-600 hover:text-gray-900"
            >
              Salir
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-6 py-12">
        <AnimatePresence mode="wait">
          {step === 1 && (
            <Step1Modules
              categorias={categorias}
              selectedModules={selectedModules}
              toggleModule={toggleModule}
              onNext={() => setStep(2)}
            />
          )}
          
          {step === 2 && (
            <Step2Company
              formData={formData}
              setFormData={setFormData}
              generateSubdomain={generateSubdomain}
              subdomainEdited={subdomainEdited}
              setSubdomainEdited={setSubdomainEdited}
              onBack={() => setStep(1)}
              onNext={() => setStep(3)}
            />
          )}
          
          {step === 3 && (
            <Step3Admin
              formData={formData}
              setFormData={setFormData}
              selectedCount={selectedModules.length}
              onBack={() => setStep(2)}
              onSubmit={handleSubmit}
            />
          )}
        </AnimatePresence>
      </main>
    </div>
  );
};

const StepIndicator = ({ number, label, active, completed }: any) => (
  <div className="flex items-center gap-2">
    <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-semibold transition-all ${
      completed ? 'bg-green-500 text-white' :
      active ? 'bg-blue-600 text-white' :
      'bg-gray-100 text-gray-400'
    }`}>
      {completed ? <Check className="w-4 h-4" /> : number}
    </div>
    <span className={`text-sm font-medium hidden md:block ${
      active ? 'text-gray-900' : 'text-gray-400'
    }`}>{label}</span>
  </div>
);

const ProcessStep = ({ completed = false, text }: { completed?: boolean; text: string }) => (
  <div className="flex items-center gap-3 text-white">
    {completed ? (
      <CheckCircle2 className="w-5 h-5 text-green-300 flex-shrink-0" />
    ) : (
      <Loader2 className="w-5 h-5 animate-spin flex-shrink-0" />
    )}
    <span className="text-sm">{text}</span>
  </div>
);

const Step1Modules = ({ categorias, selectedModules, toggleModule, onNext }: any) => {
  const selectedCount = selectedModules.length;

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -20 }}
      className="max-w-6xl mx-auto"
    >
      {/* Header */}
      <div className="text-center mb-10">
        <h1 className="text-3xl md:text-4xl font-bold text-gray-900 mb-3">
          Selecciona tus <span className="text-blue-600">módulos</span>
        </h1>
        <p className="text-gray-500 max-w-xl mx-auto">
          Elige las aplicaciones que necesita tu empresa. Podrás agregar más en cualquier momento.
        </p>
      </div>

      {/* Categories */}
      <div className="space-y-8 mb-10">
        {categorias.map((categoria: Category, catIdx: number) => (
          <motion.div
            key={categoria.id}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: catIdx * 0.06 }}
          >
            {/* Category header */}
            <div className="flex items-center gap-3 mb-4">
              <span className="text-xs font-semibold uppercase tracking-wider text-gray-400">
                {categoria.nombre}
              </span>
              <div className="h-px flex-1 bg-gray-100" />
            </div>

            {/* Module cards grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
              {categoria.modulos.map((modulo: Module, modIdx: number) => {
                const isSelected = selectedModules.includes(modulo.codigo);
                const colors = getModuleColors(modulo, catIdx * 10 + modIdx);

                return (
                  <motion.button
                    key={modulo.id}
                    onClick={() => toggleModule(modulo.codigo)}
                    initial={{ opacity: 0, scale: 0.97 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ delay: catIdx * 0.04 + modIdx * 0.03 }}
                    whileHover={{ y: -2 }}
                    whileTap={{ scale: 0.98 }}
                    className="relative group flex flex-col text-left p-4 rounded-xl border transition-all duration-200 overflow-hidden"
                    style={{
                      background: isSelected ? `${colors.primary}08` : '#ffffff',
                      borderColor: isSelected ? `${colors.primary}50` : '#e5e7eb',
                      boxShadow: isSelected
                        ? `0 2px 12px ${colors.primary}18`
                        : '0 1px 2px rgba(0,0,0,0.04)',
                    }}
                  >
                    {/* Top row: icon + check */}
                    <div className="flex items-start justify-between mb-3">
                      {/* Icon */}
                      <div
                        className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0"
                        style={{
                          background: `linear-gradient(135deg, ${colors.primary}, ${colors.light})`,
                          boxShadow: isSelected ? `0 4px 12px ${colors.primary}35` : `0 2px 6px ${colors.primary}20`,
                        }}
                      >
                        <span className="text-white">
                          {modulo.icon}
                        </span>
                      </div>

                      {/* Check dot */}
                      <div
                        className="w-5 h-5 rounded-full flex items-center justify-center flex-shrink-0 transition-all duration-200"
                        style={{
                          background: isSelected ? colors.primary : '#f3f4f6',
                        }}
                      >
                        {isSelected && <Check className="w-3 h-3 text-white" strokeWidth={3} />}
                      </div>
                    </div>

                    {/* Name */}
                    <h4
                      className="font-semibold text-sm mb-1 transition-colors duration-200"
                      style={{ color: isSelected ? colors.primary : '#111827' }}
                    >
                      {modulo.nombre}
                    </h4>

                    {/* Description */}
                    <p className="text-xs text-gray-400 line-clamp-2 leading-relaxed">
                      {modulo.descripcion}
                    </p>

                    {/* Bottom bar */}
                    {isSelected && (
                      <div
                        className="absolute bottom-0 left-0 right-0 h-0.5"
                        style={{ background: `linear-gradient(90deg, ${colors.primary}, ${colors.light})` }}
                      />
                    )}
                  </motion.button>
                );
              })}
            </div>
          </motion.div>
        ))}
      </div>

      {/* CTA */}
      <div className="flex flex-col items-center gap-2">
        <button
          onClick={onNext}
          disabled={selectedCount === 0}
          className="group px-8 py-3.5 text-white font-semibold rounded-xl flex items-center gap-2 transition-all duration-200 disabled:opacity-40 disabled:cursor-not-allowed"
          style={{
            background: 'linear-gradient(135deg, #3b82f6, #6366f1)',
            boxShadow: selectedCount > 0 ? '0 4px 16px rgba(99,102,241,0.3)' : 'none',
          }}
        >
          Continuar con {selectedCount} módulo{selectedCount !== 1 ? 's' : ''}
          <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5" />
        </button>
        <p className="text-xs text-gray-400">
          {selectedCount === 0
            ? 'Selecciona al menos un módulo para continuar'
            : `Podrás agregar más módulos después`}
        </p>
      </div>
    </motion.div>
  );
};

const Step2Company = ({ formData, setFormData, generateSubdomain, subdomainEdited, setSubdomainEdited, onBack, onNext }: any) => (
  <motion.div
    initial={{ opacity: 0, y: 20 }}
    animate={{ opacity: 1, y: 0 }}
    exit={{ opacity: 0, y: -20 }}
    className="max-w-3xl mx-auto"
  >
    <div className="text-center mb-12">
      <h1 className="text-4xl font-bold text-gray-900 mb-4">
        Información de tu <span className="text-blue-600">empresa</span>
      </h1>
      <p className="text-lg text-gray-600">
        Cuéntanos sobre tu empresa para personalizar tu experiencia
      </p>
    </div>

    <div className="bg-white rounded-2xl border border-gray-200 p-8 space-y-6">
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">Razón Social *</label>
        <input
          type="text"
          value={formData.empresa.razon_social}
          onChange={(e) => {
            setFormData({ ...formData, empresa: { ...formData.empresa, razon_social: e.target.value }});
            generateSubdomain(e.target.value);
          }}
          className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          placeholder="Mi Empresa S.A.S"
          required
        />
      </div>

      <div className="grid grid-cols-3 gap-4">
        <div className="col-span-2">
          <label className="block text-sm font-medium text-gray-700 mb-2">NIT *</label>
          <input
            type="text"
            value={formData.empresa.nit}
            onChange={(e) => setFormData({ ...formData, empresa: { ...formData.empresa, nit: e.target.value }})}
            className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500"
            placeholder="900123456"
            required
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">DV</label>
          <input
            type="text"
            maxLength={1}
            value={formData.empresa.dv}
            onChange={(e) => setFormData({ ...formData, empresa: { ...formData.empresa, dv: e.target.value }})}
            className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500"
            placeholder="7"
          />
        </div>
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">Subdominio *</label>
        <div className="flex items-center gap-2">
          <input
            type="text"
            value={formData.empresa.subdominio}
            onChange={(e) => {
              setSubdomainEdited(true);
              setFormData({ ...formData, empresa: { ...formData.empresa, subdominio: e.target.value }});
            }}
            className="flex-1 px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500"
            placeholder="miempresa"
            required
          />
          <span className="text-gray-600 font-medium">.prismar.org</span>
        </div>
        <p className="text-sm text-gray-500 mt-2">Esta será la URL de acceso a tu plataforma</p>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">Teléfono *</label>
          <input
            type="tel"
            value={formData.empresa.telefono}
            onChange={(e) => setFormData({ ...formData, empresa: { ...formData.empresa, telefono: e.target.value }})}
            className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500"
            placeholder="+57 300 123 4567"
            required
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">Email de contacto *</label>
          <input
            type="email"
            value={formData.empresa.email_contacto}
            onChange={(e) => setFormData({ ...formData, empresa: { ...formData.empresa, email_contacto: e.target.value }})}
            className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500"
            placeholder="contacto@empresa.com"
            required
          />
        </div>
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">Dirección</label>
        <input
          type="text"
          value={formData.empresa.direccion}
          onChange={(e) => setFormData({ ...formData, empresa: { ...formData.empresa, direccion: e.target.value }})}
          className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500"
          placeholder="Calle 123 #45-67"
        />
      </div>
    </div>

    <div className="flex gap-4 mt-8">
      <button 
        onClick={onBack} 
        className="flex-1 px-6 py-4 border-2 border-gray-300 text-gray-700 hover:bg-gray-50 font-semibold rounded-xl transition-all flex items-center justify-center gap-2"
      >
        <ArrowLeft className="w-5 h-5" />
        Atrás
      </button>
      <button 
        onClick={onNext} 
        className="flex-1 px-6 py-4 bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-xl transition-all flex items-center justify-center gap-2 shadow-lg shadow-blue-600/25"
      >
        Continuar
        <ArrowRight className="w-5 h-5" />
      </button>
    </div>
  </motion.div>
);

const Step3Admin = ({ formData, setFormData, selectedCount, onBack, onSubmit }: any) => (
  <motion.div
    initial={{ opacity: 0, y: 20 }}
    animate={{ opacity: 1, y: 0 }}
    exit={{ opacity: 0, y: -20 }}
    className="max-w-3xl mx-auto"
  >
    <div className="text-center mb-12">
      <h1 className="text-4xl font-bold text-gray-900 mb-4">
        Crea tu <span className="text-blue-600">usuario administrador</span>
      </h1>
      <p className="text-lg text-gray-600">
        Este será el usuario principal con acceso completo al sistema
      </p>
    </div>

    <div className="bg-white rounded-2xl border border-gray-200 p-8 space-y-6">
      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">Primer Nombre *</label>
          <input
            type="text"
            value={formData.admin.primer_nombre}
            onChange={(e) => setFormData({ ...formData, admin: { ...formData.admin, primer_nombre: e.target.value }})}
            className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500"
            required
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">Segundo Nombre</label>
          <input
            type="text"
            value={formData.admin.segundo_nombre}
            onChange={(e) => setFormData({ ...formData, admin: { ...formData.admin, segundo_nombre: e.target.value }})}
            className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500"
          />
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">Primer Apellido *</label>
          <input
            type="text"
            value={formData.admin.primer_apellido}
            onChange={(e) => setFormData({ ...formData, admin: { ...formData.admin, primer_apellido: e.target.value }})}
            className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500"
            required
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">Segundo Apellido</label>
          <input
            type="text"
            value={formData.admin.segundo_apellido}
            onChange={(e) => setFormData({ ...formData, admin: { ...formData.admin, segundo_apellido: e.target.value }})}
            className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500"
          />
        </div>
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">Número de Documento *</label>
        <input
          type="text"
          value={formData.admin.numero_documento}
          onChange={(e) => setFormData({ ...formData, admin: { ...formData.admin, numero_documento: e.target.value }})}
          className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500"
          required
        />
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">Email *</label>
        <input
          type="email"
          value={formData.admin.email}
          onChange={(e) => setFormData({ ...formData, admin: { ...formData.admin, email: e.target.value }})}
          className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500"
          placeholder="admin@empresa.com"
          required
        />
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">Contraseña *</label>
        <input
          type="password"
          value={formData.admin.password}
          onChange={(e) => setFormData({ ...formData, admin: { ...formData.admin, password: e.target.value }})}
          className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500"
          minLength={8}
          required
        />
        <p className="text-sm text-gray-500 mt-2">Mínimo 8 caracteres</p>
      </div>
    </div>

    <div className="bg-blue-50 border border-blue-200 rounded-xl p-4 mt-6">
      <p className="text-sm text-blue-900">
        <strong>Resumen:</strong> Estás a punto de crear tu cuenta con {selectedCount} módulo{selectedCount !== 1 ? 's' : ''} seleccionado{selectedCount !== 1 ? 's' : ''}.
      </p>
    </div>

    <div className="flex gap-4 mt-8">
      <button 
        onClick={onBack} 
        className="flex-1 px-6 py-4 border-2 border-gray-300 text-gray-700 hover:bg-gray-50 font-semibold rounded-xl transition-all flex items-center justify-center gap-2"
      >
        <ArrowLeft className="w-5 h-5" />
        Atrás
      </button>
      <button 
        onClick={onSubmit} 
        className="flex-1 px-6 py-4 bg-green-600 hover:bg-green-700 text-white font-semibold rounded-xl transition-all flex items-center justify-center gap-2 shadow-lg shadow-green-600/25"
      >
        <Sparkles className="w-5 h-5" />
        Crear mi cuenta
      </button>
    </div>
  </motion.div>
);

export default OnboardingFlow;