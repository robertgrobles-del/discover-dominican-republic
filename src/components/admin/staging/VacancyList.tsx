import { useMemo, useState } from "react";
import { Eye, Plus, Search, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { BulkBar, type BulkAction } from "./BulkBar";
import { useTerritory } from "./LocationPicker";
import { ListPager, usePaged } from "./Pagination";

type Row = Record<string, unknown> & { id: string };
const s = (v: unknown) => (v == null ? "" : String(v));

export const VACANCY_CONTRACT_LABELS: Record<string, string> = {
  "tiempo completo": "Tiempo completo",
  "medio tiempo": "Medio tiempo",
  "por horas": "Por horas",
  proyecto: "Proyecto",
  freelance: "Freelance",
  pasantía: "Pasantía",
};
export const VACANCY_MODALITY_LABELS: Record<string, string> = {
  presencial: "Presencial",
  remoto: "Remoto",
  híbrido: "Híbrido",
};
export const VACANCY_APPLY_LABELS: Record<string, string> = {
  email: "Por correo",
  url: "Enlace",
};

export function VacancyList({ rows, onNew, onEdit, onDelete, busy }: {
  rows: Row[]; onNew: () => void; onEdit: (r: Row) => void; onDelete: (ids: string[]) => void; busy: boolean;
}) {
  const { provinces } = useTerritory();
  const [q, setQ] = useState("");
  const [contract, setContract] = useState("");
  const [modality, setModality] = useState("");
  const [applyMethod, setApplyMethod] = useState("");
  const [provinceFilter, setProvinceFilter] = useState("");
  const [view, setView] = useState<"all" | "published" | "draft">("all");
  const [selected, setSelected] = useState<Set<string>>(new Set());

  const provById = useMemo(() => new Map(provinces.map((p) => [s(p.id), s(p.name)])), [provinces]);

  const list = useMemo(() => rows
    .filter((r) => (view === "all" ? true : r.status === view))
    .filter((r) => (!contract ? true : s(r.contract_type) === contract))
    .filter((r) => (!modality ? true : s(r.modality) === modality))
    .filter((r) => (!applyMethod ? true : s(r.apply_method) === applyMethod))
    .filter((r) => (!provinceFilter ? true : s(r.province_id) === provinceFilter))
    .filter((r) => {
      const needle = q.trim().toLowerCase();
      if (!needle) return true;
      const text = `${s(r.title)} ${s(r.company)} ${s(r.slug)} ${provById.get(s(r.province_id)) ?? ""} ${s(r.requirements)}`.toLowerCase();
      return text.includes(needle);
    }),
  [rows, view, contract, modality, applyMethod, provinceFilter, q, provById]);
  const paged = usePaged(list);
  const shown = paged.items;

  const pub = rows.filter((r) => r.status === "published").length;
  const drf = rows.length - pub;
  const visibleIds = shown.map((r) => r.id);
  const allChecked = visibleIds.length > 0 && visibleIds.every((id) => selected.has(id));
  const toggleAll = () => setSelected(allChecked ? new Set() : new Set(visibleIds));
  const toggle = (id: string) => setSelected((prev) => { const n = new Set(prev); if (n.has(id)) n.delete(id); else n.add(id); return n; });

  const bulkActions = useMemo<BulkAction[]>(() => [
    { key: "publish", label: "Publicar", patch: { status: "published" } },
    { key: "draft", label: "Pasar a borrador", patch: { status: "draft" } },
    { key: "contract", label: "Cambiar tipo de contrato…", field: "contract_type", options: Object.entries(VACANCY_CONTRACT_LABELS) },
    { key: "modality", label: "Cambiar modalidad…", field: "modality", options: Object.entries(VACANCY_MODALITY_LABELS) },
    { key: "apply", label: "Cambiar forma de solicitud…", field: "apply_method", options: Object.entries(VACANCY_APPLY_LABELS) },
    { key: "province", label: "Mover a provincia…", field: "province_id", options: provinces.map((p): [string, string] => [s(p.id), s(p.name)]) },
  ], [provinces]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-xl font-bold tracking-tight">Vacantes</h2>
        <Button onClick={onNew} size="sm" className="gap-1.5"><Plus className="h-4 w-4" /> Añadir nueva</Button>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-3 text-sm">
        <div className="flex flex-wrap gap-1">
          {([["all", "Todos", rows.length], ["published", "Publicados", pub], ["draft", "Borradores", drf]] as const).map(([k, l, n]) => (
            <button
              key={k}
              type="button"
              onClick={() => { setView(k); setSelected(new Set()); }}
              className={`rounded-md px-3 py-1 font-medium transition-colors ${view === k ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-muted"}`}
            >
              {l} <span className="opacity-75">({n})</span>
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select aria-label="Filtrar por tipo de contrato" value={contract} onChange={(e) => { setContract(e.target.value); }} className="h-9 rounded-md border border-input bg-background px-2 text-sm">
            <option value="">Todos los contratos</option>
            {Object.entries(VACANCY_CONTRACT_LABELS).map(([k, l]) => <option key={k} value={k}>{l}</option>)}
          </select>
          <select aria-label="Filtrar por modalidad" value={modality} onChange={(e) => { setModality(e.target.value); }} className="h-9 rounded-md border border-input bg-background px-2 text-sm">
            <option value="">Todas las modalidades</option>
            {Object.entries(VACANCY_MODALITY_LABELS).map(([k, l]) => <option key={k} value={k}>{l}</option>)}
          </select>
          <select aria-label="Filtrar por forma de solicitud" value={applyMethod} onChange={(e) => { setApplyMethod(e.target.value); }} className="h-9 rounded-md border border-input bg-background px-2 text-sm">
            <option value="">Todas las formas</option>
            {Object.entries(VACANCY_APPLY_LABELS).map(([k, l]) => <option key={k} value={k}>{l}</option>)}
          </select>
          <select aria-label="Filtrar por provincia" value={provinceFilter} onChange={(e) => { setProvinceFilter(e.target.value); }} className="h-9 rounded-md border border-input bg-background px-2 text-sm">
            <option value="">Todas las provincias</option>
            {provinces.map((p) => <option key={s(p.id)} value={s(p.id)}>{s(p.name)}</option>)}
          </select>
          <div className="relative w-full sm:w-56">
            <Search className="pointer-events-none absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input value={q} onChange={(e) => { setQ(e.target.value); }} placeholder="Buscar título, empresa o provincia…" className="h-9 pl-8" />
          </div>
        </div>
      </div>

      <BulkBar
        resource="vacancies"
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
              <th className="px-3 py-2.5">Vacante</th>
              <th className="hidden px-3 py-2.5 md:table-cell">Empresa</th>
              <th className="hidden px-3 py-2.5 sm:table-cell">Contrato · modalidad</th>
              <th className="hidden px-3 py-2.5 sm:table-cell">Ubicación</th>
              <th className="px-3 py-2.5">Límite</th>
              <th className="px-3 py-2.5">Estado</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {shown.map((r) => (
              <tr key={r.id} className="group hover:bg-muted/30">
                <td className="px-3 py-2.5 align-top">
                  <input type="checkbox" checked={selected.has(r.id)} onChange={() => toggle(r.id)} aria-label={`Seleccionar ${s(r.title)}`} />
                </td>
                <td className="px-3 py-2.5">
                  <div className="flex items-start gap-3">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <button type="button" onClick={() => onEdit(r)} className="text-left font-semibold text-foreground hover:text-primary hover:underline">
                          {s(r.title) || "(sin título)"}
                        </button>
                        <span className="rounded bg-amber-500/15 px-1.5 py-0.5 text-[11px] font-medium text-amber-700">{VACANCY_APPLY_LABELS[s(r.apply_method) ?? ""]}</span>
                      </div>
                      <div className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-muted-foreground opacity-80 group-hover:opacity-100">
                        <button type="button" onClick={() => onEdit(r)} className="hover:text-foreground hover:underline">Editar</button>
                        {r.status === "published" && s(r.slug) && (
                          <>
                            <span>·</span>
                            <a href={`/vacante/${s(r.slug)}`} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 hover:text-foreground hover:underline">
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
                  <div className="font-medium text-foreground">{s(r.company) || "—"}</div>
                </td>
                <td className="hidden px-3 py-2.5 text-xs sm:table-cell">
                  <div className="text-foreground">{(VACANCY_CONTRACT_LABELS[s(r.contract_type) ?? ""] ?? s(r.contract_type)) || "—"}</div>
                  <div className="text-muted-foreground">{(VACANCY_MODALITY_LABELS[s(r.modality) ?? ""] ?? s(r.modality)) || "—"}</div>
                </td>
                <td className="hidden px-3 py-2.5 text-xs sm:table-cell">
                  <div className="text-foreground">{provById.get(s(r.province_id)) || "—"}</div>
                </td>
                <td className="px-3 py-2.5">
                  <span className="text-xs tabular-nums text-foreground">{s(r.application_deadline) || "—"}</span>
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
                <td colSpan={7} className="px-4 py-10 text-center text-muted-foreground">No hay vacantes que coincidan con el filtro.</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      <ListPager paged={paged} noun="vacantes" />
    </div>
  );
}
