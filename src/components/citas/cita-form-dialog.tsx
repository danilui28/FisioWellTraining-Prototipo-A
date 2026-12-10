import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Check, ChevronsUpDown, Loader2 } from "lucide-react";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { useSesion } from "@/hooks/use-sesion";
import { supabase } from "@/integrations/supabase/client";
import {
  ESTADOS,
  estadoActual,
  hayConflicto,
  PRODUCTOS_CITA,
  productoCita,
  validarCita,
} from "@/lib/citas-reglas";
import {
  codigoError,
  horaCorta,
  hoyISO,
  mensajeError,
  pacientesQuery,
  perfilesQuery,
  serviciosQuery,
  type CitaDetallada,
} from "@/lib/datos";
import { cn } from "@/lib/utils";

type Props = {
  abierto: boolean;
  onCerrar: () => void;
  cita?: CitaDetallada | null;
  fechaInicial?: string | undefined;
};

export function CitaFormDialog({ abierto, onCerrar, cita, fechaInicial }: Props) {
  return (
    <Dialog open={abierto} onOpenChange={(o) => !o && onCerrar()}>
      <DialogContent className="sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>{cita ? "Editar cita" : "Registrar cita"}</DialogTitle>
          <DialogDescription>
            {cita ? "Modifica los datos de la cita." : "Completa los datos para agendar la cita."}
          </DialogDescription>
        </DialogHeader>
        {abierto ? (
          <Formulario
            key={cita?.id ?? "nueva"}
            cita={cita ?? null}
            fechaInicial={fechaInicial}
            onCerrar={onCerrar}
          />
        ) : null}
      </DialogContent>
    </Dialog>
  );
}

