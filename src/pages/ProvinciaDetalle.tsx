import { useParams, Link } from "react-router-dom";
import { 
  Building2, Utensils, Calendar, MapPin, Compass, Landmark, TreePine, 
  Music, Plane, Info, Camera, Route, ChevronRight
} from "lucide-react";
import { getSafeCoverImage } from "@/lib/imageCovers";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { PageTransition } from "@/components/PageTransition";
import { SEOHead, generateDestinationSchema, generateFAQSchema } from "@/components/SEOHead";
import { Fragment, useMemo, useState, useEffect } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

import { ProvinceHero } from "@/components/province/ProvinceHero";
import { ProvinceIntroSection, layoutFor, type IntroCard } from "@/components/province/ProvinceIntroSection";
import { ProvinceTechCard } from "@/components/province/ProvinceTechCard";
import { ProvinceActivities } from "@/components/province/ProvinceActivities";
import { ProvinceDestinations } from "@/components/province/ProvinceDestinations";
import { ProvinceFeaturedSection } from "@/components/province/ProvinceFeaturedSection";
import { ProvinceNightlife } from "@/components/province/ProvinceNightlife";
import { ProvinceMonuments } from "@/components/province/ProvinceMonuments";
import { ProvinceParks } from "@/components/province/ProvinceParks";
import { BetweenSectionsAd, PanoramaAd } from "@/components/promo";
import { DistancesFromCities } from "@/components/destination/DistancesFromCities";
import { DestinationAboutTabs } from "@/components/destination/DestinationAboutTabs";
import { DestinationGallery } from "@/components/destination/DestinationGallery";
import { DestinationZonesGrid } from "@/components/destination/DestinationZonesGrid";
import { ParticipationInvite } from "@/components/gamificacion/ParticipationInvite";
import { HowToGetThere } from "@/components/destination/HowToGetThere";
import { RelatedBlogPosts } from "@/components/destination/RelatedBlogPosts";
import { CommentSection } from "@/components/comments/CommentSection";

import { destinations, getDestinationBySlug } from "@/data/destinations";
import { destinosData, provinceToDestinationMap } from "@/data/destinosData";
import { getProvinceEnrichedData } from "@/data/provinceEnrichment";
import { hotels } from "@/data/hotels";
import { restaurants } from "@/data/restaurants";
import { bars } from "@/data/bars";
import { eateryToBar, eateryToRestaurant, isBarKind, usePublicEateries } from "@/lib/eateries";
import { CatalogService } from "@/services/catalogService";
import { useQuery } from "@tanstack/react-query";
import { usePageContent } from "@/lib/pageContent";
import { useAuth } from "@/hooks/useAuth";
import { jsonList, useCmsProvince } from "@/lib/stagingContent";
import { cmsAirport, cmsItinerary, cmsTransport, mergeIdentity, mergeProvince } from "@/lib/provinceCms";
import { destinationTheme } from "@/lib/destinationTheme";
import { DEFAULT_PROVINCE_BLOCKS, provinceIdentity, type ProvinceBlock } from "@/data/provinceIdentity";
import { AtlanticRoute, PhotoCredits, ProvinceIdentityIntro, ProvinceMunicipalities, ProvinceThemes, ProvinceTravelerFilter } from "@/components/province/ProvinceIdentitySections";


