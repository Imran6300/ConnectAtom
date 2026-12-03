import Link from "next/link";
import type { StoreProduct, StoreCategory } from "@/lib/divisions/types";
import { formatInr } from "@/lib/divisions";

const STOCK_LABEL: Record<StoreProduct["stockStatus"], string> = { "in-stock": "In stock", "low-stock": "Low stock", "out-of-stock": "Out of stock", "made-to-order": "Made to order", unavailable: "Unavailable" };

export function PriceBlock({ p }: { p: StoreProduct }) {
  if (p.status !== "published" || p.pricePaise == null) return <p className="text-sm font-semibold" style={{ color: "var(--warn-text)" }}>Coming soon. No price yet.</p>;
  const sale = p.discountPricePaise;
  return (
    <p className="flex flex-wrap items-baseline gap-2">
      <span className="text-2xl font-semibold" style={{ color: "var(--text)" }}>{formatInr(sale ?? p.pricePaise)}</span>
      {sale != null && <s className="text-sm" style={{ color: "var(--text-muted)" }}>{formatInr(p.pricePaise)}</s>}
      <span className="text-xs" style={{ color: "var(--text-muted)" }}>{p.gstPercent != null ? `plus ${p.gstPercent}% GST` : "GST as applicable"}</span>
    </p>
  );
}
export const StockBadge = ({ p }: { p: StoreProduct }) => p.status === "published"
  ? <span className={`badge ${p.stockStatus === "in-stock" || p.stockStatus === "made-to-order" ? "badge-ok" : "badge-warn"}`}>{STOCK_LABEL[p.stockStatus]}</span>
  : <span className="badge badge-warn">Coming soon</span>;

export function StoreProductCard({ p, category }: { p: StoreProduct; category?: StoreCategory }) {
  return (
    <Link href={`/store/${p.slug}`} className="card hover-lift block h-full no-underline" style={{ color: "inherit" }}>
      <div className="mb-3 grid h-32 place-items-center rounded-[10px] text-xs" style={{ background: "var(--surface-raised)", color: "var(--text-muted)" }}>{p.images[0]?.src ? <img src={p.images[0].src} alt={p.images[0].alt} className="h-full w-full rounded-[10px] object-contain" /> : "Image coming soon"}</div>
      <div className="mb-1 flex items-center justify-between gap-2"><p className="mono text-xs" style={{ color: "var(--accent)" }}>{p.sku}</p><StockBadge p={p} /></div>
      <h3 className="!text-[1.02rem]">{p.name}</h3>
      {category && <p className="text-xs" style={{ color: "var(--text-muted)" }}>{category.name}</p>}
      <div className="mt-3"><PriceBlock p={p} /></div>
    </Link>
  );
}

export function StoreSpecTable({ specs }: { specs: StoreProduct["specs"] }) {
  if (!specs.length) return <p className="card">Specifications will be published once they are verified from the datasheet or measured. We do not estimate them.</p>;
  return (
    <div className="overflow-x-auto" tabIndex={0} role="region" aria-label="Scrollable table"><table className="w-full text-left text-sm"><thead><tr><th className="py-2 pr-4">Specification</th><th className="py-2 pr-4">Value</th><th className="py-2">Source</th></tr></thead>
      <tbody>{specs.map((s) => <tr key={s.label} className="border-t" style={{ borderColor: "var(--border)" }}><th scope="row" className="py-2 pr-4 font-medium">{s.label}</th><td className="py-2 pr-4">{s.value}</td><td className="py-2 capitalize">{s.source}</td></tr>)}</tbody></table></div>
  );
}
