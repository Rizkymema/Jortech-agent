import { buildSkillMd, skillName } from "@/lib/agent-export";
import { getAgent } from "@/lib/data";
import { createZip } from "@/lib/zip";

/**
 * Unduh skill pemanggil untuk merekrut agen ke Claude. Skill ini memanggil agen lewat server MCP Jorgtech.
 *   ?format=md   SKILL.md (bawaan)       → Claude Code: ~/.claude/skills/<nama>/SKILL.md
 *   ?format=zip  folder <nama>/SKILL.md   → Claude Desktop / claude.ai: Settings → Capabilities → Skills → Upload
 *   &download    paksa unduh SKILL.md sebagai berkas
 */
export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const agent = getAgent(id);
  if (!agent) return Response.json({ error: "Agen tidak ditemukan." }, { status: 404 });

  const url = new URL(request.url);
  const name = skillName(agent);
  const markdown = buildSkillMd(agent, url.origin);

  if (url.searchParams.get("format") === "zip") {
    const zip = createZip([{ path: `${name}/SKILL.md`, content: markdown }]);
    return new Response(new Blob([zip as BlobPart], { type: "application/zip" }), {
      headers: {
        "Content-Type": "application/zip",
        "Content-Disposition": `attachment; filename="${name}.zip"`,
        "Cache-Control": "no-store",
      },
    });
  }

  return new Response(markdown, {
    headers: {
      "Content-Type": "text/markdown; charset=utf-8",
      ...(url.searchParams.has("download") ? { "Content-Disposition": 'attachment; filename="SKILL.md"' } : {}),
      "Cache-Control": "no-store",
    },
  });
}
