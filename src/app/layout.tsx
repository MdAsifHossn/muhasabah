import { siteUrl } from "@/lib/site-url";
import type { Metadata, Viewport } from "next";
import { Inter, Noto_Naskh_Arabic, Noto_Sans_Bengali, Noto_Serif_Bengali, Scheherazade_New } from "next/font/google";
import "./globals.css";

import { PrayerReminder } from "@/components/prayer/prayer-reminder";
import { PwaInstall } from "@/components/pwa/pwa-install";
import { PwaProvider } from "@/components/pwa/pwa-provider";
import { ThemeProvider } from "@/components/theme/theme-provider";
import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { PageFx } from "@/components/fx/page-fx";
import { getSiteSettings } from "@/lib/site-settings";
import { EARLY_THEME_SCRIPT, THEMES_CSS, themeMode } from "@/lib/themes";

// Self-hosted at build time (no render-blocking request to Google). Rarely used faces are not preloaded.
const inter = Inter({ subsets: ["latin"], variable: "--font-inter", display: "swap" });
const bengali = Noto_Sans_Bengali({ subsets: ["bengali", "latin"], variable: "--font-bengali", display: "swap" });
const bengaliSerif = Noto_Serif_Bengali({ subsets: ["bengali", "latin"], variable: "--font-bengali-serif", display: "swap", preload: false });
const naskh = Noto_Naskh_Arabic({ subsets: ["arabic", "latin"], variable: "--font-naskh", display: "swap", preload: false });
const scheherazade = Scheherazade_New({ subsets: ["arabic", "latin"], weight: ["400", "700"], variable: "--font-scheherazade", display: "swap", preload: false });
const FONT_VARIABLES = [inter, bengali, bengaliSerif, naskh, scheherazade].map((font) => font.variable).join(" ");

/**
 * `beforeinstallprompt` fires once per page load, often before React mounts.
 * Keep it on `window.__muhasabahInstallPrompt` and re-broadcast it, so the
 * install banner can pick it up whenever it mounts (see PwaInstall).
 */
const EARLY_INSTALL_CAPTURE = `
window.addEventListener("beforeinstallprompt", function (e) {
  e.preventDefault();
  window.__muhasabahInstallPrompt = e;
  window.dispatchEvent(new CustomEvent("muhasabah:installprompt", { detail: e }));
});
window.addEventListener("appinstalled", function () {
  window.__muhasabahInstallPrompt = null;
  window.dispatchEvent(new CustomEvent("muhasabah:appinstalled"));
});`;

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl()),
  openGraph: { type: "website", locale: "bn_BD", siteName: "মুহাসাবাহ", title: "মুহাসাবাহ — আমল, কুরআন ও হাদীস", description: "প্রতিদিনের আমলনামা, আল-কুরআন, হাদীস ও উস্তাদের তত্ত্বাবধানে আত্মপর্যালোচনা।" },
  title: { default: "মুহাসাবাহ — আমল, কুরআন ও হাদীস", template: "%s | মুহাসাবাহ" },
  description: "প্রতিদিনের আমলনামা, আল-কুরআন, হাদীস ও উস্তাদের তত্ত্বাবধানে আত্মপর্যালোচনা।",
  applicationName: "মুহাসাবাহ",
  keywords: ["মুহাসাবাহ", "আমলনামা", "কুরআন", "হাদীস", "ইসলাম"],
  appleWebApp: { capable: true, title: "মুহাসাবাহ", statusBarStyle: "black-translucent" },
  formatDetection: { telephone: false },
  icons: {
    icon: [
      { url: "/images/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/images/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
    apple: [{ url: "/images/apple-touch-icon.png", sizes: "180x180", type: "image/png" }],
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f7f3ea" },
    { media: "(prefers-color-scheme: dark)", color: "#0a1a1c" },
  ],
};

export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const { theme, background } = await getSiteSettings();
  const dark = themeMode(theme) === "dark";
  return (
    // suppressHydrationWarning on html/head/body: browser extensions (LocatorJS,
    // Grammarly, dark-reader …) add attributes to these tags before React loads.
    // It only ignores attribute differences on these three tags, not their children.
    <html lang="bn" data-theme={theme} data-bg={background} className={`${FONT_VARIABLES}${dark ? " dark" : ""}`} style={{ colorScheme: dark ? "dark" : "light" }} suppressHydrationWarning>
      <head suppressHydrationWarning>
        {/* Every theme's CSS (small): the site default is on <html data-theme>, a visitor may switch to another on their own device. */}
        <style id="theme-css" dangerouslySetInnerHTML={{ __html: THEMES_CSS }} />
        <script dangerouslySetInnerHTML={{ __html: EARLY_THEME_SCRIPT }} />
        {/* Without JavaScript nothing may stay hidden waiting for an entrance animation. */}
        <noscript>
          <style>{".fx-pending [data-reveal]{opacity:1!important;transform:none!important}"}</style>
        </noscript>
        {/* Catch the browser's one-shot install signal before React hydrates — on slow phones it fires first and was lost. */}
        <script dangerouslySetInnerHTML={{ __html: EARLY_INSTALL_CAPTURE }} />
      </head>
      <body className="antialiased" suppressHydrationWarning>
        <ThemeProvider siteTheme={theme}>
          <PageFx id={background} />
          <TooltipProvider delayDuration={300}>
            <PwaProvider>{children}</PwaProvider>
            <PwaInstall />
            <PrayerReminder />
            <Toaster position="top-center" richColors />
          </TooltipProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
