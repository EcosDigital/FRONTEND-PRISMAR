import { useParams } from "react-router-dom";
import { FormBuilderConfig } from "../../../../shared/types/formBuilder";
import { UserRequest } from "../types";
import { useEffect, useMemo, useState } from "react";
import { FormBuilder } from "../../../../shared/components/form/FormBuilder";
import { searchGeneralApi } from "../../search/search.api";
import { list } from "../../../../shared/types";
import { RegisterUserApi, RolesRecentsApi, UpdateUserApi, UserByIdApi } from "../api";
import Toast, { useToast } from "../../../../shared/components/common/toast";
import { UploadImageApi } from "../../GestionEmpresa/api";
import { TerceroByIDApi } from "../../Terceros/api";

const NewUserPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();

  const [roles, setRoles] = useState<list[]>([]);
  const [logoFile, setLogoFile] = useState<File | null>(null);

  const { toast, showToast, hideToast } = useToast();

  const handleSearchTercero = async (param: string) => {
    const payload = {
      filters: {},
      nombre_codigo: param,
      operacion: 5,
    };

    const res = await searchGeneralApi(payload);
    return res;
  };

  const formConfig: FormBuilderConfig<UserRequest> = useMemo(
    () => ({
      title: "Registro de Usuarios",
      subtitle: "Registre los usuarios de acceso al sistema",
      rows: [
        {
          cols: 1,
          columns: [
            {
              type: "search_tercero",
              name: "id_tercero",
              label: "Buscar Tercero",
              required: !id ? "Debes seleccionar un tercero" : false,
              onSearch: handleSearchTercero,
            },
          ],
        },
        {
          cols: 2,
          columns: [
            {
              type: "email",
              name: "email",
              label: "Email",
              required: !id ? "Debe anexar un email de usuario" : false,
              disabled: !!id,
            },
            {
              type: "select",
              name: "id_rol",
              label: "Rol",
              required: "Debe proporcionar un rol",
              options: roles,
            },
          ],
        },
        {
          cols: 2,
          columns: [
            {
              type: "password",
              name: "password",
              label: "Contraseña",
              required: !id ? "Debe incluir una contraseña" : false,
              disabled: !!id,
            },
            {
              type: "password",
              name: "password_2",
              label: "Repita Contraseña",
              required: !id ? "Debe validar la contraseña" : false,
              disabled: !!id,
            },
          ],
        },
        {
          cols: 2,
          columns: [
            {
              type: "image",
              name: "image_profile",
              label: "Imagen Perfil",
              onUpload: (filename: any) => {
                setLogoFile(filename);
              },
            },
            {
              type: "switch",
              name: "is_active",
              label: "Estado",
              activeLabel: "Registro Activo",
              inactiveLabel: "Registro Inactivo",
            },
          ],
        },
      ],
    }),
    [roles],
  );

  const formHandlers = useMemo(
    () => ({
      onSubmit: async (data: any, isEditMode: boolean) => {
        try {
          if (!isEditMode && String(data.password || "").length < 8) {
            showToast(
              "error",
              "¡Error de validación!",
              "La contraseña debe tener mínimo 8 caracteres",
            );
            throw new Error();
          }

          if (!isEditMode && data.password !== data.password_2) {
            showToast(
              "error",
              "¡Error de validación!",
              "Las contraseñas no coinciden",
            );
            throw new Error();
          }

          let imageProfile = data.logo_url || "";

          if (!isEditMode && logoFile instanceof File) {
            imageProfile = await UploadImageApi(logoFile);
          }

          const payload = {
            email: data.email,
            password: String(data.password),
            id_tercero: data.id_tercero.id,
            id_rol: data.id_rol,
            image_profile: imageProfile,
            activo: data.is_active,
          };

          if (isEditMode && id) {
            const upt = {
              id_tercero: data.id,
              id_rol: data.id_rol,
              image_profile: imageProfile,
              activo: data.is_active,
            };
            
            await UpdateUserApi(parseInt(id), upt);
          } else {
            await RegisterUserApi(payload);
          }
        } catch (error: any) {
          if (!error.response) throw error;

          const errorMsg =
            error.response?.data?.error ||
            error.response?.data?.detalle ||
            "Error al procesar la solicitud";

          showToast("error", "¡Error!", errorMsg);

          throw error;
        }
      },

      onLoadData: async (id: string | number) => {
        try {
          const data = await UserByIdApi(parseInt(id.toString()));
          const user = data.data[0];

          //cargar el tercero
          if (user.id_tercero) {
            const terceroRes = await TerceroByIDApi(user.id_tercero);
            const tercero = terceroRes?.data ?? terceroRes;

            user.id_tercero = {
              id: tercero.id,
              numero_documento: tercero.numero_documento,
              nombre: [
                tercero.primer_nombre,
                tercero.segundo_nombre,
                tercero.primer_apellido,
                tercero.segundo_apellido,
              ]
                .filter(Boolean)
                .join(" "),
            };
          }

          return user;
        } catch (error) {
          throw error;
        }
      },
    }),
    [id],
  );

  //fetch Funcions
  const fetchRoles = async () => {
    try {
      const res = await RolesRecentsApi();

      if (Array.isArray(res?.data)) {
        const arrayJson = res.data.map((item: any) => ({
          value: item.id,
          label: item.nombre,
        }));

        setRoles(arrayJson);
      }
    } catch (error) {
      setRoles([]);
    }
  };

  useEffect(() => {
    fetchRoles();
  }, []);

  return (
    <>
      <FormBuilder<UserRequest>
        config={formConfig}
        handlers={formHandlers}
        redirectPath="/config/search-user"
        successMessages={{
          create: "Usuario registrado exitosamente",
          update: "Usuario actualizado exitosamente",
        }}
      />

      <Toast
        isVisible={toast.isVisible}
        type={toast.type}
        title={toast.title}
        message={toast.message}
        onClose={hideToast}
        position="top-right"
        duration={5000}
      />
    </>
  );
};

export default NewUserPage;
