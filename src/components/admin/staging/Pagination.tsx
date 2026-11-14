import { useEffect, useMemo, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";

export const PAGE_SIZES = [25, 50, 100] as const;

/**
 * Paginación de las listas del panel. Toda lista nueva del CMS la usa: `const paged = usePaged(list)`,
 * pinta `paged.items` y pone `<ListPager paged={paged} />` debajo de la tabla. Vuelve a la página 1 al cambiar el filtro.
 */
export function usePaged<T>(items: T[], initialSize: number = PAGE_SIZES[0]) {
  const [page, setPage] = useState(1);
  const [size, setSize] = useState(initialSize);
  const pages = Math.max(1, Math.ceil(items.length / size));
  useEffect(() => { setPage(1); }, [items.length, size]);
  const current = Math.min(page, pages);
  const pageItems = useMemo(() => items.slice((current - 1) * size, current * size), [items, current, size]);
  return { items: pageItems, page: current, pages, size, total: items.length, setPage, setSize };
}

export type Paged<T> = ReturnType<typeof usePaged<T>>;

export function ListPager<T>({ paged, noun = "elementos" }: { paged: Paged<T>; noun?: string }) {
  const { page, pages, size, total, setPage, setSize } = paged;
  if (total <= PAGE_SIZES[0]) return null;
  const from = (page - 1) * size + 1;
  const to = Math.min(page * size, total);
  return (
    <nav aria-label="Paginación" className="flex flex-wrap items-center justify-between gap-3 text-sm text-muted-foreground">
      <span className="tabular-nums">{from}–{to} de {total} {noun}</span>
      <div className="flex items-center gap-2">
        <label className="flex items-center gap-1.5">
          <span className="hidden sm:inline">Por página</span>
          <select aria-label="Elementos por página" value={size} onChange={(e) => setSize(Number(e.target.value))} className="h-8 rounded-md border border-input bg-background px-2 text-sm">
            {PAGE_SIZES.map((n) => <option key={n} value={n}>{n}</option>)}
          </select>
        </label>
        <Button variant="outline" size="sm" className="h-8 w-8 p-0" disabled={page <= 1} onClick={() => setPage(page - 1)} aria-label="Página anterior">
          <ChevronLeft className="h-4 w-4" />
        </Button>
        <span className="tabular-nums">{page} / {pages}</span>
        <Button variant="outline" size="sm" className="h-8 w-8 p-0" disabled={page >= pages} onClick={() => setPage(page + 1)} aria-label="Página siguiente">
          <ChevronRight className="h-4 w-4" />
        </Button>
      </div>
    </nav>
  );
}
