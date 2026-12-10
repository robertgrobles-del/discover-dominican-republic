import { describe, expect, it } from "vitest";
import { vacancyContractLabel, vacancyModalityLabel, formatVacancyDate } from "@/lib/vacancies";
import { generateJobPostingSchema } from "@/lib/schemas";

describe("vacantes", () => {
  it("etiqueta el tipo de contrato", () => {
    expect(vacancyContractLabel("tiempo completo")).toBe("Tiempo completo");
    expect(vacancyContractLabel("desconocido")).toBe("desconocido");
    expect(vacancyContractLabel(null)).toBe("—");
  });

  it("etiqueta la modalidad", () => {
    expect(vacancyModalityLabel("remoto")).toBe("Remoto");
    expect(vacancyModalityLabel(null)).toBe("—");
  });

  it("formatea la fecha de vencimiento", () => {
    expect(formatVacancyDate("2026-12-31")).toBe("31 de diciembre de 2026");
    expect(formatVacancyDate(null)).toBe("");
  });
});

describe("JSON-LD JobPosting para vacantes", () => {
  it("genera schema con todos los campos requeridos", () => {
    const schema = generateJobPostingSchema({
      title: "Recepcionista",
      description: "Atención al cliente en hotel.",
      datePosted: "2026-12-01",
      validThrough: "2026-12-31",
      employmentType: "tiempo completo",
      hiringOrganization: { name: "Hotel Playa" },
      jobLocation: { addressLocality: "Santo Domingo", addressCountry: "DO" },
      directApply: true,
      identifier: "vac-123",
      url: "https://descubrerepdom.com/vacante/recepcionista",
      image: "/img/vacante.jpg",
    });
    expect(schema["@type"]).toBe("JobPosting");
    expect(schema.title).toBe("Recepcionista");
    expect(schema.validThrough).toBe("2026-12-31");
    expect(schema.directApply).toBe(true);
    expect(schema.identifier).toEqual({ "@type": "PropertyValue", name: "Descubre RD", value: "vac-123" });
  });
});
