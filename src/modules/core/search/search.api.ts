
import api from '../../../services/axios'
import { SearchPayload } from '../../../shared/components/common/searhDynamics';

export const searchGeneralApi = async (data: SearchPayload) => {
    //console.log(data);
    const res = await api.post("/core/search-dynamics", data)

   
   
    
    // Verificar si el primer elemento tiene qry_busquedas_dinamicas: null
    if (Array.isArray(res.data.data) && 
        res.data.data.length === 1 && 
        res.data.data[0]?.qry_busquedas_dinamicas === null) {
        return { data: [] }
    } 

    return res.data 
}