import { Suspense } from "react";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { AgentProfilePage } from "@/components/app/agent-profile-page";
import { agents, getAgent } from "@/lib/data";

export function generateStaticParams() {
  return agents.map((a) => ({ slug: a.id }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const agent = getAgent(slug);
  return { title: agent ? `${agent.name} — ${agent.role}` : "Agen" };
}

export default function AgentPage({ params }: { params: Promise<{ slug: string }> }) {
  // `params` dibaca di dalam Suspense supaya cangkang halaman (sidebar, bilah atas) tampil seketika.
  return (
    <Suspense fallback={<div className="p-8 text-[14px] text-muted">Memuat profil...</div>}>
      <ProfileLoader params={params} />
    </Suspense>
  );
}

async function ProfileLoader({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const agent = getAgent(slug);
  if (!agent) notFound();
  return <AgentProfilePage agentId={agent.id} />;
}
