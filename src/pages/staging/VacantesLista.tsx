import { useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { SEOHead } from "@/components/SEOHead";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { usePublicVacancies } from "@/lib/stagingContent";
import { formatVacancyDate } from "@/lib/vacancies";

export default function VacantesLista() {
  const { filtro, valor = "" } = useParams();
  const slugged = (s: string | null) => (s ?? "").replace(/ /g, "-").replace(/í/g, "i");
  const { data: vacancies = [], isLoading } = usePublicVacancies();
  const [province, setProvince] = useState("");
  const [contract, setContract] = useState("");
  const [modality, setModality] = useState("");

  const provinces = useMemo(() => [...new Map(vacancies.filter((v) => v.province_name).map((v) => [v.province_id, v.province_name!]))], [vacancies]);
  const contracts = useMemo(() => [...new Set(vacancies.map((v) => v.contract_type).filter(Boolean))].sort(), [vacancies]);
  const modalities = useMemo(() => [...new Set(vacancies.map((v) => v.modality).filter(Boolean))].sort(), [vacancies]);

  const shown = vacancies.filter((v) => {
    if (filtro === "provincia" && v.province_slug !== valor) return false;
    if (filtro === "contrato" && slugged(v.contract_type) !== valor) return false;
    if (filtro === "modalidad" && slugged(v.modality) !== valor) return false;
    if (province && v.province_id !== province) return false;
    if (contract && v.contract_type !== contract) return false;
    if (modality && v.modality !== modality) return false;
    return true;
  });

  const title = `Vacantes de empleo en República Dominicana${province ? ` en ${provinces.find(([, n]) => n === province)?.[1]}` : ""}`;
  const description = province
    ? `Vacantes de trabajo publicadas en ${province}. Empleo en República Dominicana por empresa, tipo de contrato y modalidad.`
    : "Vacantes de empleo en República Dominicana: empleos publicados por empresas, con tipo de contrato, modalidad, ubicación y cómo solicitar.";

  return (
    <>
      <SEOHead
        title={`${title} | Descubre RD`}
        description={description}
        url={filtro ? `/vacantes/${filtro}/${valor}` : "/vacantes"}
        breadcrumbs={[{ name: "Inicio", url: "/" }, { name: "Vacantes", url: "/vacantes" }]}
        geo={{ placename: "República Dominicana", region: "DO", latitude: 18.7357, longitude: -70.1627 }}
        noindex={shown.length === 0}
      />
      <Header />
      <main className="container mx-auto px-4 pb-16 pt-28 lg:px-8">
        <nav aria-label="Migas de pan" className="mb-4 text-sm text-muted-foreground">
          <Link to="/" className="hover:text-foreground">Inicio</Link> <span aria-hidden="true">/</span> <span aria-current="page">Vacantes</span>
        </nav>
        <h1 className="font-display text-4xl font-bold text-foreground md:text-5xl">Vacantes de empleo</h1>
        <p className="mt-2 max-w-2xl text-muted-foreground">Empleos publicados por empresas en República Dominicana. Solo vacantes vigentes y publicadas.</p>

        <div role="group" aria-label="Filtrar vacantes" className="mt-8 flex flex-wrap gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-medium text-muted-foreground">Provincia</span>
            {[[null, "Todas"] as [string | null, string], ...provinces].map(([id, name]) => {
              const active = province === id;
              return (
                <button key={id ?? "todas"} type="button" aria-pressed={active} onClick={() => setProvince(id ?? "")}
                  className={`rounded-full border px-3 py-1 text-xs font-medium transition-colors ${active ? "border-primary bg-primary text-primary-foreground" : "border-border hover:border-primary/50"}`}>
                  {name}
                </button>
              );
            })}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-medium text-muted-foreground">Contrato</span>
            {[null, ...contracts].map((c) => {
              const active = contract === c;
              return (
                <button key={c ?? "todos"} type="button" aria-pressed={active} onClick={() => setContract(c ?? "")}
                  className={`rounded-full border px-3 py-1 text-xs font-medium transition-colors ${active ? "border-primary bg-primary text-primary-foreground" : "border-border hover:border-primary/50"}`}>
                  {c ?? "Todos"}
                </button>
              );
            })}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-medium text-muted-foreground">Modalidad</span>
            {[null, ...modalities].map((m) => {
              const active = modality === m;
              return (
                <button key={m ?? "todas"} type="button" aria-pressed={active} onClick={() => setModality(m ?? "")}
                  className={`rounded-full border px-3 py-1 text-xs font-medium transition-colors ${active ? "border-primary bg-primary text-primary-foreground" : "border-border hover:border-primary/50"}`}>
                  {m ?? "Todas"}
                </button>
              );
            })}
          </div>
        </div>

        {isLoading ? (
          <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">{[0, 1, 2].map((i) => <Skeleton key={i} className="h-80 rounded-2xl" />)}</div>
        ) : shown.length === 0 ? (
          <p className="mt-10 rounded-2xl border border-dashed border-border p-10 text-center text-muted-foreground">No hay vacantes publicadas que coincidan con el filtro.</p>
        ) : (
          <ul className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {shown.map((v) => (
              <li key={v.id}>
                <article className="group h-full overflow-hidden rounded-2xl border border-border bg-card transition-colors hover:border-primary/50">
                  <Link to={`/vacante/${v.slug}`} className="block h-full">
                    <div className="aspect-[16/10] overflow-hidden bg-muted">
                      {v.image_url && <img src={v.image_url} alt={v.image_alt || ""} width={640} height={400} loading="lazy" className="h-full w-full object-cover" />}
                    </div>
                    <div className="p-5">
                      <p className="text-xs font-bold uppercase tracking-widest text-primary">{v.company}</p>
                      <h2 className="mt-1 font-display text-xl font-bold text-foreground group-hover:text-primary">{v.title}</h2>
                      <div className="mt-3 flex flex-wrap gap-2 text-xs text-muted-foreground">
                        <span>{v.contract_type ? v.contract_type : "—"} · {v.modality ? v.modality : "—"}</span>
                        {v.province_name && <span>{v.province_name}</span>}
                      </div>
                      {v.application_deadline && <time dateTime={v.application_deadline} className="mt-3 block text-xs text-muted-foreground">Hasta {formatVacancyDate(v.application_deadline)}</time>}
                    </div>
                  </Link>
                </article>
              </li>
            ))}
          </ul>
        )}
      </main>
      <Footer />
    </>
  );
}
