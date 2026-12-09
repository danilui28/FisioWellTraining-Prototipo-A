export type Estado = "agendado" | "cancelado" | "modificado";

export const ESTADOS: { valor: Estado; etiqueta: string }[] = [
  { valor: "agendado", etiqueta: "Agendado" },
  { valor: "cancelado", etiqueta: "Cancelado" },
  { valor: "modificado", etiqueta: "Modificado" },
];

export const PRODUCTOS_CITA = [
  "Masajes",
  "Tratamientos por lesión preventivos",
  "Entrenamientos funcionales",
] as const;

export function productoCita(nombre: string): (typeof PRODUCTOS_CITA)[number] | undefined {
  const normalizado = nombre.trim().toLocaleLowerCase("es");
  return PRODUCTOS_CITA.find((producto) => producto.toLocaleLowerCase("es") === normalizado);
}

export function etiquetaEstado(estado: string): string {
  return ESTADOS.find((e) => e.valor === estado)?.etiqueta ?? estado;
}

export type CamposCita = {
  paciente_id: string;
  fecha: string;
  hora: string;
  servicio_id: string;
  personal_id: string;
};

/** Devuelve el primer motivo por el que la cita no se puede guardar, o null si es válida. */
export function validarCita(c: CamposCita): string | null {
  if (!c.paciente_id) return "Selecciona un paciente.";
  if (!c.fecha) return "Selecciona la fecha de la cita.";
  if (!c.hora) return "Selecciona la hora de la cita.";
  if (!c.servicio_id) return "Selecciona un servicio.";
  if (!c.personal_id) return "Asigna la cita a un trabajador.";
  return null;
}

export type CitaHorario = {
  id: string;
  personal_id: string;
  fecha: string;
  hora: string;
  estado: string;
};

const hhmm = (hora: string) => hora.slice(0, 5);

/** Un trabajador no puede tener dos citas activas en la misma fecha y hora. */
export function hayConflicto(
  existentes: CitaHorario[],
  nueva: {
    id?: string | undefined;
    personal_id: string;
    fecha: string;
    hora: string;
    estado?: string | undefined;
  },
): boolean {
  if (nueva.estado === "cancelado") return false;
  return existentes.some(
    (c) =>
      c.id !== nueva.id &&
      c.estado !== "cancelado" &&
      c.personal_id === nueva.personal_id &&
      c.fecha === nueva.fecha &&
      hhmm(c.hora) === hhmm(nueva.hora),
  );
}
