import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  Outlet,
  Link,
  createRootRouteWithContext,
  useRouter,
  HeadContent,
  Scripts,
  type ErrorComponentProps,
  retainSearchParams,
} from "@tanstack/react-router";
import { z } from "zod";
import { LanguageProvider, usePrerenderSafeLanguage } from "@/components/LanguageProvider";
import { useEffect, type ReactNode } from "react";

import { ShopProvider, availabilityOptions } from "@/components/ShopProvider";
import { BagPanel } from "@/components/BagPanel";
import { StoreHeader } from "@/components/StoreHeader";
import { StoreFooter } from "@/components/StoreFooter";
import { PageTransition } from "@/components/ShowMotion";
import { AuthProvider } from "@/hooks/use-auth";
import { CookieConsent, CookieSettingsLink } from "@/components/CookieConsent";
import { consentDefaultsScript } from "@/lib/consent-defaults";

import appCss from "../styles.css?url";
import { reportLovableError } from "../lib/lovable-error-reporting";

function NotFoundComponent() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-7xl font-bold text-foreground">404</h1>
        <h2 className="mt-4 text-xl font-semibold text-foreground">Page not found</h2>
        <p className="mt-2 text-sm text-muted-foreground">
          The page you're looking for doesn't exist or has been moved.
        </p>
        <div className="mt-6">
          <Link
            to="/"
            className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            Go home
          </Link>
        </div>
        <CookieSettingsLink label="Cookie settings" className="mt-6 text-xs text-muted-foreground underline" />
      </div>
    </div>
  );
}

function ErrorComponent({ error, reset }: ErrorComponentProps) {
  console.error(error);
  const router = useRouter();
  useEffect(() => {
    reportLovableError(error, { boundary: "tanstack_root_error_component" });
  }, [error]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-xl font-semibold tracking-tight text-foreground">
          This page didn't load
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Something went wrong on our end. You can try refreshing or head back home.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          <button
            onClick={() => {
              router.invalidate();
              reset();
            }}
            className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            Try again
          </button>
          <a
            href="/"
            className="inline-flex items-center justify-center rounded-md border border-input bg-background px-4 py-2 text-sm font-medium text-foreground transition-colors hover:bg-accent"
          >
            Go home
          </a>
        </div>
        <CookieSettingsLink label="Cookie settings" className="mt-6 text-xs text-muted-foreground underline" />
      </div>
    </div>
  );
}

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  staticData: { sitemap: false },
  validateSearch: z.object({ lang: z.string().optional() }).passthrough(),
  loader: async ({ context }) => { await context.queryClient.ensureQueryData(availabilityOptions()); },
  search: { middlewares: [retainSearchParams(["lang"])] },
  head: () => ({
    // Replace these placeholders with the app's name and description when first building the app.
    // Each content route, / included, must still set its own head(). Never add og:image or
    // twitter:image here: every page without its own would inherit the root's preview image.
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { title: "Unnixa — Tecnologia que se move com você" },
      { name: "description", content: "Loja Unnixa: cabos, áudio e acessórios com Pix, cartão e frete calculado pelo Melhor Envio." },
      { name: "author", content: "Unnixa" },
      { name: "google-site-verification", content: "5DVfxu2RDoS98yRzF7oHL7m83B_mZ6zX2Gt0WR3Ks-w" },
      { property: "og:title", content: "Unnixa" },
      { property: "og:description", content: "Tecnologia útil para o dia a dia, com compra simples e entrega calculada de verdade." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [
      {
        rel: "stylesheet",
        href: appCss,
      },
      { rel: "icon", href: "/favicon.svg", type: "image/svg+xml" },
    ],
    // Consent Mode defaults must stay the first script; the Google tag loads later from CookieConsent.
    scripts: [{ children: consentDefaultsScript }],
  }),
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
  errorComponent: ErrorComponent,
});

function RootShell({ children }: { children: ReactNode }) {
  const language = usePrerenderSafeLanguage();

  return (
    <html lang={language === "pt" ? "pt-BR" : language}>
      <head>
        <HeadContent />
      </head>
      <body>
        {children}
        <CookieConsent />
        <Scripts />
      </body>
    </html>
  );
}

function RootComponent() {
  const { queryClient } = Route.useRouteContext();

  return (
    <QueryClientProvider client={queryClient}>
      {/* Required: nested routes render here. Removing <Outlet /> breaks all child routes. */}
      <LanguageProvider><AuthProvider><ShopProvider><StoreHeader /><div className="page-enter pt-24"><PageTransition><Outlet /></PageTransition></div><StoreFooter /><BagPanel /></ShopProvider></AuthProvider></LanguageProvider>
    </QueryClientProvider>
  );
}
