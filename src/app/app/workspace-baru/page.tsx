"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Building2 } from "lucide-react";
import { PageContainer, PageHeader } from "@/components/app/page-header";
import { EMPTY_STRING, KEYS, NO_WORKSPACES, usePersistentState, type Workspace } from "@/lib/store";
import { cn, createId, initials, slugify } from "@/lib/utils";

const COLORS = [
  "linear-gradient(135deg,#ff8a1f,#3b6dff)",
  "linear-gradient(135deg,#ffac0a,#ff5f1f)",
  "linear-gradient(135deg,#7da4ff,#b06bff)",
  "linear-gradient(135deg,#34d399,#3bd4ff)",
  "linear-gradient(135deg,#ff6fb5,#ff8a1f)",
  "linear-gradient(135deg,#94a3b8,#3b6dff)",
];
const GROUPS: Workspace["group"][] = ["Bisnis", "Klien", "Pribadi"];

export default function CreateWorkspacePage() {
  const router = useRouter();
  const [, setWorkspaces] = usePersistentState<Workspace[]>(KEYS.workspaces, NO_WORKSPACES);
  const [, setActive] = usePersistentState<string>(KEYS.activeWorkspace, EMPTY_STRING);
  const [name, setName] = useState("");
  const [group, setGroup] = useState<Workspace["group"]>("Bisnis");
  const [color, setColor] = useState(COLORS[0]);
  const [size, setSize] = useState("1–5 orang");

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) return;
    const ws: Workspace = { id: createId("ws"), name: trimmed, group, color };
    setWorkspaces((prev) => [...prev, ws]);
    setActive(ws.id);
    router.push("/app");
  }

  return (
    <PageContainer className="max-w-3xl">
      <PageHeader title="Buat Workspace" description="Workspace memisahkan project, tim, file, dan konektor. Kamu bisa punya lebih dari satu." />

      <form onSubmit={submit} className="panel panel-glow space-y-6 rounded-3xl p-6 md:p-8">
        <div className="flex items-center gap-4">
          <div className="grid size-16 shrink-0 place-items-center rounded-2xl text-[20px] font-semibold" style={{ background: color }}>
            {name.trim() ? initials(name) : <Building2 className="size-6" />}
          </div>
          <div className="min-w-0">
            <div className="truncate text-[18px] text-white">{name.trim() || "Nama workspace"}</div>
            <div className="truncate text-[13px] text-muted">jorgtech.app/{slugify(name) || "workspace"}</div>
          </div>
        </div>

        <label className="block">
          <span className="mb-1.5 block text-[13px] text-soft">Nama workspace</span>
          <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Contoh: Toko Hijab Rahma" className="input" required maxLength={48} autoFocus />
        </label>

        <div>
          <span className="mb-1.5 block text-[13px] text-soft">Kelompok</span>
          <div className="grid grid-cols-3 gap-1 rounded-xl border border-white/10 p-1">
            {GROUPS.map((g) => (
              <button
                type="button"
                key={g}
                onClick={() => setGroup(g)}
                className={cn("rounded-lg py-2 text-[13px]", group === g ? "bg-white text-black" : "text-soft")}
              >
                {g}
              </button>
            ))}
          </div>
        </div>

        <div>
          <span className="mb-1.5 block text-[13px] text-soft">Warna</span>
          <div className="flex gap-2.5">
            {COLORS.map((c) => (
              <button
                type="button"
                key={c}
                onClick={() => setColor(c)}
                className={cn("size-9 rounded-xl transition", color === c ? "ring-2 ring-white ring-offset-2 ring-offset-black" : "opacity-70 hover:opacity-100")}
                style={{ background: c }}
                aria-label="Pilih warna"
              />
            ))}
          </div>
        </div>

        <label className="block">
          <span className="mb-1.5 block text-[13px] text-soft">Ukuran tim</span>
          <select value={size} onChange={(e) => setSize(e.target.value)} className="input">
            {["Hanya saya", "1–5 orang", "6–20 orang", "21–100 orang", "100+ orang"].map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
        </label>

        <div className="flex gap-3 pt-2">
          <button type="submit" disabled={!name.trim()} className="btn-glow">
            Buat Workspace
          </button>
          <button type="button" onClick={() => router.back()} className="btn-ghost">
            Batal
          </button>
        </div>
      </form>
    </PageContainer>
  );
}
