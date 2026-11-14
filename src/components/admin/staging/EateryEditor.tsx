import { useMemo, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { ArrowLeft, Eye, Loader2, MapPin, Utensils } from "lucide-react";
import { fetchApi } from "@/lib/fastifyClient";
import { HttpError } from "@/lib/httpClient";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { ClassicEditor } from "./ClassicEditor";
import { LocationPicker, type Location } from "./LocationPicker";
import { Box } from "./NewsEditor";
import { PhotoList } from "./ProvinceEditor";
import { ImageField } from "./StagingCrudManager";
import { ChipListEditor } from "./BeachEditor";
import { EATERY_KIND_LABELS, PRICE_LABELS, eateryPublicPath } from "./EateryList";
import { EditorAutosaveStrip } from "./DraftAutosaveBar";
import { buildAutoDraftSlug, useDraftAutosave } from "./useDraftAutosave";
import { confirmAction } from "./confirmAction";

type Row = Record<string, unknown> & { id: string };
type Photo = { url: string; alt: string };

const SITE = "https://descubrerepdom.com";
const CUISINE_SUGGESTIONS = ["Dominicana", "Criolla", "Mariscos", "Internacional", "Italiana", "Japonesa", "Parrilla", "Fusión", "Vegetariana", "Comida rápida", "Café"];
const SERVICE_SUGGESTIONS = ["Reservaciones", "Terraza", "Vista al mar", "Música en vivo", "Aire acondicionado", "Estacionamiento", "WiFi", "Para llevar", "Delivery", "Eventos privados", "Accesible"];

const s = (v: unknown) => (v == null ? "" : String(v));
const toSlug = (v: string) => v.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
const parseArr = (v: unknown): unknown[] => { try { const a = JSON.parse(String(v ?? "[]")); return Array.isArray(a) ? a : []; } catch { return []; } };
const parsePhotos = (v: unknown): Photo[] => parseArr(v).map((item) => (
  typeof item === "string" ? { url: item, alt: "" } : { url: s((item as Photo)?.url), alt: s((item as Photo)?.alt) }
)).filter((p) => p.url);
const parseStrings = (v: unknown): string[] => parseArr(v).map((item) => String(item)).filter(Boolean);
const apiMessage = (e: unknown) => (e instanceof HttpError ? (e.details as { error?: { message?: string } } | null)?.error?.message : null) ?? (e instanceof Error ? e.message : "Error");
const selectCls = "flex h-9 w-full rounded-md border border-input bg-background px-3 py-1 text-sm";

/** Ficha de restaurante, cafetería, bar o discoteca. Sin publicar no tiene página en la web. */
export function EateryEditor({ row, onClose, onNew }: { row: Row | "new"; onClose: () => void; onNew: () => void }) {
  const isNew = row === "new";
  const initial = useMemo(() => (isNew ? ({} as Partial<Row>) : row), [isNew, row]);
  const qc = useQueryClient();

  const [id, setId] = useState(() => (isNew ? "" : row.id));
  const [name, setName] = useState(() => s(initial.name));
  const [slug, setSlug] = useState(() => s(initial.slug));
  const [slugManual, setSlugManual] = useState(() => !isNew && !!s(initial.slug));
  const [kind, setKind] = useState(() => s(initial.kind) || "restaurante");
  const [location, setLocation] = useState<Location>(() => ({
    province_id: s(initial.province_id), municipality_id: s(initial.municipality_id), destination_id: s(initial.destination_id),
  }));
  const [shortDesc, setShortDesc] = useState(() => s(initial.short_description));
  const [description, setDescription] = useState(() => s(initial.description));
  const [imageUrl, setImageUrl] = useState(() => s(initial.image_url));
  const [imageAlt, setImageAlt] = useState(() => s(initial.image_alt));
  const [gallery, setGallery] = useState<Photo[]>(() => parsePhotos(initial.gallery));
  const [cuisine, setCuisine] = useState<string[]>(() => parseStrings(initial.cuisine));
  const [specialties, setSpecialties] = useState<string[]>(() => parseStrings(initial.specialties));
  const [services, setServices] = useState<string[]>(() => parseStrings(initial.services));
  const [priceRange, setPriceRange] = useState(() => s(initial.price_range));
  const [address, setAddress] = useState(() => s(initial.address));
  const [phone, setPhone] = useState(() => s(initial.phone));
  const [email, setEmail] = useState(() => s(initial.email));
  const [website, setWebsite] = useState(() => s(initial.website));
  const [instagram, setInstagram] = useState(() => s(initial.instagram));
  const [menuUrl, setMenuUrl] = useState(() => s(initial.menu_url));
  const [reservationUrl, setReservationUrl] = useState(() => s(initial.reservation_url));
  const [openingHours, setOpeningHours] = useState(() => s(initial.opening_hours));
  const [rntCode, setRntCode] = useState(() => s(initial.rnt_code));
  const [latitude, setLatitude] = useState(() => s(initial.latitude));
  const [longitude, setLongitude] = useState(() => s(initial.longitude));
  const [isFeatured, setIsFeatured] = useState(() => Boolean(initial.is_featured));
  const [seoTitle, setSeoTitle] = useState(() => s(initial.seo_title));
  const [seoDesc, setSeoDesc] = useState(() => s(initial.seo_description));
  const [status, setStatus] = useState(() => s(initial.status) || "draft");
  const [deleting, setDeleting] = useState(false);

  const lat = Number(latitude), lon = Number(longitude);
  const hasCoords = latitude.trim() !== "" && longitude.trim() !== "" && Number.isFinite(lat) && Number.isFinite(lon);
  const noun = EATERY_KIND_LABELS[kind]?.toLowerCase() ?? "establecimiento";
  const publicPath = eateryPublicPath(kind, slug);

  const snapshot = useMemo(() => ({
    name, slug, slugManual, kind, location, shortDesc, description, imageUrl, imageAlt, gallery, cuisine, specialties,
    services, priceRange, address, phone, email, website, instagram, menuUrl, reservationUrl, openingHours, rntCode,
    latitude, longitude, isFeatured, seoTitle, seoDesc, status,
  }), [name, slug, slugManual, kind, location, shortDesc, description, imageUrl, imageAlt, gallery, cuisine, specialties,
    services, priceRange, address, phone, email, website, instagram, menuUrl, reservationUrl, openingHours, rntCode,
    latitude, longitude, isFeatured, seoTitle, seoDesc, status]);

  const buildPayload = (snap: typeof snapshot, targetStatus: string, fallback = false) => {
    const safeName = fallback ? snap.name.trim() || "Establecimiento borrador" : snap.name.trim();
    const safeSlug = fallback
      ? buildAutoDraftSlug(safeName, snap.slug, "establecimiento").slice(0, 120)
      : (snap.slug.trim() || toSlug(safeName)).slice(0, 120);
    const t = (v: string) => v.trim() || null;
    return {
      name: safeName, slug: safeSlug, kind: snap.kind,
      province_id: snap.location.province_id || null, municipality_id: snap.location.municipality_id || null,
      destination_id: snap.location.destination_id || null,
      short_description: t(snap.shortDesc), description: t(snap.description),
      image_url: t(snap.imageUrl), image_alt: t(snap.imageAlt),
      gallery: snap.gallery.filter((p) => p.url.trim()).map((p) => ({ url: p.url.trim(), alt: p.alt.trim() })),
      cuisine: snap.cuisine, specialties: snap.specialties, services: snap.services, price_range: snap.priceRange,
      address: t(snap.address), phone: t(snap.phone), email: t(snap.email), website: t(snap.website),
      instagram: t(snap.instagram), menu_url: t(snap.menuUrl), reservation_url: t(snap.reservationUrl),
      opening_hours: t(snap.openingHours), rnt_code: t(snap.rntCode),
      latitude: snap.latitude.trim() === "" ? null : Number(snap.latitude),
      longitude: snap.longitude.trim() === "" ? null : Number(snap.longitude),
      is_featured: snap.isFeatured ? 1 : 0, seo_title: t(snap.seoTitle), seo_description: t(snap.seoDesc),
      status: targetStatus,
    };
  };

  const autosave = useDraftAutosave({
    resource: "eateries",
    itemId: id || null,
    status,
    snapshot,
    title: name,
    serverUpdatedAt: isNew ? null : (initial.updated_at as string | null),
    onRestore: (snap) => {
      setName(snap.name); setSlug(snap.slug); setSlugManual(snap.slugManual); setKind(snap.kind); setLocation(snap.location);
      setShortDesc(snap.shortDesc); setDescription(snap.description); setImageUrl(snap.imageUrl); setImageAlt(snap.imageAlt);
      setGallery(snap.gallery); setCuisine(snap.cuisine); setSpecialties(snap.specialties); setServices(snap.services);
      setPriceRange(snap.priceRange); setAddress(snap.address); setPhone(snap.phone); setEmail(snap.email);
      setWebsite(snap.website); setInstagram(snap.instagram); setMenuUrl(snap.menuUrl); setReservationUrl(snap.reservationUrl);
      setOpeningHours(snap.openingHours); setRntCode(snap.rntCode); setLatitude(snap.latitude); setLongitude(snap.longitude);
      setIsFeatured(snap.isFeatured); setSeoTitle(snap.seoTitle); setSeoDesc(snap.seoDesc); setStatus(snap.status);
    },
    onPromoted: (saved) => {
      setId(saved.id);
      setSlugManual(true);
      if (!name.trim()) setName("Establecimiento borrador");
      if (!slug.trim() && saved.slug) setSlug(saved.slug);
      setStatus("draft");
      void qc.invalidateQueries({ queryKey: ["staging", "eateries"] });
    },
    onServerAutoDraft: async (snap, effectiveId) => {
      const targetId = effectiveId ?? (id || null);
      const body = buildPayload(snap, "draft", true);
      const saved = (await fetchApi<{ data: Row }>(targetId ? `/admin/eateries/${targetId}` : "/admin/eateries", {
        method: targetId ? "PUT" : "POST",
        body: JSON.stringify(body),
      })).data;
      setId(saved.id);
      if (!name.trim()) setName(body.name);
      if (!slug.trim()) setSlug(s(saved.slug) || body.slug);
      setStatus("draft");
      void qc.invalidateQueries({ queryKey: ["staging", "eateries"] });
      return { id: saved.id, slug: s(saved.slug) || body.slug, updated_at: saved.updated_at as string | undefined };
    },
    onManualSave: () => {
      if (!save.isPending && !deleting && name.trim()) save.mutate(status === "published" ? "published" : "draft");
    },
  });

  const save = useMutation({
    mutationFn: async (nextStatus?: string) => {
      const targetId = (await autosave.settledId()) ?? (id || null);
      const body = buildPayload(snapshot, nextStatus ?? status);
      return (await fetchApi<{ data: Row }>(targetId ? `/admin/eateries/${targetId}` : "/admin/eateries", {
        method: targetId ? "PUT" : "POST",
        body: JSON.stringify(body),
      })).data;
    },
    onSuccess: (saved) => {
      setId(saved.id);
      setSlug(s(saved.slug));
      setStatus(s(saved.status));
      autosave.markSavedClean(saved.id);
      void qc.invalidateQueries({ queryKey: ["staging", "eateries"] });
      void qc.invalidateQueries({ queryKey: ["staging-public", "eateries"] });
      toast.success(saved.status === "published" ? "Ficha publicada" : "Borrador guardado", { action: { label: "Añadir nuevo", onClick: onNew } });
    },
    onError: (e) => toast.error(apiMessage(e)),
  });

  const remove = async () => {
    const targetId = (await autosave.settledId()) ?? (id || null);
    if (!targetId || !(await confirmAction(`¿Eliminar definitivamente "${name || "este establecimiento"}"?`))) return;
    setDeleting(true);
    try {
      await fetchApi(`/admin/eateries/${targetId}`, { method: "DELETE" });
      autosave.markSavedClean(targetId);
      void qc.invalidateQueries({ queryKey: ["staging", "eateries"] });
      toast.success("Ficha eliminada");
      onClose();
    } catch (e) {
      toast.error(apiMessage(e));
    } finally {
      setDeleting(false);
    }
  };

  const field = (fid: string, label: string, value: string, set: (v: string) => void, placeholder = "", type = "text") => (
    <div className="space-y-1">
      <Label htmlFor={fid}>{label}</Label>
      <Input id={fid} type={type} value={value} onChange={(e) => set(e.target.value)} placeholder={placeholder} />
    </div>
  );

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-3">
        <div className="flex items-center gap-2">
          <Button variant="ghost" size="sm" onClick={onClose} className="gap-1.5">
            <ArrowLeft className="h-4 w-4" /> Todos los restaurantes y bares
          </Button>
          <span className="inline-flex items-center gap-1 text-sm text-muted-foreground">
            <Utensils className="h-4 w-4" /> {id ? `Editar ${noun}` : "Nuevo establecimiento"}
          </span>
        </div>
        <Button variant="outline" size="sm" onClick={onNew}>Añadir nuevo</Button>
      </div>

      <EditorAutosaveStrip autosave={autosave} itemLabel="esta ficha" />

      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_300px]">
        <div className="space-y-5">
          <div className="space-y-2">
            <Input
              value={name}
              onChange={(e) => { setName(e.target.value); if (!slugManual) setSlug(toSlug(e.target.value)); }}
              placeholder="Nombre del establecimiento"
              className="h-12 text-lg font-semibold"
              aria-label="Nombre del establecimiento"
            />
            <div className="flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
              <span>Enlace permanente:</span>
              <span>{SITE}{publicPath.replace(/[^/]*$/, "")}</span>
              <input
                value={slug}
                onChange={(e) => { setSlug(e.target.value); setSlugManual(true); }}
                onBlur={() => setSlug(toSlug(slug) || toSlug(name))}
                aria-label="Slug"
                className="min-w-[180px] rounded border border-border bg-background px-1.5 py-0.5 text-foreground"
              />
            </div>
          </div>

          <Box title="Descripción">
            <ClassicEditor id="eatery-desc" value={description} onChange={setDescription} />
            <div className="space-y-1.5 pt-2">
              <Label htmlFor="eatery-short">Resumen corto ({shortDesc.length}/300)</Label>
              <Textarea id="eatery-short" rows={2} maxLength={300} value={shortDesc} onChange={(e) => setShortDesc(e.target.value)}
                placeholder="Frase breve para las tarjetas. Vacío: la web muestra la dirección y el teléfono." />
            </div>
          </Box>

          <Box title="Contacto y horario" collapsible open>
            <div className="grid gap-4 sm:grid-cols-2">
              {field("eatery-address", "Dirección", address, setAddress, "Calle, sector y ciudad")}
              {field("eatery-phone", "Teléfono", phone, setPhone, "+1 809-000-0000", "tel")}
              {field("eatery-email", "Correo", email, setEmail, "reservas@…", "email")}
              {field("eatery-web", "Sitio web", website, setWebsite, "https://…", "url")}
              {field("eatery-ig", "Instagram", instagram, setInstagram, "@usuario")}
              {field("eatery-hours", "Horario", openingHours, setOpeningHours, "Lun-Dom 12:00-23:00")}
              {field("eatery-menu", "Enlace al menú", menuUrl, setMenuUrl, "https://…", "url")}
              {field("eatery-res", "Enlace para reservar", reservationUrl, setReservationUrl, "https://…", "url")}
            </div>
          </Box>

          <Box title={`Cocina (${cuisine.length})`} collapsible open>
            <ChipListEditor items={cuisine} onChange={setCuisine} placeholder="Añadir tipo de cocina (Enter)…" suggestions={CUISINE_SUGGESTIONS} />
          </Box>

          <Box title={`Especialidades (${specialties.length})`} collapsible>
            <ChipListEditor items={specialties} onChange={setSpecialties} placeholder="Plato o bebida de la casa (Enter)…" suggestions={[]} />
          </Box>

          <Box title={`Servicios (${services.length})`} collapsible>
            <ChipListEditor items={services} onChange={setServices} placeholder="Añadir servicio (Enter)…" suggestions={SERVICE_SUGGESTIONS} />
          </Box>

          <Box title={`Galería de fotos (${gallery.length})`} collapsible>
            <PhotoList items={gallery} onChange={setGallery} max={60} />
          </Box>

          <Box title="SEO" collapsible>
            <div className="space-y-3">
              <div className="space-y-1">
                <Label htmlFor="eatery-seo-title">Título SEO ({seoTitle.length}/90)</Label>
                <Input id="eatery-seo-title" maxLength={90} value={seoTitle} onChange={(e) => setSeoTitle(e.target.value)} placeholder={`${name || "Nombre"} | Restaurantes de República Dominicana`} />
              </div>
              <div className="space-y-1">
                <Label htmlFor="eatery-seo-desc">Descripción SEO ({seoDesc.length}/200)</Label>
                <Textarea id="eatery-seo-desc" rows={2} maxLength={200} value={seoDesc} onChange={(e) => setSeoDesc(e.target.value)} placeholder={shortDesc || "Descripción para los buscadores"} />
              </div>
            </div>
          </Box>
        </div>

        <aside className="min-w-0 space-y-4 lg:sticky lg:top-4 lg:max-h-[calc(100dvh-2rem)] lg:overflow-y-auto lg:overscroll-contain lg:pr-1">
          <Box title="Publicar">
            <div className="space-y-2 text-xs text-muted-foreground">
              <div>Estado: <strong className="text-foreground">{status === "published" ? "Publicado" : "Borrador"}</strong></div>
              {status === "published" && slug && (
                <a href={publicPath} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-primary hover:underline">
                  <Eye className="h-3.5 w-3.5" /> Ver ficha pública
                </a>
              )}
            </div>
            <label className="flex items-center gap-2 pt-1 text-sm">
              <input type="checkbox" checked={isFeatured} onChange={(e) => setIsFeatured(e.target.checked)} /> Destacado
            </label>
            <div className="flex flex-wrap gap-2 border-t border-border pt-3">
              <Button type="button" variant="outline" size="sm" disabled={save.isPending || !name.trim()} onClick={() => save.mutate("draft")}>
                Guardar borrador
              </Button>
              <Button type="button" size="sm" disabled={save.isPending || !name.trim()} onClick={() => save.mutate("published")} className="ml-auto gap-1.5">
                {save.isPending && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                {status === "published" ? "Actualizar" : "Publicar"}
              </Button>
            </div>
            {id && (
              <button type="button" disabled={deleting} onClick={remove} className="mt-1 text-xs text-destructive hover:underline disabled:opacity-50">
                {deleting ? "Eliminando…" : "Mover a la papelera"}
              </button>
            )}
          </Box>

          <Box title="Tipo y precio">
            <div className="space-y-1">
              <Label htmlFor="eatery-kind">Tipo</Label>
              <select id="eatery-kind" value={kind} onChange={(e) => setKind(e.target.value)} className={selectCls}>
                {Object.entries(EATERY_KIND_LABELS).map(([k, l]) => <option key={k} value={k}>{l}</option>)}
              </select>
            </div>
            <div className="space-y-1">
              <Label htmlFor="eatery-price">Gama de precio</Label>
              <select id="eatery-price" value={priceRange} onChange={(e) => setPriceRange(e.target.value)} className={selectCls}>
                {Object.entries(PRICE_LABELS).map(([k, l]) => <option key={k} value={k}>{l}</option>)}
              </select>
            </div>
            {field("eatery-rnt", "Código RNT", rntCode, setRntCode, "AB-REST-…")}
          </Box>

          <Box title="Imagen destacada">
            <ImageField id="eatery-img" compact value={imageUrl} onChange={setImageUrl} />
            <div className="space-y-1">
              <Label htmlFor="eatery-img-alt">Texto alternativo (alt)</Label>
              <Input id="eatery-img-alt" value={imageAlt} onChange={(e) => setImageAlt(e.target.value)} placeholder={name || "Fachada del local"} />
            </div>
            {!imageUrl && <p className="text-xs text-muted-foreground">Sin foto, la web pone una genérica según el tipo.</p>}
          </Box>

          <Box title="Ubicación territorial">
            <LocationPicker value={location} onChange={setLocation} idPrefix="eatery-loc" />
          </Box>

          <Box title="Coordenadas y mapa">
            <div className="grid grid-cols-2 gap-2">
              {field("eatery-lat", "Latitud", latitude, setLatitude, "18.47")}
              {field("eatery-lon", "Longitud", longitude, setLongitude, "-69.89")}
            </div>
            {hasCoords ? (
              <iframe
                title={`Mapa de ${name || "el establecimiento"}`}
                className="h-36 w-full rounded border border-border"
                src={`https://www.openstreetmap.org/export/embed.html?bbox=${lon - 0.01}%2C${lat - 0.01}%2C${lon + 0.01}%2C${lat + 0.01}&layer=mapnik&marker=${lat}%2C${lon}`}
              />
            ) : (
              <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
                <MapPin className="h-3.5 w-3.5" /> Ingresa latitud y longitud para ver el mapa.
              </p>
            )}
          </Box>
        </aside>
      </div>
    </div>
  );
}
