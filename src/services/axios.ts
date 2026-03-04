import axios from "axios";
import { API_URL } from "../app/config";

const getTenantFromHost = () => {
  const host = window.location.hostname; // cliente1.localhost
  const parts = host.split(".");

  // localhost → admin o single tenant
  if (host === "localhost") return null;

  // cliente1.localhost → cliente1
  return parts.length > 1 ? parts[0] : null;
};

const instance = axios.create({
  baseURL: API_URL,
  withCredentials: true,
  headers: {
    "Content-Type": "application/json",
  },
});

instance.interceptors.request.use((config) => {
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

export default instance;
