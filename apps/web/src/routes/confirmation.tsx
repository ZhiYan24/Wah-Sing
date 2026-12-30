import { createFileRoute, Link } from "@tanstack/react-router";

import { RestaurantHeader } from "@/components/menu/RestaurantHeader";

export const Route = createFileRoute("/confirmation")({
  component: ConfirmationPage,
});

function ConfirmationPage() {
  return (
    <div className="min-h-full bg-white text-[#252525]">
      <RestaurantHeader />
      <div className="h-14" aria-hidden />
      <div className="px-4 py-8">
        <h1 className="text-xl font-semibold">Checkout</h1>
        <p className="mt-2 text-sm text-neutral-600">Order submission will be added next.</p>
        <Link to="/" className="mt-6 inline-flex text-sm text-[#A51F24] underline">
          Back to menu
        </Link>
      </div>
    </div>
  );
}
