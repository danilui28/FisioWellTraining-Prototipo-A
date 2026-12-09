import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import { supabase } from "@/integrations/supabase/client";
import { etiquetaEstado, type Estado } from "@/lib/citas-reglas";
import { codigoError, mensajeError } from "@/lib/datos";

/** Cambia el estado de una cita y refresca tablas, calendario y estadísticas. */
export function useCambiarEstado() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, estado }: { id: string; estado: Estado }) => {
      const { data, error } = await supabase
        .from("citas")
        .update({ estado })
        .eq("id", id)
        .select("id")
        .maybeSingle();
      if (error) throw error;
      if (!data) throw { code: "NO_AUTORIZADA" };
      return estado;
    },
    onSuccess: (estado) => {
      toast.success(`Cita marcada como ${etiquetaEstado(estado).toLowerCase()}`);
      return queryClient.invalidateQueries({ queryKey: ["citas"] });
    },
    onError: (e) =>
      toast.error(
        codigoError(e) === "23505"
          ? "No se puede reactivar: el trabajador ya tiene otra cita en ese horario."
          : codigoError(e) === "23514"
            ? "La base de datos aún no acepta Agendado, Cancelado y Modificado; hay que actualizar su regla de estados en Lovable."
            : codigoError(e) === "NO_AUTORIZADA"
              ? "No se pudo cambiar: tu cuenta no tiene permiso para editar esta cita."
              : mensajeError(e, "No se pudo cambiar el estado de la cita."),
      ),
  });
}
