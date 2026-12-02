const names = [
  "Google Drive",
  "WhatsApp",
  "Shopee",
  "Notion",
  "Meta Ads",
  "Tokopedia",
  "Slack",
  "TikTok",
  "Gmail",
  "Figma",
];

export function LogoMarquee() {
  const row = [...names, ...names];
  return (
    <section className="relative py-16" aria-label="Integrasi populer">
      <p className="mb-8 text-center text-[13px] uppercase tracking-[0.12em] text-muted">
        Tersambung dengan tools yang sudah kamu pakai
      </p>
      <div className="relative overflow-hidden [mask-image:linear-gradient(90deg,transparent,#000_15%,#000_85%,transparent)]">
        <div className="flex w-max animate-marquee gap-14 hover:[animation-play-state:paused]">
          {row.map((n, i) => (
            <span
              key={i}
              className="whitespace-nowrap text-[22px] font-semibold tracking-tight text-white/35 transition hover:text-white/70"
            >
              {n}
            </span>
          ))}
        </div>
      </div>
    </section>
  );
}
