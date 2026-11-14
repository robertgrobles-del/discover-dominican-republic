import { useEffect } from "react";
import { useParams, Link } from "react-router-dom";
import { Utensils } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { PageTransition } from "@/components/PageTransition";
import { SEOHead, generateRestaurantSchema } from "@/components/SEOHead";
import { Skeleton } from "@/components/ui/skeleton";
import { RestaurantHeroSlider } from "@/components/restaurant/RestaurantHeroSlider";
import { RestaurantDishesGrid, SignatureDishDetail } from "@/components/restaurant/RestaurantDishesGrid";
import { RestaurantReservationCard } from "@/components/restaurant/RestaurantReservationCard";
import { DetailFloatingBar } from "@/components/detail/DetailFloatingBar";
import { CommentSection } from "@/components/comments/CommentSection";
import { TipCalculatorModal } from "@/components/tools/TipCalculatorModal";
import { useRestaurantData, restaurantCategoryLabels } from "@/hooks/useRestaurantData";
import { RestaurantActionBar } from "@/components/restaurant/RestaurantActionBar";
import { RestaurantOverviewSection } from "@/components/restaurant/RestaurantOverviewSection";
import { RestaurantFaqAccordion } from "@/components/restaurant/RestaurantFaqAccordion";
import { RestaurantPhotoGallery } from "@/components/restaurant/RestaurantPhotoGallery";
import { ParticipationInvite } from "@/components/gamificacion/ParticipationInvite";
import { usePageContent } from "@/lib/pageContent";

export default function RestauranteDetalle() {
  const pc = usePageContent("restaurante-detalle");
  const { slug } = useParams<{ slug: string }>();
  const { restaurant, isLoading } = useRestaurantData(slug);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [slug]);

  if (isLoading) {
    return (
      <PageTransition>
        <div className="min-h-dvh bg-background">
          <Header />
          <div className="container mx-auto px-4 py-32 space-y-6">
            <Skeleton className="h-[450px] w-full rounded-3xl" />
            <div className="grid grid-cols-4 gap-4">
              <Skeleton className="h-24 rounded-2xl" />
              <Skeleton className="h-24 rounded-2xl" />
              <Skeleton className="h-24 rounded-2xl" />
              <Skeleton className="h-24 rounded-2xl" />
            </div>
          </div>
          <Footer />
        </div>
      </PageTransition>
    );
  }

  if (!restaurant) {
    return (
      <PageTransition>
        <div className="min-h-dvh bg-background">
          <Header />
          <div className="container mx-auto px-4 py-32 text-center max-w-md">
            <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center text-primary mx-auto mb-4">
              <Utensils className="h-8 w-8" />
            </div>
            <h1 className="text-3xl font-bold mb-3 text-foreground">{pc.tx("h1.1", "Restaurante no encontrado")}</h1>
            <p className="text-muted-foreground mb-6 text-sm">{pc.tx("p.1", "El restaurante que buscas no se encuentra disponible o ha sido actualizado.")}</p>
            <Button asChild className="rounded-xl">
              <Link to="/guia-gastronomica">{pc.tx("Link.1", "Ver Guía Gastronómica")}</Link>
            </Button>
          </div>
          <Footer />
        </div>
      </PageTransition>
    );
  }

  const allImages = [restaurant.imageUrl, ...restaurant.gallery].filter(Boolean);

  // Solo las especialidades cargadas en el panel, sin descripciones, maridajes ni precios inventados.
  const signatureDishesDetailed: SignatureDishDetail[] = restaurant.signatureDishes.map((dish) => ({
    title: dish, desc: "", tags: [], pairing: "", priceEst: "",
  }));

  return (
    <PageTransition>
      <SEOHead
        title={`${restaurant.name} - Menú, Reservas y Opiniones en RD`}
        description={restaurant.shortDescription || restaurant.description?.slice(0, 160)}
        keywords={`restaurante, ${restaurant.name}, ${restaurant.cuisineType.join(
          ", "
        )}, gastronomía dominicana`}
        image={restaurant.imageUrl}
        jsonLd={generateRestaurantSchema({
          name: restaurant.name,
          description: restaurant.shortDescription || restaurant.description,
          image: restaurant.imageUrl,
          priceRange: restaurant.priceRange,
          rating: restaurant.rating,
          address: restaurant.address,
          cuisine: restaurant.cuisineType.join(", "),
        })}
      />

      <div className="min-h-dvh bg-background text-foreground">
        <Header hasHero />

        {/* Hero Slider */}
        <RestaurantHeroSlider
          images={allImages}
          name={restaurant.name}
          location={restaurant.destinationName || restaurant.address}
          destinationSlug={restaurant.destinationId}
          destinationName={restaurant.destinationName}
          rating={restaurant.rating}
          categoryLabel={restaurantCategoryLabels[restaurant.category] || restaurant.category}
          isFeatured={restaurant.isFeatured}
          favoriteId={restaurant.id}
        />

        {/* Action / Meta Bar */}
        <RestaurantActionBar restaurant={restaurant} />

        {/* Main Content Layout */}
        <main className="container mx-auto px-4 lg:px-8 py-10">
          <div className="mb-10"><ParticipationInvite placeName={restaurant.name} /></div>
          <div className="grid lg:grid-cols-12 gap-8 lg:gap-12">
            {/* Left Column (8 cols) */}
            <div className="lg:col-span-8 space-y-10">
              {/* Quick Stats, Description & Services */}
              <RestaurantOverviewSection restaurant={restaurant} />

              {/* Signature Dishes Grid & Menu */}
              {signatureDishesDetailed.length > 0 && (
                <div id="restaurant-menu-section">
                  <RestaurantDishesGrid dishes={signatureDishesDetailed} />
                </div>
              )}

              {/* FAQs Accordion */}
              <RestaurantFaqAccordion category={restaurant.category} />

              {/* User Reviews & Comments */}
              <div className="pt-4">
                <CommentSection
                  contentId={restaurant.id}
                  contentType="restaurant"
                  title={`Opiniones sobre ${restaurant.name}`}
                />
              </div>
            </div>

            {/* Right Column (4 cols - Reservation Card & Tip Calculator) */}
            <div className="lg:col-span-4 space-y-6">
              <RestaurantReservationCard
                restaurantName={restaurant.name}
                phone={restaurant.phone}
                website={restaurant.website}
                email={restaurant.email}
                address={restaurant.address}
                openingHours={restaurant.openingHours}
              />

              <TipCalculatorModal />
            </div>
          </div>
        </main>

        {/* Full Photo Grid Gallery */}
        <RestaurantPhotoGallery name={restaurant.name} images={allImages} />

        {/* Mobile Sticky Floating Bar */}
        <DetailFloatingBar
          priceLabel="Consumo promedio"
          priceValue={restaurant.priceRange}
          primaryActionLabel="Reservar Mesa"
          onPrimaryAction={() => {
            const resElement = document.getElementById("res-name");
            if (resElement) {
              resElement.scrollIntoView({ behavior: "smooth", block: "center" });
              resElement.focus();
            }
          }}
        />

        <Footer />
      </div>
    </PageTransition>
  );
}