export default function ProvinciaDetalle() {
  const pc = usePageContent("provincia-detalle");
  const { slug } = useParams<{ slug: string }>();
  const { user } = useAuth();
  const staff = ((user?.app_metadata?.roles as string[] | undefined) ?? []).some((r) => r === "admin" || r === "editor");
  // Ficha del panel (Turso) sobre los datos locales: lo que se rellena en el panel manda; lo vacío sigue saliendo de src/data.
  const { data: cms } = useCmsProvince(slug, staff);
  const base = getDestinationBySlug(slug || "");
  const province = useMemo(() => (base ? mergeProvince(base, cms) : base), [base, cms]);
  const cmsHero = jsonList<string | { url: string }>(cms?.hero_images).map((h) => (typeof h === "string" ? h : h.url)).filter(Boolean);
  const cmsGallery = jsonList<{ url: string; alt?: string }>(cms?.gallery).filter((g) => g.url);
  const identity = mergeIdentity(slug ? provinceIdentity[slug] : undefined, cms, cms?.territory?.municipalities ?? []);

  // Match corresponding static rich destination data if available (e.g., samana, puerto-plata)
  const staticDestino = destinosData[slug || ""] || (slug ? destinosData[provinceToDestinationMap[slug] || ""] : null);

  // Guarantee 100% complete enriched dataset for all 32 provinces
  const enrichedData = useMemo(() => {
    if (!province) return null;
    return getProvinceEnrichedData(province.slug, province.name, province.region);
  }, [province]);

  const { data: dbHotels = [] } = useQuery({
    queryKey: ['province-hotels', slug],
    queryFn: () => (slug ? CatalogService.getHotelsByDestination(slug) : []),
    enabled: !!slug,
  });

  const { data: dbRestaurants = [] } = useQuery({
    queryKey: ['province-restaurants', slug],
    queryFn: () => (slug ? CatalogService.getRestaurantsByDestination(slug) : []),
    enabled: !!slug,
  });

  const { data: dbBars = [] } = useQuery({
    queryKey: ['province-bars', slug],
    queryFn: () => (slug ? CatalogService.getBarsByDestination(slug) : []),
    enabled: !!slug,
  });

  const provinceHotels = useMemo(() => {
    if (!province || province.type !== "provincia") return [];
    const staticItems = hotels.filter(
      h => h.province?.toLowerCase() === province.name.toLowerCase() || h.provinceId === province.id
    ).map(h => ({
      id: h.id, slug: h.slug, name: h.name, imageUrl: getSafeCoverImage(h.imageUrl, "hotel", h.slug),
      shortDescription: h.shortDescription, rating: h.rating,
      priceRange: h.priceRange, category: h.category, address: h.address,
    }));
    const slugs = new Set(staticItems.map(h => h.slug));
    (dbHotels || []).forEach(h => {
      if (h.slug && !slugs.has(h.slug)) {
        staticItems.push({
          id: h.id, slug: h.slug, name: h.name, imageUrl: getSafeCoverImage(h.image_url, "hotel", h.slug),
          shortDescription: h.short_description || '', rating: Number(h.rating) || 0,
          priceRange: h.price_range || '$$', category: h.category || 'Hotel', address: h.address || '',
        } as any);
        slugs.add(h.slug);
      }
    });

    // Complete with authentic regional fallback items so every province has a full catalog
    if (enrichedData?.hotels && staticItems.length < 4) {
      enrichedData.hotels.forEach(eh => {
        if (!slugs.has(eh.slug)) {
          staticItems.push({
            id: eh.id,
            slug: eh.slug,
            name: eh.name,
            imageUrl: getSafeCoverImage(eh.imageUrl, "hotel", eh.slug),
            shortDescription: eh.shortDescription,
            rating: eh.rating,
            priceRange: eh.priceRange as any,
            category: eh.category as any,
            address: eh.address,
          });
          slugs.add(eh.slug);
        }
      });
    }

    return staticItems;
  }, [province, dbHotels, enrichedData]);

  // Restaurantes y bares publicados en el panel (Turso) de esta provincia: van primero.
  const { data: eateries = [] } = usePublicEateries();
  const provinceEateries = useMemo(() => (province ? eateries.filter((e) => e.province_slug === province.slug) : []), [eateries, province]);

  const provinceRestaurants = useMemo(() => {
    if (!province || province.type !== "provincia") return [];
    const turso = provinceEateries.filter((e) => !isBarKind(e.kind)).map(eateryToRestaurant);
    const staticItems = [...turso, ...restaurants.filter((r) => !turso.some((x) => x.slug === r.slug))].filter(
      r => r.province?.toLowerCase() === province.name.toLowerCase() || r.provinceId === province.id || r.provinceId === province.slug
    ).map(r => ({
      id: r.id, slug: r.slug, name: r.name, imageUrl: getSafeCoverImage(r.imageUrl, "restaurant", r.slug),
      shortDescription: r.shortDescription, rating: r.rating,
      priceRange: r.priceRange, category: Array.isArray(r.cuisineType) ? r.cuisineType[0] : (r.cuisineType || r.category),
      address: r.address,
    }));
    const slugs = new Set(staticItems.map(r => r.slug));
    (dbRestaurants || []).forEach(r => {
      if (r.slug && !slugs.has(r.slug)) {
        staticItems.push({
          id: r.id, slug: r.slug || '', name: r.name, imageUrl: getSafeCoverImage(r.image_url, "restaurant", r.slug),
          shortDescription: r.short_description || '', rating: Number(r.rating) || 0,
          priceRange: r.price_range || '$$', category: r.cuisine_type || r.category || 'Restaurante',
          address: r.address || '',
        } as any);
        slugs.add(r.slug);
      }
    });

    // Complete with authentic regional fallback items
    if (enrichedData?.restaurants && staticItems.length < 4) {
      enrichedData.restaurants.forEach(er => {
        if (!slugs.has(er.slug)) {
          staticItems.push({
            id: er.id,
            slug: er.slug,
            name: er.name,
            imageUrl: getSafeCoverImage(er.imageUrl, "restaurant", er.slug),
            shortDescription: er.shortDescription,
            rating: er.rating,
            priceRange: er.priceRange as any,
            category: er.category,
            address: er.address,
          });
          slugs.add(er.slug);
        }
      });
    }

    return staticItems;
  }, [province, dbRestaurants, enrichedData, provinceEateries]);

  const provinceBars = useMemo(() => {
    if (!province || province.type !== "provincia") return [];
    const turso = provinceEateries.filter((e) => isBarKind(e.kind)).map(eateryToBar);
    const staticItems = [...turso, ...bars.filter((b) => !turso.some((x) => x.slug === b.slug))].filter(
      b => b.province?.toLowerCase() === province.name.toLowerCase() || b.provinceId === province.id || b.provinceId === province.slug
    ).map(b => ({
      id: b.id, slug: b.slug, name: b.name, imageUrl: getSafeCoverImage(b.imageUrl, "bar", b.slug),
      barType: b.barType, musicStyle: Array.isArray(b.musicStyle) ? b.musicStyle.join(", ") : b.musicStyle,
      priceRange: b.priceRange, rating: b.rating, address: b.address, openingHours: b.openingHours,
    }));
    const slugs = new Set(staticItems.map(b => b.slug));
    (dbBars || []).forEach(b => {
      if (b.slug && !slugs.has(b.slug)) {
        staticItems.push({
          id: b.id, slug: b.slug || '', name: b.name, imageUrl: getSafeCoverImage(b.image_url, "bar", b.slug),
          barType: b.bar_type || 'lounge', musicStyle: b.music_style || '',
          priceRange: b.price_range || '$$', rating: Number(b.rating) || 0,
          address: b.address || '', openingHours: b.opening_hours || '',
        } as any);
        slugs.add(b.slug);
      }
    });

    // Complete with authentic nightlife items
    if (enrichedData?.bars && staticItems.length < 4) {
      enrichedData.bars.forEach(eb => {
        if (!slugs.has(eb.slug)) {
          staticItems.push({
            id: eb.id,
            slug: eb.slug,
            name: eb.name,
            imageUrl: getSafeCoverImage(eb.imageUrl, "bar", eb.slug),
            barType: eb.barType as any,
            musicStyle: eb.musicStyle,
            priceRange: eb.priceRange as any,
            rating: eb.rating,
            address: eb.address,
            openingHours: eb.openingHours,
          });
          slugs.add(eb.slug);
        }
      });
    }

    return staticItems;
  }, [province, dbBars, enrichedData, provinceEateries]);

  const provinceDestinations = useMemo(() => {
    if (!province) return [];
    return destinations.filter(d => d.provinceSlug === province.slug && d.type !== "provincia").map(d => ({
      ...d,
      imageUrl: getSafeCoverImage(d.imageUrl, "destination", d.slug),
    }));
  }, [province]);

  const heroImages = cmsHero.length ? cmsHero : staticDestino?.galeria?.length
    ? staticDestino.galeria.map(g => g.src)
    : province?.gallery?.length
    ? province.gallery.map(img => getSafeCoverImage(img, "province", province.slug))
    : [getSafeCoverImage(province?.imageUrl, "province", province?.slug)];

  // Suggested itinerary fallback
  const displayItinerary = cmsItinerary(cms) ?? (staticDestino?.rutaSugerida?.length
    ? staticDestino.rutaSugerida
    : enrichedData?.itinerary || []);

  // Transport & Airport fallback
  const displayAirport = cmsAirport(cms) || staticDestino?.aeropuerto || enrichedData?.airport;
  const displayTransport = cmsTransport(cms) || staticDestino?.transporte || enrichedData?.transport || [];

  // Gallery items fallback
  const displayGallery = cmsGallery.length
    ? cmsGallery.map((g, i) => ({ src: g.url, alt: g.alt || `${province?.name} - Vista ${i + 1}`, caption: g.alt || "" }))
    : staticDestino?.galeria?.length
    ? staticDestino.galeria
    : (province?.gallery && province.gallery.length > 0)
    ? province.gallery.map((img, i) => ({
        src: getSafeCoverImage(img, "province", `${province.slug}-${i}`),
        alt: `${province.name} - Vista ${i + 1}`,
        caption: `Paisajes y rincones de ${province.name}`,
      }))
    : heroImages.map((src, i) => ({
        src,
        alt: `${province.name} - Imagen ${i + 1}`,
        caption: `Explorando ${province.name}`,
      }));

  if (!province || province.type !== "provincia") {
    return (
      <PageTransition>
        <Header />
        <main className="min-h-dvh flex items-center justify-center">
          <div className="text-center">
            <h1 className="text-2xl font-bold mb-4">{pc.tx("h1.1", "Provincia no encontrada")}</h1>
            <Link to="/destinos" className="text-primary hover:underline">{pc.tx("Link.1", "Volver a destinos")}</Link>
          </div>
        </main>
        <Footer />
      </PageTransition>
    );
  }

  const theme = destinationTheme(province.slug);
  // Tarjetas de la presentación: las del panel; si no hay, destinos con foto y, al final, la galería de la provincia.
  const introCards: IntroCard[] = (jsonList<IntroCard>(cms?.intro_cards).filter((c) => c.image && c.title).length
    ? jsonList<IntroCard>(cms?.intro_cards).filter((c) => c.image && c.title)
    : [
      ...provinceDestinations.filter((d) => d.imageUrl).map((d) => ({ image: d.imageUrl, title: d.name, location: province.name })),
      ...displayGallery.map((g) => ({ image: g.src, title: g.alt || province.name, location: province.name })),
    ]).slice(0, 3);
  // La presentación va justo después de la portada, salvo que el panel haya fijado otro orden.
  const order: ProvinceBlock[] = identity?.blocks?.length ? [...identity.blocks] : [...DEFAULT_PROVINCE_BLOCKS];
  if (!cms?.blocks && !order.includes("introduccion")) order.splice(order.indexOf("hero") + 1, 0, "introduccion");
  const blocks: Partial<Record<ProvinceBlock, React.ReactNode>> = {
    "hero": (
      <>
        <ProvinceHero
          name={province.name}
          region={province.region}
          capital={(province as any).capital || province.name}
          population={(province as any).population}
          areaKm2={(province as any).areaKm2}
          description={province.description}
          images={heroImages}
          highlights={province.highlights}
          provinceSlug={slug}
          slides={identity?.slides}
          variant={identity?.heroStyle}
          destinations={provinceDestinations}
          hotels={provinceHotels}
        />
      </>
    ),
    "introduccion": (
      <ProvinceIntroSection
        name={province.name}
        tagline={identity?.tagline}
        lead={province.shortDescription}
        paragraphs={(identity?.intro || "").split(/\n\s*\n|\n/).map((x) => x.trim()).filter(Boolean)}
        cards={introCards}
        layout={layoutFor(province.slug, cms?.intro_layout)}
      />
    ),
    "ficha": (
      <>
        {/* Bento Grid Technical Card */}
        <ProvinceTechCard
          name={province.name}
          capital={(province as any).capital || province.name}
          population={(province as any).population}
          areaKm2={(province as any).areaKm2}
          region={province.region}
          bestTimeToVisit={province.bestTimeToVisit}
          weatherInfo={province.weatherInfo}
          howToGetThere={province.howToGetThere}
          typicalDishes={province.typicalDishes}
          latitude={province.latitude}
          longitude={province.longitude}
          categories={province.categories}
        />
      </>
    ),
    "distancias": (
      <>
        <DistancesFromCities
          latitude={province.latitude}
          longitude={province.longitude}
          destinationName={province.name}
        />
      </>
    ),
    "anuncio": (
      <>
        <BetweenSectionsAd />
      </>
    ),
    "acerca": (
      <>
        {/* About Tabs - History, Geography, Culture */}
        {province.about && (
          <DestinationAboutTabs name={province.name} data={province.about} />
        )}
      </>
    ),
    "actividades": (
      <>
        <div id="actividades" className="scroll-mt-20">
          <ProvinceActivities
            provinceName={province.name}
            provinceSlug={province.slug}
            categories={province.categories}
          />
        </div>
      </>
    ),
    "destinos": (
      <>
        {provinceDestinations.length > 0 && (
          <div id="destinos" className="scroll-mt-20">
            <ProvinceDestinations
              provinceName={province.name}
              provinceSlug={province.slug}
              destinations={provinceDestinations}
            />
          </div>
        )}
      </>
    ),
    "itinerario": (
      <>
        {/* Suggested Route / 3-Day Itinerary (Guaranteed for all provinces) */}
        {displayItinerary && displayItinerary.length > 0 && (
          <section id="itinerario" className="py-16 bg-muted/25 border-y border-border/60 scroll-mt-20">
            <div className="container mx-auto px-4">
              <div className="flex items-center gap-2 text-primary font-semibold text-xs tracking-widest uppercase mb-2">
                <Route className="h-4 w-4" />
                <span>{pc.tx("span.1", "Itinerario Recomendado")}</span>
              </div>
              <h2 className="font-display text-2xl md:text-4xl font-bold text-foreground mb-2">{pc.tx("h2.1", "Ruta Sugerida:")}{" "}{displayItinerary.length}{" "}{pc.tx("h2.2", "Días Inolvidables en")}{" "}{province.name}
              </h2>
              <p className="text-sm md:text-base text-muted-foreground mb-8 max-w-3xl">{pc.tx("p.1", "Diseñado por expertos locales para aprovechar al máximo los atractivos históricos, ecológicos y gastronómicos de la provincia.")}</p>
              
              <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6 items-stretch">
                {displayItinerary.map((dia: any, index: number) => (
                  <div key={dia.dia || index} className="relative bg-card rounded-2xl p-6 border border-border/70 hover:border-primary/40 transition-all shadow-xs flex flex-col justify-between">
                    <div>
                      <div className="flex items-center justify-between gap-2 mb-3">
                        <Badge variant="outline" className="text-xs bg-primary/5 text-primary border-primary/20 font-semibold">{pc.tx("Badge.1", "Día")}{" "}{dia.dia}: {dia.titulo}
                        </Badge>
                        <div className="w-7 h-7 rounded-full bg-primary text-primary-foreground text-xs font-bold flex items-center justify-center shadow-xs">
                          {dia.dia}
                        </div>
                      </div>
                      <h3 className="h4 font-display font-bold text-foreground text-lg mb-2">{dia.lugar}</h3>
                      <p className="text-xs md:text-sm text-muted-foreground leading-relaxed">{dia.desc}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </section>
        )}
      </>
    ),
    "como-llegar": (
      <>
        {/* How to Get There (Independent clean section) */}
        {displayAirport && (
          <div id="como-llegar" className="scroll-mt-20 border-b border-border/40">
            <HowToGetThere 
              aeropuertoCercano={displayAirport}
              opciones={displayTransport}
            />
          </div>
        )}
      </>
    ),
    "monumentos": (
      <>
        {/* Monuments (With authentic regional fallback) */}
        <ProvinceMonuments
          provinceId={province.id || slug || ''}
          provinceName={province.name}
          fallbackItems={enrichedData?.monuments}
        />
      </>
    ),
    "anuncio-2": (
      <>
        <BetweenSectionsAd />
      </>
    ),
    "parques": (
      <>
        {/* Parks & Protected Areas (With authentic regional fallback) */}
        <ProvinceParks
          provinceId={province.id || slug || ''}
          provinceName={province.name}
          fallbackItems={enrichedData?.parks}
        />
      </>
    ),
    "hoteles": (
      <>
        {/* Hotels Section */}
        <div id="hoteles" className="scroll-mt-20">
          <ProvinceFeaturedSection
            title={`Dónde Alojarte en ${province.name}`}
            subtitle={pc.t("ProvinceFeaturedSection.subtitle.1", "Hoteles & Alojamientos Selectos")}
            icon={<Building2 className="h-5 w-5" />}
            items={provinceHotels}
            linkPrefix="/alojamiento"
            viewAllLink={`/alojamientos?provincia=${province.slug}`}
            emptyMessage="Hoteles destacados en proceso de curaduría"
          />
        </div>
      </>
    ),
    "gastronomia": (
      <>
        {/* Gastronomy Section */}
        <div id="gastronomia" className="bg-muted/30 scroll-mt-20">
          <ProvinceFeaturedSection
            title={`Gastronomía & Sabores en ${province.name}`}
            subtitle={pc.t("ProvinceFeaturedSection.subtitle.2", "Restaurantes Recomendados")}
            icon={<Utensils className="h-5 w-5" />}
            items={provinceRestaurants}
            linkPrefix="/restaurante"
            viewAllLink={`/guia-gastronomica?provincia=${province.slug}`}
            emptyMessage="Restaurantes destacados en proceso de curaduría"
          />
        </div>
      </>
    ),
    "vida-nocturna": (
      <>
        {/* Nightlife Section */}
        <div id="vida-nocturna" className="scroll-mt-20">
          <ProvinceNightlife
            provinceName={province.name}
            provinceSlug={province.slug}
            venues={provinceBars}
          />
        </div>
      </>
    ),
    "panorama": (
      <>
        {/* Panorama Banner Ad */}
        <section className="py-6">
          <div className="container mx-auto px-4 max-w-6xl">
            <PanoramaAd showDemo />
          </div>
        </section>
      </>
    ),
    "blog": (
      <>
        {/* Related Blog Posts */}
        <RelatedBlogPosts destinationName={province.name} destinationSlug={province.slug} />
      </>
    ),
    "galeria": (
      <>
        {/* Gallery Section - Fotografía & Paisajes */}
        {displayGallery && displayGallery.length > 0 && (
          <section className="py-12 bg-card/20 border-t border-border/40">
            <div className="container mx-auto px-4">
              <div className="flex items-center gap-2 text-primary font-semibold text-xs tracking-widest uppercase mb-2">
                <Camera className="h-4 w-4" />
                <span>{pc.tx("span.2", "Fotografía & Paisajes")}</span>
              </div>
              <h2 className="font-display text-2xl md:text-3xl font-bold tracking-tight text-foreground mb-6">{pc.tx("h2.3", "Galería Visual de")}{" "}{province.name}
              </h2>
              <DestinationGallery images={displayGallery} />
            </div>
          </section>
        )}
      </>
    ),
    "comentarios": (
      <>
        {/* Comments & UGC */}
        <section className="py-8">
          <div className="container mx-auto px-4 max-w-5xl">
            <CommentSection
              contentId={province.slug}
              contentType="province"
              title={`Experiencias y Consejos sobre ${province.name}`}
            />
          </div>
        </section>
      </>
    ),
    ...(identity && {
      identidad: <ProvinceIdentityIntro name={province.name} identity={identity} />,
      temas: <ProvinceThemes identity={identity} />,
      municipios: <ProvinceMunicipalities name={province.name} identity={identity} />,
      viajero: <ProvinceTravelerFilter identity={identity} />,
      "ruta-atlantico": <AtlanticRoute currentProvince={province.slug} />,
      creditos: <PhotoCredits credits={identity.photoCredits} />,
      zonas: <section className="py-16"><div className="container mx-auto px-4"><DestinationZonesGrid slug={province.slug} destinoNombre={province.name} /></div></section>,
      pasaporte: <div className="container mx-auto px-4 py-12"><ParticipationInvite placeName={province.name} /></div>,
    }),
  };

  const provinceFaqs = [
    province.description || province.shortDescription
      ? { question: `¿Qué destaca de ${province.name} en República Dominicana?`, answer: province.shortDescription || province.description }
      : null,
    province.region
      ? {
          question: `¿En qué región de República Dominicana está ubicada ${province.name}?`,
          answer: `${province.name} pertenece a la región ${province.region} de República Dominicana.`,
        }
      : null,
  ].filter((x): x is { question: string; answer: string } => Boolean(x));

  const provinceJsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      generateDestinationSchema({
        name: province.name,
        description: province.description || province.shortDescription,
        image: heroImages[0] || "https://descubrerepdom.com/og-default.jpg",
        url: `https://descubrerepdom.com/provincia/${province.slug}`,
      }),
      ...(provinceFaqs.length > 0 ? [generateFAQSchema(provinceFaqs)] : []),
    ],
  };

  return (
    <PageTransition>
      <SEOHead
        title={cms?.seo_title || `${province.name} - Guía Turística Completa de la República Dominicana`}
        description={cms?.seo_description || province.description || province.shortDescription}
        url={`/provincia/${province.slug}`}
        noindex={cms?.status !== undefined && cms.status !== "published"}
        keywords={`${province.name}, turismo, República Dominicana, qué hacer en ${province.name}, hoteles, restaurantes, monumentos, parques`}
        image={heroImages[0]}
        geo={{ placename: `${province.name}, República Dominicana` }}
        jsonLd={provinceJsonLd}
      />

      <Header />

      <main className={`min-h-dvh bg-background ${theme.className ?? ""}`} style={theme.style}>
        {order.map((k) => <Fragment key={k}>{blocks[k]}</Fragment>)}
      </main>

      <Footer />
    </PageTransition>
  );
}
