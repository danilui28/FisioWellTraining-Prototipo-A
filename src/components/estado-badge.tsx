import { etiquetaEstado } from "@/lib/citas-reglas";
import { cn } from "@/lib/utils";

const estilos: Record<string, string> = {
  agendado: "bg-pendiente-soft text-pendiente-ink ring-pendiente/50",
  pendiente: "bg-pendiente-soft text-pendiente-ink ring-pendiente/50",
  modificado: "bg-atendida-soft text-atendida-ink ring-atendida/40",
  atendida: "bg-atendida-soft text-atendida-ink ring-atendida/40",
  cancelado: "bg-cancelada-soft text-cancelada-ink ring-cancelada/30",
  cancelada: "bg-cancelada-soft text-cancelada-ink ring-cancelada/30",
};

export function EstadoBadge({ estado, className }: { estado: string; className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ring-inset",
        estilos[estado] ?? "bg-muted text-muted-foreground ring-border",
        className,
      )}
    >
      {etiquetaEstado(estado)}
    </span>
  );
}

export function ActivoBadge({ activo }: { activo: boolean }) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ring-inset",
        activo
          ? "bg-atendida-soft text-atendida-ink ring-atendida/40"
          : "bg-muted text-muted-foreground ring-border",
      )}
    >
      {activo ? "Activo" : "Inactivo"}
    </span>
  );
}
