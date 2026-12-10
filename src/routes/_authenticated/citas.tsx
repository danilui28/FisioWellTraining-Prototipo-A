import { useQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { CalendarPlus, Search, X } from "lucide-react";
import { useState } from "react";

import { CitaDetalleDialog } from "@/components/citas/cita-detalle-dialog";
import { CitaFormDialog } from "@/components/citas/cita-form-dialog";
import { TablaCitas } from "@/components/citas/tabla-citas";
import { EncabezadoPagina, Tarjeta } from "@/components/pagina";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useSesion } from "@/hooks/use-sesion";
import { cabecera } from "@/lib/cabecera";
import { ESTADOS } from "@/lib/citas-reglas";
import { citasQuery, perfilesQuery, serviciosQuery, type CitaDetallada } from "@/lib/datos";

type Filtros = {
  q?: string;
  fecha?: string;
  estado?: string;
  servicio?: string;
  personal?: string;
};
const CLAVES = ["q", "fecha", "estado", "servicio", "personal"] as const;
const TODOS = "todos";

export const Route = createFileRoute("/_authenticated/citas")({
  validateSearch: (s: Record<string, unknown>): Filtros => {
    const filtros: Filtros = {};
    for (const k of CLAVES) {
      const v = s[k];
      if (typeof v === "string" && v) filtros[k] = v;
    }
    return filtros;
  },
  head: () => cabecera("Citas", "Registro, asignación y seguimiento de citas."),
  component: Citas,
});

function Citas() {
  const sesion = useSesion();
  const esAdmin = sesion.rol === "administrador";
  const filtros = Route.useSearch();
  const navigate = Route.useNavigate();
  const [formulario, setFormulario] = useState<{ cita: CitaDetallada | null } | null>(null);
  const [detalle, setDetalle] = useState<CitaDetallada | null>(null);

  const servicios = useQuery(serviciosQuery);
  const perfiles = useQuery({ ...perfilesQuery, enabled: esAdmin });
  const citas = useQuery(
    citasQuery({
      fecha: filtros.fecha,
      estado: filtros.estado,
      servicio_id: filtros.servicio,
      personal_id: filtros.personal,
    }),
  );

  const termino = (filtros.q ?? "").trim().toLowerCase();
  const visibles = citas.data?.filter(
    (c) =>
      !termino ||
      `${c.paciente?.cedula ?? ""} ${c.paciente?.nombre ?? ""} ${c.paciente?.apellido ?? ""}`
        .toLowerCase()
        .includes(termino),
  );

  function filtrar(clave: (typeof CLAVES)[number], valor: string) {
    void navigate({
      to: ".",
      replace: true,
      search: (previo) => {
        const siguiente = { ...previo };
        if (valor && valor !== TODOS) siguiente[clave] = valor;
        else delete siguiente[clave];
        return siguiente;
      },
    });
  }
  const hayFiltros = CLAVES.some((k) => filtros[k]);

  return (
    <>
      <EncabezadoPagina
        titulo="Citas"
        descripcion={
          esAdmin
            ? "Registra, asigna y administra las citas."
            : "Registra y gestiona tus citas asignadas."
        }
      >
        <Button onClick={() => setFormulario({ cita: null })}>
          <CalendarPlus /> Registrar cita
        </Button>
      </EncabezadoPagina>

      <Tarjeta>
        <div className="grid grid-cols-2 items-center gap-3 border-b p-3 sm:flex sm:flex-wrap sm:p-4">
          <div className="relative col-span-2 min-w-0 sm:min-w-52 sm:flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              aria-label="Buscar por paciente"
              placeholder="Buscar por paciente o cédula"
              className="pl-9"
              value={filtros.q ?? ""}
              onChange={(e) => filtrar("q", e.target.value)}
            />
          </div>
          <Input
            type="date"
            aria-label="Filtrar por fecha"
            className="w-full sm:w-40"
            value={filtros.fecha ?? ""}
            onChange={(e) => filtrar("fecha", e.target.value)}
          />
          <Select value={filtros.estado ?? TODOS} onValueChange={(v) => filtrar("estado", v)}>
            <SelectTrigger className="w-full sm:w-40" aria-label="Filtrar por estado">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={TODOS}>Todos los estados</SelectItem>
              {ESTADOS.map((e) => (
                <SelectItem key={e.valor} value={e.valor}>
                  {e.etiqueta}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select value={filtros.servicio ?? TODOS} onValueChange={(v) => filtrar("servicio", v)}>
            <SelectTrigger className="w-full sm:w-48" aria-label="Filtrar por servicio">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={TODOS}>Todos los servicios</SelectItem>
              {(servicios.data ?? []).map((s) => (
                <SelectItem key={s.id} value={s.id}>
                  {s.nombre}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          {esAdmin ? (
            <Select value={filtros.personal ?? TODOS} onValueChange={(v) => filtrar("personal", v)}>
              <SelectTrigger className="w-full sm:w-48" aria-label="Filtrar por trabajador">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={TODOS}>Todo el personal</SelectItem>
                {(perfiles.data ?? []).map((p) => (
                  <SelectItem key={p.id} value={p.id}>
                    {p.nombre} {p.apellido}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          ) : null}
          {hayFiltros ? (
            <Button
              variant="ghost"
              className="col-span-2 sm:col-span-1"
              onClick={() => void navigate({ to: ".", replace: true, search: {} })}
            >
              <X /> Limpiar
            </Button>
          ) : null}
        </div>
        <TablaCitas
          citas={visibles}
          cargando={citas.isPending}
          vacio={
            hayFiltros ? "Ninguna cita coincide con los filtros." : "Aún no hay citas registradas."
          }
          onVer={setDetalle}
          onEditar={esAdmin ? (c) => setFormulario({ cita: c }) : undefined}
        />
      </Tarjeta>

      <CitaFormDialog
        abierto={formulario !== null}
        cita={formulario?.cita ?? null}
        onCerrar={() => setFormulario(null)}
      />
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
    </>
  );
}
