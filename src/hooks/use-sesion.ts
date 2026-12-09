import { getRouteApi } from "@tanstack/react-router";

const ruta = getRouteApi("/_authenticated");

/** Datos de la cuenta que inició sesión (nombre, rol). Solo dentro de las pantallas protegidas. */
export function useSesion() {
  return ruta.useRouteContext().sesion;
}
