import { Navbar } from "@/components/landing/navbar";
import { Hero } from "@/components/landing/hero";
import { LogoMarquee } from "@/components/landing/logo-marquee";
import { Intro } from "@/components/landing/intro";
import { Exceptionalities } from "@/components/landing/exceptionalities";
import { Features } from "@/components/landing/features";
import { Products } from "@/components/landing/products";
import { Steps } from "@/components/landing/steps";
import { Security } from "@/components/landing/security";
import { Testimonials } from "@/components/landing/testimonials";
import { Pricing } from "@/components/landing/pricing";
import { Faq } from "@/components/landing/faq";
import { Integration } from "@/components/landing/integration";
import { FinalCta, Footer } from "@/components/landing/footer";

export default function HomePage() {
  return (
    <>
      <Navbar />
      <main className="overflow-x-clip">
        <Hero />
        <LogoMarquee />
        <Intro />
        <Exceptionalities />
        <Features />
        <Products />
        <Steps />
        <Security />
        <Testimonials />
        <Pricing />
        <Faq />
        <Integration />
        <FinalCta />
      </main>
      <Footer />
    </>
  );
}
