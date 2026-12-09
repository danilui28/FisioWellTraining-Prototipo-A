import { useQuery } from "@tanstack/react-query";
import { Link, createFileRoute } from "@tanstack/react-router";
import { endOfMonth, format, startOfMonth } from "date-fns";
import { es } from "date-fns/locale";
import {
  CalendarCheck,
  CalendarClock,
  CalendarDays,
  CalendarX,
  UserCog,
  Users,
} from "lucide-react";
import { useState } from "react";

import { CitaDetalleDialog } from "@/components/citas/cita-detalle-dialog";
import { EstadoBadge } from "@/components/estado-badge";
import { EncabezadoPagina, Tarjeta, TarjetaEstadistica } from "@/components/pagina";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Skeleton } from "@/components/ui/skeleton";
import { useSesion } from "@/hooks/use-sesion";
import { supabase } from "@/integrations/supabase/client";
import { cabecera } from "@/lib/cabecera";
import {
  citasQuery,
  contarCitas,
  fechaLarga,
  horaCorta,
  hoyISO,
  totalPacientesQuery,
  type CitaDetallada,
} from "@/lib/datos";

export const Route = createFileRoute("/_authenticated/dashboard")({
  head: () => cabecera("Dashboard", "Resumen de pacientes y citas del establecimiento."),
  component: Dashboard,
});

function ListaCitas({
  citas,
  vacio,
  onVer,
}: {
  citas: CitaDetallada[] | undefined;
  vacio: string;
  onVer: (c: CitaDetallada) => void;
}) {
  if (!citas) return <Skeleton className="m-5 h-24" />;
  if (citas.length === 0)
    return <p className="px-5 py-8 text-center text-sm text-muted-foreground">{vacio}</p>;
  return (
    <ul className="divide-y">
      {citas.map((c) => (
        <li key={c.id}>
          <button
            type="button"
            onClick={() => onVer(c)}
            className="grid w-full grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-4 px-5 py-3 text-left transition-colors hover:bg-accent/60"
          >
            <div className="w-24 shrink-0">
              <p className="text-sm font-bold tabular-nums">{horaCorta(c.hora)}</p>
              <p className="truncate text-xs capitalize text-muted-foreground">
                {fechaLarga(c.fecha)}
              </p>
            </div>
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold">
                {c.paciente?.nombre} {c.paciente?.apellido}
              </p>
              <p className="truncate text-xs text-muted-foreground">
                {c.servicio?.nombre} · {c.personal?.nombre} {c.personal?.apellido}
              </p>
            </div>
            <EstadoBadge estado={c.estado} />
          </button>
        </li>
      ))}
    </ul>
  );
}

