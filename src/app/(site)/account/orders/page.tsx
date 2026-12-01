import type { Metadata } from "next";
import { OrdersList } from "@/components/store/OrdersList";
export const metadata: Metadata = { title: "Your orders | ConnectAtom", robots: { index: false, follow: false } };
export default function Page() { return <OrdersList />; }
