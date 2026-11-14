// Restaurantes, cafeterías, bares y discotecas publicados desde el panel (Turso → /public/eateries).
// Solo las fichas publicadas tienen página de detalle: el resto de enlaces a /restaurante/<slug> y /bar/<slug>
// se bloquean (ver isPublishedEateryPath y DisableUnpublishedLinks en App.tsx).
import { useQuery } from "@tanstack/react-query";
import { fetchApi } from "@/lib/fastifyClient";
import { getSafeCoverImage } from "@/lib/imageCovers";
import type { Restaurant } from "@/data/restaurants";
import type { Bar } from "@/data/bars";

export type EateryKind = "restaurante" | "cafeteria" | "bar" | "discoteca";

export interface CmsEateryRow {
  id: string; slug: string; name: string; kind: EateryKind;
  province_id: string | null; municipality_id: string | null; destination_id: string | null;
  short_description: string | null; description: string | null; image_url: string | null; image_alt: string | null;
  gallery: string | null; cuisine: string | null; specialties: string | null; services: string | null;
  price_range: Restaurant["priceRange"] | null; address: string | null; phone: string | null; email: string | null;
  website: string | null; instagram: string | null; menu_url: string | null; reservation_url: string | null;
  opening_hours: string | null; rnt_code: string | null; latitude: number | null; longitude: number | null;
  rating: number | null; is_featured: number | null; seo_title: string | null; seo_description: string | null;
  updated_at: string | null; province_name: string | null; province_slug: string | null;
  municipality_name: string | null; destination_name: string | null;
}

export const isBarKind = (kind: string) => kind === "bar" || kind === "discoteca";
export const eateryPath = (e: { slug: string; kind: string }) => `${isBarKind(e.kind) ? "/bar" : "/restaurante"}/${e.slug}`;

const list = (v: string | null): unknown[] => { try { const a = JSON.parse(v ?? "[]"); return Array.isArray(a) ? a : []; } catch { return []; } };
const strings = (v: string | null) => list(v).map(String).filter(Boolean);
const photos = (v: string | null) => list(v).map((p) => (typeof p === "string" ? p : String((p as { url?: string })?.url ?? ""))).filter(Boolean);

function common(row: CmsEateryRow, type: "restaurant" | "cafe" | "bar") {
  const image = getSafeCoverImage(row.image_url, type, row.slug);
  const place = row.destination_name || row.municipality_name || row.province_name || "";
  return {
    id: row.id, slug: row.slug, name: row.name,
    destinationId: row.destination_id || row.province_slug || "", destinationName: place,
    province: row.province_name || "", provinceId: row.province_slug || undefined, municipalityId: row.municipality_id || undefined,
    shortDescription: row.short_description || [row.address, row.phone && `Tel. ${row.phone}`].filter(Boolean).join(" · "),
    description: row.description || row.short_description || "",
    imageUrl: image, gallery: photos(row.gallery).length ? photos(row.gallery) : [image], photoIsIllustrative: !row.image_url,
    priceRange: (row.price_range || "") as Restaurant["priceRange"], rating: Number(row.rating) || 0, reviewCount: 0,
    address: row.address || "", phone: row.phone || undefined, website: row.website || undefined,
    openingHours: row.opening_hours || "", services: strings(row.services),
    latitude: row.latitude ?? undefined, longitude: row.longitude ?? undefined, isFeatured: Boolean(row.is_featured),
    rntCode: row.rnt_code || undefined, hasPage: true,
  };
}

export function eateryToRestaurant(row: CmsEateryRow): Restaurant {
  const cuisine = strings(row.cuisine);
  return {
    ...common(row, row.kind === "cafeteria" ? "cafe" : "restaurant"),
    email: row.email || undefined,
    cuisineType: cuisine.length ? cuisine : [row.kind === "cafeteria" ? "Cafetería" : "Restaurante"],
    category: "local", signatureDishes: strings(row.specialties),
  };
}

export function eateryToBar(row: CmsEateryRow): Bar {
  return {
    ...common(row, "bar"),
    barType: row.kind === "discoteca" ? "nightclub" : "pub", musicStyle: [], minimumAge: 18,
    instagram: row.instagram || undefined, features: strings(row.specialties),
  };
}

/** Rutas de las fichas publicadas. Se llena al cargar la lista; App.tsx la usa para no bloquear sus enlaces. */
const publishedPaths = new Set<string>();
export const isPublishedEateryPath = (path: string) => publishedPaths.has(path.replace(/\/+$/, ""));

export function usePublicEateries() {
  return useQuery<CmsEateryRow[]>({
    queryKey: ["staging-public", "eateries"],
    staleTime: 60_000,
    queryFn: async () => {
      try {
        const rows = (await fetchApi<{ data: CmsEateryRow[] }>("/public/eateries")).data;
        publishedPaths.clear();
        rows.forEach((r) => publishedPaths.add(eateryPath(r)));
        return rows;
      } catch {
        return [];
      }
    },
  });
}

export function useCmsEatery(slug: string | undefined) {
  return useQuery<CmsEateryRow | null>({
    queryKey: ["staging-public", "eatery", slug],
    enabled: Boolean(slug),
    staleTime: 60_000,
    queryFn: async () => {
      try {
        return (await fetchApi<{ data: CmsEateryRow }>(`/public/eateries/${encodeURIComponent(slug!)}`)).data;
      } catch {
        return null;
      }
    },
  });
}
