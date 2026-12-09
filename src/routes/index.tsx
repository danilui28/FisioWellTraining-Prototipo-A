import { createFileRoute, redirect } from "@tanstack/react-router";

// Sin página pública: la raíz lleva al panel, y el acceso protegido envía a /auth si no hay sesión.
export const Route = createFileRoute("/")({
  beforeLoad: () => {
    throw redirect({ to: "/dashboard" });
  },
});
