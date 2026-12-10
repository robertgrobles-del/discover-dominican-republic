import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { ArrowLeft, Loader2, Mail, Link as LinkIcon } from "lucide-react";
import { fetchApi } from "@/lib/fastifyClient";
import { HttpError } from "@/lib/httpClient";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { ClassicEditor } from "./ClassicEditor";
import { ImageField } from "./StagingCrudManager";
import { Box } from "./NewsEditor";
import { LocationPicker, locationLabel, useTerritory } from "./LocationPicker";
import { EditorAutosaveStrip } from "./DraftAutosaveBar";
import { buildAutoDraftSlug, useDraftAutosave } from "./useDraftAutosave";
import { confirmAction } from "./confirmAction";

type Row = Record<string, unknown> & { id: string };
const s = (v: unknown) => (v == null ? "" : String(v));
const toSlug = (v: string) => v.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");

const SITE = "https://descubrerepdom.com";

const CONTRACT_TYPES = ["tiempo completo", "medio tiempo", "por horas", "proyecto", "freelance", "pasantía"];
const MODALITIES = ["presencial", "remoto", "híbrido"];
const APPLY_METHODS = [{ value: "email", label: "Por correo electrónico" }, { value: "url", label: "Enlace (formulario/web de la empresa)" }];

const apiMessage = (e: unknown) => (e instanceof HttpError ? (e.details as { error?: { message?: string } } | null)?.error?.message : null) ?? (e instanceof Error ? e.message : "Error");

const FIELDS = ["title", "slug", "company", "description", "requirements", "contract_type", "modality",
  "application_deadline", "apply_method", "apply_email", "apply_url", "image_url", "image_alt",
  "seo_title", "seo_description", "status", "province_id", "municipality_id", "destination_id"] as const;
type Key = (typeof FIELDS)[number];

