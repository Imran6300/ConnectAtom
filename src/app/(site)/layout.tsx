import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { StickyCta } from "@/components/layout/StickyCta";
import { CartProvider } from "@/components/store/CartProvider";

export default function SiteLayout({ children }: { children: React.ReactNode }) {
  return (
    <CartProvider>
      <Header />
      <main id="main" className="pb-16 md:pb-0">{children}</main>
      <Footer />
      <StickyCta />
    </CartProvider>
  );
}
