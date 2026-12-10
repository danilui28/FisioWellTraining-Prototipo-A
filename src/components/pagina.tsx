import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";

import { Skeleton } from "@/components/ui/skeleton";

export function EncabezadoPagina({
  titulo,
  descripcion,
  children,
}: {
  titulo: string;
  descripcion: string;
  children?: ReactNode;
}) {
  return (
    <div className="mb-5 flex flex-col items-stretch justify-between gap-3 sm:mb-6 sm:flex-row sm:items-end sm:gap-4">
      <div className="min-w-0">
        <h1 className="text-xl font-extrabold tracking-tight text-foreground sm:text-2xl">
          {titulo}
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">{descripcion}</p>
      </div>
      {children ? (
        <div className="flex w-full shrink-0 flex-wrap gap-2 [&>button]:w-full sm:w-auto sm:justify-end sm:[&>button]:w-auto">
          {children}
        </div>
      ) : null}
    </div>
  );
}

export function Tarjeta({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <div className={`rounded-xl border bg-card shadow-card ${className}`}>{children}</div>;
}

export function TarjetaEstadistica({
  titulo,
  valor,
  icono: Icono,
  tono = "primary",
}: {
  titulo: string;
  valor: number | undefined;
  icono: LucideIcon;
  tono?: "primary" | "pendiente" | "atendida" | "cancelada";
}) {
  const tonos = {
    primary: "bg-secondary text-primary",
    pendiente: "bg-pendiente-soft text-pendiente-ink",
    atendida: "bg-atendida-soft text-atendida-ink",
    cancelada: "bg-cancelada-soft text-cancelada-ink",
  };
  return (
    <Tarjeta className="flex items-center gap-4 p-5">
      <div
        className={`flex size-11 shrink-0 items-center justify-center rounded-lg ${tonos[tono]}`}
      >
        <Icono className="size-5" />
      </div>
      <div className="min-w-0">
        <p className="truncate text-sm font-medium text-muted-foreground">{titulo}</p>
        {valor === undefined ? (
          <Skeleton className="mt-1 h-8 w-12" />
        ) : (
          <p className="text-3xl font-extrabold tracking-tight tabular-nums">{valor}</p>
        )}
      </div>
    </Tarjeta>
  );
}

export function FilasCargando({ columnas }: { columnas: number }) {
  return (
    <>
      {[0, 1, 2, 3].map((i) => (
        <tr key={i} className="border-b">
          <td colSpan={columnas} className="p-3">
            <Skeleton className="h-6 w-full" />
          </td>
        </tr>
      ))}
    </>
  );
}

export function FilaVacia({ columnas, texto }: { columnas: number; texto: string }) {
  return (
    <tr>
      <td colSpan={columnas} className="px-4 py-12 text-center text-sm text-muted-foreground">
        {texto}
      </td>
    </tr>
  );
}
