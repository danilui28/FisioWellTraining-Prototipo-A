import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute, redirect } from "@tanstack/react-router";
import { UserPlus } from "lucide-react";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";

import { ActivoBadge } from "@/components/estado-badge";
import { EncabezadoPagina, FilaVacia, Tarjeta } from "@/components/pagina";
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
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { crearTrabajador } from "@/lib/cuentas.functions";
import { cabecera } from "@/lib/cabecera";
import { perfilesQuery, rolesQuery } from "@/lib/datos";
import { usuarioDesdeNombre } from "@/lib/usuario-personal";

export const Route = createFileRoute("/_authenticated/personal")({
  beforeLoad: ({ context }) => {
    if (context.sesion.rol !== "administrador") throw redirect({ to: "/dashboard" });
  },
  head: () => cabecera("Personal", "Gestión del personal del establecimiento."),
  component: Personal,
});

function Personal() {
  const [formularioAbierto, setFormularioAbierto] = useState(false);
  const perfiles = useQuery(perfilesQuery);
  const roles = useQuery(rolesQuery);
  const idsPersonal = new Set(
    (roles.data ?? []).filter((r) => r.role === "personal").map((r) => r.user_id),
  );
  const trabajadores = (perfiles.data ?? []).filter((p) => idsPersonal.has(p.id));
  const errorCarga = perfiles.error || roles.error;

  return (
    <>
      <EncabezadoPagina
        titulo="Personal"
        descripcion="Agrega y consulta las cuentas de los trabajadores del establecimiento."
      >
        <Button onClick={() => setFormularioAbierto(true)}>
          <UserPlus /> Agregar trabajador
        </Button>
      </EncabezadoPagina>

      <Tarjeta>
        {errorCarga ? (
          <p role="alert" className="p-5 text-sm text-destructive">
            No se pudo cargar el personal. Intenta actualizar la página.
          </p>
        ) : (
          <Table className="min-w-[560px]">
            <TableHeader>
              <TableRow>
                <TableHead>Trabajador</TableHead>
                <TableHead>Correo</TableHead>
                <TableHead>Usuario</TableHead>
                <TableHead>Estado</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {perfiles.isPending || roles.isPending ? (
                <TableRow>
                  <TableCell colSpan={4}>
                    <Skeleton className="h-10 w-full" />
                  </TableCell>
                </TableRow>
              ) : trabajadores.length === 0 ? (
                <FilaVacia columnas={4} texto="Aún no hay trabajadores registrados." />
              ) : (
                trabajadores.map((p) => (
                  <TableRow key={p.id}>
                    <TableCell className="font-medium">
                      {p.nombre} {p.apellido}
                    </TableCell>
                    <TableCell>{p.correo}</TableCell>
                    <TableCell className="font-mono text-sm">{p.usuario}</TableCell>
                    <TableCell>
                      <ActivoBadge activo={p.activo} />
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        )}
      </Tarjeta>

      <Dialog open={formularioAbierto} onOpenChange={setFormularioAbierto}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Agregar trabajador</DialogTitle>
            <DialogDescription>
              Crea una cuenta para un trabajador del establecimiento.
            </DialogDescription>
          </DialogHeader>
          {formularioAbierto ? (
            <FormularioTrabajador onCerrar={() => setFormularioAbierto(false)} />
          ) : null}
        </DialogContent>
      </Dialog>
    </>
  );
}

function FormularioTrabajador({ onCerrar }: { onCerrar: () => void }) {
  const queryClient = useQueryClient();
  const [nombre, setNombre] = useState("");
  const [apellido, setApellido] = useState("");
  const [correo, setCorreo] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const usuario = usuarioDesdeNombre(nombre, apellido);

  const crear = useMutation({
    mutationFn: () =>
      crearTrabajador({
        data: { nombre: nombre.trim(), apellido: apellido.trim(), correo: correo.trim(), password },
      }),
    onSuccess: async (resultado) => {
      if (!resultado.ok) {
        setError(resultado.error);
        return;
      }
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: perfilesQuery.queryKey }),
        queryClient.invalidateQueries({ queryKey: rolesQuery.queryKey }),
      ]);
      toast.success(`Trabajador agregado. Su usuario es ${usuario}.`);
      onCerrar();
    },
    onError: (error) => {
      const detalle = error instanceof Error ? error.message.trim() : "";
      const mensaje =
        detalle || "No se pudo crear el trabajador. Revisa los datos e inténtalo otra vez.";
      setError(mensaje);
      toast.error(mensaje);
    },
  });

  function enviar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    setError(null);
    if (!usuario || usuario.length < 3) {
      setError("Escribe un nombre y apellido válidos para generar el usuario.");
      return;
    }
    if (usuario.length > 30) {
      setError("El usuario generado supera los 30 caracteres. Acorta el nombre o apellido.");
      return;
    }
    if (password.length < 8 || password.length > 72) {
      setError("La contraseña debe tener entre 8 y 72 caracteres.");
      return;
    }
    crear.mutate();
  }

  return (
    <form onSubmit={enviar} className="space-y-4" noValidate>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="personal-nombre">Nombre</Label>
          <Input
            id="personal-nombre"
            autoComplete="given-name"
            maxLength={80}
            required
            value={nombre}
            onChange={(e) => setNombre(e.target.value)}
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="personal-apellido">Apellido</Label>
          <Input
            id="personal-apellido"
            autoComplete="family-name"
            maxLength={80}
            required
            value={apellido}
            onChange={(e) => setApellido(e.target.value)}
          />
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="personal-correo">Correo electrónico</Label>
        <Input
          id="personal-correo"
          type="email"
          autoComplete="email"
          maxLength={200}
          required
          value={correo}
          onChange={(e) => setCorreo(e.target.value)}
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="personal-password">Contraseña</Label>
        <Input
          id="personal-password"
          type="password"
          autoComplete="new-password"
          minLength={8}
          maxLength={72}
          required
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
        <p className="text-xs text-muted-foreground">Debe tener entre 8 y 72 caracteres.</p>
      </div>

      <div className="rounded-md border bg-muted/40 px-3 py-2 text-sm">
        <span className="text-muted-foreground">Usuario generado: </span>
        <span className="font-mono font-semibold">{usuario || "nombre_apellido"}</span>
      </div>

      {error ? (
        <p
          role="alert"
          className="rounded-lg bg-cancelada-soft px-3 py-2 text-sm text-cancelada-ink"
        >
          {error}
        </p>
      ) : null}

      <DialogFooter>
        <Button type="button" variant="outline" onClick={onCerrar}>
          Cancelar
        </Button>
        <Button type="submit" disabled={crear.isPending}>
          {crear.isPending ? "Creando cuenta…" : "Agregar trabajador"}
        </Button>
      </DialogFooter>
    </form>
  );
}
