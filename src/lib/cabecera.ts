/** Metadatos de página para head() de cada pantalla. */
export function cabecera(titulo: string, descripcion: string) {
  const completo = `${titulo} — FisioWellTraining`;
  return {
    meta: [
      { title: completo },
      { name: "description", content: descripcion },
      { property: "og:title", content: completo },
      { property: "og:description", content: descripcion },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  };
}
