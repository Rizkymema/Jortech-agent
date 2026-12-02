"use client";

import Link from "next/link";
import { useState } from "react";
import { CheckCircle2 } from "lucide-react";
import { plans, type Plan } from "@/lib/data";
import { cn, formatRupiah } from "@/lib/utils";

export function PricingCards({
  currentPlan,
  onSelect,
}: {
  currentPlan?: string;
  onSelect?: (plan: Plan, yearly: boolean) => void;
}) {
  const [yearly, setYearly] = useState(false);

  return (
    <div>
      <div className="flex w-fit gap-1 rounded-2xl border border-white/10 bg-white/[0.03] p-1.5">
        <button
          onClick={() => setYearly(false)}
          className={cn("rounded-xl px-4 py-2 text-[14px] transition", !yearly ? "bg-white text-black" : "text-soft")}
        >
          Bulanan
        </button>
        <button
          onClick={() => setYearly(true)}
          className={cn("rounded-xl px-4 py-2 text-[14px] transition", yearly ? "bg-white text-black" : "text-soft")}
        >
          Tahunan <span className="ml-1 text-amber">hemat 30%</span>
        </button>
      </div>

      <div className="mt-8 grid gap-5 lg:grid-cols-3">
        {plans.map((plan) => {
          const price = plan.monthly == null ? null : Math.round((yearly ? plan.monthly * 0.7 : plan.monthly) / 1000) * 1000;
          const isCurrent = currentPlan === plan.id;
          return (
            <div
              key={plan.id}
              className={cn(
                "panel relative flex flex-col overflow-hidden rounded-3xl p-7",
                plan.highlight && "panel-glow border-white/20",
              )}
            >
              <div className="flex items-center justify-between">
                <h3 className="text-[22px] text-white">{plan.name}</h3>
                {plan.highlight && <span className="pill !py-1 !text-[12px] text-amber">Populer</span>}
              </div>
              <p className="mt-2 text-[14px] text-muted">{plan.description}</p>

              <div className="mt-6 flex items-end gap-1.5">
                {price == null ? (
                  <span className="text-[34px] leading-none tracking-tight text-white">Custom</span>
                ) : (
                  <>
                    <span className="text-[34px] leading-none tracking-tight text-white">{formatRupiah(price)}</span>
                    <span className="pb-1 text-[14px] text-muted">/bulan</span>
                  </>
                )}
              </div>
              {yearly && price != null && <div className="mt-1 text-[12.5px] text-muted">Ditagih tahunan</div>}

              {onSelect ? (
                <button
                  onClick={() => onSelect(plan, yearly)}
                  disabled={isCurrent}
                  className={cn("mt-6 w-full", plan.highlight ? "btn-glow" : "btn-ghost", isCurrent && "opacity-60")}
                >
                  {isCurrent ? "Paket saat ini" : plan.monthly == null ? "Hubungi kami" : "Pilih paket"}
                </button>
              ) : (
                <Link href="/daftar" className={cn("mt-6 w-full", plan.highlight ? "btn-glow" : "btn-ghost")}>
                  {plan.monthly == null ? "Hubungi kami" : "Mulai sekarang"}
                </Link>
              )}

              <div className="hairline my-7" />
              <ul className="space-y-3.5">
                {plan.features.map((f) => (
                  <li key={f} className="flex items-start gap-3 text-[14.5px] text-soft">
                    <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-muted" strokeWidth={1.6} />
                    {f}
                  </li>
                ))}
              </ul>
              <div className="mt-auto pt-7 text-[13px] text-muted">{plan.note}</div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
