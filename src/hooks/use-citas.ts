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
      const { error } = await supabase.from("citas").update({ estado }).eq("id", id);
      if (error) throw error;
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
          : mensajeError(e, "No se pudo cambiar el estado de la cita."),
      ),
  });
}
