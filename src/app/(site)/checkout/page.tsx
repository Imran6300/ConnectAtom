import type { Metadata } from "next";
import { CheckoutPage } from "@/components/store/CheckoutPage";
export const metadata: Metadata = { title: "Checkout | ConnectAtom", robots: { index: false, follow: false } };
export default function Page() { return <CheckoutPage />; }
