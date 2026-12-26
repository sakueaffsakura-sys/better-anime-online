import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { CachePersist } from "@/components/site/CachePersist";
import {
  Outlet,
  Link,
  createRootRouteWithContext,
  useRouter,
  useRouterState,
  HeadContent,
  Scripts,
  type ErrorComponentProps,
} from "@tanstack/react-router";
import { useEffect, useState, type ReactNode } from "react";

import appCss from "../styles.css?url";
import { reportLovableError } from "../lib/lovable-error-reporting";
import { Toaster } from "@/components/ui/sonner";
import { InviteListener } from "@/components/social/InviteListener";
import { ReferralCatcher } from "@/components/social/Referral";
import { isApp } from "@/lib/appBridge";
import { useOnlineHeartbeat } from "@/lib/presence";
import { AuthProvider } from "@/lib/auth";
import { ProfileProvider } from "@/lib/profiles";
import { ProfileGate } from "@/components/site/ProfileGate";
import { Header } from "@/components/site/Header";
import { Footer } from "@/components/site/Footer";
import { SiteBackground, Snow, ThemeRoot } from "@/components/site/SiteBackground";

function NotFoundComponent() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-7xl font-bold text-foreground">404</h1>
        <h2 className="mt-4 text-xl font-semibold text-foreground">Página não encontrada</h2>
        <p className="mt-2 text-sm text-muted-foreground">
          Esta página não existe ou mudou de endereço.
        </p>
        <div className="mt-6">
          <Link
            to="/"
            className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            Voltar ao início
          </Link>
        </div>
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
          Esta página não carregou
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Algo deu errado do nosso lado. Tente de novo ou volte ao início.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          <button
            onClick={() => {
              router.invalidate();
              reset();
            }}
            className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            Tentar de novo
          </button>
          <a
            href="/"
            className="inline-flex items-center justify-center rounded-md border border-input bg-background px-4 py-2 text-sm font-medium text-foreground transition-colors hover:bg-accent"
          >
            Voltar ao início
          </a>
        </div>
      </div>
    </div>
  );
}

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  head: () => ({
    // Replace these placeholders with the app's name and description when first building the app.
    // Each content route, / included, must still set its own head(). Never add og:image or
    // twitter:image here: every page without its own would inherit the root's preview image.
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { title: "Better Anime - Assistir Animes Online" },
      { name: "description", content: "Assista animes e filmes online em português, legendados e dublados, no Better Anime." },
      { name: "author", content: "Better Anime" },
      { property: "og:title", content: "Better Anime" },
      { property: "og:description", content: "Assista animes e filmes online em português, legendados e dublados, no Better Anime." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
          ],
    links: [
      {
        rel: "stylesheet",
        href: appCss,
      },
      { rel: "icon", href: "/favicon.png?v=ba", type: "image/png" },
      { rel: "preconnect", href: "https://fonts.googleapis.com" },
      { rel: "preconnect", href: "https://fonts.gstatic.com", crossOrigin: "anonymous" },
      { rel: "stylesheet", href: "https://fonts.googleapis.com/css2?family=Orbitron:wght@800;900&family=Roboto:wght@300;400;500;700;900&display=swap" },
    ],
  }),
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
  errorComponent: ErrorComponent,
});

/** Mantém a conta "online" para os amigos enquanto o site está aberto. */
function OnlineHeartbeat() {
  useOnlineHeartbeat();
  return null;
}

function RootShell({ children }: { children: ReactNode }) {
  return (
    <html lang="pt-BR">
      <head>
        <HeadContent />
      </head>
      <body>
        {children}
        <Scripts />
      </body>
    </html>
  );
}

function RootComponent() {
  const { queryClient } = Route.useRouteContext();
  // Modo app (WebView do app Android): sem cabeçalho e rodapé. "?app=1" na primeira página já esconde no
  // servidor; depois fica ligado nas outras páginas abertas dentro do app.
  const fromUrl = useRouterState({ select: (s) => /(^|[?&])app=1(&|$)/.test(s.location.searchStr) });
  const [app, setApp] = useState(fromUrl);
  useEffect(() => {
    if (fromUrl || isApp()) setApp(true);
  }, [fromUrl]);

  return (
    <QueryClientProvider client={queryClient}>
      {/* Required: nested routes render here. Removing <Outlet /> breaks all child routes. */}
      <CachePersist />
      <AuthProvider>
        <ProfileProvider>
          <ThemeRoot>
            <ProfileGate>
              <SiteBackground />
              {!app && <Snow />}
              {!app && <Header />}
              <main className="flex-1">
                <Outlet />
              </main>
              {!app && <Footer />}
            </ProfileGate>
          </ThemeRoot>
          <Toaster />
          <OnlineHeartbeat />
          <InviteListener disabled={app} />
          <ReferralCatcher />
        </ProfileProvider>
      </AuthProvider>
    </QueryClientProvider>
  );
}
