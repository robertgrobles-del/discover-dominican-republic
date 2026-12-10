import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { SEOHead } from "@/components/SEOHead";
import { generateJobPostingSchema, generateBreadcrumbSchema } from "@/lib/schemas";
import { usePublicVacancy } from "@/lib/stagingContent";
import { vacancyContractLabel, vacancyModalityLabel, formatVacancyDate } from "@/lib/vacancies";
import { Copy } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function VacanteDetalle() {
  const { slug } = useParams<{ slug: string }>();
  const { data: v, isLoading } = usePublicVacancy(slug);

  if (isLoading) {
    return (
      <>
        <Header />
        <main className="container mx-auto max-w-3xl px-4 pb-16 pt-28"><SkeletonPulse className="mb-4 h-10 w-3/4" /><SkeletonPulse className="aspect-[16/9] w-full rounded-2xl" /></main>
        <Footer />
      </>
    );
  }

  if (!v) {
    return (
      <>
        <SEOHead title="Vacante no encontrada | Descubre RD" description="La vacante que buscas no existe o ya no está publicada." breadcrumbs={[]} noindex />
        <Header />
        <main className="container mx-auto max-w-3xl px-4 pb-16 pt-32 text-center">
          <h1 className="font-display text-3xl font-bold">Vacante no encontrada</h1>
          <p className="mt-2 text-muted-foreground">Puede que se haya retirado o que el enlace tenga un error.</p>
          <Link to="/vacantes" className="mt-6 inline-block font-semibold text-primary hover:underline">Ver todas las vacantes</Link>
        </main>
        <Footer />
      </>
    );
  }

  const apply = v.apply_method === "url" && v.apply_url
    ? { label: "Solicitar en la web de la empresa", href: v.apply_url, external: true }
    : v.apply_method === "email" && v.apply_email
      ? { label: `Enviar solicitud a ${v.apply_email}`, href: `mailto:${v.apply_email}`, external: false }
      : null;

  const location = v.destination_name || v.municipality_name || v.province_name || "República Dominicana";
  const published = v.application_deadline ? formatVacancyDate(v.application_deadline) : null;
  const image = v.image_url ?? "/og-default.jpg";
  const path = `/vacante/${v.slug}`;
  const canonical = `https://descubrerepdom.com${path}`;
  const description = (v.seo_description || v.description || "").slice(0, 160);

  const faqs = [
    { q: "¿Cómo solicito esta vacante?", a: apply ? (apply.external ? `Accede al enlace de solicitud de ${v.company}.` : `Escribe un correo a ${v.apply_email}.`) : "Esta vacante no indica cómo solicitarla." },
    { q: "¿Hasta cuándo puedo solicitar?", a: published ? `El plazo termina el ${published}.` : "No tiene fecha límite indicada." },
    { q: "¿Qué modalidad tiene?", a: vacancyModalityLabel(v.modality) === "—" ? "No indica modalidad." : vacancyModalityLabel(v.modality) + "." },
    { q: "¿Dónde se encuentra el empleo?", a: location },
  ];

  const jsonLd = [
    generateJobPostingSchema({
      title: v.title,
      description: v.description || "",
      datePosted: v.created_at.slice(0, 10),
      validThrough: v.application_deadline ?? undefined,
      employmentType: v.contract_type ?? undefined,
      hiringOrganization: { name: v.company },
      jobLocation: { addressLocality: location, addressCountry: "DO" },
      directApply: false,
      identifier: v.id,
      url: canonical,
      image: v.image_url,
    }),
    generateBreadcrumbSchema([
      { name: "Inicio", url: "https://descubrerepdom.com/" },
      { name: "Vacantes", url: "https://descubrerepdom.com/vacantes" },
      { name: v.title, url: canonical },
    ]),
  ];

  return (
    <>
      <SEOHead
        title={v.seo_title || `${v.title} | Empleo en ${v.company}`}
        description={description}
        url={path}
        image={v.image_url}
        type="article"
        breadcrumbs={[
          { name: "Inicio", url: "/" },
          { name: "Vacantes", url: "/vacantes" },
          { name: v.title, url: path },
        ]}
        geo={{
          placename: v.province_name ? `${v.province_name}, República Dominicana` : "República Dominicana",
          region: "DO",
        }}
        jsonLd={jsonLd}
      />
      <Header />
      <main className="container mx-auto max-w-3xl px-4 pb-16 pt-20 md:pt-24">
        <nav aria-label="Migas de pan" className="mb-4 text-sm text-muted-foreground">
          <ol className="flex flex-wrap items-center gap-1.5">
            <li><Link to="/" className="hover:text-foreground">Inicio</Link></li><li aria-hidden="true">/</li>
            <li><Link to="/vacantes" className="hover:text-foreground">Vacantes</Link></li><li aria-hidden="true">/</li>
            <li aria-current="page" className="truncate text-foreground">{v.title}</li>
          </ol>
        </nav>

        <article>
          <header>
            <p className="text-xs font-bold uppercase tracking-widest text-primary">{v.company}</p>
            <h1 className="mt-2 font-display text-3xl font-bold leading-tight text-foreground md:text-5xl">{v.title}</h1>
            <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-3 border-y border-border py-4 text-sm text-muted-foreground">
              <span className="flex items-center gap-3">
                <span className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/10 font-display font-bold text-primary">{v.company.trim().charAt(0).toUpperCase()}</span>
                <span className="leading-tight"><span className="block text-xs">Empresa</span><span className="font-semibold text-foreground">{v.company}</span></span>
              </span>
              <span className="ml-auto flex flex-wrap items-center gap-x-4 gap-y-1">
                {v.contract_type && <span className="inline-flex items-center gap-1.5"><span className="text-muted-foreground">Contrato</span><span className="font-semibold text-foreground">{vacancyContractLabel(v.contract_type)}</span></span>}
                {v.modality && <span className="inline-flex items-center gap-1.5"><span className="text-muted-foreground">Modalidad</span><span className="font-semibold text-foreground">{vacancyModalityLabel(v.modality)}</span></span>}
                {location && <span className="inline-flex items-center gap-1.5"><span className="text-muted-foreground">Ubicación</span><span className="font-semibold text-foreground">{location}</span></span>}
                {published && <span className="inline-flex items-center gap-1.5"><span className="text-muted-foreground">Fecha límite</span><span className="font-semibold text-foreground">{published}</span></span>}
              </span>
            </div>
          </header>

          <div className="mt-8 space-y-6">
            <section className="rounded-2xl border border-border bg-muted/50 p-5 md:p-8">
              <h2 className="font-display text-xl font-bold text-foreground">Resumen</h2>
              <p className="mt-2 leading-relaxed text-foreground">
                {v.company} busca{` `}<strong>{v.title}</strong> en <strong>{location}</strong>{v.contract_type ? `, contrato de ${vacancyContractLabel(v.contract_type).toLowerCase()}` : ""}{v.modality ? `, modalidad ${vacancyModalityLabel(v.modality).toLowerCase()}` : ""}.{published ? ` La fecha límite de solicitud es el ${published}.` : ""} {apply ? `Solicita ${apply.label.toLowerCase()}.` : ""}
              </p>
            </section>

            {v.description && (
              <section>
                <h2 className="font-display text-xl font-bold text-foreground mb-2">Descripción</h2>
                <div className="prose prose-lg max-w-none text-foreground leading-relaxed" dangerouslySetInnerHTML={{ __html: markdownToHtml(v.description) }} />
              </section>
            )}

            {v.requirements && (
              <section>
                <h2 className="font-display text-xl font-bold text-foreground mb-2">Requisitos</h2>
                <div className="prose prose-lg max-w-none text-foreground leading-relaxed" dangerouslySetInnerHTML={{ __html: markdownToHtml(v.requirements) }} />
              </section>
            )}

            <section>
              <h2 className="font-display text-xl font-bold text-foreground mb-2">Preguntas frecuentes</h2>
              <dl className="space-y-3 text-sm leading-relaxed">
                {faqs.map((faq, i) => (
                  <div key={i} className="border-b border-border pb-3 last:border-0">
                    <dt className="font-semibold text-foreground">{faq.q}</dt>
                    <dd className="mt-1 text-muted-foreground">{faq.a}</dd>
                  </div>
                ))}
              </dl>
            </section>

            <section className="mt-10 rounded-2xl border border-border bg-card p-5 md:p-8">
              <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
                <h2 className="font-display text-xl font-bold text-foreground">Solicitar esta vacante</h2>
                {apply && (
                  <a href={apply.href} target={apply.external ? "_blank" : undefined} rel={apply.external ? "noopener noreferrer" : undefined} className="inline-flex items-center gap-2 bg-primary text-primary-foreground px-4 py-2 rounded-md font-semibold hover:bg-primary/90 transition-colors">
                    {apply.label} {apply.external && <span className="text-xs">↗</span>}
                  </a>
                )}
              </div>
              {!apply && <p className="text-muted-foreground">Esta vacante no indica forma de solicitud.</p>}
            </section>

            <section className="mt-10">
              <h3 className="font-semibold text-foreground mb-3">Compartir esta vacante</h3>
              <div className="flex gap-2">
                <ShareButton url={canonical} title={v.title} />
                <CopyLink url={canonical} />
              </div>
            </section>

            <Link to="/vacantes" className="mt-10 inline-flex items-center gap-1 text-sm font-semibold text-primary hover:underline">← Todas las vacantes</Link>
          </div>
        </article>
      </main>
      <Footer />
    </>
  );
}

