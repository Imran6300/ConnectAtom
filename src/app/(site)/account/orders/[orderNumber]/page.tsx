import type { Metadata } from "next";
import { OrderDetail } from "@/components/store/OrderDetail";
export const metadata: Metadata = { title: "Order | ConnectAtom", robots: { index: false, follow: false } };
export default async function Page({ params }: { params: Promise<{ orderNumber: string }> }) { return <OrderDetail orderNumber={(await params).orderNumber} />; }
