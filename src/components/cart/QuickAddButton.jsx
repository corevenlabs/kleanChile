"use client";

import { useActionState, useEffect, useState } from "react";
import { addToCartAction } from "../../actions/cart";

/** Cuánto dura «Agregado» antes de volver a ofrecer el botón. */
const CONFIRM_MS = 2000;

/**
 * El «Agregar» de las tarjetas del catálogo: una unidad por toque.
 *
 * No es `AddToCartForm` con menos cosas: en la ficha hay lugar para cantidad,
 * estado del stock y enlace al carrito; en la grilla todo eso se repetiría en
 * cada tarjeta. La confirmación va en el propio botón y el contador del carrito
 * está siempre a la vista en la barra. Es un `<form>` por la misma razón que
 * allá: funciona antes de que cargue el JavaScript.
 */
export default function QuickAddButton({ productId, productName, inStock }) {
  const [state, formAction, pending] = useActionState(addToCartAction, { status: "idle" });
  const [confirmed, setConfirmed] = useState(false);

  // Cada envío devuelve un objeto nuevo, así que agregar dos veces confirma dos.
  useEffect(() => {
    if (state.status !== "ok") return undefined;
    setConfirmed(true);
    const timer = setTimeout(() => setConfirmed(false), CONFIRM_MS);
    return () => clearTimeout(timer);
  }, [state]);

  const label = !inStock ? "Sin stock" : pending ? "Agregando…" : confirmed ? "✓ Agregado" : "Agregar";

  return (
    <form action={formAction} className="quick-add">
      <input type="hidden" name="productId" value={productId} />
      <button
        type="submit"
        className={`quick-add__button ${confirmed && !pending ? "quick-add__button--ok" : ""}`}
        disabled={!inStock}
        aria-disabled={pending || undefined}
        onClick={(event) => { if (pending) event.preventDefault(); }}
      >
        {label}
        <span className="sr-only"> {productName}</span>
      </button>
      <p className={state.status === "error" ? "quick-add__error" : "sr-only"} role="status">
        {state.status === "error" ? state.message : confirmed ? `${productName} agregado al carrito` : ""}
      </p>
    </form>
  );
}
