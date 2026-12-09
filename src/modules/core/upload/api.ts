import axios from "axios";
import { API_URL } from "../../../app/config";

const getTenantFromHost = () => {
  const host = window.location.hostname; // cliente1.localhost
  const parts = host.split(".");

  if (host === "localhost") return null;

  return parts.length > 1 ? parts[0] : null;
};

// Esta instancia NO fuerza Content-Type a JSON (necesario para multipart/form-data)
const uploadApi = axios.create({
  baseURL: API_URL,
  withCredentials: true,
  // No declaramos headers globales
});

uploadApi.interceptors.request.use((config) => {
  const tenant = getTenantFromHost();

  if (tenant) {
    config.headers["X-Tenant-ID"] = tenant;
  }

  const token = sessionStorage.getItem("ecosis_token");
  if (token) {
    config.headers["Authorization"] = `Bearer ${token}`;
  }

  return config;
});

export default uploadApi;