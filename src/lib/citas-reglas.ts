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
  if (estado === "pendiente") return "Agendado";
  if (estado === "cancelada") return "Cancelado";
  if (estado === "atendida") return "Modificado";
  return ESTADOS.find((e) => e.valor === estado)?.etiqueta ?? estado;
}

export function estadoActual(estado: string | null | undefined): Estado {
  if (estado === "pendiente") return "agendado";
  if (estado === "cancelada") return "cancelado";
  if (estado === "atendida") return "modificado";
  return ESTADOS.some((e) => e.valor === estado) ? (estado as Estado) : "agendado";
}

export type CamposCita = {
  paciente_id: string;
  fecha: string;
  hora: string;
  servicio_id: string;
  personal_id: string;
};

/** Devuelve el primer motivo por el que la cita no se puede guardar, o null si es válida. */
function hoyLocalISO(): string {
  const hoy = new Date();
  const mes = String(hoy.getMonth() + 1).padStart(2, "0");
  const dia = String(hoy.getDate()).padStart(2, "0");
  return `${hoy.getFullYear()}-${mes}-${dia}`;
}

export function validarCita(c: CamposCita, fechaMinima = hoyLocalISO()): string | null {
  if (!c.paciente_id) return "Selecciona un paciente.";
  if (!c.fecha) return "Selecciona la fecha de la cita.";
  if (c.fecha < fechaMinima) return "La fecha de la cita debe ser hoy o una fecha futura.";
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
