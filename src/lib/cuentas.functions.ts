import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { usuarioDesdeNombre } from "@/lib/usuario-personal";
import {
  actualizarCuenta,
  cambiarEstadoCuenta,
  crearCuenta,
  hayAdministrador,
  iniciarConUsuario,
} from "./cuentas.server";

const texto = (max: number) => z.string().trim().min(1).max(max);
const usuario = z
  .string()
  .trim()
  .toLowerCase()
  .regex(/^[a-z0-9._-]{3,30}$/);
const password = z.string().min(8).max(72);

const cuentaSchema = z.object({
  nombre: texto(80),
  apellido: texto(80),
  correo: z.string().trim().toLowerCase().email().max(200),
  usuario,
  password,
});
const trabajadorSchema = cuentaSchema.omit({ usuario: true });

type Contexto = {
  userId: string;
  supabase: {
    rpc: (
      fn: "has_role",
      args: { _user_id: string; _role: "administrador" },
    ) => PromiseLike<{ data: boolean | null }>;
  };
};

async function exigirAdministrador(context: Contexto) {
  const { data } = await context.supabase.rpc("has_role", {
    _user_id: context.userId,
    _role: "administrador",
  });
  if (!data) throw new Error("No autorizado");
}

/** Público a propósito: solo funciona mientras no exista ningún administrador. */
export const crearAdministradorInicial = createServerFn({ method: "POST" })
  .validator((d: unknown) => cuentaSchema.parse(d))
  .handler(async ({ data }) => {
    if (await hayAdministrador()) {
      return { ok: false as const, error: "Ya existe un administrador. Inicia sesión." };
    }
    return crearCuenta(data, "administrador");
  });

/** Público a propósito: valida usuario y contraseña y devuelve la sesión. */
export const iniciarSesionConUsuario = createServerFn({ method: "POST" })
  .validator((d: unknown) =>
    z.object({ usuario: texto(60), password: z.string().min(1).max(72) }).parse(d),
  )
  .handler(async ({ data }) => iniciarConUsuario(data.usuario, data.password));

export const crearTrabajador = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) => trabajadorSchema.parse(d))
  .handler(async ({ data, context }) => {
    try {
      await exigirAdministrador(context);
      const usuario = usuarioDesdeNombre(data.nombre, data.apellido);
      if (usuario.length < 3) {
        return { ok: false as const, error: "El nombre y apellido no generan un usuario válido." };
      }
      if (usuario.length > 30) {
        return { ok: false as const, error: "El usuario generado supera los 30 caracteres." };
      }
      return await crearCuenta({ ...data, usuario }, "personal");
    } catch (error) {
      console.error("[Personal] Error al crear trabajador:", error);
      return {
        ok: false as const,
        error:
          error instanceof Error && error.message
            ? error.message
            : "No se pudo crear la cuenta. Revisa la configuración de Supabase.",
      };
    }
  });

export const actualizarTrabajador = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) =>
    cuentaSchema.extend({ id: z.string().uuid(), password: password.optional() }).parse(d),
  )
  .handler(async ({ data, context }) => {
    await exigirAdministrador(context);
    const { id, ...resto } = data;
    return actualizarCuenta(id, resto);
  });

export const cambiarEstadoTrabajador = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d: unknown) => z.object({ id: z.string().uuid(), activo: z.boolean() }).parse(d))
  .handler(async ({ data, context }) => {
    await exigirAdministrador(context);
    if (data.id === context.userId) {
      return { ok: false as const, error: "No puedes desactivar tu propia cuenta." };
    }
    return cambiarEstadoCuenta(data.id, data.activo);
  });
