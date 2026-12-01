"use client";
import Link from "next/link";
import { ShoppingCart } from "lucide-react";
import { useCart } from "./CartProvider";

export function CartLink() {
  const { count } = useCart();
  return (
    <Link href="/cart" aria-label={count ? `Cart, ${count} item${count === 1 ? "" : "s"}` : "Cart"} className="btn btn-secondary relative !h-10 !px-3 no-underline">
      <ShoppingCart size={18} aria-hidden />
      {count > 0 && <span className="mono absolute -right-1.5 -top-1.5 grid h-5 min-w-5 place-items-center rounded-full px-1 text-[11px] font-semibold" style={{ background: "var(--ca-amber)", color: "var(--ca-ink)" }}>{count}</span>}
    </Link>
  );
}
