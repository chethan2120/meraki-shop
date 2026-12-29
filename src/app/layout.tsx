import type { Metadata, Viewport } from "next";
import { Fraunces, Jost } from "next/font/google";
import { Suspense } from "react";
import "./globals.css";
import { StoreProvider } from "@/lib/store";
import { getFonts, getProducts, getShippingSettings } from "@/lib/api";
import { fontsHref } from "@/lib/content";
import { business } from "@/lib/data/site";
import { SmoothScroll } from "@/components/motion/SmoothScroll";
import { AnnouncementBar } from "@/components/layout/AnnouncementBar";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { MobileMenu } from "@/components/layout/MobileMenu";
import { SearchOverlay } from "@/components/layout/SearchOverlay";
import { ChatAssistant } from "@/components/layout/ChatAssistant";
import { WhatsAppButton } from "@/components/layout/WhatsAppButton";
import { Toasts } from "@/components/layout/Toasts";
import { CheckoutModal } from "@/components/shop/CheckoutModal";
import { CartDrawer } from "@/components/shop/CartDrawer";
import { SiteChrome } from "@/components/layout/SiteChrome";

/**
 * Content waits for its scroll animations to reveal it. If scripts are off, or have not started
 * after a few seconds (a failed download, a stale cached page), everything is shown as it is.
 * The rules themselves are in globals.css, under html.motion-failsafe.
 */
const FAILSAFE_JS =
  'setTimeout(function(){if(!window.__merakiReady)document.documentElement.classList.add("motion-failsafe")},4000)';
const NOSCRIPT_CSS =
  '<style>[style*="opacity:0"]{opacity:1!important}[style*="clip-path:inset"]{clip-path:none!important}[style*="transform:translate"]{transform:none!important}[data-preloader]{display:none!important}</style>';

/**
 * Fraunces for headings and product names: a warm, full-bodied serif with an expressive italic
 * (its "soft" axis rounds the edges a touch). Jost for text, labels and buttons: a clean geometric
 * sans in the Futura tradition of fashion and perfume houses. Admin → Fonts can choose others for the whole site:
 * their stylesheet is then added to the page, and the same two variables point to them.
 */
const fraunces = Fraunces({ subsets: ["latin"], style: ["normal", "italic"], axes: ["opsz", "SOFT"], variable: "--font-serif", display: "swap" });
const jost = Jost({ subsets: ["latin"], variable: "--font-text", display: "swap" });

export const metadata: Metadata = {
  metadataBase: new URL(business.url),
  title: {
    default: "Meraki Blends | Long-Lasting Perfume and Minis",
    template: "%s | Meraki Blends",
  },
  description:
    "Eau de parfum for him and for her in 100 ml and 50 ml, made with fine perfume oils that last up to 36 hours, and 10 ml minis in packs you fill. From Meraki Blends, Nagpur, delivered across India, with cash on delivery available.",
  // the tab and home-screen icons are app/icon.png and app/apple-icon.png (the emblem from the logo)
  openGraph: {
    siteName: "Meraki Blends",
    type: "website",
    locale: "en_IN",
    images: [{ url: "/og-image.jpg", width: 1200, height: 630, alt: "Midnight Saffron eau de parfum by Meraki Blends" }],
  },
  twitter: { card: "summary_large_image", images: ["/og-image.jpg"] },
};

export const viewport: Viewport = { themeColor: "#fbf7f0", colorScheme: "light" };

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const [products, fonts] = await Promise.all([getProducts(), getFonts()]);
  const chosenFonts = fontsHref(fonts);
  const shipping = getShippingSettings();
  return (
    <html
      lang="en-IN"
      className={`${fraunces.variable} ${jost.variable}`}
      style={{ ...(fonts.heading && { "--font-serif": `"${fonts.heading}"` }), ...(fonts.body && { "--font-text": `"${fonts.body}"` }) } as React.CSSProperties}
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: FAILSAFE_JS }} />
        <noscript dangerouslySetInnerHTML={{ __html: NOSCRIPT_CSS }} />
        {chosenFonts && (
          <>
            <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
            <link rel="stylesheet" href={chosenFonts} />
          </>
        )}
      </head>
      <body>
        <StoreProvider products={products} shipping={shipping}>
          <SmoothScroll>
            <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[300] focus:bg-ink focus:px-5 focus:py-3 focus:text-paper">Skip to content</a>
            <SiteChrome>
              <AnnouncementBar />
              <Header />
            </SiteChrome>
            <main id="main" className="relative">{children}</main>
            <SiteChrome>
              <Footer />
              <MobileMenu />
              <Suspense fallback={null}><SearchOverlay /></Suspense>
              <ChatAssistant />
              <WhatsAppButton />
              <CartDrawer />
              <CheckoutModal />
            </SiteChrome>
            <Toasts />
          </SmoothScroll>
        </StoreProvider>
      </body>
    </html>
  );
}
