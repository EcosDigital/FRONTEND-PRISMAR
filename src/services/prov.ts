import axios from "axios";
import { API_URL_PROV } from "../app/config";

const instanceProv = axios.create({
  baseURL: API_URL_PROV,
  withCredentials: true,
  headers: {
    "Content-Type": "application/json",
  },
});

instanceProv.interceptors.request.use((config) => {
  const token = sessionStorage.getItem("ecosis_token");
  if (token) {
    config.headers["Authorization"] = `Bearer ${token}`;
  }

  // Explicitamente NO enviamos X-Tenant-ID para que el backend admin
  // no intente resolver un tenant y rechace la petición con 400
  delete config.headers["X-Tenant-ID"];

  return config;
});

export default instanceProv;