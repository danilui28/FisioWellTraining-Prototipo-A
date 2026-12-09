import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { Activity, CalendarCheck, Loader2, ShieldCheck, Users } from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";
import { crearAdministradorInicial, iniciarSesionConUsuario } from "@/lib/cuentas.functions";

export const Route = createFileRoute("/auth")({
  head: () => ({
    meta: [
      { title: "Iniciar sesión — FisioWellTraining" },
      { name: "description", content: "Acceso al sistema de gestión de FisioWellTraining." },
      { property: "og:title", content: "Iniciar sesión — FisioWellTraining" },
      { property: "og:description", content: "Acceso al sistema de gestión de FisioWellTraining." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: PaginaAcceso,
});

const existeAdminQuery = {
  queryKey: ["existe-administrador"] as const,
  queryFn: async () => {
    const { data, error } = await supabase.rpc("existe_administrador");
    if (error) throw error;
    return data;
  },
};

function PaginaAcceso() {
  const navigate = useNavigate();
  const existeAdmin = useQuery(existeAdminQuery);

  useEffect(() => {
    void supabase.auth.getSession().then(({ data }) => {
      if (data.session) void navigate({ to: "/dashboard", replace: true });
    });
  }, [navigate]);

  return (
    <div className="grid min-h-screen lg:grid-cols-[1.1fr_1fr]">
      <aside className="bg-brand hidden flex-col justify-between p-12 text-primary-foreground lg:flex">
        <div className="flex items-center gap-3">
          <div className="flex size-10 items-center justify-center rounded-xl bg-primary-foreground/15">
            <Activity className="size-5" />
          </div>
          <span className="text-lg font-extrabold tracking-tight">FisioWellTraining</span>
        </div>
        <div>
          <h2 className="max-w-md text-4xl font-extrabold leading-tight tracking-tight">
            Pacientes, citas y equipo en un solo lugar.
          </h2>
          <ul className="mt-8 space-y-4 text-sm text-primary-foreground/85">
            <li className="flex items-center gap-3">
              <Users className="size-4 shrink-0" /> Registro e historial de pacientes
            </li>
            <li className="flex items-center gap-3">
              <CalendarCheck className="size-4 shrink-0" /> Citas y calendario del personal
            </li>
            <li className="flex items-center gap-3">
              <ShieldCheck className="size-4 shrink-0" /> Acceso según el tipo de usuario
            </li>
          </ul>
        </div>
        <p className="text-xs text-primary-foreground/60">
          Los datos personales se tratan conforme a la Ley Orgánica de Protección de Datos
          Personales de Ecuador.
        </p>
      </aside>

      <main className="flex items-center justify-center bg-background p-6">
        <div className="w-full max-w-sm">
          <div className="mb-8 flex items-center gap-3 lg:hidden">
            <div className="flex size-10 items-center justify-center rounded-xl bg-primary text-primary-foreground">
              <Activity className="size-5" />
            </div>
            <span className="text-lg font-extrabold tracking-tight">FisioWellTraining</span>
          </div>
          {existeAdmin.isPending ? (
            <div className="flex justify-center py-16 text-muted-foreground">
              <Loader2 className="size-6 animate-spin" />
            </div>
          ) : existeAdmin.data === false ? (
            <FormularioAdminInicial />
          ) : (
            <FormularioIngreso />
          )}
        </div>
      </main>
    </div>
  );
}

function traducirIngreso(mensaje: string): string {
  const m = mensaje.toLowerCase();
  if (m.includes("banned")) return "Tu cuenta está desactivada. Contacta al administrador.";
  if (m.includes("invalid login")) return "Usuario o contraseña incorrectos.";
  return "No se pudo iniciar sesión. Inténtalo de nuevo.";
}

function FormularioIngreso() {
  const navigate = useNavigate();
  const ingresarConUsuario = useServerFn(iniciarSesionConUsuario);
  const [identificador, setIdentificador] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);

  const ingreso = useMutation({
    mutationFn: async () => {
      const id = identificador.trim();
      if (id.includes("@")) {
        const { error: e } = await supabase.auth.signInWithPassword({ email: id, password });
        if (e) throw new Error(traducirIngreso(e.message));
        return;
      }
      const r = await ingresarConUsuario({ data: { usuario: id, password } });
      if (!r.ok) throw new Error(r.error);
      const { error: e } = await supabase.auth.setSession({
        access_token: r.access_token,
        refresh_token: r.refresh_token,
      });
      if (e) throw new Error("No se pudo iniciar sesión. Inténtalo de nuevo.");
    },
    onSuccess: () => void navigate({ to: "/dashboard", replace: true }),
    onError: (e) => setError(e.message),
  });

  function enviar(ev: FormEvent) {
    ev.preventDefault();
    setError(null);
    if (!identificador.trim() || !password) {
      setError("Ingresa tu correo o usuario y tu contraseña.");
      return;
    }
    ingreso.mutate();
  }

  return (
    <form onSubmit={enviar} className="space-y-5" noValidate>
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight">Iniciar sesión</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Ingresa con tu cuenta del establecimiento.
        </p>
      </div>
      <div className="space-y-2">
        <Label htmlFor="identificador">Correo electrónico o usuario</Label>
        <Input
          id="identificador"
          autoComplete="username"
          value={identificador}
          onChange={(e) => setIdentificador(e.target.value)}
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor="password">Contraseña</Label>
        <Input
          id="password"
          type="password"
          autoComplete="current-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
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
      <Button type="submit" className="w-full" disabled={ingreso.isPending}>
        {ingreso.isPending ? <Loader2 className="animate-spin" /> : null}
        Iniciar sesión
      </Button>
    </form>
  );
}

function FormularioAdminInicial() {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const crear = useServerFn(crearAdministradorInicial);
  const [f, setF] = useState({ nombre: "", apellido: "", correo: "", usuario: "", password: "" });
  const [error, setError] = useState<string | null>(null);
  const campo = (k: keyof typeof f) => ({
    value: f[k],
    onChange: (e: React.ChangeEvent<HTMLInputElement>) =>
      setF((p) => ({ ...p, [k]: e.target.value })),
  });

  const registro = useMutation({
    mutationFn: async () => {
      const r = await crear({ data: f });
      if (!r.ok) throw new Error(r.error);
      const { error: e } = await supabase.auth.signInWithPassword({
        email: f.correo.trim().toLowerCase(),
        password: f.password,
      });
      if (e) throw new Error("La cuenta se creó. Inicia sesión con tus datos.");
    },
    onSuccess: () => {
      toast.success("Cuenta de administrador creada");
      void navigate({ to: "/dashboard", replace: true });
    },
    onError: (e) => setError(e.message),
    onSettled: () => void queryClient.invalidateQueries({ queryKey: existeAdminQuery.queryKey }),
  });

  function enviar(ev: FormEvent) {
    ev.preventDefault();
    setError(null);
    if (
      !f.nombre.trim() ||
      !f.apellido.trim() ||
      !f.correo.trim() ||
      !f.usuario.trim() ||
      !f.password
    ) {
      setError("Completa todos los campos.");
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.correo.trim())) {
      setError("Ingresa un correo electrónico válido.");
      return;
    }
    if (!/^[a-zA-Z0-9._-]{3,30}$/.test(f.usuario.trim())) {
      setError("El usuario debe tener de 3 a 30 letras, números, puntos o guiones.");
      return;
    }
    if (f.password.length < 8) {
      setError("La contraseña debe tener al menos 8 caracteres.");
      return;
    }
    registro.mutate();
  }

  return (
    <form onSubmit={enviar} className="space-y-4" noValidate>
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight">Crear administrador</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Configuración inicial: esta cuenta tendrá acceso completo. Este formulario solo aparece
          una vez.
        </p>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-2">
          <Label htmlFor="a-nombre">Nombre</Label>
          <Input id="a-nombre" {...campo("nombre")} />
        </div>
        <div className="space-y-2">
          <Label htmlFor="a-apellido">Apellido</Label>
          <Input id="a-apellido" {...campo("apellido")} />
        </div>
      </div>
      <div className="space-y-2">
        <Label htmlFor="a-correo">Correo electrónico</Label>
        <Input id="a-correo" type="email" autoComplete="email" {...campo("correo")} />
      </div>
      <div className="space-y-2">
        <Label htmlFor="a-usuario">Usuario</Label>
        <Input id="a-usuario" autoComplete="username" {...campo("usuario")} />
      </div>
      <div className="space-y-2">
        <Label htmlFor="a-password">Contraseña</Label>
        <Input id="a-password" type="password" autoComplete="new-password" {...campo("password")} />
      </div>
      {error ? (
        <p
          role="alert"
          className="rounded-lg bg-cancelada-soft px-3 py-2 text-sm font-medium text-cancelada-ink"
        >
          {error}
        </p>
      ) : null}
      <Button type="submit" className="w-full" disabled={registro.isPending}>
        {registro.isPending ? <Loader2 className="animate-spin" /> : null}
        Crear cuenta de administrador
      </Button>
    </form>
  );
}
