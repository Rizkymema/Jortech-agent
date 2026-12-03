import { Suspense } from "react";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { AgentChat } from "@/components/app/tim-chat";
import { agents, getAgent } from "@/lib/data";

export function generateStaticParams() {
  return agents.map((a) => ({ slug: a.id }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const agent = getAgent(slug);
  return { title: agent ? `Chat ${agent.name}` : "Chat" };
}

export default function AgentChatPage({ params }: { params: Promise<{ slug: string }> }) {
  return (
    <Suspense fallback={<div className="p-8 text-[14px] text-muted">Memuat percakapan...</div>}>
      <ChatLoader params={params} />
    </Suspense>
  );
}

async function ChatLoader({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const agent = getAgent(slug);
  if (!agent) notFound();
  return <AgentChat agentId={agent.id} />;
}
