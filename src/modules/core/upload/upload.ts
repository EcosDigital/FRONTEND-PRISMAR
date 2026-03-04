import api from "./api";

//subir imagen
export const uploadImageApi = async (file: File) => {
    const formData = new FormData();
    formData.append("image", file)
    const res = await api.post("/uploads/images", formData)
    return res.data
}

//eliminar imagen
export const deleteImageApi = async (filename: string) => {
  const res = await api.delete(`/uploads/images/${filename}`);
  return res.data;
};