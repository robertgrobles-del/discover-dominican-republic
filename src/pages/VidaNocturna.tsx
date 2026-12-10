import { useState, useMemo } from "react";
import { motion } from "framer-motion";
import { Link, useSearchParams } from "react-router-dom";
import { 
  Search, MapPin, Star, Music, Wine, Sparkles, PartyPopper, 
  Palmtree, ChevronDown, Calendar, Clock, ChevronRight
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { BetweenSectionsAd, CompactInlineAd } from "@/components/promo";
import { CatalogService } from "@/services/catalogService";
import { useQuery } from "@tanstack/react-query";
import { bars as staticBarsData } from "@/data/bars";
import { eateryToBar, isBarKind, usePublicEateries } from "@/lib/eateries";
import { useTranslation } from "@/hooks/useI18n";
import { CTARegistroEstablecimiento } from "@/components/forms/CTARegistroEstablecimiento";
import { SorteoLectorBanner } from "@/components/forms/SorteoLectorBanner";
import { usePageContent } from "@/lib/pageContent";


const categoryToType: Record<string, string[]> = {
  chill: ['lounge', 'cocktail-bar'],
  fiesta: ['nightclub'],
  jazz: ['cocktail-bar'],
  rooftop: ['rooftop'],
  playa: ['beach-bar'],
};

const houseDrinks = [
  { name: "Mojito de Chinola", venue: "Lulú Tasting Bar", offer: "2x1 los Jueves", image: "https://images.unsplash.com/photo-1551538827-9c037cb4f32a?w=100&h=100&fit=crop" },
  { name: "Ron Fashioned", venue: "Sugar Cane House", offer: "Especialidad del Chef", image: "https://images.unsplash.com/photo-1470337458703-46ad1756a187?w=100&h=100&fit=crop" }
];

const nightAgenda = [
  { day: "HOY", date: 24, event: "DJ Tiesto Guest Night", venue: "Coco Bongo", time: "10:00 PM", badge: "Venta", badgeColor: "bg-red-500" },
  { day: "SAB", date: 25, event: "Noche de Jazz & Vinos", venue: "Lulú Tasting Bar", time: "8:00 PM", badge: "Libre", badgeColor: "bg-green-500" },
  { day: "DOM", date: 26, event: "Sunset Sessions", venue: "Mosquito Bar", time: "5:00 PM", badge: "Libre", badgeColor: "bg-green-500" }
];

export default function VidaNocturna() {
  const pc = usePageContent("vida-nocturna");
  const houseDrinks = pc.data("houseDrinks", __pcData.houseDrinks);
  const nightAgenda = pc.data("nightAgenda", __pcData.nightAgenda);
  const { t } = useTranslation();
  const [activeCategory, setActiveCategory] = useState("all");
  const [params] = useSearchParams();
  const [searchQuery, setSearchQuery] = useState(params.get("q") ?? "");
  const [selectedCity, setSelectedCity] = useState("santo-domingo");

  const categories = [
    { id: "all", label: t("nightlife.all"), icon: Sparkles },
    { id: "chill", label: t("nightlife.chillLounge"), icon: Wine },
    { id: "fiesta", label: t("nightlife.extremeParty"), icon: PartyPopper },
    { id: "jazz", label: t("nightlife.jazzLive"), icon: Music },
    { id: "rooftop", label: t("nightlife.rooftop"), icon: Sparkles },
    { id: "playa", label: t("nightlife.beach"), icon: Palmtree }
  ];

  const { data: dbBars = staticBarsData } = useQuery({
    queryKey: ['bars-list'],
    queryFn: () => CatalogService.getBars(),
  });

  // Lo publicado en el panel (Turso) va primero; las fichas locales completan sin repetir.
  const { data: eateries = [] } = usePublicEateries();
  const allVenues = useMemo(() => {
    const turso = eateries.filter((e) => isBarKind(e.kind)).map(eateryToBar);
    const tursoSlugs = new Set(turso.map((b) => b.slug));
    const staticMapped = [...turso, ...staticBarsData.filter((b) => !tursoSlugs.has(b.slug))].map(b => ({
      name: b.name,
      slug: b.slug,
      location: b.destinationName,
      rating: b.rating,
      description: b.shortDescription || [b.address, b.phone && `Tel. ${b.phone}`].filter(Boolean).join(" · "),
      tags: [b.dressCode || '', b.musicStyle[0] || ''].filter(Boolean),
      image: b.imageUrl !== '/placeholder.svg' ? b.imageUrl : `https://images.unsplash.com/photo-1572116469696-31de0f17cc34?w=500&h=350&fit=crop`,
      badge: b.barType === 'nightclub' ? '#FiestaExtrema' : b.barType === 'beach-bar' ? '#PlayaVibes' : b.barType === 'rooftop' ? '#RooftopView' : '#ChillZone',
      badgeColor: b.barType === 'nightclub' ? 'bg-red-500' : b.barType === 'beach-bar' ? 'bg-amber-500' : b.barType === 'rooftop' ? 'bg-cyan-500' : 'bg-purple-500',
      barType: b.barType,
    }));
    const slugs = new Set(staticMapped.map(v => v.slug));
    (dbBars || []).forEach((db: any) => {
      const slug = db.slug || db.id;
      if (!slugs.has(slug)) {
        staticMapped.push({
          name: db.name,
          slug,
          location: db.address || db.destinationName || '',
          rating: Number(db.rating) || 0,
          description: db.shortDescription || db.short_description || '',
          tags: [db.dressCode || db.dress_code, db.musicStyle?.[0] || db.music_style].filter(Boolean) as string[],
          image: db.imageUrl || db.image_url || `https://images.unsplash.com/photo-1572116469696-31de0f17cc34?w=500&h=350&fit=crop`,
          badge: '#Nuevo',
          badgeColor: 'bg-primary',
          barType: (db.barType || db.bar_type || 'lounge') as any,
        });
        slugs.add(slug);
      }
    });
    return staticMapped;
  }, [dbBars, eateries]);

  const filteredVenues = useMemo(() => {
    let results = allVenues;
    if (activeCategory !== 'all') {
      const types = categoryToType[activeCategory] || [];
      results = results.filter(v => types.includes(v.barType));
    }
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      results = results.filter(v => v.name.toLowerCase().includes(q) || v.location.toLowerCase().includes(q));
    }
    return results;
  }, [allVenues, activeCategory, searchQuery]);

  return (
    <div className="min-h-dvh bg-background">
      <Header />
      
      {/* Hero Section */}
      <section className="relative h-[50vh] min-h-[400px]">
        <div className="absolute inset-0">
          <img
            src="https://images.unsplash.com/photo-1516450360452-9312f5e86fc7?w=1920&h=800&fit=crop"
            alt={pc.t("img.alt.1", "Vida Nocturna RD")}
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-background via-background/70 to-background/30" />
        </div>
        
        <div className="absolute inset-0 flex items-center justify-center">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-center max-w-2xl px-4"
          >
            <span className="inline-flex items-center gap-2 px-3 py-1 bg-green-500/20 text-green-400 text-xs font-medium rounded-full mb-4">
              <span className="w-2 h-2 bg-green-400 rounded-full animate-pulse" />
              {t("nightlife.liveNow")}
            </span>
            <h1 className="font-display text-4xl md:text-6xl font-bold text-foreground mb-2">
              {t("nightlife.discoverThe")}
            </h1>
            <h2 className="font-display text-4xl md:text-5xl font-bold text-primary mb-6">
              {t("nightlife.dominican")}
            </h2>
            <p className="text-lg text-muted-foreground mb-8">
              {t("nightlife.heroDesc")}
            </p>

            <div className="flex gap-2 max-w-xl mx-auto bg-card/80 backdrop-blur-md p-2 rounded-full border border-border">
              <div className="relative flex-1">
                <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder={t("nightlife.searchPlaceholder")}
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-10 bg-transparent border-0 focus-visible:ring-0"
                />
              </div>
              <div className="flex items-center gap-2 px-4 border-l border-border">
                <MapPin className="h-4 w-4 text-muted-foreground" />
                <Select value={selectedCity} onValueChange={setSelectedCity}>
                  <SelectTrigger className="border-0 bg-transparent w-[140px] focus:ring-0">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="santo-domingo">{pc.tx("SelectItem.1", "Santo Domingo")}</SelectItem>
                    <SelectItem value="punta-cana">{pc.tx("SelectItem.2", "Punta Cana")}</SelectItem>
                    <SelectItem value="santiago">{pc.tx("SelectItem.3", "Santiago")}</SelectItem>
                    <SelectItem value="las-terrenas">{pc.tx("SelectItem.4", "Las Terrenas")}</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <Button className="rounded-full px-6">{t("nightlife.search")}</Button>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Category Filters */}
      <section className="border-b border-border bg-card/50">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center gap-3 overflow-x-auto no-scrollbar">
            <span className="text-sm text-muted-foreground whitespace-nowrap">{t("nightlife.filterByAmbiance")}</span>
            {categories.map((cat) => (
              <Button
                key={cat.id}
                variant={activeCategory === cat.id ? "default" : "outline"}
                size="sm"
                onClick={() => setActiveCategory(cat.id)}
                className="gap-2 whitespace-nowrap"
              >
                <cat.icon className="h-4 w-4" />
                {cat.label}
              </Button>
            ))}
          </div>
        </div>
      </section>

      <div className="container mx-auto px-4 py-12">
        <section className="mb-16">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h2 className="font-display text-2xl font-bold text-foreground">{t("nightlife.featuredVenues")}</h2>
              <p className="text-sm text-muted-foreground">{t("nightlife.hottestSpots")}</p>
            </div>
            <Button variant="link" className="text-primary gap-1">
              {t("nightlife.viewMap")} <ChevronRight className="h-4 w-4" />
            </Button>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredVenues.map((venue, index) => (
              <motion.div
                key={venue.slug}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.1 }}
                viewport={{ once: true }}
                className="bg-card rounded-xl overflow-hidden border border-border group cursor-pointer hover:border-primary/50 transition-colors"
              >
                <div className="aspect-[4/3] relative overflow-hidden">
                  <img src={venue.image} alt={venue.name} className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110" />
                  <div className="absolute top-3 left-3">
                    <span className={`text-xs px-2 py-1 rounded-full text-white font-medium ${venue.badgeColor}`}>{venue.badge}</span>
                  </div>
                  <div className="absolute top-3 right-3 flex items-center gap-1 bg-background/80 backdrop-blur-sm px-2 py-1 rounded-full">
                    <Star className="h-3 w-3 text-yellow-500 fill-yellow-500" />
                    <span className="text-xs font-medium">{venue.rating}</span>
                  </div>
                </div>
                <div className="p-5">
                  <div className="flex items-start justify-between mb-2">
                    <h3 className="font-display font-bold text-foreground">{venue.name}</h3>
                    <div className="flex items-center gap-1 text-xs text-muted-foreground">
                      <MapPin className="h-3 w-3" />
                      <span>{venue.location}</span>
                    </div>
                  </div>
                  <p className="text-sm text-muted-foreground mb-4 line-clamp-2">{venue.description}</p>
                  <div className="flex flex-wrap gap-2 mb-4">
                    {venue.tags.map(tag => (
                      <span key={tag} className="text-xs px-2 py-1 bg-muted rounded-full text-muted-foreground">{tag}</span>
                    ))}
                  </div>
                  <Button variant="outline" className="w-full" asChild>
                    <Link to={`/bar/${venue.slug}`}>{t("nightlife.viewDetails")}</Link>
                  </Button>
                </div>
              </motion.div>
            ))}
          </div>

          {filteredVenues.length === 0 && (
            <div className="text-center py-12">
              <Wine className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
              <p className="text-muted-foreground">{t("nightlife.noResults")}</p>
            </div>
          )}
        </section>

        <section className="grid lg:grid-cols-2 gap-12">
          <div>
            <div className="flex items-center gap-2 mb-6">
              <Wine className="h-5 w-5 text-primary" />
              <h3 className="font-display text-xl font-bold text-foreground">{t("nightlife.houseDrinks")}</h3>
            </div>
            <div className="space-y-4">
              {houseDrinks.map((drink, i) => (
                <motion.div key={drink.name} initial={{ opacity: 0, x: -20 }} whileInView={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.1 }} viewport={{ once: true }} className="flex items-center gap-4 bg-card rounded-xl p-4 border border-border">
                  <div className="w-16 h-16 rounded-lg overflow-hidden flex-shrink-0">
                    <img src={drink.image} alt={drink.name} className="w-full h-full object-cover" />
                  </div>
                  <div className="flex-1">
                    <h4 className="font-medium text-foreground">{drink.name}</h4>
                    <p className="text-sm text-muted-foreground">{drink.venue}</p>
                    <span className="text-xs text-primary">{drink.offer}</span>
                  </div>
                  <ChevronRight className="h-5 w-5 text-muted-foreground" />
                </motion.div>
              ))}
            </div>
          </div>

          <div>
            <div className="flex items-center gap-2 mb-6">
              <Calendar className="h-5 w-5 text-primary" />
              <h3 className="font-display text-xl font-bold text-foreground">{t("nightlife.nightAgenda")}</h3>
            </div>
            <div className="space-y-4">
              {nightAgenda.map((event, i) => (
                <motion.div key={event.event} initial={{ opacity: 0, x: 20 }} whileInView={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.1 }} viewport={{ once: true }} className="flex items-center gap-4 bg-card rounded-xl p-4 border border-border">
                  <div className="w-14 text-center flex-shrink-0">
                    <p className="text-xs text-muted-foreground">{event.day}</p>
                    <p className="text-2xl font-bold text-foreground">{event.date}</p>
                  </div>
                  <div className="flex-1 border-l border-border pl-4">
                    <h4 className="font-medium text-foreground">{event.event}</h4>
                    <div className="flex items-center gap-2 text-sm text-muted-foreground">
                      <span>{event.venue}</span>
                      <span>•</span>
                      <span className="flex items-center gap-1"><Clock className="h-3 w-3" />{event.time}</span>
                    </div>
                  </div>
                  <span className={`text-xs px-2 py-1 rounded-full text-white ${event.badgeColor}`}>{event.badge}</span>
                </motion.div>
              ))}
            </div>
            <Button variant="link" className="w-full mt-4 text-primary">
              {t("nightlife.viewFullCalendar")}
            </Button>
          </div>
        </section>
        <div className="mt-16 space-y-8">
          {/* Banner de Sorteos para el Lector */}
          <SorteoLectorBanner origenCategoria="Bares y Vida Nocturna" />

          {/* Registro de Bares y Discotecas */}
          <CTARegistroEstablecimiento 
            tipo="bar" 
            titulo="¿Tienes un bar, discoteca o lounge?" 
            subtitulo="Añade tu establecimiento de vida nocturna a nuestra guía para el lanzamiento oficial. Destaca tus noches temáticas, eventos en vivo y especialidades de tragos."
          />
        </div>
      </div>

      <BetweenSectionsAd showDemo />
      <Footer />
    </div>
  );
}

// Datos del módulo editables desde el panel (ver pc.data en src/lib/pageContent.ts).
const __pcData = { houseDrinks, nightAgenda };
