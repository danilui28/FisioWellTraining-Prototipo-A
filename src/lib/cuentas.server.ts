import { supabaseAdmin } from "@/integrations/supabase/client.server";

export type Resultado = { ok: true } | { ok: false; error: string };

export type DatosCuenta = {
  nombre: string;
  apellido: string;
  correo: string;
  usuario: string;
  password: string;
};

function traducir(mensaje: string, porDefecto: string): string {
  const m = mensaje.toLowerCase();
  if (m.includes("already") && m.includes("registered"))
    return "Ya existe una cuenta con ese correo.";
  if (m.includes("weak") || m.includes("pwned") || m.includes("password"))
    return "La contraseña es demasiado débil o fácil de adivinar. Usa una más segura.";
  if (m.includes("email")) return "El correo electrónico no es válido.";
  return porDefecto;
}

export async function hayAdministrador(): Promise<boolean> {
  const { count, error } = await supabaseAdmin
    .from("user_roles")
    .select("id", { count: "exact", head: true })
    .eq("role", "administrador");
  if (error) throw new Error("No se pudo verificar el administrador");
  return (count ?? 0) > 0;
}

async function identificadorOcupado(
  usuario: string,
  correo: string,
  exceptoId?: string,
): Promise<string | null> {
  const { data, error } = await supabaseAdmin
    .from("perfiles")
    .select("id, usuario, correo")
    .or(`usuario.eq.${usuario},correo.eq.${correo}`);
  if (error) return "No se pudo validar la cuenta.";
  const otro = (data ?? []).find((p) => p.id !== exceptoId);
  if (!otro) return null;
  return otro.usuario === usuario
    ? "Ese nombre de usuario ya está en uso."
    : "Ya existe una cuenta con ese correo.";
}

export async function crearCuenta(
  d: DatosCuenta,
  rol: "administrador" | "personal",
): Promise<Resultado> {
  const usuario = d.usuario.toLowerCase();
  const correo = d.correo.toLowerCase();
  const ocupado = await identificadorOcupado(usuario, correo);
  if (ocupado) return { ok: false, error: ocupado };

  const { data, error } = await supabaseAdmin.auth.admin.createUser({
    email: correo,
    password: d.password,
    email_confirm: true,
  });
  if (error || !data.user) {
    return { ok: false, error: traducir(error?.message ?? "", "No se pudo crear la cuenta.") };
  }
  const id = data.user.id;

  const perfil = await supabaseAdmin
    .from("perfiles")
    .insert({ id, nombre: d.nombre, apellido: d.apellido, correo, usuario });
  const rolRes = perfil.error
    ? null
    : await supabaseAdmin.from("user_roles").insert({ user_id: id, role: rol });
  if (perfil.error || rolRes?.error) {
    await supabaseAdmin.auth.admin.deleteUser(id);
    return { ok: false, error: "No se pudo crear la cuenta." };
  }
  return { ok: true };
}

export async function actualizarCuenta(
  id: string,
  d: Omit<DatosCuenta, "password"> & { password?: string | undefined },
): Promise<Resultado> {
  const usuario = d.usuario.toLowerCase();
  const correo = d.correo.toLowerCase();
  const ocupado = await identificadorOcupado(usuario, correo, id);
  if (ocupado) return { ok: false, error: ocupado };

  const { error } = await supabaseAdmin.auth.admin.updateUserById(id, {
    email: correo,
    email_confirm: true,
    ...(d.password ? { password: d.password } : {}),
  });
  if (error)
    return { ok: false, error: traducir(error.message, "No se pudo actualizar la cuenta.") };

  const perfil = await supabaseAdmin
    .from("perfiles")
    .update({ nombre: d.nombre, apellido: d.apellido, correo, usuario })
    .eq("id", id);
  if (perfil.error) return { ok: false, error: "No se pudo actualizar la cuenta." };
  return { ok: true };
}

export async function cambiarEstadoCuenta(id: string, activo: boolean): Promise<Resultado> {
  const { data: roles } = await supabaseAdmin.from("user_roles").select("role").eq("user_id", id);
  if ((roles ?? []).some((r) => r.role === "administrador")) {
    return { ok: false, error: "La cuenta de administrador no se puede desactivar." };
  }
  const { error } = await supabaseAdmin.auth.admin.updateUserById(id, {
    ban_duration: activo ? "none" : "876000h",
  });
  if (error) return { ok: false, error: "No se pudo cambiar el estado de la cuenta." };
  const perfil = await supabaseAdmin.from("perfiles").update({ activo }).eq("id", id);
  if (perfil.error) return { ok: false, error: "No se pudo cambiar el estado de la cuenta." };
  return { ok: true };
}

export type ResultadoSesion =
  { ok: true; access_token: string; refresh_token: string } | { ok: false; error: string };

/** Inicia sesión con nombre de usuario sin revelar el correo asociado. */
export async function iniciarConUsuario(
  usuario: string,
  password: string,
): Promise<ResultadoSesion> {
  const incorrecto = { ok: false as const, error: "Usuario o contraseña incorrectos." };
  const { data: perfil } = await supabaseAdmin
    .from("perfiles")
    .select("correo")
    .eq("usuario", usuario.toLowerCase())
    .maybeSingle();
  if (!perfil) return incorrecto;

  const url = process.env["SUPABASE_URL"];
  const key = process.env["SUPABASE_PUBLISHABLE_KEY"];
  if (!url || !key) return { ok: false, error: "No se pudo iniciar sesión. Inténtalo de nuevo." };

  const res = await fetch(`${url}/auth/v1/token?grant_type=password`, {
    method: "POST",
    headers: { apikey: key, "Content-Type": "application/json" },
    body: JSON.stringify({ email: perfil.correo, password }),
  });
  const cuerpo = (await res.json().catch(() => ({}))) as Record<string, unknown>;
  if (!res.ok) {
    if (JSON.stringify(cuerpo).toLowerCase().includes("banned")) {
      return { ok: false, error: "Tu cuenta está desactivada. Contacta al administrador." };
    }
    return incorrecto;
  }
  const access = cuerpo["access_token"];
  const refresh = cuerpo["refresh_token"];
  if (typeof access !== "string" || typeof refresh !== "string") return incorrecto;
  return { ok: true, access_token: access, refresh_token: refresh };
}
