import { useQueryClient } from "@tanstack/react-query";
import { Link, useNavigate, useRouterState } from "@tanstack/react-router";
import {
  Activity,
  CalendarDays,
  ClipboardList,
  LayoutDashboard,
  LogOut,
  Stethoscope,
  UserCog,
  Users,
} from "lucide-react";

import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from "@/components/ui/sidebar";
import { useSesion } from "@/hooks/use-sesion";
import { supabase } from "@/integrations/supabase/client";

const opciones = [
  { titulo: "Dashboard", url: "/dashboard", icono: LayoutDashboard, soloAdmin: false },
  { titulo: "Pacientes", url: "/pacientes", icono: Users, soloAdmin: false },
  { titulo: "Citas", url: "/citas", icono: ClipboardList, soloAdmin: false },
  { titulo: "Calendario", url: "/calendario", icono: CalendarDays, soloAdmin: false },
  { titulo: "Servicios", url: "/servicios", icono: Stethoscope, soloAdmin: false },
  { titulo: "Personal", url: "/personal", icono: UserCog, soloAdmin: true },
] as const;

export function AppSidebar() {
  const sesion = useSesion();
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const ruta = useRouterState({ select: (s) => s.location.pathname });

  async function cerrarSesion() {
    await queryClient.cancelQueries();
    queryClient.clear();
    await supabase.auth.signOut();
    void navigate({ to: "/auth", replace: true });
  }

  return (
    <Sidebar collapsible="icon">
      <SidebarHeader>
        <div className="flex items-center gap-3 px-1 py-2">
          <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-sidebar-primary text-sidebar-primary-foreground">
            <Activity className="size-5" />
          </div>
          <div className="min-w-0 group-data-[collapsible=icon]:hidden">
            <p className="truncate text-sm font-extrabold tracking-tight">FisioWellTraining</p>
            <p className="truncate text-xs text-sidebar-foreground/70">Gestión de fisioterapia</p>
          </div>
        </div>
      </SidebarHeader>
      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupContent>
            <SidebarMenu>
              {opciones
                .filter((o) => !o.soloAdmin || sesion.rol === "administrador")
                .map((o) => (
                  <SidebarMenuItem key={o.url}>
                    <SidebarMenuButton asChild isActive={ruta === o.url} tooltip={o.titulo}>
                      <Link to={o.url}>
                        <o.icono />
                        <span>{o.titulo}</span>
                      </Link>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>
      <SidebarFooter>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton onClick={() => void cerrarSesion()} tooltip="Cerrar sesión">
              <LogOut />
              <span>Cerrar sesión</span>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>
    </Sidebar>
  );
}
