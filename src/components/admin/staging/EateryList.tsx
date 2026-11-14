import { useMemo, useState } from "react";
import { Eye, Plus, Search, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { BulkBar, type BulkAction } from "./BulkBar";
import { useTerritory } from "./LocationPicker";

type Row = Record<string, unknown> & { id: string };
const s = (v: unknown) => (v == null ? "" : String(v));

export const EATERY_KIND_LABELS: Record<string, string> = {
  restaurante: "Restaurante",
  cafeteria: "Cafetería",
  bar: "Bar",
  discoteca: "Discoteca",
};
export const PRICE_LABELS: Record<string, string> = {
  "": "Sin dato",
  $: "$ · Económico",
  $$: "$$ · Precio medio",
  $$$: "$$$ · Precio alto",
  $$$$: "$$$$ · Alta cocina",
};
/** Ruta pública de la ficha: restaurantes y cafeterías en /restaurante, bares y discotecas en /bar. */
export const eateryPublicPath = (kind: string, slug: string) => `${kind === "bar" || kind === "discoteca" ? "/bar" : "/restaurante"}/${slug}`;

const selectCls = "h-9 rounded-md border border-input bg-background px-2 text-sm";
const PAGE = 100;

export function EateryList({ rows, onNew, onEdit, onDelete, busy }: {
  rows: Row[]; onNew: () => void; onEdit: (r: Row) => void; onDelete: (ids: string[]) => void; busy: boolean;
}) {
  const { provinces } = useTerritory();
  const [q, setQ] = useState("");
  const [kind, setKind] = useState("");
  const [provinceFilter, setProvinceFilter] = useState("");
  const [view, setView] = useState<"all" | "published" | "draft">("all");
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [limit, setLimit] = useState(PAGE);

  const provById = useMemo(() => new Map(provinces.map((p) => [s(p.id), s(p.name)])), [provinces]);

  const list = useMemo(() => rows
    .filter((r) => (view === "all" ? true : r.status === view))
    .filter((r) => (!kind ? true : s(r.kind) === kind))
    .filter((r) => (!provinceFilter ? true : s(r.province_id) === provinceFilter))
    .filter((r) => !q.trim() || `${s(r.name)} ${s(r.slug)} ${s(r.address)} ${s(r.phone)} ${s(r.rnt_code)} ${provById.get(s(r.province_id)) ?? ""}`.toLowerCase().includes(q.toLowerCase())),
  [rows, view, kind, provinceFilter, q, provById]);
  const shown = list.slice(0, limit);

  const pub = rows.filter((r) => r.status === "published").length;
  const drf = rows.length - pub;
  const visibleIds = shown.map((r) => r.id);
  const allChecked = visibleIds.length > 0 && visibleIds.every((id) => selected.has(id));
  const toggleAll = () => setSelected(allChecked ? new Set() : new Set(visibleIds));
  const toggle = (id: string) => setSelected((prev) => { const n = new Set(prev); if (n.has(id)) n.delete(id); else n.add(id); return n; });

  const bulkActions = useMemo<BulkAction[]>(() => [
    { key: "publish", label: "Publicar", patch: { status: "published" } },
    { key: "draft", label: "Pasar a borrador", patch: { status: "draft" } },
    { key: "feature", label: "Marcar destacado", patch: { is_featured: 1 } },
    { key: "unfeature", label: "Quitar destacado", patch: { is_featured: 0 } },
    { key: "kind", label: "Cambiar tipo…", field: "kind", options: Object.entries(EATERY_KIND_LABELS) },
    { key: "price", label: "Cambiar precio…", field: "price_range", options: Object.entries(PRICE_LABELS) },
    { key: "province", label: "Mover a provincia…", field: "province_id", options: provinces.map((p): [string, string] => [s(p.id), s(p.name)]) },
  ], [provinces]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-xl font-bold tracking-tight">Restaurantes y bares</h2>
        <Button onClick={onNew} size="sm" className="gap-1.5"><Plus className="h-4 w-4" /> Añadir nuevo</Button>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-3 text-sm">
        <div className="flex flex-wrap gap-1">
          {([["all", "Todos", rows.length], ["published", "Publicados", pub], ["draft", "Borradores", drf]] as const).map(([k, l, n]) => (
            <button
              key={k}
              type="button"
              onClick={() => { setView(k); setSelected(new Set()); setLimit(PAGE); }}
              className={`rounded-md px-3 py-1 font-medium transition-colors ${view === k ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-muted"}`}
            >
              {l} <span className="opacity-75">({n})</span>
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select aria-label="Filtrar por tipo" value={kind} onChange={(e) => { setKind(e.target.value); setLimit(PAGE); }} className={selectCls}>
            <option value="">Todos los tipos</option>
            {Object.entries(EATERY_KIND_LABELS).map(([k, l]) => <option key={k} value={k}>{l}</option>)}
          </select>
          <select aria-label="Filtrar por provincia" value={provinceFilter} onChange={(e) => { setProvinceFilter(e.target.value); setLimit(PAGE); }} className={selectCls}>
            <option value="">Todas las provincias</option>
            {provinces.map((p) => <option key={s(p.id)} value={s(p.id)}>{s(p.name)}</option>)}
          </select>
          <div className="relative w-full sm:w-56">
            <Search className="pointer-events-none absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input value={q} onChange={(e) => { setQ(e.target.value); setLimit(PAGE); }} placeholder="Buscar nombre, teléfono o RNT…" className="h-9 pl-8" />
          </div>
        </div>
      </div>

      <BulkBar
        resource="eateries"
        ids={[...selected]}
        actions={bulkActions}
        onDelete={(ids) => { onDelete(ids); setSelected(new Set()); }}
        onDone={() => setSelected(new Set())}
        busy={busy}
      />

      <div className="overflow-x-auto rounded-lg border border-border bg-card">
        <table className="admin-table w-full text-left text-sm">
          <thead className="border-b border-border bg-muted/40 text-xs uppercase text-muted-foreground">
            <tr>
              <th className="w-9 px-3 py-2.5"><input type="checkbox" checked={allChecked} onChange={toggleAll} aria-label="Seleccionar todos" /></th>
              <th className="px-3 py-2.5">Nombre</th>
              <th className="hidden px-3 py-2.5 md:table-cell">Tipo</th>
              <th className="hidden px-3 py-2.5 sm:table-cell">Ubicación y contacto</th>
              <th className="px-3 py-2.5">Estado</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {shown.map((r) => (
              <tr key={r.id} className="group hover:bg-muted/30">
                <td className="px-3 py-2.5 align-top">
                  <input type="checkbox" checked={selected.has(r.id)} onChange={() => toggle(r.id)} aria-label={`Seleccionar ${s(r.name)}`} />
                </td>
                <td className="px-3 py-2.5">
                  <div className="flex items-start gap-3">
                    {s(r.image_url) ? (
                      <img src={s(r.image_url)} alt="" className="mt-0.5 h-10 w-14 shrink-0 rounded object-cover" loading="lazy" />
                    ) : (
                      <div className="mt-0.5 h-10 w-14 shrink-0 rounded bg-muted" title="Sin foto: la web pone una genérica" />
                    )}
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <button type="button" onClick={() => onEdit(r)} className="text-left font-semibold text-foreground hover:text-primary hover:underline">
                          {s(r.name) || "(sin nombre)"}
                        </button>
                        {Boolean(r.is_featured) && <span className="rounded bg-amber-500/15 px-1.5 py-0.5 text-[11px] font-medium text-amber-700">Destacado</span>}
                      </div>
                      <div className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-muted-foreground opacity-80 group-hover:opacity-100">
                        <button type="button" onClick={() => onEdit(r)} className="hover:text-foreground hover:underline">Editar</button>
                        {r.status === "published" && s(r.slug) && (
                          <>
                            <span>·</span>
                            <a href={eateryPublicPath(s(r.kind), s(r.slug))} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 hover:text-foreground hover:underline">
                              <Eye className="h-3 w-3" /> Ver
                            </a>
                          </>
                        )}
                        <span>·</span>
                        <button type="button" disabled={busy} onClick={() => onDelete([r.id])} className="inline-flex items-center gap-1 text-destructive hover:underline disabled:opacity-50">
                          <Trash2 className="h-3 w-3" /> Borrar
                        </button>
                      </div>
                    </div>
                  </div>
                </td>
                <td className="hidden px-3 py-2.5 text-xs md:table-cell">
                  <div className="font-medium text-foreground">{EATERY_KIND_LABELS[s(r.kind)] ?? s(r.kind)}</div>
                  {s(r.rnt_code) && <div className="text-muted-foreground">RNT {s(r.rnt_code)}</div>}
                </td>
                <td className="hidden px-3 py-2.5 text-xs sm:table-cell">
                  <div className="text-foreground">{provById.get(s(r.province_id)) || "—"}</div>
                  <div className="text-muted-foreground">{[s(r.address), s(r.phone)].filter(Boolean).join(" · ")}</div>
                </td>
                <td className="px-3 py-2.5">
                  <span className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium ${
                    r.status === "published" ? "bg-emerald-500/15 text-emerald-700" : "bg-muted text-muted-foreground"
                  }`}>
                    {r.status === "published" ? "Publicado" : "Borrador"}
                  </span>
                </td>
              </tr>
            ))}
            {list.length === 0 && (
              <tr>
                <td colSpan={5} className="px-4 py-10 text-center text-muted-foreground">No hay restaurantes ni bares que coincidan con el filtro.</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      {list.length > shown.length && (
        <div className="text-center">
          <Button variant="outline" size="sm" onClick={() => setLimit((n) => n + PAGE)}>
            Ver más ({list.length - shown.length} restantes)
          </Button>
        </div>
      )}
    </div>
  );
}
