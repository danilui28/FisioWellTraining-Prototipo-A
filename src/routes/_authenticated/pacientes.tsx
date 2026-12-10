import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { Eye, History, Loader2, Pencil, Search, UserPlus } from "lucide-react";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";

import { HistorialCitasDialog } from "@/components/citas/historial-citas-dialog";
import { EncabezadoPagina, FilaVacia, FilasCargando, Tarjeta } from "@/components/pagina";
import { Button } from "@/components/ui/button";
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
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useSesion } from "@/hooks/use-sesion";
import { supabase } from "@/integrations/supabase/client";
import { cabecera } from "@/lib/cabecera";
import { codigoError, mensajeError, pacientesQuery, type Paciente } from "@/lib/datos";

export const Route = createFileRoute("/_authenticated/pacientes")({
  head: () => cabecera("Pacientes", "Registro y consulta de pacientes."),
  component: Pacientes,
});

type Formulario = { modo: "crear" } | { modo: "editar"; paciente: Paciente };

function Pacientes() {
  const sesion = useSesion();
  const esAdmin = sesion.rol === "administrador";
  const pacientes = useQuery(pacientesQuery);
  const [busqueda, setBusqueda] = useState("");
  const [formulario, setFormulario] = useState<Formulario | null>(null);
  const [ver, setVer] = useState<Paciente | null>(null);
  const [historial, setHistorial] = useState<Paciente | null>(null);

  const termino = busqueda.trim().toLowerCase();
  const filtrados = pacientes.data?.filter(
    (p) =>
      !termino ||
      p.cedula.includes(termino) ||
      `${p.nombre} ${p.apellido}`.toLowerCase().includes(termino),
  );

  return (
    <>
      <EncabezadoPagina
        titulo="Pacientes"
        descripcion="Registra y consulta los pacientes del establecimiento."
      >
        <Button onClick={() => setFormulario({ modo: "crear" })}>
          <UserPlus /> Registrar paciente
        </Button>
      </EncabezadoPagina>

      <Tarjeta>
        <div className="border-b p-4">
          <div className="relative w-full max-w-sm">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              aria-label="Buscar paciente por cédula"
              placeholder="Buscar por cédula o nombre"
              className="pl-9"
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
            />
          </div>
        </div>
        <Table className="min-w-[520px]">
          <TableHeader>
            <TableRow>
              <TableHead>Cédula</TableHead>
              <TableHead>Nombre</TableHead>
              <TableHead>Apellido</TableHead>
              <TableHead className="text-right">Acciones</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {pacientes.isPending ? (
              <FilasCargando columnas={4} />
            ) : !filtrados || filtrados.length === 0 ? (
              <FilaVacia
                columnas={4}
                texto={
                  termino
                    ? "Ningún paciente coincide con la búsqueda."
                    : "Aún no hay pacientes registrados."
                }
              />
            ) : (
              filtrados.map((p) => (
                <TableRow key={p.id}>
                  <TableCell className="font-medium tabular-nums">{p.cedula}</TableCell>
                  <TableCell>{p.nombre}</TableCell>
                  <TableCell>{p.apellido}</TableCell>
                  <TableCell>
                    <div className="flex justify-end gap-1">
                      <Button
                        variant="ghost"
                        size="icon"
                        aria-label="Ver paciente"
                        onClick={() => setVer(p)}
                      >
                        <Eye />
                      </Button>
                      {esAdmin ? (
                        <Button
                          variant="ghost"
                          size="icon"
                          aria-label="Editar paciente"
                          onClick={() => setFormulario({ modo: "editar", paciente: p })}
                        >
                          <Pencil />
                        </Button>
                      ) : null}
                      <Button
                        variant="ghost"
                        size="icon"
                        aria-label="Historial de citas"
                        onClick={() => setHistorial(p)}
                      >
                        <History />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </Tarjeta>

      <Dialog open={formulario !== null} onOpenChange={(o) => !o && setFormulario(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>
              {formulario?.modo === "editar" ? "Editar paciente" : "Registrar paciente"}
            </DialogTitle>
            <DialogDescription>Todos los campos son obligatorios.</DialogDescription>
          </DialogHeader>
          {formulario ? (
            <FormularioPaciente
              key={formulario.modo === "editar" ? formulario.paciente.id : "nuevo"}
              paciente={formulario.modo === "editar" ? formulario.paciente : null}
              onCerrar={() => setFormulario(null)}
            />
          ) : null}
        </DialogContent>
      </Dialog>

      <Dialog open={ver !== null} onOpenChange={(o) => !o && setVer(null)}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle>Datos del paciente</DialogTitle>
            <DialogDescription>Información registrada en el sistema.</DialogDescription>
          </DialogHeader>
          {ver ? (
            <dl className="divide-y text-sm">
              {[
                ["Cédula", ver.cedula],
                ["Nombre", ver.nombre],
                ["Apellido", ver.apellido],
              ].map(([k, v]) => (
                <div key={k} className="flex justify-between gap-4 py-2.5">
                  <dt className="text-muted-foreground">{k}</dt>
                  <dd className="font-semibold">{v}</dd>
                </div>
              ))}
            </dl>
          ) : null}
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => {
                setHistorial(ver);
                setVer(null);
              }}
            >
              <History /> Ver historial
            </Button>
            <Button onClick={() => setVer(null)}>Cerrar</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <HistorialCitasDialog
        abierto={historial !== null}
        onCerrar={() => setHistorial(null)}
        titulo={historial ? `Historial de ${historial.nombre} ${historial.apellido}` : "Historial"}
        descripcion={
          esAdmin
            ? "Todas las citas registradas del paciente."
            : "Citas del paciente asignadas a ti."
        }
        filtro={{ paciente_id: historial?.id ?? "" }}
      />
    </>
  );
}

function FormularioPaciente({
  paciente,
  onCerrar,
}: {
  paciente: Paciente | null;
  onCerrar: () => void;
}) {
  const queryClient = useQueryClient();
  const [f, setF] = useState({
    cedula: paciente?.cedula ?? "",
    nombre: paciente?.nombre ?? "",
    apellido: paciente?.apellido ?? "",
  });
  const [error, setError] = useState<string | null>(null);

  const guardar = useMutation({
    mutationFn: async () => {
      const datos = {
        cedula: f.cedula.trim(),
        nombre: f.nombre.trim(),
        apellido: f.apellido.trim(),
      };
      const { error: e } = paciente
        ? await supabase.from("pacientes").update(datos).eq("id", paciente.id)
        : await supabase.from("pacientes").insert(datos);
      if (e) throw e;
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["pacientes"] });
      await queryClient.invalidateQueries({ queryKey: ["citas"] });
      toast.success(paciente ? "Paciente actualizado" : "Paciente registrado");
      onCerrar();
    },
    onError: (e) => {
      const msg =
        codigoError(e) === "23505"
          ? "Ya existe un paciente con esa cédula."
          : mensajeError(e, "No se pudo guardar el paciente.");
      setError(msg);
      toast.error(msg);
    },
  });

  function enviar(ev: FormEvent) {
    ev.preventDefault();
    setError(null);
    if (!f.cedula.trim() || !f.nombre.trim() || !f.apellido.trim()) {
      setError("Completa la cédula, el nombre y el apellido.");
      return;
    }
    if (!/^\d{10}$/.test(f.cedula.trim())) {
      setError("La cédula debe tener 10 dígitos.");
      return;
    }
    guardar.mutate();
  }

  return (
    <form onSubmit={enviar} className="space-y-4" noValidate>
      <div className="space-y-2">
        <Label htmlFor="p-cedula">Cédula</Label>
        <Input
          id="p-cedula"
          inputMode="numeric"
          maxLength={10}
          value={f.cedula}
          onChange={(e) => setF((p) => ({ ...p, cedula: e.target.value.replace(/\D/g, "") }))}
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor="p-nombre">Nombre</Label>
        <Input
          id="p-nombre"
          maxLength={80}
          value={f.nombre}
          onChange={(e) => setF((p) => ({ ...p, nombre: e.target.value }))}
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor="p-apellido">Apellido</Label>
        <Input
          id="p-apellido"
          maxLength={80}
          value={f.apellido}
          onChange={(e) => setF((p) => ({ ...p, apellido: e.target.value }))}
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
          {paciente ? "Guardar cambios" : "Registrar paciente"}
        </Button>
      </DialogFooter>
    </form>
  );
}
