import { useQueryClient } from "@tanstack/react-query";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { createPortal } from "react-dom";

import { AdminHeader } from "@/components/dashboard/AdminHeader";
import { $api } from "@/lib/apiClient";
import { useSession } from "@/lib/authClient";
import { formatCents } from "@/lib/menu";
import {
  formatOrderTimestamp,
  orderLineDetails,
  type OrderMode,
  type PaymentFilter,
  type ReadinessFilter,
  type StaffOrder,
} from "@/lib/orders";

export const Route = createFileRoute("/dashboard")({
  component: DashboardPage,
});

function DashboardPage() {
  const { data: auth, isPending: sessionPending } = useSession();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [mode, setMode] = useState<OrderMode>("active");
  const [payment, setPayment] = useState<PaymentFilter>("any");
  const [readiness, setReadiness] = useState<ReadinessFilter>("any");
  const [moving, setMoving] = useState<StaffOrder | null>(null);

  const query = {
    status: mode,
    ...(mode === "active" && payment !== "any" ? { payment } : {}),
    ...(mode === "active" && readiness !== "any" ? { readiness } : {}),
  };

  const {
    data: orders,
    isPending: ordersPending,
    isError: ordersError,
  } = $api.useQuery(
    "get",
    "/admin/orders",
    { params: { query } },
    { refetchInterval: 5000, enabled: auth?.user?.role === "admin" },
  );

  const updateOrder = $api.useMutation("patch", "/admin/orders/{orderNumber}", {
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["get", "/admin/orders"] });
    },
  });

  if (sessionPending) {
    return <OrdersStatus message="Loading orders…" />;
  }

  if (!auth?.user) {
    void navigate({ to: "/" });
    return null;
  }

  if (auth.user.role !== "admin") {
    return (
      <div className="flex flex-1 flex-col items-center justify-center gap-4 p-6">
        <p className="text-sm text-neutral-600">You do not have access to this page.</p>
        <Link to="/" className="text-sm text-[#172B4D] underline">
          Go home
        </Link>
      </div>
    );
  }

  function selectMode(next: OrderMode) {
    setMode(next);
    setPayment("any");
    setReadiness("any");
  }

  return (
    <div className="min-h-full bg-white text-[#252525]">
      <AdminHeader />
      <div className="h-14" aria-hidden />
      <div className="px-4 pb-8">
        <h1 className="pt-4 text-2xl font-semibold">Orders</h1>
        <div className="mt-4 flex items-center gap-2 overflow-x-auto pb-1">
          <FilterPill selected={mode === "active"} onClick={() => selectMode("active")}>
            Active
          </FilterPill>
          <FilterPill selected={mode === "past"} onClick={() => selectMode("past")}>
            Past
          </FilterPill>
          {mode === "active" && (
            <div className="ml-auto flex shrink-0 items-center gap-2">
              <BinaryToggle
                options={[
                  { value: "paid", label: "Paid" },
                  { value: "unpaid", label: "Unpaid" },
                ]}
                value={payment === "any" ? null : payment}
                onChange={(value) => setPayment(value ?? "any")}
              />
              <BinaryToggle
                options={[
                  { value: "ready", label: "Ready" },
                  { value: "not-ready", label: "Not Ready" },
                ]}
                value={readiness === "any" ? null : readiness}
                onChange={(value) => setReadiness(value ?? "any")}
              />
            </div>
          )}
        </div>

        {ordersPending ? (
          <p className="mt-6 text-sm text-neutral-600">Loading orders…</p>
        ) : ordersError ? (
          <p className="mt-6 text-sm text-[#A51F24]">The orders could not be loaded.</p>
        ) : (orders ?? []).length === 0 ? (
          <p className="mt-6 text-sm text-neutral-600">
            {mode === "past" ? "No past orders." : "No active orders."}
          </p>
        ) : (
          <ul className="mt-4 space-y-4">
            {(orders ?? []).map((order) => (
              <li key={order.orderNumber}>
                <OrderCard
                  order={order}
                  onPaid={(paid) =>
                    updateOrder.mutate({
                      params: { path: { orderNumber: order.orderNumber } },
                      body: { paid },
                    })
                  }
                  onReady={(ready) =>
                    updateOrder.mutate({
                      params: { path: { orderNumber: order.orderNumber } },
                      body: { ready },
                    })
                  }
                  onMove={() => setMoving(order)}
                />
              </li>
            ))}
          </ul>
        )}
      </div>
      {moving && (
        <MoveToPastDialog
          onCancel={() => setMoving(null)}
          onConfirm={() => {
            updateOrder.mutate({
              params: { path: { orderNumber: moving.orderNumber } },
              body: { past: true },
            });
            setMoving(null);
          }}
        />
      )}
    </div>
  );
}

