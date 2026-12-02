"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { ArrowRight, ArrowUp, Building2, FolderKanban, FolderOpen, PlugZap, Sparkles, X } from "lucide-react";
import { PageContainer } from "@/components/app/page-header";
import { AgentAvatar } from "@/components/ui/agent-avatar";
import { Counter } from "@/components/ui/counter";
import { KineticText } from "@/components/ui/kinetic-text";
import { Reveal } from "@/components/ui/reveal";
import { Tilt } from "@/components/ui/tilt";
import { agents, creativeStudios, news, type NewsItem } from "@/lib/data";
import { matchAgent, setLaunch } from "@/lib/launch";
import { SEED_FILES, type DriveFile } from "@/lib/drive";
import { KEYS, NO_USER, NO_WORKSPACES, START_CREDITS, usePersistentState, type User, type Workspace } from "@/lib/store";
import { useProjects } from "@/lib/use-projects";
import { progressOf } from "@/lib/projects";
import { greetingFor, useClientHour } from "@/lib/use-client-time";
import { formatDate } from "@/lib/utils";

const SUGGESTIONS = [
  "Tulis 5 caption untuk launching sambal botol",
  "Hitung HPP kopi susu gula aren 250ml",
  "Pilih supplier kemasan terbaik dari 3 penawaran",
  "Bikin website pemesanan katering",
];

const NO_IDS: string[] = [];

const PLACEHOLDERS = [
  "Contoh: buatkan naskah video 30 detik untuk promo laundry kiloan",
  "Contoh: hitung HPP kopi susu gula aren 250ml",
  "Contoh: tulis 5 caption launching sambal botol",
  "Contoh: bandingkan 3 penawaran supplier kemasan",
  "Contoh: bikin website pemesanan katering",
];

