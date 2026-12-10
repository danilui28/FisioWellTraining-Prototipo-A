export function usuarioDesdeNombre(nombre: string, apellido: string): string {
  const normalizar = (valor: string) =>
    valor
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, "_")
      .replace(/^_+|_+$/g, "");

  return [normalizar(nombre), normalizar(apellido)].filter(Boolean).join("_");
}
