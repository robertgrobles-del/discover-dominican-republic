import { useState, useMemo, useEffect } from "react";
import { motion } from "framer-motion";
import { Link, useSearchParams } from "react-router-dom";
import { Search, Star, Heart, Eye, Megaphone, MapPin, Clock, Utensils, ChevronRight, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { FavoriteButton } from "@/components/FavoriteButton";
import { BetweenSectionsAd, CompactInlineAd, PanoramaAd, SuperLeaderboardAd, BillboardAd } from "@/components/promo";
import { restaurants as staticRestaurants, type Restaurant } from "@/data/restaurants";
import { eateryToRestaurant, isBarKind, usePublicEateries } from "@/lib/eateries";
import { CatalogService } from "@/services/catalogService";
import { useTranslation } from "@/hooks/useI18n";
import { CTARegistroEstablecimiento } from "@/components/forms/CTARegistroEstablecimiento";
import { SorteoLectorBanner } from "@/components/forms/SorteoLectorBanner";
import { getSafeCoverImage } from "@/lib/imageCovers";
import { SponsoredBadge } from "@/components/promo/SponsoredBadge";
import { RestaurantListCard } from "@/components/restaurant/RestaurantListCard";
import { usePageContent } from "@/lib/pageContent";



const cuisineCategories = [
  { id: "all", label: "Todos", icon: "🍽️" },
  { id: "dominicana", label: "Dominicana", icon: "🇩🇴" },
  { id: "internacional", label: "Internacional", icon: "🌍" },
  { id: "mariscos", label: "Mariscos", icon: "🦞" },
  { id: "italiana", label: "Italiana", icon: "🍝" },
  { id: "japonesa", label: "Japonesa", icon: "🍣" },
  { id: "parrilla", label: "Parrilla", icon: "🥩" },
  { id: "vegetariana", label: "Vegetariana", icon: "🥗" },
];

const destinations = [
  { id: "all", labelKey: "restaurantes.allDestinations" },
  { id: "zona-colonial", label: "Zona Colonial" },
  { id: "punta-cana", label: "Punta Cana" },
  { id: "cap-cana", label: "Cap Cana" },
  { id: "las-terrenas", label: "Las Terrenas" },
  { id: "puerto-plata", label: "Puerto Plata" },
  { id: "cabarete", label: "Cabarete" },
  { id: "jarabacoa", label: "Jarabacoa" },
  { id: "la-romana", label: "La Romana" },
];

export default function Restaurantes() {
  const pc = usePageContent("restaurantes");
  const cuisineCategories = pc.data("cuisineCategories", __pcData.cuisineCategories);
  const { t } = useTranslation();
  const [params] = useSearchParams();
  const [searchQuery, setSearchQuery] = useState(params.get("q") ?? "");
  const [sortBy, setSortBy] = useState("recomendados");
  const [selectedCuisine, setSelectedCuisine] = useState("all");
  const [dbRestaurants, setDbRestaurants] = useState<Restaurant[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    setIsLoading(true);
    CatalogService.getRestaurants()
      .then((data) => {
        if (data && data.length > 0) {
          setDbRestaurants(data as Restaurant[]);
        }
      })
      .catch(() => {
        setDbRestaurants(staticRestaurants);
      })
      .finally(() => {
        setIsLoading(false);
      });
  }, []);

  // Lo publicado en el panel (Turso) manda; las fichas locales y del catálogo completan sin repetir.
  const { data: eateries = [] } = usePublicEateries();
  const allRestaurants = useMemo(() => {
    const turso = eateries.filter((e) => !isBarKind(e.kind)).map(eateryToRestaurant);
    const seen = new Set(turso.map((r) => r.slug));
    const rest = [...staticRestaurants, ...dbRestaurants].filter((r) => !seen.has(r.slug) && seen.add(r.slug));
    return [...turso, ...rest];
  }, [dbRestaurants, eateries]);

  const filteredRestaurants = useMemo(() => {
    let results = [...allRestaurants];
    results.sort((a, b) => {
      const aSponsored = (a as any).isSponsored ? 2 : (a.isFeatured ? 1 : 0);
      const bSponsored = (b as any).isSponsored ? 2 : (b.isFeatured ? 1 : 0);
      return bSponsored - aSponsored;
    });
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      results = results.filter(r => r.name.toLowerCase().includes(q) || r.cuisineType.some(c => c.toLowerCase().includes(q)) || r.destinationName.toLowerCase().includes(q));
    }
    if (selectedCuisine !== "all") results = results.filter(r => r.cuisineType.some(c => c.toLowerCase().includes(selectedCuisine.toLowerCase())));
    if (sortBy === "rating") results.sort((a, b) => b.rating - a.rating);
    if (sortBy === "name") results.sort((a, b) => a.name.localeCompare(b.name));
    return results;
  }, [allRestaurants, searchQuery, selectedCuisine, sortBy]);

  return (
    <div className="min-h-dvh bg-background">
      <Header />
      
      
      <section className="relative py-20">
        <div className="absolute inset-0">
          <img src="https://images.unsplash.com/photo-1504674900247-0877df9cc836?w=1920&h=400&fit=crop" alt={t("restaurantes.breadcrumb")} className="w-full h-full object-cover" />
          <div className="absolute inset-0 bg-gradient-to-t from-background via-background/80 to-background/40" />
        </div>
        <div className="relative container mx-auto px-4 text-center">
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
            <Badge className="mb-4 bg-primary/10 text-primary border-primary/20 gap-2">
              <Utensils className="h-3 w-3" /> {filteredRestaurants.length}{" "}{pc.tx("Badge.1", "restaurantes")}</Badge>
            <h1 className="font-display text-4xl md:text-5xl font-bold text-foreground mb-4">{t("restaurantes.title")}</h1>
            <p className="text-muted-foreground mb-8 max-w-2xl mx-auto">{t("restaurantes.subtitle")}</p>
            <div className="flex gap-2 max-w-xl mx-auto bg-card/80 backdrop-blur-md p-2 rounded-xl border border-border">
              <div className="relative flex-1">
                <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input placeholder={t("restaurantes.searchPlaceholder")} value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} className="pl-10 bg-transparent border-0 focus-visible:ring-0" />
              </div>
              <Button>{t("restaurantes.search")}</Button>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Cuisine Category Filter - Sticky */}
      <div className="bg-background/95 backdrop-blur-md border-b border-border">
        <div className="container mx-auto px-4 py-3">
          <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-hide">
            {cuisineCategories.map((cat) => (
              <Button
                key={cat.id}
                variant={selectedCuisine === cat.id ? "default" : "outline"}
                size="sm"
                className="shrink-0 gap-2"
                onClick={() => setSelectedCuisine(cat.id)}
              >
                <span>{cat.icon}</span> {cat.label}
              </Button>
            ))}
          </div>
        </div>
      </div>

      <div className="container mx-auto px-4 py-4">
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <Link to="/" className="hover:text-primary">{t("restaurantes.home")}</Link>
          <span>/</span>
          <span className="text-foreground">{t("restaurantes.breadcrumb")}</span>
        </div>
      </div>

      {/* Standard IAB Super Leaderboard */}
      <div className="pb-4">
        <SuperLeaderboardAd showDemo section="guia-gastronomica" />
      </div>

      <div className="container mx-auto px-4 pb-12">
        <div>
          <div>
            <div className="flex items-center justify-between mb-6">
              <div>
                <span className="text-2xl font-bold text-foreground">{filteredRestaurants.length}</span>
                <span className="text-muted-foreground ml-2">{t("restaurantes.restaurants")}</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-sm text-muted-foreground">{t("restaurantes.sortBy")}</span>
                <Select value={sortBy} onValueChange={setSortBy}>
                  <SelectTrigger className="w-[160px] bg-card"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="recomendados">{t("restaurantes.recommended")}</SelectItem>
                    <SelectItem value="rating">{t("restaurantes.highestRating")}</SelectItem>
                    <SelectItem value="name">A-Z</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {filteredRestaurants.map((restaurant, index) => (
                <motion.div key={restaurant.id} className="h-full" initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} transition={{ delay: Math.min(index, 6) * 0.05 }} viewport={{ once: true }}>
                  <RestaurantListCard restaurant={restaurant} labels={{ sponsored: t("restaurantes.sponsored"), featured: t("restaurantes.featured") }} priority={index < 2} />
                </motion.div>
              ))}
            </div>

            {filteredRestaurants.length === 0 && (
              <div className="text-center py-16">
                <Utensils className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                <h2 className="h3 text-lg font-bold text-foreground mb-2">{t("restaurantes.noResults")}</h2>
                <p className="text-muted-foreground">{t("restaurantes.noResultsHint")}</p>
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="container mx-auto px-4 pb-12 space-y-8">
        <SorteoLectorBanner origenCategoria="Restaurantes y Gastronomía Dominicana" />

        <CTARegistroEstablecimiento 
          tipo="restaurante" 
          titulo="¿Tienes un restaurante o negocio gastronómico?" 
          subtitulo="Únete a la guía gastronómica oficial de Descubre RD de cara al gran lanzamiento. Muestra tu menú, ubicación y atrae a miles de comensales locales e internacionales."
        />
      </div>

      <BetweenSectionsAd showDemo />
      <Footer />
    </div>
  );
}

// Datos del módulo editables desde el panel (ver pc.data en src/lib/pageContent.ts).
const __pcData = { cuisineCategories, destinations };