function Dashboard() {
  const sesion = useSesion();
  const esAdmin = sesion.rol === "administrador";
  const hoy = hoyISO();
  const [mes, setMes] = useState(() => new Date());
  const [dia, setDia] = useState<Date>(() => new Date());
  const [detalle, setDetalle] = useState<CitaDetallada | null>(null);

  const citasHoy = useQuery({
    queryKey: ["citas", "total", { fecha: hoy }],
    queryFn: () => contarCitas({ fecha: hoy }),
  });
  const agendadas = useQuery({
    queryKey: ["citas", "total", { estado: "agendado" }],
    queryFn: () => contarCitas({ estado: "agendado" }),
  });
  const modificadas = useQuery({
    queryKey: ["citas", "total", { estado: "modificado" }],
    queryFn: () => contarCitas({ estado: "modificado" }),
  });
  const canceladas = useQuery({
    queryKey: ["citas", "total", { estado: "cancelado" }],
    queryFn: () => contarCitas({ estado: "cancelado" }),
  });
  const pacientes = useQuery({ ...totalPacientesQuery, enabled: esAdmin });
  const personal = useQuery({
    queryKey: ["perfiles", "total-personal"],
    enabled: esAdmin,
    queryFn: async () => {
      const { count, error } = await supabase
        .from("user_roles")
        .select("id", { count: "exact", head: true })
        .eq("role", "personal");
      if (error) throw error;
      return count ?? 0;
    },
  });

  const proximas = useQuery(
    citasQuery({ desde: hoy, estado: "agendado", ascendente: true, limite: 20 }),
  );
  const ahora = format(new Date(), "HH:mm");
  const listaProximas = proximas.data
    ?.filter((c) => c.fecha > hoy || horaCorta(c.hora) >= ahora)
    .slice(0, 6);

  const delMes = useQuery(
    citasQuery({
      desde: format(startOfMonth(mes), "yyyy-MM-dd"),
      hasta: format(endOfMonth(mes), "yyyy-MM-dd"),
      ascendente: true,
    }),
  );
  const diaISO = format(dia, "yyyy-MM-dd");
  const delDia = delMes.data?.filter((c) => c.fecha === diaISO);
  const diasConCita = [...new Set((delMes.data ?? []).map((c) => c.fecha))].map(
    (f) => new Date(`${f}T00:00:00`),
  );

  return (
    <>
      <EncabezadoPagina
        titulo={`Hola, ${sesion.nombre}`}
        descripcion={
          esAdmin ? "Resumen general del establecimiento." : "Resumen de tus citas asignadas."
        }
      >
        <Button asChild>
          <Link to="/citas">Ir a citas</Link>
        </Button>
      </EncabezadoPagina>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {esAdmin ? (
          <TarjetaEstadistica titulo="Pacientes registrados" valor={pacientes.data} icono={Users} />
        ) : null}
        <TarjetaEstadistica
          titulo={esAdmin ? "Citas del día" : "Mis citas de hoy"}
          valor={citasHoy.data}
          icono={CalendarDays}
        />
        <TarjetaEstadistica
          titulo="Citas agendadas"
          valor={agendadas.data}
          icono={CalendarClock}
          tono="pendiente"
        />
        <TarjetaEstadistica
          titulo="Citas modificadas"
          valor={modificadas.data}
          icono={CalendarCheck}
          tono="atendida"
        />
        <TarjetaEstadistica
          titulo="Citas canceladas"
          valor={canceladas.data}
          icono={CalendarX}
          tono="cancelada"
        />
        {esAdmin ? (
          <TarjetaEstadistica titulo="Personal registrado" valor={personal.data} icono={UserCog} />
        ) : null}
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1fr)_auto]">
        <Tarjeta>
          <div className="flex items-center justify-between border-b px-5 py-4">
            <h2 className="font-bold">Próximas citas</h2>
            <Link to="/calendario" className="text-sm font-semibold text-primary hover:underline">
              Ver calendario
            </Link>
          </div>
          <ListaCitas
            citas={listaProximas}
            vacio="No hay citas agendadas próximas."
            onVer={setDetalle}
          />
        </Tarjeta>

        <Tarjeta className="lg:w-[22rem]">
          <div className="border-b px-5 py-4">
            <h2 className="font-bold">{esAdmin ? "Calendario" : "Mis asignaciones"}</h2>
          </div>
          <div className="flex justify-center p-3">
            <Calendar
              mode="single"
              required
              locale={es}
              selected={dia}
              onSelect={setDia}
              month={mes}
              onMonthChange={setMes}
              modifiers={{ conCita: diasConCita }}
              modifiersClassNames={{
                conCita: "font-extrabold text-primary underline underline-offset-4",
              }}
            />
          </div>
          <div className="border-t">
            <p className="px-5 pt-3 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              {fechaLarga(diaISO)}
            </p>
            <ListaCitas citas={delDia} vacio="Sin citas este día." onVer={setDetalle} />
          </div>
        </Tarjeta>
      </div>

      <CitaDetalleDialog cita={detalle} onCerrar={() => setDetalle(null)} />
    </>
  );
}
