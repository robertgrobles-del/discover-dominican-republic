import { Honeypot } from "@/components/forms/Honeypot";
import { Link } from "react-router-dom";
import { 
  Instagram, Facebook, Twitter, Youtube, Mail, 
  MapPin, Phone, Shield, Heart,
  ChevronDown, ChevronUp, Smartphone
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useState } from "react";
import { motion } from "framer-motion";
import { useTranslation } from "@/hooks/useI18n";
import { toast } from "sonner";
import { fetchApi } from "@/lib/fastifyClient";
import { FullWidthScreenAd } from "@/components/promo/BannerAd";
import { openPrivacySettings } from "@/lib/privacy-consent";
import { usePageContent } from "@/lib/pageContent";

interface FooterProps {
  hidePreFooterBanner?: boolean;
}

export function Footer({ hidePreFooterBanner = false }: FooterProps = {}) {
  const pc = usePageContent("footer");
  const [email, setEmail] = useState("");
  const [expandedSection, setExpandedSection] = useState<string | null>(null);
  const { t } = useTranslation();

  const [subscribing, setSubscribing] = useState(false);
  // Se guarda en el backend (Turso en staging: tabla leads, origen "newsletter"); antes solo mostraba el aviso.
  const handleNewsletterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || subscribing) return;
    setSubscribing(true);
    try {
      await fetchApi("/leads", { method: "POST", body: JSON.stringify({ email: email.trim().toLowerCase(), source: "newsletter", interest: "Boletín", consent: true }) });
      toast.success(t("footer.newsletterSuccess"));
      setEmail("");
    } catch {
      toast.error("No se pudo completar la suscripción. Inténtalo de nuevo.");
    } finally {
      setSubscribing(false);
    }
  };

  const toggleSection = (section: string) => {
    setExpandedSection(expandedSection === section ? null : section);
  };

  const footerSections = {
    destinos: {
      title: t("footer.destinations"),
      links: [
        { name: "Punta Cana", href: "/destino/punta-cana" },
        { name: "Santo Domingo", href: "/destino/santo-domingo" },
        { name: "Samaná", href: "/destino/samana" },
        { name: "Puerto Plata", href: "/destino/puerto-plata" },
        { name: "La Romana", href: "/destino/la-romana" },
        { name: "Jarabacoa", href: "/destino/jarabacoa" },
        { name: "Barahona", href: "/destino/barahona" },
        { name: "Bahía de las Águilas", href: "/destino/bahia-de-las-aguilas" },
      ],
    },
    experiencias: {
      title: t("footer.experiences"),
      links: [
        { name: t("interest.beaches"), href: "/playas" },
        { name: t("interest.adventure"), href: "/actividades" },
        { name: t("interest.gastronomy"), href: "/guia-gastronomica" },
        { name: t("interest.culture"), href: "/cultura" },
        { name: t("interest.ecotourism"), href: "/ecoturismo" },
        { name: t("interest.wellness"), href: "/wellness#spas" },
        { name: t("header.allInclusive"), href: "/alojamientos?categoria=Resort" },
        { name: "Pelota Invernal LIDOM", href: "/lidom" },
      ],
    },
    planifica: {
      title: t("nav.plan"),
      links: [
        { name: "Ofertas y descuentos", href: "/ofertas" },
        { name: "Tasas de Cambio Bancarias", href: "/conversor-moneda#tasas" },
        { name: "Resultados de Loterías", href: "/loterias" },
        { name: "Reserva Directa", href: "/reserva-directa" },
        { name: "Itinerario con IA", href: "/itinerario-ia" },
        { name: "Tarjeta RD Pass", href: "/tarjeta-prepago" },
        { name: "Salud y Farmacias 24h", href: "/info/seguridad#salud" },
        { name: t("plan.howToGetThere"), href: "/como-llegar" },
        { name: t("plan.entryReq"), href: "/requisitos-viaje" },
        { name: t("plan.transport"), href: "/transporte-urbano#recorre" },
        { name: t("plan.safety"), href: "/info/seguridad" },
        { name: t("plan.insurance"), href: "/seguro-viaje" },
        { name: t("plan.faq"), href: "/centro-ayuda" },
      ],
    },
    corporativo: {
      title: t("footer.corporate"),
      links: [
        { name: "Contacto", href: "/contacto" },
        { name: t("footer.aboutUs"), href: "/sobre-nosotros" },
        { name: "Planes para Empresas", href: "/para-empresas" },
        { name: "Portal de Partners B2B", href: "/partners" },
        { name: "Operadores RD (reservas directas)", href: "/operadores" },
        { name: "Tienda oficial", href: "/tienda" },
        { name: "Programa de Creadores", href: "/creadores" },
        { name: "Gamificación & Premios", href: "/gamificacion-turistica" },
        { name: "Boletín institucional", href: "/newsletter-subscribe" },
        { name: "Estadisticas turisticas", href: "/estadisticas" },
        { name: "Inversión Turística", href: "/inversion" },
      ],
    },
    editorial: {
      title: "Revista, cultura y comunidad",
      links: [
        { name: "Revista y Magazine RD", href: "/revista" },
        { name: "Podcast y cine RD", href: "/podcast" },
        { name: "Historia y patrimonio", href: "/museos-monumentos" },
        { name: "Sabores y oficios", href: "/rutas-sabor" },
        { name: "Naturaleza y comunidad", href: "/sostenible" },
        { name: "Biodiversidad", href: "/biodiversidad" },
        { name: "Volunturismo", href: "/volunturismo" },
        { name: "Bienestar", href: "/wellness#spas" },
      ],
    },
  };

  return (
    <>
      {/* Antes del pie: el espacio publicitario más grande (1920 × 250). Sin campaña contratada muestra
          «Espacio disponible»; con anuncio en el catálogo (section "pre-footer"), el anuncio. */}
      {!hidePreFooterBanner && <FullWidthScreenAd section="pre-footer" className="!my-0" />}

      <footer className="bg-card border-t border-border" role="contentinfo">
      <div className="container mx-auto px-4 lg:px-8 pt-12 pb-8 lg:pt-14 lg:pb-8">
        {/* Desktop: 5 Columns Grid */}
        <div className="hidden lg:grid grid-cols-6 gap-6 mb-8">
          {Object.entries(footerSections).map(([key, section]) => (
            <div key={key}>
              <h2 className="font-display font-bold text-foreground mb-4 text-base">
                {section.title}
              </h2>
              <ul className="space-y-2.5">
                {section.links.map((link) => (
                  <li key={link.name}>
                    <Link
                      to={link.href}
                      className="text-sm text-muted-foreground hover:text-primary transition-colors inline-block"
                    >
                      {link.name}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}

          {/* Newsletter Column */}
          <div>
            <div className="flex items-center gap-2.5 mb-3">
              <div className="w-8 h-8 bg-primary rounded-md flex items-center justify-center shadow-xs">
                <span className="font-display font-black text-primary-foreground text-sm tracking-tight">{pc.tx("span.1", "RD")}</span>
              </div>
              <span className="font-display font-bold text-foreground">{pc.tx("span.2", "Descubre República Dominicana")}</span>
            </div>
            <p className="text-sm text-muted-foreground mb-5 leading-relaxed">
              {t("hero.subtitle")}
            </p>

            <div className="flex items-center gap-2.5 mb-6">
              <Button variant="outline" size="icon" aria-label={pc.t("Button.aria-label.1", "Canal de YouTube oficial")} className="h-10 w-10 text-muted-foreground hover:text-primary hover:border-primary/60 transition-colors">
                <Youtube className="h-4 w-4" aria-hidden="true" />
              </Button>
              <Button variant="outline" size="icon" aria-label={pc.t("Button.aria-label.2", "Perfil de Instagram oficial")} className="h-10 w-10 text-muted-foreground hover:text-primary hover:border-primary/60 transition-colors">
                <Instagram className="h-4 w-4" aria-hidden="true" />
              </Button>
              <Button variant="outline" size="icon" aria-label={pc.t("Button.aria-label.3", "Página de Facebook oficial")} className="h-10 w-10 text-muted-foreground hover:text-primary hover:border-primary/60 transition-colors">
                <Facebook className="h-4 w-4" aria-hidden="true" />
              </Button>
              <Button variant="outline" size="icon" aria-label={pc.t("Button.aria-label.4", "Cuenta de Twitter / X oficial")} className="h-10 w-10 text-muted-foreground hover:text-primary hover:border-primary/60 transition-colors">
                <Twitter className="h-4 w-4" aria-hidden="true" />
              </Button>
            </div>

            <p className="text-sm font-medium text-foreground/90 mb-2.5">
              {t("footer.newsletter")}
            </p>
            <form onSubmit={handleNewsletterSubmit} className="flex gap-2"><Honeypot />
              <Input
                type="email"
                placeholder={t("footer.newsletterPlaceholder")}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                aria-label={pc.t("Input.aria-label.1", "Correo electrónico para boletín")}
                className="flex-1 h-10 bg-background"
                required
              />
              <Button type="submit" size="icon" className="h-10 w-10 shrink-0" disabled={subscribing} aria-label={pc.t("Button.aria-label.5", "Suscribirse al boletín informativo")}>
                <Mail className="h-4 w-4" aria-hidden="true" />
              </Button>
            </form>

            <div className="mt-6 pt-6 border-t border-border">
              <p className="text-sm text-muted-foreground mb-3 flex items-center gap-2">
                <Smartphone className="h-4 w-4" aria-hidden="true" /> {t("footer.downloadApp")}
              </p>
              <div className="flex gap-2">
                <Button variant="outline" size="sm" aria-label={pc.t("Button.aria-label.6", "Descargar aplicación en Apple App Store")} className="text-xs">{pc.tx("Button.1", "App Store")}</Button>
                <Button variant="outline" size="sm" aria-label={pc.t("Button.aria-label.7", "Descargar aplicación en Google Play Store")} className="text-xs">{pc.tx("Button.2", "Google Play")}</Button>
              </div>
            </div>
          </div>
        </div>

        {/* Mobile: Accordion */}
        <div className="lg:hidden space-y-2">
          {Object.entries(footerSections).map(([key, section]) => (
            <div key={key} className="border-b border-border">
              <button
                type="button"
                onClick={() => toggleSection(key)}
                aria-expanded={expandedSection === key}
                aria-label={`Desplegar sección ${section.title}`}
                className="flex items-center justify-between w-full py-4 text-left"
              >
                <span className="font-display font-bold text-foreground">{section.title}</span>
                {expandedSection === key ? (
                  <ChevronUp className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
                ) : (
                  <ChevronDown className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
                )}
              </button>
              <motion.div
                initial={false}
                animate={{ height: expandedSection === key ? "auto" : 0 }}
                className="overflow-hidden"
              >
                <ul className="pb-4 space-y-3">
                  {section.links.map((link) => (
                    <li key={link.name}>
                      <Link to={link.href} className="text-sm text-muted-foreground hover:text-primary transition-colors">
                        {link.name}
                      </Link>
                    </li>
                  ))}
                </ul>
              </motion.div>
            </div>
          ))}

          <div className="pt-6">
            <h2 className="h4 font-display font-bold text-foreground mb-4">{t("footer.connectWithRD")}</h2>
            <div className="flex items-center gap-3 mb-6">
              <Button variant="outline" size="icon" aria-label={pc.t("Button.aria-label.8", "Canal de YouTube")} className="text-muted-foreground hover:text-primary">
                <Youtube className="h-4 w-4" aria-hidden="true" />
              </Button>
              <Button variant="outline" size="icon" aria-label={pc.t("Button.aria-label.9", "Perfil de Instagram")} className="text-muted-foreground hover:text-primary">
                <Instagram className="h-4 w-4" aria-hidden="true" />
              </Button>
              <Button variant="outline" size="icon" aria-label={pc.t("Button.aria-label.10", "Página de Facebook")} className="text-muted-foreground hover:text-primary">
                <Facebook className="h-4 w-4" aria-hidden="true" />
              </Button>
              <Button variant="outline" size="icon" aria-label={pc.t("Button.aria-label.11", "Cuenta de Twitter / X")} className="text-muted-foreground hover:text-primary">
                <Twitter className="h-4 w-4" aria-hidden="true" />
              </Button>
            </div>

            <p className="text-sm text-muted-foreground mb-3">{pc.tx("p.1", "Newsletter")}</p>
            <form onSubmit={handleNewsletterSubmit} className="flex gap-2"><Honeypot />
              <Input
                type="email"
                placeholder={t("footer.newsletterPlaceholder")}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                aria-label={pc.t("Input.aria-label.2", "Correo electrónico para boletín móvil")}
                className="flex-1"
                required
              />
              <Button type="submit" size="sm" aria-label={pc.t("Button.aria-label.12", "Suscribirse al boletín móvil")}>
                <Mail className="h-4 w-4" aria-hidden="true" />
              </Button>
            </form>
          </div>
        </div>

        {/* Bottom Bar */}
        <div className="pt-6 mt-6 border-t border-border flex flex-col md:flex-row items-center justify-between gap-4 text-xs text-muted-foreground">
          <p>© {new Date().getFullYear()}{" "}{pc.tx("p.2", "Descubre República Dominicana.")}{" "}{t("footer.allRightsReserved")}</p>
          <div className="flex flex-wrap items-center gap-6">
            <Link to="/privacidad" className="hover:text-primary transition-colors">{t("footer.privacy")}</Link>
            <Link to="/terminos" className="hover:text-primary transition-colors">{t("footer.terms")}</Link>
            <Link to="/contacto" className="hover:text-primary transition-colors">Contacto</Link>
            <Link to="/sitemap" className="hover:text-primary transition-colors">{pc.tx("Link.1", "Mapa del Sitio")}</Link>
            <button type="button" onClick={openPrivacySettings} className="hover:text-primary transition-colors underline-offset-4 hover:underline">{pc.tx("button.1", "Configuración de privacidad")}</button>
          </div>
        </div>
      </div>
    </footer>
    </>
  );
}
