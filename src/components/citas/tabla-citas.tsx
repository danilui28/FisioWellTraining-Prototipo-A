import { Eye, MoreHorizontal, Pencil } from "lucide-react";

import { EstadoBadge } from "@/components/estado-badge";
import { FilaVacia, FilasCargando } from "@/components/pagina";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useCambiarEstado } from "@/hooks/use-citas";
import { ESTADOS } from "@/lib/citas-reglas";
import { fechaLarga, horaCorta, type CitaDetallada } from "@/lib/datos";

export function TablaCitas({
  citas,
  cargando,
  vacio,
  onVer,
  onEditar,
}: {
  citas: CitaDetallada[] | undefined;
  cargando: boolean;
  vacio: string;
  onVer?: (c: CitaDetallada) => void;
  onEditar?: ((c: CitaDetallada) => void) | undefined;
}) {
  const cambiarEstado = useCambiarEstado();
  const conAcciones = Boolean(onVer);
  const columnas = conAcciones ? 7 : 6;

  return (
    <Table className="min-w-[760px]">
      <TableHeader>
        <TableRow>
          <TableHead>Paciente</TableHead>
          <TableHead>Fecha</TableHead>
          <TableHead>Hora</TableHead>
          <TableHead>Servicio</TableHead>
          <TableHead>Personal</TableHead>
          <TableHead>Estado</TableHead>
          {conAcciones ? <TableHead className="text-right">Acciones</TableHead> : null}
        </TableRow>
      </TableHeader>
      <TableBody>
        {cargando ? (
          <FilasCargando columnas={columnas} />
        ) : !citas || citas.length === 0 ? (
          <FilaVacia columnas={columnas} texto={vacio} />
        ) : (
          citas.map((c) => (
            <TableRow key={c.id}>
              <TableCell>
                <p className="font-medium">
                  {c.paciente?.nombre} {c.paciente?.apellido}
                </p>
                <p className="text-xs tabular-nums text-muted-foreground">{c.paciente?.cedula}</p>
              </TableCell>
              <TableCell className="capitalize">{fechaLarga(c.fecha)}</TableCell>
              <TableCell className="tabular-nums">{horaCorta(c.hora)}</TableCell>
              <TableCell>{c.servicio?.nombre}</TableCell>
              <TableCell>
                {c.personal?.nombre} {c.personal?.apellido}
              </TableCell>
              <TableCell>
                <EstadoBadge estado={c.estado} />
              </TableCell>
              {onVer ? (
                <TableCell>
                  <div className="flex justify-end gap-1">
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label="Ver cita"
                      onClick={() => onVer(c)}
                    >
                      <Eye />
                    </Button>
                    {onEditar ? (
                      <Button
                        variant="ghost"
                        size="icon"
                        aria-label="Editar cita"
                        onClick={() => onEditar(c)}
                      >
                        <Pencil />
                      </Button>
                    ) : null}
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="icon" aria-label="Cambiar estado">
                          <MoreHorizontal />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuLabel>Cambiar estado</DropdownMenuLabel>
                        {ESTADOS.map((e) => (
                          <DropdownMenuItem
                            key={e.valor}
                            disabled={e.valor === c.estado}
                            onSelect={() => cambiarEstado.mutate({ id: c.id, estado: e.valor })}
                          >
                            {e.etiqueta}
                          </DropdownMenuItem>
                        ))}
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </div>
                </TableCell>
              ) : null}
            </TableRow>
          ))
        )}
      </TableBody>
    </Table>
  );
}
