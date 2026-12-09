import { useAuth } from '../../../../shared/context/AuthContext';
import { useNavigate } from 'react-router-dom';
import { useTheme } from '../../../../shared/context/ThemeContext';
import { getThemeClasses } from "../../../../shared/utils/themes";
import { Building2, ArrowRight, MapPin, Users, Sparkles } from 'lucide-react';

import { GetAccessApi } from "../api";
import { useEffect, useState } from 'react';


interface Sede {
     id: number;
     id_sede: number;
     nombre: string;
     ubicacion?: string;
   }

   interface Empresa {
     empresa_id: number;
     razon_social: string;
     descripcion: string;
     usa_sedes: boolean;
     sedes?: Sede[];
   }

const VerifyAccess: React.FC = () => {
  const { theme } = useTheme();
  const themeClasses = getThemeClasses(theme);
  const { selectAccess } = useAuth();
  const navigate = useNavigate();

  const [empresas, setEmpresas] = useState<Empresa[]>([]);

  const fetchAccessApi = async() => {
    try {
      const res = await GetAccessApi()
      
      setEmpresas(res)
      
    } catch (error) {
      console.log(error);
    }
  }

  useEffect(() => {
    fetchAccessApi()
  }, []);


  const handleSelect = async (idEmpresa: number, idSede: number) => {
  try {
    await selectAccess(idEmpresa, idSede);
    
    navigate('/dashboard');
  } catch (error) {
    console.error('Error al seleccionar sede', error);
  }


};
  return (
    <div className={`min-h-screen transition-all duration-500 ${themeClasses.primaryBg}`}>
      {/* Header con mejor UX */}
      <div className="pt-12 pb-8 px-6">
        <div className="max-w-4xl mx-auto">
          <div className="text-center mb-8">
            <div>
              <h1 className={`text-2xl font-semibold mb-2 ${themeClasses.primaryText}`}>
                ¡Bienvenido de vuelta! 👋
              </h1>
              <p className={`${themeClasses.secondaryText}`}>
                Selecciona tu espacio de trabajo para continuar
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content - Centrado y con mejor proporción */}
      <div className="px-6 pb-16">
        <div className="max-w-2xl mx-auto">
          {empresas.length ? (
            <div className="grid gap-6">
              {empresas.map((empresa, index) => (
                <div 
                  key={empresa.empresa_id}
                  className={`group relative ${themeClasses.cardBg} ${themeClasses.cardBorder} rounded-3xl overflow-hidden transition-all duration-300 hover:shadow-2xl hover:-translate-y-2 animate-in fade-in slide-in-from-bottom-4`}
                  style={{ animationDelay: `${index * 150}ms` }}
                >
                  {/* Decorative gradient overlay */}
                  <div className={`absolute inset-0 bg-gradient-to-br ${themeClasses.primary} opacity-0 group-hover:opacity-5 transition-opacity duration-300`}></div>
                  
                  <div className="relative p-8">
                    {/* Company Header */}
                    <div className="flex items-start justify-between mb-6">
                      <div className="flex items-start space-x-4">
                        <div className={`relative w-14 h-14 bg-gradient-to-br ${themeClasses.primary} rounded-2xl flex items-center justify-center shadow-lg group-hover:scale-110 transition-transform duration-300`}>
                          <Building2 className="w-7 h-7 text-white" />
                          <div className="absolute -top-1 -right-1 w-4 h-4 bg-green-400 rounded-full border-2 border-white animate-pulse"></div>
                        </div>
                        <div className="flex-1">
                          <h2 className={`text-xl font-semibold mb-1 ${themeClasses.primaryText}`}>
                            {empresa.razon_social}
                          </h2>
                          <p className={`text-sm ${themeClasses.mutedText} mb-2`}>
                            {empresa.descripcion}
                          </p>
                          <div className={`flex items-center text-xs ${themeClasses.secondaryText}`}>
                            <Users className="w-3.5 h-3.5 mr-1" />
                            {empresa.sedes?.length ? `${empresa.sedes.length} ubicaciones disponibles` : 'Sede principal'}
                          </div>
                        </div>
                      </div>
                      <div className={`px-3 py-1 ${themeClasses.accent} rounded-full`}>
                        <span className={`text-xs font-medium ${themeClasses.primaryText}`}>Activo</span>
                      </div>
                    </div>

                    {/* Access Options */}
                    {empresa.sedes && empresa.sedes.length > 0 ? (
                      <div className="space-y-3">
                        <div className={`flex items-center text-sm font-medium ${themeClasses.mutedText} mb-4`}>
                          <Sparkles className="w-4 h-4 mr-2" />
                          Elige tu ubicación preferida
                        </div>
                        
                        <div className="space-y-2">
                          {empresa.sedes.map((sede) => (
                            <button
                              key={sede.id}
                              className={`group/sede w-full flex items-center justify-between p-4 ${themeClasses.accent} ${themeClasses.accentHover} rounded-2xl transition-all duration-300 hover:shadow-md hover:scale-[1.02] border ${themeClasses.cardBorder}`}
                              onClick={() => handleSelect(empresa.empresa_id, sede.id_sede)}
                            >
                              <div className="flex items-center space-x-3">
                                <div className={`w-3 h-3 bg-gradient-to-r ${themeClasses.primary} rounded-full shadow-sm`}></div>
                                <div className="text-left">
                                  <div className={`font-medium ${themeClasses.primaryText}`}>
                                    {sede.nombre}
                                  </div>
                                  <div className={`text-xs ${themeClasses.mutedText} flex items-center`}>
                                    <MapPin className="w-3 h-3 mr-1" />
                                    {sede.ubicacion || 'Ubicación principal'}
                                  </div>
                                </div>
                              </div>
                              <ArrowRight className={`w-4 h-4 ${themeClasses.mutedText} transition-all duration-300 group-hover/sede:translate-x-1 group-hover/sede:${themeClasses.primaryText.replace('text-', 'text-').replace(' dark:', ' dark:')}`} />
                            </button>
                          ))}
                        </div>
                      </div>
                    ) : (
                      <div className="pt-2">
                        <button
                          className={`group/main w-full flex items-center justify-between p-5 bg-gradient-to-r ${themeClasses.primary} text-white rounded-2xl font-semibold transition-all duration-300 hover:shadow-xl hover:scale-[1.02] relative overflow-hidden`}
                          onClick={() => handleSelect(empresa.empresa_id, 0)}
                        >
                          <div className="absolute inset-0 bg-gradient-to-r from-white/0 via-white/20 to-white/0 -translate-x-full group-hover/main:translate-x-full transition-transform duration-700"></div>
                          <span className="relative">Acceder al espacio de trabajo</span>
                          <ArrowRight className="relative w-5 h-5 transition-transform group-hover/main:translate-x-1" />
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            /* Empty State mejorado */
            <div className={`${themeClasses.cardBg} ${themeClasses.cardBorder} rounded-3xl p-12 text-center relative overflow-hidden`}>
              <div className={`absolute inset-0 bg-gradient-to-br ${themeClasses.primary} opacity-5`}></div>
              
              <div className="relative">
                <div className={`w-20 h-20 ${themeClasses.accent} rounded-3xl flex items-center justify-center mx-auto mb-6 shadow-lg`}>
                  <Building2 className={`w-10 h-10 ${themeClasses.primaryText}`} />
                </div>
                
                <h3 className={`text-xl font-semibold mb-3 ${themeClasses.primaryText}`}>
                  ¡Estás casi listo para comenzar!
                </h3>
                <p className={`${themeClasses.secondaryText} mb-8 max-w-md mx-auto leading-relaxed`}>
                  Parece que aún no tienes acceso a ninguna empresa. No te preocupes, 
                  puedes solicitar permisos o crear tu propio espacio de trabajo.
                </p>
                
                <div className="flex flex-col sm:flex-row gap-4 justify-center items-center">
                  <button className={`flex items-center space-x-2 ${themeClasses.secondaryButton} ${themeClasses.secondaryButtonText} px-6 py-3 rounded-2xl font-medium transition-all duration-300 hover:shadow-lg hover:scale-105`}>
                    <Users className="w-4 h-4" />
                    <span>Solicitar Acceso</span>
                  </button>
                  <button onClick={() => navigate("/first-company")} className={`flex items-center space-x-2 bg-gradient-to-r ${themeClasses.primary} text-white px-6 py-3 rounded-2xl font-semibold transition-all duration-300 hover:shadow-lg hover:scale-105 relative overflow-hidden group`}>
                    <div className="absolute inset-0 bg-gradient-to-r from-white/0 via-white/20 to-white/0 -translate-x-full group-hover:translate-x-full transition-transform duration-700"></div>
                    <Building2 className="w-4 h-4 relative" />
                    <span className="relative">Crear Mi Empresa</span>
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default VerifyAccess;