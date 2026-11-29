import { createRootRoute, HeadContent, Outlet, Scripts } from "@tanstack/react-router";
import { AuthProvider } from "@/lib/auth/provider";
import { PreviewHostBridge } from "@/components/preview-host-bridge";
import appCss from "../styles.css?url";

const APP_NAME = "Зубрык";
const PAGE_TITLE = `${APP_NAME}: гульня па беларускай і рускай мове, 2–6 клас`;
const CANONICAL_URL = "https://clsasa.ru/zubryk/";

export const Route = createRootRoute({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      {
        name: "viewport",
        content:
          "width=device-width, initial-scale=1, viewport-fit=cover, interactive-widget=resizes-content",
      },
      { title: PAGE_TITLE },
      {
        name: "description",
        content: "Зубрык: беларуская и русский язык, уровни 2–6 класс. Маскот Дима.",
      },
      { name: "theme-color", content: "#1B1433" },
      { property: "og:image", content: "https://clsasa.ru/zubryk/og.jpg" },
      { property: "og:image:width", content: "1200" },
      { property: "og:image:height", content: "630" },
      { property: "og:image:alt", content: "Зубрык: маскот Дима на летней сцене" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:image", content: "https://clsasa.ru/zubryk/og.jpg" },
    ],
    links: [
      { rel: "canonical", href: CANONICAL_URL },
      { rel: "icon", href: "/zubryk/favicon.ico", sizes: "48x48" },
      { rel: "icon", type: "image/svg+xml", href: "/zubryk/favicon.svg" },
      { rel: "apple-touch-icon", href: "/zubryk/apple-touch-icon.png" },
      { rel: "manifest", href: "/zubryk/site.webmanifest" },
      { rel: "stylesheet", href: appCss },
      { rel: "preload", as: "image", href: "/art/idle.webp", type: "image/webp" },
      {
        rel: "stylesheet",
        href: "https://fonts.googleapis.com/css2?family=Nunito:wght@600;700;800;900&display=swap",
      },
    ],
  }),
  component: () => (
    <html lang="be" suppressHydrationWarning>
      <head>
        <HeadContent />
      </head>
      <body>
        <PreviewHostBridge />
        <AuthProvider>
          <Outlet />
        </AuthProvider>
        <Scripts />
      </body>
    </html>
  ),
});
