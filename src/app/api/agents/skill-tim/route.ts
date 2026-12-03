import { TEAM_SKILL_NAME, buildTeamSkillMd } from "@/lib/agent-export";
import { agents } from "@/lib/data";
import { createZip } from "@/lib/zip";

/**
 * Skill "Tim Jorgtech": satu skill untuk seluruh agen. Claude memakainya otomatis untuk tugas bisnis/kreatif
 * dan meneruskannya ke jorgtech_kerjakan (agen dipilih otomatis atau sesuai nama yang disebut).
 *   ?format=md (bawaan) | zip
 */
export async function GET(request: Request) {
  const url = new URL(request.url);
  const categories = Array.from(new Set(agents.map((a) => a.category)));
  const markdown = buildTeamSkillMd(url.origin, agents.length, categories);

  if (url.searchParams.get("format") === "zip") {
    const zip = createZip([{ path: `${TEAM_SKILL_NAME}/SKILL.md`, content: markdown }]);
    return new Response(new Blob([zip as BlobPart], { type: "application/zip" }), {
      headers: {
        "Content-Type": "application/zip",
        "Content-Disposition": `attachment; filename="${TEAM_SKILL_NAME}.zip"`,
        "Cache-Control": "no-store",
      },
    });
  }

  return new Response(markdown, { headers: { "Content-Type": "text/markdown; charset=utf-8", "Cache-Control": "no-store" } });
}
