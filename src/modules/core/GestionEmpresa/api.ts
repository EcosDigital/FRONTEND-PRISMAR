import api from "../../../services/axios";
import uploadApi from "../upload/api";
import { EmpresaRequest, SedeHorarioRequest, SedeRequest } from "./types";

export const EmpresaRecentsApi = async () => {
    const res = await api.get("/core/company/")
    return res
}

export const EmpresaByIDApi = async (id: number) => {
    const res = await api.get(`/core/company/${id}`)
    return res
}

export const RegisterEmpresaApi = async (data: EmpresaRequest) => {
    const res = await api.post(`/core/company`, data)
    return res.data
} 

export const UpdateEmpresaApi = async (id: number, data: EmpresaRequest) => {
    const res = await api.put(`/core/company/${id}`, data)
    return res.data
}

//sedes

export const SedeRecentsApi = async () => {
    const res = await api.get(`/core/sedes`)
    return res.data
}

export const SedeByIDApi = async (id: number) => {
    const res = await api.get(`/core/sedes/${id}`)
    return res.data
}

export const RegisterSedeApi = async (data: SedeRequest) => {
    const res = await api.post(`/core/sedes`, data)
    return res.data
}

export const UpdateSedeApi = async (id: number, data: SedeRequest) => {
    const res = await api.put(`/core/sedes/${id}`, data)
    return res.data
}

// ── Imagen de sede ────────────────────────────────────────────────────────
// El backend borra el archivo físico anterior automáticamente al reemplazarla.
export const UploadSedeImagenApi = async (id: number, file: File) => {
    const formData = new FormData();
    formData.append("image", file);
    const res = await uploadApi.post(`/core/sedes/${id}/imagen`, formData);
    return res.data;
};

// ── Horario de atención por sede ──────────────────────────────────────────

export const SedeHorariosApi = async (id: number) => {
    const res = await api.get(`/core/sedes/${id}/horarios`);
    return res.data;
};

export const SaveSedeHorarioApi = async (
    id: number,
    diaSemana: number,
    data: SedeHorarioRequest,
) => {
    const res = await api.put(`/core/sedes/${id}/horarios/${diaSemana}`, data);
    return res.data;
};

export const UploadImageApi = async (file: File): Promise<string> => {
    
    const formData = new FormData();
    formData.append('image', file)

    const res = await api.post('/core/uploads/images', formData, {
        headers: {
            'Content-Type': 'multipart/form-data',
        }
    })

    return res.data.url

}

