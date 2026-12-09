export interface MesaRequest {
    codigo: string,
    nombre: string,
    id_estado: number,
    is_active: boolean,
}

// Fila de la tabla de búsqueda/listado: trae tanto el nombre del estado
// (para el badge) como su id (para poder cambiarlo, ej. desde Nueva Orden).
export interface MesaListItem {
    id: number,
    codigo: string,
    nombre: string,
    id_estado: number,
    estado: string,
    is_active: boolean,
}

// Registro individual para cargar el formulario de edición: id_estado numérico (para el select)
export interface MesaFormData {
    id: number,
    codigo: string,
    nombre: string,
    id_estado: number,
    is_active: boolean,
}

// Body del PUT /core/mesas/:id/estado — cambia solo el estado (por id, no
// por nombre: los nombres pueden cambiar, el id no) sin tener que reenviar
// codigo/nombre/is_active como en el update general.
export interface CambiarEstadoMesaRequest {
    id_estado: number,
}
