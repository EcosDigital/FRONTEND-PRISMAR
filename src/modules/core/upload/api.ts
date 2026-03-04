import axios from "axios";
import { API_URL } from "../../../app/config";

// Esta instancia NO fuerza Content-Type a JSON
const uploadApi = axios.create({
  baseURL: API_URL,
  withCredentials: true,
  // No declaramos headers globales
});

export default uploadApi;