function SkeletonPulse({ className }: { className: string }) {
  return <div className={`${className} animate-pulse rounded-xl bg-muted`} />;
}

function markdownToHtml(md: string): string {
  return md
    .replace(/^### (.*$)/gim, "<h3>$1</h3>")
    .replace(/^## (.*$)/gim, "<h2>$1</h2>")
    .replace(/^# (.*$)/gim, "<h1>$1</h1>")
    .replace(/\*\*(.*?)\*\*/g, "<strong>$1</strong>")
    .replace(/\*(.*?)\*/g, "<em>$1</em>")
    .replace(/^- (.*$)/gim, "<li>$1</li>")
    .replace(/(<li>.*<\/li>\n?)/gim, "<ul>$1</ul>")
    .replace(/\n\n/g, "</p><p>")
    .replace(/\n/g, "<br />")
    .replace(/^/, "<p>")
    .replace(/$/, "</p>")
    .replace(/<p><\/p>/g, "")
    .replace(/<p>(<h[1-6]>)/g, "$1")
    .replace(/(<\/h[1-6]>)<\/p>/g, "$1");
}

const PLATFORMS: ["whatsapp" | "linkedin" | "x", string][] = [
  ["whatsapp", "WhatsApp"],
  ["linkedin", "LinkedIn"],
  ["x", "X"],
];

function ShareButton({ url, title }: { url: string; title: string }) {
  const share = (service: "whatsapp" | "linkedin" | "x") => {
    const u = encodeURIComponent(url);
    const t = encodeURIComponent(title);
    const links: Record<string, string> = {
      whatsapp: `https://wa.me/?text=${t}%20${u}`,
      linkedin: `https://www.linkedin.com/sharing/share-offsite/?url=${u}`,
      x: `https://x.com/intent/tweet?text=${t}&url=${u}`,
    };
    window.open(links[service], "_blank", "noopener,noreferrer");
  };
  return (
    <div className="flex gap-2">
      {PLATFORMS.map(([s, label]) => (
        <button key={s} type="button" onClick={() => share(s)} className="h-9 w-9 rounded-md border border-input bg-background hover:bg-muted flex items-center justify-center" aria-label={`Compartir en ${label}`} title={label}>
          <span className="text-xs">{s === "whatsapp" ? "💬" : s === "linkedin" ? "in" : "X"}</span>
        </button>
      ))}
    </div>
  );
}

function CopyLink({ url }: { url: string }) {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    await navigator.clipboard.writeText(url);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };
  return (
    <button type="button" onClick={copy} className="h-9 rounded-md border border-input bg-background px-3 flex items-center gap-2 text-sm hover:bg-muted" aria-label="Copiar enlace de la vacante">
      {copied ? <span className="text-emerald-600 text-xs">Copiado</span> : <Copy className="h-4 w-4" />}
    </button>
  );
}