/** Placeholder yang mengetik dan menghapus dirinya sendiri; berhenti saat kolom terisi. */
function useTypedPlaceholder(phrases: string[], paused: boolean) {
  const [text, setText] = useState(phrases[0]);

  useEffect(() => {
    if (paused || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let phrase = 0;
    let pos = 0;
    let dir = 1;
    let timer = 0;
    const step = () => {
      const full = phrases[phrase];
      pos += dir;
      setText(full.slice(0, pos));
      if (dir === 1 && pos >= full.length) {
        dir = -1;
        timer = window.setTimeout(step, 1900);
        return;
      }
      if (dir === -1 && pos <= 0) {
        dir = 1;
        phrase = (phrase + 1) % phrases.length;
        timer = window.setTimeout(step, 380);
        return;
      }
      timer = window.setTimeout(step, dir === 1 ? 36 : 16);
    };
    timer = window.setTimeout(step, 900);
    return () => window.clearTimeout(timer);
  }, [phrases, paused]);

  return text;
}

export default function OverviewPage() {
  const router = useRouter();
  const [user] = usePersistentState<User | null>(KEYS.user, NO_USER);
  const [workspaces] = usePersistentState<Workspace[]>(KEYS.workspaces, NO_WORKSPACES);
  const [connected] = usePersistentState<string[]>(KEYS.connectors, NO_IDS);
  const [files] = usePersistentState<DriveFile[]>(KEYS.drive, SEED_FILES);
  const [credits] = usePersistentState<number>(KEYS.credits, START_CREDITS);
  const { projects } = useProjects();
  const hour = useClientHour();
  const [task, setTask] = useState("");
  const [openNews, setOpenNews] = useState<NewsItem | null>(null);
  const suggested = matchAgent(task);
  const typed = useTypedPlaceholder(PLACEHOLDERS, task.length > 0);

  function launch(text: string) {
    const t = text.trim();
    if (!t) return;
    const agent = matchAgent(t);
    setLaunch(agent.id, t);
    router.push(`/app/tim/${agent.id}`);
  }

  return (
    <PageContainer>
      {/* Peluncur tugas */}
      <section className="grid gap-5 lg:grid-cols-[1.65fr_1fr]">
        <div className="relative overflow-hidden rounded-3xl border border-white/[0.08] bg-[#05070b] p-6 md:p-9">
          <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_0%_100%,rgb(255_138_31/0.28),transparent_55%),radial-gradient(ellipse_at_100%_0%,rgb(59_109_255/0.3),transparent_55%)]" />
          <div className="relative">
            <p className="text-[14px] text-soft">
              {greetingFor(hour)}
              {user ? `, ${user.name.split(" ")[0]}` : ""} 👋
            </p>
            <KineticText
              tag="h2"
              lines={["Ceritakan tugasmu, kami pilihkan anggota tim yang tepat."]}
              accent={["tepat."]}
              delay={200}
              className="mt-2 max-w-xl text-[28px] font-normal leading-tight tracking-[-0.02em] text-white md:text-[36px]"
            />

            <form
              onSubmit={(e) => {
                e.preventDefault();
                launch(task);
              }}
              className="spin-border mt-7 rounded-2xl border border-white/10 bg-black/50 p-2 backdrop-blur focus-within:border-sky/50"
            >
              <textarea
                value={task}
                onChange={(e) => setTask(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
                    e.preventDefault();
                    launch(task);
                  }
                }}
                rows={2}
                placeholder={typed}
                className="w-full resize-none bg-transparent px-3 py-2 text-[15px] text-white outline-none placeholder:text-muted/70"
              />
              <div className="flex items-center justify-between gap-3 px-1 pb-1">
                <div className="flex min-w-0 items-center gap-2 text-[12.5px] text-muted">
                  {task.trim() ? (
                    <>
                      <AgentAvatar name={suggested.name} colors={suggested.colors} src={suggested.avatar} size="sm" />
                      <span className="truncate">
                        Dikerjakan oleh <span className="text-white">{suggested.name}</span> · {suggested.role}
                      </span>
                    </>
                  ) : (
                    <span>Tim AI akan dipilih otomatis dari isi tugasmu</span>
                  )}
                </div>
                <button
                  type="submit"
                  disabled={!task.trim()}
                  className="grid size-10 shrink-0 place-items-center rounded-xl bg-white text-black transition disabled:opacity-30"
                  aria-label="Kirim tugas"
                >
                  <ArrowUp className="size-4" />
                </button>
              </div>
            </form>

            <div className="mt-4 flex flex-wrap gap-2">
              {SUGGESTIONS.map((s) => (
                <button
                  key={s}
                  onClick={() => setTask(s)}
                  className="rounded-lg border border-white/10 bg-white/[0.03] px-3 py-1.5 text-[12.5px] text-soft transition hover:border-white/25 hover:text-white"
                >
                  {s}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Ringkasan angka */}
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-1 lg:grid-rows-[auto_1fr]">
          <div className="col-span-2 rounded-3xl border border-white/[0.08] bg-white/[0.02] p-5 lg:col-span-1">
            <div className="flex items-center justify-between text-[13px]">
              <span className="text-soft">Saldo kredit</span>
              <Link href="/app/langganan" className="text-sky hover:underline">
                Isi ulang
              </Link>
            </div>
            <div className="mt-3 flex items-end gap-2">
              <span className="text-[34px] leading-none tabular-nums tracking-tight text-white">
                <Counter to={credits} duration={1400} />
              </span>
              <span className="pb-1 text-[13px] text-muted">kredit tersedia</span>
            </div>
            <div className="mt-4 flex h-2 overflow-hidden rounded-full bg-white/[0.06]">
              <div className="w-[21%] bg-flare" />
              <div className="w-[12%] bg-[#ff6fb5]" />
              <div className="w-[9%] bg-azure" />
            </div>
            <div className="mt-2.5 flex gap-4 text-[11.5px] text-muted">
              <span>● Chat tim</span>
              <span>● Gambar</span>
              <span>● Video</span>
            </div>
          </div>
          <div className="col-span-2 grid grid-cols-3 gap-3 lg:col-span-1">
            <Stat icon={FolderKanban} label="Proyek" value={projects.length} href="/app/proyek" />
            <Stat icon={PlugZap} label="Integrasi" value={connected.length} href="/app/integrasi" />
            <Stat icon={FolderOpen} label="Berkas" value={files.length} href="/app/berkas" />
          </div>
        </div>
      </section>

      {/* Proyek aktif */}
      {projects.length > 0 && (
        <Reveal as="section" className="mt-12">
          <Heading title="Proyek berjalan" href="/app/proyek" />
          <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
            {projects
              .filter((p) => p.status === "Berjalan")
              .slice(0, 3)
              .map((p, pi) => {
                const progress = progressOf(p);
                return (
                  <Link
                    key={p.id}
                    href={`/app/proyek/${p.id}`}
                    className="flex items-center gap-4 rounded-2xl border border-white/[0.07] bg-white/[0.02] p-4 transition hover:border-white/15"
                  >
                    <div className="size-10 shrink-0 rounded-xl" style={{ background: p.color }} />
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-[14.5px] text-white">{p.name}</div>
                      <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-white/[0.07]">
                        <div className="mock-fill h-full rounded-full bg-gradient-to-r from-flare to-azure" style={{ width: `${progress}%`, "--i": pi } as React.CSSProperties} />
                      </div>
                    </div>
                    <span className="text-[13px] text-soft">{progress}%</span>
                  </Link>
                );
              })}
          </div>
        </Reveal>
      )}

      {/* Studio: strip horizontal */}
      <Reveal as="section" className="mt-12">
        <Heading title="Studio kreatif" href="/app/studio" />
        <div className="-mx-4 flex snap-x gap-4 overflow-x-auto px-4 pb-2 md:mx-0 md:grid md:grid-cols-5 md:overflow-visible md:px-0">
          {creativeStudios.map((s) => (
            <Tilt key={s.id} className="w-[220px] shrink-0 snap-start rounded-2xl md:w-auto">
            <Link
              href={s.href}
              className="group relative block overflow-hidden rounded-2xl border border-white/[0.08]"
            >
              <div className="relative aspect-[3/4]">
                <Image src={s.image} alt="" fill sizes="(min-width: 768px) 240px, 220px" className="object-cover transition duration-700 group-hover:scale-105" />
                <div className="absolute inset-0 bg-gradient-to-t from-black via-black/30 to-transparent" />
              </div>
              <div className="absolute inset-x-0 bottom-0 p-4">
                <s.icon className="size-4 text-white" strokeWidth={1.6} />
                <div className="mt-2 text-[16px] text-white">{s.name}</div>
                <div className="mt-0.5 line-clamp-2 text-[12.5px] text-soft">{s.description}</div>
              </div>
            </Link>
            </Tilt>
          ))}
        </div>
      </Reveal>

      {/* Tim + kabar */}
      <Reveal as="section" className="mt-12 grid gap-8 lg:grid-cols-[1.4fr_1fr]">
        <div>
          <Heading title="Tim AI" href="/app/tim" />
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {agents.slice(0, 9).map((a, ai) => (
              <Link
                key={a.id}
                href={`/app/tim/${a.id}`}
                className="group flex items-center gap-3 rounded-2xl border border-white/[0.07] bg-white/[0.02] p-3 transition hover:border-white/15 hover:bg-white/[0.04]"
              >
                <AgentAvatar name={a.name} colors={a.colors} src={a.avatar} size="md" live={ai % 3 !== 2} />
                <div className="min-w-0">
                  <div className="truncate text-[14px] text-white">{a.name}</div>
                  <div className="truncate text-[12px] text-muted">{a.role}</div>
                </div>
              </Link>
            ))}
          </div>
        </div>

        <div>
          <Heading title="Kabar terbaru" />
          <ol className="relative space-y-1 border-l border-white/10 pl-5">
            {news.map((n) => (
              <li key={n.id} className="relative">
                <span
                  className="absolute -left-[25px] top-4 size-2.5 rounded-full ring-4 ring-black"
                  style={{ background: `linear-gradient(135deg, ${n.colors[0]}, ${n.colors[1]})` }}
                />
                <button onClick={() => setOpenNews(n)} className="flex w-full items-center gap-3 rounded-xl p-2 text-left transition hover:bg-white/[0.04]">
                  <div className="relative size-14 shrink-0 overflow-hidden rounded-lg border border-white/10">
                    <Image src={n.image} alt="" fill sizes="56px" className="object-cover" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-[11.5px] text-muted">
                      {n.tag} · {formatDate(n.date)}
                    </div>
                    <div className="line-clamp-2 text-[14px] leading-snug text-white">{n.title}</div>
                  </div>
                </button>
              </li>
            ))}
          </ol>
        </div>
      </Reveal>

      {workspaces.length === 0 && (
        <div className="mt-10 flex flex-col items-start justify-between gap-4 rounded-2xl border border-dashed border-white/15 p-5 sm:flex-row sm:items-center">
          <div className="flex items-center gap-3">
            <Sparkles className="size-5 text-amber" />
            <div className="text-[14px] text-soft">Pisahkan project, klien, dan berkas dengan membuat workspace pertamamu.</div>
          </div>
          <Link href="/app/workspace-baru" className="btn-light btn-sm">
            Buat workspace
          </Link>
        </div>
      )}

      {openNews && <NewsModal item={openNews} onClose={() => setOpenNews(null)} />}
    </PageContainer>
  );
}

