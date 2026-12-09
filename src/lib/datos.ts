import { format } from "date-fns";
import { es } from "date-fns/locale";

import { supabase } from "@/integrations/supabase/client";

export type Rol = "administrador" | "personal";

export const hoyISO = () => format(new Date(), "yyyy-MM-dd");
export const horaCorta = (hora: string) => hora.slice(0, 5);
export const fechaLarga = (fecha: string) =>
  format(new Date(`${fecha}T00:00:00`), "EEE d 'de' MMM yyyy", { locale: es });
export const idCorto = (id: string) => id.slice(0, 8).toUpperCase();

/** Convierte un error del backend en un mensaje claro en español. */
export function mensajeError(e: unknown, porDefecto: string): string {
  if (e && typeof e === "object") {
    const err = e as { code?: string; message?: string };
    if (err.code === "P0001" && err.message) return err.message;
    if (err.code === "42501") return "No tienes permiso para realizar esta acción.";
  }
  return porDefecto;
}
export const codigoError = (e: unknown): string | undefined =>
  e && typeof e === "object" ? (e as { code?: string }).code : undefined;

const CITA_SELECT =
  "id, fecha, hora, estado, observaciones, paciente_id, servicio_id, personal_id, paciente:pacientes(id, cedula, nombre, apellido), servicio:servicios(id, nombre, activo), personal:perfiles(id, nombre, apellido)";

export type FiltroCitas = {
  fecha?: string | undefined;
  desde?: string | undefined;
  hasta?: string | undefined;
  estado?: string | undefined;
  servicio_id?: string | undefined;
  personal_id?: string | undefined;
  paciente_id?: string | undefined;
  ascendente?: boolean | undefined;
  limite?: number | undefined;
};

export async function listarCitas(f: FiltroCitas = {}) {
  let q = supabase.from("citas").select(CITA_SELECT);
  if (f.fecha) q = q.eq("fecha", f.fecha);
  if (f.desde) q = q.gte("fecha", f.desde);
  if (f.hasta) q = q.lte("fecha", f.hasta);
  if (f.estado) q = q.eq("estado", f.estado);
  if (f.servicio_id) q = q.eq("servicio_id", f.servicio_id);
  if (f.personal_id) q = q.eq("personal_id", f.personal_id);
  if (f.paciente_id) q = q.eq("paciente_id", f.paciente_id);
  const { data, error } = await q
    .order("fecha", { ascending: f.ascendente ?? false })
    .order("hora", { ascending: true })
    .limit(f.limite ?? 500);
  if (error) throw error;
  return data;
}
export type CitaDetallada = Awaited<ReturnType<typeof listarCitas>>[number];

export const citasQuery = (f: FiltroCitas = {}) => ({
  queryKey: ["citas", "lista", f] as const,
  queryFn: () => listarCitas(f),
});

export async function contarCitas(f: { estado?: string; fecha?: string }) {
  let q = supabase.from("citas").select("id", { count: "exact", head: true });
  if (f.estado) q = q.eq("estado", f.estado);
  if (f.fecha) q = q.eq("fecha", f.fecha);
  const { count, error } = await q;
  if (error) throw error;
  return count ?? 0;
}

export const pacientesQuery = {
  queryKey: ["pacientes", "lista"] as const,
  queryFn: async () => {
    const { data, error } = await supabase
      .from("pacientes")
      .select("id, cedula, nombre, apellido, creado_en")
      .order("apellido")
      .order("nombre")
      .limit(1000);
    if (error) throw error;
    return data;
  },
};
export type Paciente = Awaited<ReturnType<typeof pacientesQuery.queryFn>>[number];

export const totalPacientesQuery = {
  queryKey: ["pacientes", "total"] as const,
  queryFn: async () => {
    const { count, error } = await supabase
      .from("pacientes")
      .select("id", { count: "exact", head: true });
    if (error) throw error;
    return count ?? 0;
  },
};

export const serviciosQuery = {
  queryKey: ["servicios", "lista"] as const,
  queryFn: async () => {
    const { data, error } = await supabase
      .from("servicios")
      .select("id, nombre, descripcion, activo, creado_en")
      .order("nombre");
    if (error) throw error;
    return data;
  },
};
export type Servicio = Awaited<ReturnType<typeof serviciosQuery.queryFn>>[number];

export const perfilesQuery = {
  queryKey: ["perfiles", "lista"] as const,
  queryFn: async () => {
    const { data, error } = await supabase
      .from("perfiles")
      .select("id, nombre, apellido, correo, usuario, activo")
      .order("nombre");
    if (error) throw error;
    return data;
  },
};
export type Perfil = Awaited<ReturnType<typeof perfilesQuery.queryFn>>[number];

/** Solo el administrador puede leer los roles de los demás. */
export const rolesQuery = {
  queryKey: ["perfiles", "roles"] as const,
  queryFn: async () => {
    const { data, error } = await supabase.from("user_roles").select("user_id, role");
    if (error) throw error;
    return data;
  },
};
