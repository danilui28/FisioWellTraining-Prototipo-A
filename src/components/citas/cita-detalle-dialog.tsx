import { Pencil } from "lucide-react";
import { useState } from "react";

import { EstadoBadge } from "@/components/estado-badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useCambiarEstado } from "@/hooks/use-citas";
import { useSesion } from "@/hooks/use-sesion";
import { ESTADOS, type Estado } from "@/lib/citas-reglas";
import { fechaLarga, horaCorta, type CitaDetallada } from "@/lib/datos";

export function CitaDetalleDialog({
  cita,
  onCerrar,
  onEditar,
}: {
  cita: CitaDetallada | null;
  onCerrar: () => void;
  onEditar?: (cita: CitaDetallada) => void;
}) {
  return (
    <Dialog open={cita !== null} onOpenChange={(o) => !o && onCerrar()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Detalle de la cita</DialogTitle>
          <DialogDescription>Información completa de la cita seleccionada.</DialogDescription>
        </DialogHeader>
        {cita ? (
          <Contenido key={cita.id} cita={cita} onCerrar={onCerrar} onEditar={onEditar} />
        ) : null}
      </DialogContent>
    </Dialog>
  );
}

function Dato({ etiqueta, children }: { etiqueta: string; children: React.ReactNode }) {
  return (
    <div className="grid grid-cols-[7.5rem_minmax(0,1fr)] gap-3 py-2 text-sm">
      <dt className="text-muted-foreground">{etiqueta}</dt>
      <dd className="font-medium">{children}</dd>
    </div>
  );
}

function Contenido({
  cita,
  onCerrar,
  onEditar,
}: {
  cita: CitaDetallada;
  onCerrar: () => void;
  onEditar: ((cita: CitaDetallada) => void) | undefined;
}) {
  const sesion = useSesion();
  const cambiarEstado = useCambiarEstado();
  const [estado, setEstado] = useState(cita.estado);

  return (
    <>
      <dl className="divide-y">
        <Dato etiqueta="Paciente">
          {cita.paciente?.nombre} {cita.paciente?.apellido}
          <span className="block text-xs font-normal text-muted-foreground">
            Cédula {cita.paciente?.cedula}
          </span>
        </Dato>
        <Dato etiqueta="Fecha">
          <span className="capitalize">{fechaLarga(cita.fecha)}</span>
        </Dato>
        <Dato etiqueta="Hora">{horaCorta(cita.hora)}</Dato>
        <Dato etiqueta="Servicio">{cita.servicio?.nombre}</Dato>
        <Dato etiqueta="Personal">
          {cita.personal?.nombre} {cita.personal?.apellido}
        </Dato>
        <Dato etiqueta="Estado">
          <EstadoBadge estado={estado} />
        </Dato>
        <Dato etiqueta="Observaciones">
          <span className="whitespace-pre-wrap font-normal">
            {cita.observaciones || "Sin observaciones"}
          </span>
        </Dato>
      </dl>
      <DialogFooter className="items-center gap-2 sm:justify-between">
        <Select
          value={estado}
          disabled={cambiarEstado.isPending}
          onValueChange={(v) =>
            cambiarEstado.mutate(
              { id: cita.id, estado: v as Estado },
              { onSuccess: () => setEstado(v) },
            )
          }
        >
          <SelectTrigger className="w-44" aria-label="Cambiar estado">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {ESTADOS.map((e) => (
              <SelectItem key={e.valor} value={e.valor}>
                {e.etiqueta}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <div className="flex gap-2">
          {sesion.rol === "administrador" && onEditar ? (
            <Button variant="outline" onClick={() => onEditar({ ...cita, estado })}>
              <Pencil /> Editar
            </Button>
          ) : null}
          <Button onClick={onCerrar}>Cerrar</Button>
        </div>
      </DialogFooter>
    </>
  );
}