function Heading({ title, href }: { title: string; href?: string }) {
  return (
    <div className="mb-4 flex items-center justify-between">
      <h3 className="text-[18px] font-normal text-white">{title}</h3>
      {href && (
        <Link href={href} className="flex items-center gap-1 text-[13px] text-muted hover:text-white">
          Lihat semua <ArrowRight className="size-3.5" />
        </Link>
      )}
    </div>
  );
}

function Stat({ icon: Icon, label, value, href }: { icon: typeof Building2; label: string; value: number; href: string }) {
  return (
    <Link
      href={href}
      className="group flex flex-col justify-between rounded-2xl border border-white/[0.08] bg-white/[0.02] p-4 transition hover:-translate-y-0.5 hover:border-white/20 hover:bg-white/[0.04]"
    >
      <span className="grid size-9 place-items-center rounded-xl border border-white/10 bg-white/[0.04] text-soft transition group-hover:border-white/25 group-hover:text-white">
        <Icon className="size-4" strokeWidth={1.6} />
      </span>
      <div>
        <div className="text-[28px] leading-none tabular-nums text-white">
          <Counter to={value} duration={1100} />
        </div>
        <div className="mt-1.5 text-[12px] text-muted">{label}</div>
      </div>
    </Link>
  );
}

function NewsModal({ item, onClose }: { item: NewsItem; onClose: () => void }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-[95] grid place-items-center bg-black/75 p-4 backdrop-blur-sm" onClick={onClose}>
      <div
        role="dialog"
        aria-label={item.title}
        className="w-full max-w-2xl animate-fade-up overflow-hidden rounded-3xl border border-white/10 bg-[#0a0d13]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="relative aspect-[21/9]">
          <Image src={item.image} alt="" fill sizes="672px" className="object-cover" />
          <button
            onClick={onClose}
            className="absolute right-3 top-3 grid size-9 place-items-center rounded-full bg-black/50 backdrop-blur hover:bg-black/70"
            aria-label="Tutup"
          >
            <X className="size-4" />
          </button>
        </div>
        <div className="max-h-[50vh] overflow-y-auto p-6 md:p-8">
          <div className="text-[12px] text-muted">
            {item.tag} · {formatDate(item.date)}
          </div>
          <h3 className="mt-2 text-[24px] leading-snug text-white">{item.title}</h3>
          <div className="mt-4 space-y-3 text-[15px] leading-relaxed text-soft">
            {item.body.map((p, i) => (
              <p key={i}>{p}</p>
            ))}
          </div>
          {item.href && (
            <Link href={item.href} onClick={onClose} className="btn-glow btn-sm mt-6">
              Coba sekarang <ArrowRight className="size-4" />
            </Link>
          )}
        </div>
      </div>
    </div>
  );
}
