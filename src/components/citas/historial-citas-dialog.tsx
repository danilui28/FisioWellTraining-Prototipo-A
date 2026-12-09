import { useQuery } from "@tanstack/react-query";

import { TablaCitas } from "@/components/citas/tabla-citas";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { citasQuery, type FiltroCitas } from "@/lib/datos";

export function HistorialCitasDialog({
  abierto,
  onCerrar,
  titulo,
  descripcion,
  filtro,
}: {
  abierto: boolean;
  onCerrar: () => void;
  titulo: string;
  descripcion: string;
  filtro: FiltroCitas;
}) {
  const citas = useQuery({ ...citasQuery(filtro), enabled: abierto });
  return (
    <Dialog open={abierto} onOpenChange={(o) => !o && onCerrar()}>
      <DialogContent className="sm:max-w-4xl">
        <DialogHeader>
          <DialogTitle>{titulo}</DialogTitle>
          <DialogDescription>{descripcion}</DialogDescription>
        </DialogHeader>
        <div className="max-h-[60vh] overflow-auto rounded-lg border">
          <TablaCitas
            citas={citas.data}
            cargando={citas.isPending}
            vacio="Aún no hay citas registradas."
          />
        </div>
      </DialogContent>
    </Dialog>
  );
}
