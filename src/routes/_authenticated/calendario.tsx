import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { CalendarPlus } from "lucide-react";
import { Suspense, lazy, useState } from "react";

import { CitaDetalleDialog } from "@/components/citas/cita-detalle-dialog";
import { CitaFormDialog } from "@/components/citas/cita-form-dialog";
import { EstadoBadge } from "@/components/estado-badge";
import { EncabezadoPagina, Tarjeta } from "@/components/pagina";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useSesion } from "@/hooks/use-sesion";
import { cabecera } from "@/lib/cabecera";
import { ESTADOS } from "@/lib/citas-reglas";
import { citasQuery, type CitaDetallada } from "@/lib/datos";

const CalendarioCitas = lazy(() => import("@/components/citas/calendario-citas"));

export const Route = createFileRoute("/_authenticated/calendario")({
  head: () => cabecera("Calendario", "Citas por mes, semana y día."),
  component: Calendario,
});

function Calendario() {
  const sesion = useSesion();
  const esAdmin = sesion.rol === "administrador";
  const [rango, setRango] = useState<{ desde: string; hasta: string } | null>(null);
  const [detalle, setDetalle] = useState<CitaDetallada | null>(null);
  const [formulario, setFormulario] = useState<{ cita: CitaDetallada | null } | null>(null);

  const citas = useQuery({
    ...citasQuery({ desde: rango?.desde, hasta: rango?.hasta, ascendente: true, limite: 1000 }),
    enabled: rango !== null,
    placeholderData: keepPreviousData,
  });

  return (
    <>
      <EncabezadoPagina
        titulo="Calendario"
        descripcion={
          sesion.rol === "administrador"
            ? "Todas las citas del establecimiento."
            : "Tus citas asignadas."
        }
      >
        <Button onClick={() => setFormulario({ cita: null })}>
          <CalendarPlus /> Registrar cita
        </Button>
      </EncabezadoPagina>

      <Tarjeta className="min-w-0 p-3 sm:p-5">
        <div className="mb-4 flex flex-wrap gap-2">
          {ESTADOS.map((e) => (
            <EstadoBadge key={e.valor} estado={e.valor} />
          ))}
        </div>
        <Suspense fallback={<Skeleton className="h-[32rem] w-full" />}>
          <CalendarioCitas
            citas={citas.data ?? []}
            onCita={setDetalle}
            onRango={(desde, hasta) =>
              setRango((r) => (r?.desde === desde && r.hasta === hasta ? r : { desde, hasta }))
            }
          />
        </Suspense>
      </Tarjeta>

      <CitaDetalleDialog
        cita={detalle}
        onCerrar={() => setDetalle(null)}
        onEditar={
          esAdmin
            ? (c) => {
                setDetalle(null);
                setFormulario({ cita: c });
              }
            : undefined
        }
      />
      <CitaFormDialog
        abierto={formulario !== null}
        cita={formulario?.cita ?? null}
        onCerrar={() => setFormulario(null)}
      />
    </>
  );
}
