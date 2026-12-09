import { useEffect } from 'react';
import Toast, { useToast } from '../../../../shared/components/common/toast';
import { EVENTO_NOTIFICACION, NotificacionRecibida } from '../push';

// con la pestaña abierta y visible el navegador no muestra el aviso del
// sistema operativo: se lo entrega a la página, así que lo mostramos acá
const AvisoNotificacion = () => {
  const { toast, showToast, hideToast } = useToast();

  useEffect(() => {
    const alRecibir = (event: Event) => {
      const { titulo, mensaje } = (event as CustomEvent<NotificacionRecibida>).detail;
      showToast('info', titulo, mensaje);
    };

    window.addEventListener(EVENTO_NOTIFICACION, alRecibir);
    return () => window.removeEventListener(EVENTO_NOTIFICACION, alRecibir);
  }, [showToast]);

  return (
    <Toast
      isVisible={toast.isVisible}
      type={toast.type}
      title={toast.title}
      message={toast.message}
      onClose={hideToast}
      duration={6000}
      position="top-right"
    />
  );
};

export default AvisoNotificacion;
