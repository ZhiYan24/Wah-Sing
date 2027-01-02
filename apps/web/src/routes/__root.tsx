// import { TanStackDevtools } from "@tanstack/react-devtools";
import type { QueryClient } from "@tanstack/react-query";
// import { ReactQueryDevtoolsPanel } from "@tanstack/react-query-devtools";
import { createRootRouteWithContext, Outlet, useRouterState } from "@tanstack/react-router";
// import { TanStackRouterDevtoolsPanel } from "@tanstack/react-router-devtools";

import { CartProvider } from "@/components/cart/CartProvider";
import { NavBar } from "@/components/NavBar.tsx";
import { PostHogIdentify } from "@/components/PostHogIdentify";
import { MyToastContainer } from "@/components/ToastContainer";
import { LanguageProvider } from "@/lib/language";

// https://tanstack.com/router/v1/docs/framework/react/guide/router-context#how-about-an-external-data-fetching-library
interface MyRouterContext {
  queryClient: QueryClient;
}

function RootLayout() {
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  const customerPage = pathname === "/" || pathname === "/cart" || pathname === "/confirmation";
  const dashboardPage = pathname === "/dashboard";

  return (
    <LanguageProvider>
      <CartProvider>
        <div className="flex h-dvh flex-col overflow-hidden">
          <PostHogIdentify />
          {!customerPage && !dashboardPage && <NavBar />}
          <main className="flex min-h-0 flex-1 flex-col overflow-auto">
            <Outlet />
          </main>
          <MyToastContainer />
          {/* <TanStackDevtools
          config={{
            position: "bottom-right",
          }}
          plugins={[
            {
              name: "Tanstack Router",
              render: <TanStackRouterDevtoolsPanel />,
            },
            {
              name: "Tanstack Query",
              render: <ReactQueryDevtoolsPanel />,
            },
          ]}
        /> */}
        </div>
      </CartProvider>
    </LanguageProvider>
  );
}

export const Route = createRootRouteWithContext<MyRouterContext>()({
  component: RootLayout,
});
