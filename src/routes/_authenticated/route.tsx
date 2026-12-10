import { Outlet, createFileRoute, redirect } from "@tanstack/react-router";

import { AppSidebar } from "@/components/app-sidebar";
import { SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { supabase } from "@/integrations/supabase/client";
import type { Rol } from "@/lib/datos";

export const Route = createFileRoute("/_authenticated")({
  ssr: false,
  beforeLoad: async () => {
    const { data } = await supabase.auth.getUser();
    if (!data.user) throw redirect({ to: "/auth" });

    const [perfil, roles] = await Promise.all([
      supabase
        .from("perfiles")
        .select("id, nombre, apellido, correo, usuario, activo")
        .eq("id", data.user.id)
        .maybeSingle(),
      supabase.from("user_roles").select("role").eq("user_id", data.user.id),
    ]);
    const lista = roles.data ?? [];
    if (!perfil.data || !perfil.data.activo || lista.length === 0) {
      await supabase.auth.signOut();
      throw redirect({ to: "/auth" });
    }
    const rol: Rol = lista.some((r) => r.role === "administrador") ? "administrador" : "personal";
    return { sesion: { ...perfil.data, rol } };
  },
  component: Estructura,
});

function Estructura() {
  const { sesion } = Route.useRouteContext();
  const iniciales = `${sesion.nombre.charAt(0)}${sesion.apellido.charAt(0)}`.toUpperCase();

  return (
    <SidebarProvider>
      <div className="flex min-h-screen w-full bg-background">
        <AppSidebar />
        <div className="flex min-w-0 flex-1 flex-col">
          <header className="sticky top-0 z-10 flex h-14 items-center justify-between gap-4 border-b bg-card/90 px-4 backdrop-blur-sm">
            <SidebarTrigger aria-label="Mostrar u ocultar el menú" />
            <div className="flex min-w-0 items-center gap-3">
              <div className="min-w-0 text-right">
                <p className="truncate text-sm font-semibold leading-tight">
                  {sesion.nombre} {sesion.apellido}
                </p>
                <p className="text-xs capitalize text-muted-foreground">{sesion.rol}</p>
              </div>
              <div className="flex size-9 shrink-0 items-center justify-center rounded-full bg-primary text-xs font-bold text-primary-foreground">
                {iniciales}
              </div>
            </div>
          </header>
          <main className="mx-auto w-full max-w-7xl flex-1 p-4 sm:p-6">
            <Outlet />
          </main>
        </div>
      </div>
    </SidebarProvider>
  );
}
