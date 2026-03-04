import api from "../../../services/axios";

interface SigninUser {
  email: string;
  password: string;
}

interface SigninResponse {
  message: string;
}

export const signinApi = async (user: SigninUser): Promise<SigninResponse> => {
  const response = await api.post<SigninResponse>("/core/auth/signin", user);

  if (response.data.token) {
    sessionStorage.setItem("ecosis_token", response.data.token);
  }

  return response.data;
};

export const GetAccessApi = async () => {
  const response = await api.get("/core/auth/access", {
    withCredentials: true,
  });
  return response.data;
};

export const AccessApi = async (payload: {id_empresa: number; id_sede?: number | null}) => {
  const response = await api.post("/core/auth/access", payload, {
    withCredentials: true
  })

  if (response.data.token) {
    sessionStorage.setItem("ecosis_token", response.data.token); // ← reemplaza el token básico por el final
  }

  return response.data
}

export const verifyTokenApi = async () => {
  const response = await api.get("/core/auth/verifyToken");
  return response.data; 
};

export const logoutApi = async () => {
  // si quieres, puedes hacer un endpoint de logout que borre la cookie
  return api.post("/core/logout");
};