function OrdersStatus({ message }: { message: string }) {
  return (
    <div className="min-h-full bg-white text-[#252525]">
      <AdminHeader />
      <div className="h-14" aria-hidden />
      <p className="px-4 pt-4 text-sm text-neutral-600">{message}</p>
    </div>
  );
}

function FilterPill({
  selected,
  onClick,
  children,
}: {
  selected: boolean;
  onClick: () => void;
  children: string;
}) {
  return (
    <button
      type="button"
      className={`h-9 shrink-0 rounded-full px-3 text-sm ${
        selected ? "bg-[#172B4D] text-white" : "bg-[#EEEEEE] text-[#252525]"
      }`}
      aria-pressed={selected}
      onClick={onClick}
    >
      {children}
    </button>
  );
}

function BinaryToggle<T extends string>({
  options,
  value,
  onChange,
}: {
  options: Array<{ value: T; label: string }>;
  value: T | null;
  onChange: (value: T | null) => void;
}) {
  return (
    <div className="flex overflow-hidden rounded-full border border-[#DDDDDD]">
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          className={`h-8 px-2 text-xs ${
            value === option.value ? "bg-[#172B4D] text-white" : "bg-[#EEEEEE] text-[#252525]"
          }`}
          aria-pressed={value === option.value}
          onClick={() => onChange(value === option.value ? null : option.value)}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}

function OrderCard({
  order,
  onPaid,
  onReady,
  onMove,
}: {
  order: StaffOrder;
  onPaid: (paid: boolean) => void;
  onReady: (ready: boolean) => void;
  onMove: () => void;
}) {
  return (
    <article className="rounded-xl border border-[#DDDDDD] p-4">
      <div className="flex items-start justify-between gap-3">
        <p className="text-base font-semibold">
          #{order.orderNumber} · {order.customerName}
        </p>
        <p className="shrink-0 text-sm text-neutral-500">
          {formatOrderTimestamp(order.submittedAt)}
        </p>
      </div>
      <p className="mt-2 text-lg font-semibold">{formatCents(order.subtotalCents)}</p>
      <ul className="mt-3 space-y-3">
        {order.lines.map((line, index) => {
          const details = orderLineDetails(line);
          return (
            <li key={`${order.orderNumber}-${index}`}>
              <p className="text-sm font-medium">
                {line.quantity} × {line.name}
              </p>
              {details.map((detail) => (
                <p key={detail} className="text-sm text-[#252525]">
                  {detail}
                </p>
              ))}
            </li>
          );
        })}
      </ul>
      {order.past ? (
        <p className="mt-4 text-sm text-neutral-600">
          {order.paid ? "Paid" : "Unpaid"} · {order.ready ? "Ready" : "Not Ready"}
        </p>
      ) : (
        <>
          <div className="mt-4 grid grid-cols-2 gap-2">
            <button
              type="button"
              className={`h-11 rounded-md text-sm font-medium ${
                order.paid ? "bg-[#172B4D] text-white" : "bg-[#EEEEEE] text-[#252525]"
              }`}
              onClick={() => onPaid(!order.paid)}
            >
              {order.paid ? "Paid" : "Unpaid"}
            </button>
            <button
              type="button"
              className={`h-11 rounded-md text-sm font-medium ${
                order.ready ? "bg-[#172B4D] text-white" : "bg-[#EEEEEE] text-[#252525]"
              }`}
              onClick={() => onReady(!order.ready)}
            >
              {order.ready ? "Ready" : "Not Ready"}
            </button>
          </div>
          <button
            type="button"
            className="mt-3 h-11 w-full rounded-md bg-[#172B4D] text-sm font-medium text-white"
            onClick={onMove}
          >
            ✓ Completed · Move to Past
          </button>
        </>
      )}
    </article>
  );
}

function MoveToPastDialog({
  onCancel,
  onConfirm,
}: {
  onCancel: () => void;
  onConfirm: () => void;
}) {
  return createPortal(
    <div className="fixed inset-0 z-50 flex items-center justify-center px-6">
      <button
        type="button"
        className="absolute inset-0 bg-black/40"
        aria-label="Cancel move to past"
        onClick={onCancel}
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="move-to-past-title"
        className="relative w-full max-w-sm rounded-xl bg-white p-5 shadow-2xl"
      >
        <h2 id="move-to-past-title" className="text-base font-semibold">
          Move this order to Past?
        </h2>
        <div className="mt-5 flex justify-end gap-3">
          <button type="button" className="px-3 py-2 text-sm" onClick={onCancel}>
            Cancel
          </button>
          <button
            type="button"
            className="rounded-md bg-[#172B4D] px-3 py-2 text-sm font-medium text-white"
            onClick={onConfirm}
          >
            Move to Past
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}
