import { createFileRoute } from "@tanstack/react-router";

import { MenuHome } from "@/components/menu/MenuHome";

export const Route = createFileRoute("/")({
  component: MenuHome,
});