function Formulario({
  cita,
  fechaInicial,
  onCerrar,
}: {
  cita: CitaDetallada | null;
  fechaInicial: string | undefined;
  onCerrar: () => void;
}) {
  const sesion = useSesion();
  const esAdmin = sesion.rol === "administrador";
  const queryClient = useQueryClient();
  const pacientes = useQuery(pacientesQuery);
  const servicios = useQuery(serviciosQuery);
  const perfiles = useQuery(perfilesQuery);

  const [f, setF] = useState({
    paciente_id: cita?.paciente_id ?? "",
    fecha: cita?.fecha ?? fechaInicial ?? "",
    hora: cita ? horaCorta(cita.hora) : "",
    estado: estadoActual(cita?.estado),
    servicio_id: cita?.servicio_id ?? "",
    observaciones: cita?.observaciones ?? "",
    personal_id: cita?.personal_id ?? (esAdmin ? "" : sesion.id),
  });
  const [error, setError] = useState<string | null>(null);
  const [buscador, setBuscador] = useState(false);
  const cambiar = (k: keyof typeof f, v: string) => setF((p) => ({ ...p, [k]: v }));

  const opcionesServicio = PRODUCTOS_CITA.map((nombre) => {
    const servicio = (servicios.data ?? []).find((s) => productoCita(s.nombre) === nombre);
    return {
      nombre,
      servicio,
      disponible: Boolean(servicio && (servicio.activo || servicio.id === cita?.servicio_id)),
    };
  });
  const opcionesPersonal = (perfiles.data ?? []).filter((p) =>
    esAdmin ? p.activo || p.id === cita?.personal_id : p.id === sesion.id,
  );
  const paciente = (pacientes.data ?? []).find((p) => p.id === f.paciente_id);

  const guardar = useMutation({
    mutationFn: async () => {
      const { data: existentes, error: e1 } = await supabase
        .from("citas")
        .select("id, personal_id, fecha, hora, estado")
        .eq("personal_id", f.personal_id)
        .eq("fecha", f.fecha);
      if (e1) throw e1;
      if (hayConflicto(existentes, { id: cita?.id, ...f })) {
        throw { code: "23505" };
      }
      const datos = {
        paciente_id: f.paciente_id,
        fecha: f.fecha,
        hora: f.hora,
        servicio_id: f.servicio_id,
        observaciones: f.observaciones.trim(),
        personal_id: f.personal_id,
        estado: f.estado,
      };
      if (cita) {
        const { data, error: e2 } = await supabase
          .from("citas")
          .update(datos)
          .eq("id", cita.id)
          .select("id")
          .maybeSingle();
        if (e2) throw e2;
        if (!data) throw { code: "NO_AUTORIZADA" };
      } else {
        const { error: e2 } = await supabase.from("citas").insert(datos);
        if (e2) throw e2;
      }
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["citas"] });
      toast.success(cita ? "Cita actualizada" : "Cita registrada");
      onCerrar();
    },
    onError: (e) => {
      const msg =
        codigoError(e) === "23505"
          ? "Ese trabajador ya tiene una cita en esa fecha y hora."
          : codigoError(e) === "23514"
            ? "La base de datos aún no acepta Agendado, Cancelado y Modificado; hay que actualizar su regla de estados en Lovable."
            : codigoError(e) === "NO_AUTORIZADA"
              ? "No se pudo actualizar la cita. Tu cuenta no tiene permiso para editarla."
              : mensajeError(e, "No se pudo guardar la cita.");
      setError(msg);
      toast.error(msg);
    },
  });

  function enviar(ev: FormEvent) {
    ev.preventDefault();
    const invalido = validarCita(f, cita?.fecha === f.fecha ? f.fecha : undefined);
    setError(invalido);
    if (!invalido) guardar.mutate();
  }

  return (
    <form onSubmit={enviar} className="space-y-4" noValidate>
      <div className="space-y-2">
        <Label>Paciente</Label>
        <Popover open={buscador} onOpenChange={setBuscador}>
          <PopoverTrigger asChild>
            <Button
              type="button"
              variant="outline"
              role="combobox"
              aria-expanded={buscador}
              aria-label="Paciente"
              className="w-full justify-between font-normal"
            >
              <span className={cn("truncate", !paciente && "text-muted-foreground")}>
                {paciente
                  ? `${paciente.cedula} · ${paciente.nombre} ${paciente.apellido}`
                  : "Buscar por cédula o nombre"}
              </span>
              <ChevronsUpDown className="opacity-50" />
            </Button>
          </PopoverTrigger>
          <PopoverContent className="w-(--radix-popover-trigger-width) p-0" align="start">
            <Command>
              <CommandInput placeholder="Cédula o nombre…" />
              <CommandList>
                <CommandEmpty>No se encontraron pacientes.</CommandEmpty>
                <CommandGroup>
                  {(pacientes.data ?? []).map((p) => (
                    <CommandItem
                      key={p.id}
                      value={`${p.cedula} ${p.nombre} ${p.apellido}`}
                      onSelect={() => {
                        cambiar("paciente_id", p.id);
                        setBuscador(false);
                      }}
                    >
                      <Check className={cn(p.id === f.paciente_id ? "opacity-100" : "opacity-0")} />
                      <span className="font-medium tabular-nums">{p.cedula}</span>
                      <span className="truncate text-muted-foreground">
                        {p.nombre} {p.apellido}
                      </span>
                    </CommandItem>
                  ))}
                </CommandGroup>
              </CommandList>
            </Command>
          </PopoverContent>
        </Popover>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="c-fecha">Fecha</Label>
          <Input
            id="c-fecha"
            type="date"
            min={hoyISO()}
            value={f.fecha}
            onChange={(e) => cambiar("fecha", e.target.value)}
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="c-hora">Hora</Label>
          <Input
            id="c-hora"
            type="time"
            value={f.hora}
            onChange={(e) => cambiar("hora", e.target.value)}
          />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="c-servicio">Producto</Label>
          <Select value={f.servicio_id} onValueChange={(v) => cambiar("servicio_id", v)}>
            <SelectTrigger id="c-servicio" className="w-full">
              <SelectValue placeholder="Selecciona un producto" />
            </SelectTrigger>
            <SelectContent>
              {opcionesServicio.map(({ nombre, servicio, disponible }) => (
                <SelectItem key={nombre} value={servicio?.id ?? nombre} disabled={!disponible}>
                  {nombre}
                  {!disponible ? " (no configurado)" : !servicio?.activo ? " (inactivo)" : ""}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="c-estado">Estado</Label>
          <select
            id="c-estado"
            value={f.estado}
            onChange={(e) => cambiar("estado", e.target.value)}
            className="flex h-9 w-full items-center justify-between rounded-md border border-input bg-background px-3 py-2 text-sm shadow-sm focus:outline-hidden focus:ring-1 focus:ring-ring"
          >
            {ESTADOS.map((e) => (
              <option key={e.valor} value={e.valor}>
                {e.etiqueta}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="c-personal">Personal asignado</Label>
        <Select
          value={f.personal_id}
          onValueChange={(v) => cambiar("personal_id", v)}
          disabled={!esAdmin}
        >
          <SelectTrigger id="c-personal" className="w-full">
            <SelectValue placeholder="Selecciona un trabajador" />
          </SelectTrigger>
          <SelectContent>
            {opcionesPersonal.map((p) => (
              <SelectItem key={p.id} value={p.id}>
                {p.nombre} {p.apellido}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="space-y-2">
        <Label htmlFor="c-obs">Observaciones</Label>
        <Textarea
          id="c-obs"
          rows={3}
          maxLength={1000}
          value={f.observaciones}
          onChange={(e) => cambiar("observaciones", e.target.value)}
          placeholder="Ej.: paciente en recuperación de una operación de rodilla, lesión previa o indicación relevante."
        />
      </div>

      {error ? (
        <p
          role="alert"
          className="rounded-lg bg-cancelada-soft px-3 py-2 text-sm font-medium text-cancelada-ink"
        >
          {error}
        </p>
      ) : null}

      <DialogFooter>
        <Button type="button" variant="outline" onClick={onCerrar}>
          Cancelar
        </Button>
        <Button type="submit" disabled={guardar.isPending}>
          {guardar.isPending ? <Loader2 className="animate-spin" /> : null}
          {cita ? "Guardar cambios" : "Registrar cita"}
        </Button>
      </DialogFooter>
    </form>
  );
}
