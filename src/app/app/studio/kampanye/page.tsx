"use client";

import { useState } from "react";
import { Megaphone } from "lucide-react";
import { PageContainer, PageHeader } from "@/components/app/page-header";
import { useActiveModelId } from "@/components/app/model-picker";
import { GenerateButton, OutputPanel, useStudioWriter } from "@/components/app/studio-writer";
import { estimateCredits } from "@/lib/models";
import { cn } from "@/lib/utils";

const CHANNELS = ["Instagram", "TikTok", "Facebook", "WhatsApp", "YouTube", "Marketplace"];
const GOALS = ["Penjualan", "Awareness", "Leads", "Launching produk"];

export default function MarketingStudioPage() {
  const writer = useStudioWriter("studio:marketing");
  const estimate = estimateCredits(useActiveModelId(), { input: 700, output: 3000 });
  const [product, setProduct] = useState("");
  const [audience, setAudience] = useState("");
  const [budget, setBudget] = useState("3.000.000");
  const [goal, setGoal] = useState(GOALS[0]);
  const [channels, setChannels] = useState<string[]>(["Instagram", "TikTok"]);

  const toggle = (c: string) => setChannels((cur) => (cur.includes(c) ? cur.filter((x) => x !== c) : [...cur, c]));

  return (
    <PageContainer>
      <PageHeader
        title="Studio Kampanye"
        description="Luncurkan kampanye dari satu prompt: ide besar, audiens, hook, copy iklan, sampai kalender konten."
        eyebrow={<span className="rounded-md bg-amber/15 px-2 py-1 text-[12px] text-amber">Trending</span>}
      />

      <div className="grid gap-6 lg:grid-cols-[380px_1fr]">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void writer.run(
              [
                `Produk/bisnis: ${product}`,
                `Target audiens: ${audience || "(tentukan yang paling cocok)"}`,
                `Tujuan kampanye: ${goal}`,
                `Budget: Rp ${budget}`,
                `Kanal: ${channels.join(", ") || "(sarankan)"}`,
              ].join("\n"),
            );
          }}
          className="panel h-fit space-y-5 rounded-3xl p-5 lg:sticky lg:top-6"
        >
          <label className="block">
            <span className="mb-1.5 block text-[13px] text-soft">Produk atau bisnis</span>
            <textarea
              value={product}
              onChange={(e) => setProduct(e.target.value)}
              placeholder="Contoh: Sambal roa botol 200gr, pedas level 3, tanpa pengawet"
              className="input min-h-[96px]"
            />
          </label>
          <label className="block">
            <span className="mb-1.5 block text-[13px] text-soft">Target audiens (opsional)</span>
            <input value={audience} onChange={(e) => setAudience(e.target.value)} placeholder="Contoh: Ibu muda 25–34 di kota besar" className="input" />
          </label>
          <div className="grid grid-cols-2 gap-3">
            <label className="block">
              <span className="mb-1.5 block text-[13px] text-soft">Tujuan</span>
              <select value={goal} onChange={(e) => setGoal(e.target.value)} className="input">
                {GOALS.map((g) => (
                  <option key={g}>{g}</option>
                ))}
              </select>
            </label>
            <label className="block">
              <span className="mb-1.5 block text-[13px] text-soft">Budget (Rp)</span>
              <input value={budget} onChange={(e) => setBudget(e.target.value)} className="input" inputMode="numeric" />
            </label>
          </div>
          <div>
            <span className="mb-1.5 block text-[13px] text-soft">Kanal</span>
            <div className="flex flex-wrap gap-2">
              {CHANNELS.map((c) => (
                <button
                  type="button"
                  key={c}
                  onClick={() => toggle(c)}
                  className={cn(
                    "rounded-lg border px-2.5 py-1.5 text-[12.5px] transition",
                    channels.includes(c) ? "border-white bg-white text-black" : "border-white/10 text-soft hover:border-white/25",
                  )}
                >
                  {c}
                </button>
              ))}
            </div>
          </div>
          <GenerateButton busy={writer.busy} disabled={!product.trim()} label={`Buat kampanye · ≈${estimate} kredit`} onStop={writer.stop} />
        </form>

        <OutputPanel
          output={writer.output}
          busy={writer.busy}
          error={writer.error}
          mode={writer.mode}
          usage={writer.usage}
          empty={
            <div className="grid min-h-[420px] place-items-center rounded-3xl border border-dashed border-white/10 p-8 text-center">
              <div>
                <Megaphone className="mx-auto size-8 text-muted" strokeWidth={1.4} />
                <div className="mt-3 text-[15px] text-white">Rencana kampanye akan muncul di sini</div>
                <p className="mx-auto mt-1 max-w-sm text-[13.5px] text-muted">
                  Isi produk dan pilih kanal, lalu klik Buat kampanye. Hasilnya siap disalin ke tim atau dokumen.
                </p>
              </div>
            </div>
          }
        />
      </div>
    </PageContainer>
  );
}
