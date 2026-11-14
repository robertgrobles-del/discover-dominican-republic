import { eateryToRestaurant, isBarKind, useCmsEatery } from "@/lib/eateries";
export const restaurantCategoryLabels: Record<string, string> = {
  'fine-dining': 'Alta Cocina & Autor',
  'casual': 'Cocina Casual Chic',
  'local': 'Gastronomía Criolla Dominicana',
  'seafood': 'Marisquería & Pescados del Día',
  'international': 'Cocina Internacional',
  'fusion': 'Fusión Caribeña Contemporánea',
};

/** Ficha de restaurante: solo las publicadas en el panel (Turso). Sin ficha publicada la página es 404. */
export function useRestaurantData(slug: string | undefined) {
  const { data: row, isLoading } = useCmsEatery(slug);
  return {
    restaurant: row && !isBarKind(row.kind) ? eateryToRestaurant(row) : null,
    isLoading,
  };
}
