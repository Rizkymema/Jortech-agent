import { Receipt } from "lucide-react";
import { SectionHeader } from "@/components/ui/section-header";
import { Reveal } from "@/components/ui/reveal";
import { PricingCards } from "@/components/pricing-cards";

export function Pricing() {
  return (
    <section id="harga" className="mx-auto max-w-[1200px] px-5 py-24 md:px-8">
      <SectionHeader
        icon={Receipt}
        label="Harga"
        title="Paket fleksibel untuk setiap bisnis"
        description="Pilih paket yang sesuai timmu dan naikkan kapan saja seiring bisnis tumbuh."
      />
      <Reveal className="mt-12">
        <PricingCards />
      </Reveal>
    </section>
  );
}
