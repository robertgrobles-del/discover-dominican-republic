export function formatVacancyDate(iso: string | null | undefined): string {
  if (!iso) return "";
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(y, m - 1, d).toLocaleDateString("es-DO", { day: "numeric", month: "long", year: "numeric" });
}

export function vacancyContractLabel(contract: string | null | undefined): string {
  const labels: Record<string, string> = {
    "tiempo completo": "Tiempo completo",
    "medio tiempo": "Medio tiempo",
    "por horas": "Por horas",
    proyecto: "Proyecto",
    freelance: "Freelance",
    pasantía: "Pasantía",
  };
  return contract ? (labels[contract] ?? contract) : "—";
}

export function vacancyModalityLabel(modality: string | null | undefined): string {
  const labels: Record<string, string> = { presencial: "Presencial", remoto: "Remoto", híbrido: "Híbrido" };
  return modality ? (labels[modality] ?? modality) : "—";
}