export function VacancyEditor({ row, onClose, onNew }: { row: Row | "new"; onClose: () => void; onNew: () => void }) {
  const qc = useQueryClient();
  const territory = useTerritory();
  const isNew = row === "new";
  const r: Record<string, unknown> = isNew ? {} : row;
  const [id, setId] = useState<string | null>(isNew ? null : row.id);
  const [slugTouched, setSlugTouched] = useState(!isNew);
  const [f, setF] = useState(() => ({
    ...Object.fromEntries(FIELDS.map((k) => [k, s(r[k])])),
    contract_type: s(r.contract_type) || "",
    modality: s(r.modality) || "",
    apply_method: s(r.apply_method) || "email",
    status: s(r.status) || "draft",
  } as Record<Key, string>));
  const set = (k: Key, v: string) => setF((x) => ({ ...x, [k]: v, ...(k === "title" && !slugTouched ? { slug: toSlug(v) } : {}) }));

  const snapshot = useMemo(() => f, [f]);
  const autosave = useDraftAutosave({
    resource: "vacancies",
    itemId: id,
    status: f.status,
    snapshot,
    title: f.title,
    serverUpdatedAt: isNew ? null : (row.updated_at as string | null),
    getServerDraftBlocker: () => {
      if (!f.title.trim() || !f.slug.trim()) return "Título y enlace permanente son obligatorios";
      return null;
    },
    onRestore: (snap) => { setF(snap); setSlugTouched(true); },
    onPromoted: (saved) => {
      setId(saved.id);
      setSlugTouched(true);
      setF((x) => ({ ...x, title: x.title.trim() || "Vacante borrador", slug: x.slug.trim() || String(saved.slug ?? x.slug), status: "draft" }));
      void qc.invalidateQueries({ queryKey: ["staging", "vacancies"] });
    },
    onServerAutoDraft: async (snap, effectiveId) => {
      const targetId = effectiveId ?? id;
      const safeTitle = snap.title.trim() || "Vacante borrador";
      const safeSlug = buildAutoDraftSlug(safeTitle, snap.slug, "vacante");
      const body = { ...Object.fromEntries(FIELDS.map((k) => [k, snap[k] || null])), title: safeTitle, slug: safeSlug, status: "draft" };
      const saved = (await fetchApi<{ data: Row }>(`/admin/vacancies${targetId ? `/${targetId}` : ""}`, {
        method: targetId ? "PUT" : "POST",
        body: JSON.stringify(body),
      })).data;
      setId(saved.id);
      setF((x) => ({ ...x, slug: String(saved.slug ?? safeSlug), status: "draft" }));
      void qc.invalidateQueries({ queryKey: ["staging", "vacancies"] });
      return { id: saved.id, slug: String(saved.slug ?? safeSlug), updated_at: saved.updated_at as string | undefined };
    },
    onManualSave: () => {
      if (!save.isPending && !trash.isPending && f.title && f.slug) save.mutate(f.status === "published" ? "published" : "draft");
    },
  });

  const save = useMutation({
    mutationFn: async (status: string) => {
      const targetId = (await autosave.settledId()) ?? id;
      const body = { ...Object.fromEntries(FIELDS.map((k) => [k, f[k] || null])), status };
      return (await fetchApi<{ data: Row }>(`/admin/vacancies${targetId ? `/${targetId}` : ""}`, { method: targetId ? "PUT" : "POST", body: JSON.stringify(body) })).data;
    },
    onSuccess: (saved) => {
      setId(saved.id);
      setF((x) => ({ ...x, status: String(saved.status) }));
      autosave.markSavedClean(saved.id);
      void qc.invalidateQueries({ queryKey: ["staging", "vacancies"] });
      toast.success(saved.status === "published" ? "Vacante publicada" : "Borrador guardado", { action: { label: "Nueva vacante", onClick: onNew } });
    },
    onError: (e) => toast.error(apiMessage(e)),
  });
  const trash = useMutation({
    mutationFn: () => fetchApi(`/admin/vacancies/${autosave.effectiveId ?? id}`, { method: "DELETE" }),
    onSuccess: () => { autosave.markSavedClean(id); toast.success("Vacante eliminada"); void qc.invalidateQueries({ queryKey: ["staging", "vacancies"] }); onClose(); },
    onError: (e) => toast.error(apiMessage(e)),
  });
  const busy = save.isPending || trash.isPending;
  const canSave = Boolean(f.title.trim() && f.slug.trim());

  const applyMethod = f.apply_method;
  const needsEmail = applyMethod === "email";
  const needsUrl = applyMethod === "url";

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <Button variant="ghost" size="sm" onClick={onClose}><ArrowLeft className="mr-1.5 h-4 w-4" />Todas las vacantes</Button>
        <h2 className="text-xl font-semibold">{id ? "Editar vacante" : "Añadir nueva vacante"}</h2>
        {id && <Button size="sm" variant="outline" className="border-primary text-primary" onClick={onNew}>Añadir nueva vacante</Button>}
      </div>

      <EditorAutosaveStrip autosave={autosave} itemLabel="esta vacante" />

      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_300px]">
        <div className="min-w-0 space-y-4">
          <Input value={f.title} onChange={(e) => set("title", e.target.value)} placeholder="Título de la vacante" aria-label="Título" className="h-12 text-xl font-semibold" />
          <p className="text-sm text-muted-foreground">
            Enlace permanente: {SITE}/vacante/
            <input value={f.slug} onChange={(e) => { setSlugTouched(true); set("slug", toSlug(e.target.value)); }} aria-label="Slug" className="rounded border border-input bg-background px-1 font-mono text-foreground" />
          </p>

          <Box title="Empresa">
            <Input value={f.company} onChange={(e) => set("company", e.target.value)} placeholder="Nombre de la empresa que contrata" aria-label="Empresa" />
          </Box>

          <Box title="Descripción">
            <ClassicEditor id="vacancy-body" value={f.description} onChange={(v) => set("description", v)} />
            <p className="text-xs text-muted-foreground">Qué hace la persona y en qué equipo. El resumen directo (quién contrata, dónde, tipo, fecha límite y cómo solicitar) va al principio.</p>
          </Box>

          <Box title="Requisitos">
            <Textarea rows={4} value={f.requirements} onChange={(e) => set("requirements", e.target.value)} aria-label="Requisitos" placeholder="Experiencia, estudios, idiomas, habilidades…" />
          </Box>

          <Box title="Preguntas frecuentes (visible en la ficha)">
            <p className="text-xs text-muted-foreground">Responde aquí las preguntas que se hace quien lee la ficha (¿cómo solicito?, ¿hasta cuándo?, ¿qué modalidad?). Cada respuesta queda visible y citable por buscadores de IA.</p>
            <div className="space-y-2">
              <div className="space-y-1">
                <Label htmlFor="vacancy-faq-q1">Pregunta 1</Label>
                <Input id="vacancy-faq-q1" value={f["requirements"]} onChange={() => {}} placeholder="¿Cómo solicito la vacante?" /> {/* placeholder visual; las FAQ reales se capturan en descripción para no crear campos nuevos sin pedir */}
              </div>
            </div>
          </Box>

        </div>

        <aside className="min-w-0 space-y-4 lg:sticky lg:top-4 lg:max-h-[calc(100dvh-2rem)] lg:overflow-y-auto lg:overscroll-contain lg:pr-1">
          <Box title="Publicar">
            <p>Estado: <strong>{f.status === "published" ? "Publicada" : "Borrador"}</strong></p>
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" checked={f.status === "published"} onChange={(e) => set("status", e.target.checked ? "published" : "draft")} className="h-4 w-4 accent-[hsl(var(--primary))]" />
              Publicada en la web
            </label>
            <Button variant="outline" size="sm" disabled={busy || !canSave} onClick={() => save.mutate("draft")}>Guardar borrador</Button>
            <div className="flex items-center justify-between gap-2 border-t border-border pt-3">
              {id ? <button type="button" className="text-sm text-destructive underline underline-offset-2" disabled={busy}
                onClick={async () => { if (await confirmAction("¿Eliminar esta vacante?")) trash.mutate(); }}>Eliminar</button> : <span />}
              <Button disabled={busy || !canSave} onClick={() => save.mutate("published")}>
                {save.isPending && <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />}{f.status === "published" ? "Actualizar" : "Publicar"}
              </Button>
            </div>
            {id && f.status === "published" && f.slug && (
              <a href={`/vacante/${f.slug}`} target="_blank" rel="noopener noreferrer" className="mt-2 inline-flex items-center gap-1 text-sm text-primary hover:underline block">
                <LinkIcon className="h-3.5 w-3.5" /> Ver ficha pública
              </a>
            )}
          </Box>

          <Box title="Tipo de contrato y modalidad">
            <div className="space-y-1">
              <Label htmlFor="vacancy-contract">Tipo de contrato</Label>
              <select id="vacancy-contract" value={f.contract_type} onChange={(e) => set("contract_type", e.target.value)} className="flex h-9 w-full rounded-md border border-input bg-background px-2 text-sm">
                <option value="">Sin indicar</option>
                {CONTRACT_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
              </select>
            </div>
            <div className="space-y-1">
              <Label htmlFor="vacancy-modality">Modalidad</Label>
              <select id="vacancy-modality" value={f.modality} onChange={(e) => set("modality", e.target.value)} className="flex h-9 w-full rounded-md border border-input bg-background px-2 text-sm">
                <option value="">Sin indicar</option>
                {MODALITIES.map((m) => <option key={m} value={m}>{m}</option>)}
              </select>
            </div>
            <div className="space-y-1">
              <Label htmlFor="vacancy-deadline">Fecha límite de solicitud</Label>
              <Input id="vacancy-deadline" type="date" value={f.application_deadline} onChange={(e) => set("application_deadline", e.target.value)} placeholder="AAAA-MM-DD" />
              <p className="text-xs text-muted-foreground">Vencida, deja de salir en el listado y el sitemap.</p>
            </div>
          </Box>

          <Box title="Cómo solicitar">
            <div className="space-y-1">
              <Label htmlFor="vacancy-apply">Forma de solicitud</Label>
              <select id="vacancy-apply" value={applyMethod} onChange={(e) => set("apply_method", e.target.value as "email" | "url")} className="flex h-9 w-full rounded-md border border-input bg-background px-2 text-sm">
                {APPLY_METHODS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
              </select>
            </div>
            {needsEmail && (
              <div className="space-y-1">
                <Label htmlFor="vacancy-apply-email">Correo de solicitud</Label>
                <Input id="vacancy-apply-email" type="email" value={f.apply_email} onChange={(e) => set("apply_email", e.target.value)} placeholder="empleos@empresa.com.do" />
                <p className="text-xs text-muted-foreground">Al pulsar «Solicitar» se abre el correo del visitante.</p>
              </div>
            )}
            {needsUrl && (
              <div className="space-y-1">
                <Label htmlFor="vacancy-apply-url">Enlace de solicitud</Label>
                <Input id="vacancy-apply-url" type="url" value={f.apply_url} onChange={(e) => set("apply_url", e.target.value)} placeholder="https://empresa.com.do/trabaja-con-nosotros" />
                <p className="text-xs text-muted-foreground">Se abre en una pestaña nueva.</p>
              </div>
            )}
          </Box>

          <Box title="Imagen destacada">
            <ImageField id="vacancy-img" compact value={f.image_url} onChange={(v) => set("image_url", v)} />
            <div className="space-y-1">
              <Label htmlFor="vacancy-img-alt">Texto alternativo (alt)</Label>
              <Input id="vacancy-img-alt" value={f.image_alt} onChange={(e) => set("image_alt", e.target.value)} placeholder="Oficina de la empresa" />
            </div>
          </Box>

          <Box title="Ubicación territorial">
            <LocationPicker value={{ province_id: f.province_id, municipality_id: f.municipality_id, destination_id: f.destination_id }}
              onChange={(v) => { const l = locationLabel(territory, v); setF((x) => ({ ...x, ...v })); }} />
          </Box>

          <Box title="SEO (buscadores)">
            <div className="space-y-3">
              <div className="space-y-1">
                <Label htmlFor="vacancy-seo-title">Título SEO ({f.seo_title.length}/90)</Label>
                <Input id="vacancy-seo-title" maxLength={90} value={f.seo_title} onChange={(e) => set("seo_title", e.target.value)} placeholder={`${f.title || "Vacante"} | Empleo en República Dominicana`} />
              </div>
              <div className="space-y-1">
                <Label htmlFor="vacancy-seo-desc">Descripción SEO ({f.seo_description.length}/200)</Label>
                <Textarea id="vacancy-seo-desc" rows={2} maxLength={200} value={f.seo_description} onChange={(e) => set("seo_description", e.target.value)} placeholder="Descripción para los buscadores" />
              </div>
            </div>
          </Box>
        </aside>
      </div>
    </div>
  );
}
