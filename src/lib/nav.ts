import {
  CreditCard,
  FolderKanban,
  FolderOpen,
  KeyRound,
  LayoutDashboard,
  MessagesSquare,
  PlugZap,
  Sparkles,
  Users,
  Wrench,
  type LucideIcon,
} from "lucide-react";
import { creativeStudios } from "./data";

export type NavItem = { href: string; label: string; icon: LucideIcon; badge?: string };

export const mainNav: NavItem[] = [
  { href: "/app", label: "Ringkasan", icon: LayoutDashboard },
  { href: "/app/proyek", label: "Proyek", icon: FolderKanban },
  { href: "/app/studio", label: "Studio", icon: Sparkles },
  { href: "/app/tim", label: "Tim AI", icon: Users },
  { href: "/chat", label: "Chat", icon: MessagesSquare },
  { href: "/app/alat", label: "Alat", icon: Wrench },
  { href: "/app/berkas", label: "Berkas", icon: FolderOpen },
  { href: "/app/integrasi", label: "Integrasi", icon: PlugZap, badge: "Baru" },
];

export const studioNav: NavItem[] = creativeStudios.map((s) => ({ href: s.href, label: s.name, icon: s.icon }));

export const accountNav: NavItem[] = [
  { href: "/app/langganan", label: "Pemakaian", icon: CreditCard },
  { href: "/app/akun", label: "Akun & keamanan", icon: KeyRound },
];

export function titleFor(pathname: string) {
  if (pathname === "/app") return "Ringkasan";
  if (pathname === "/app/workspace-baru") return "Workspace baru";
  const hit = [...mainNav, ...accountNav]
    .filter((n) => n.href !== "/app" && (pathname === n.href || pathname.startsWith(`${n.href}/`)))
    .sort((a, b) => b.href.length - a.href.length)[0];
  return hit?.label ?? "Dashboard";
}

export function isActive(pathname: string, href: string) {
  if (href === "/app") return pathname === "/app";
  return pathname === href || pathname.startsWith(`${href}/`);
}
