import { createElement, Fragment, type CSSProperties } from "react";
import { cn } from "@/lib/utils";

type Props = {
  /** Satu entri = satu baris (di layar kecil baris menyatu mengikuti lebar). */
  lines: string[];
  /** Kata yang diberi kilau gradien (dicocokkan tanpa tanda baca). */
  accent?: string[];
  tag?: "h1" | "h2" | "h3" | "p" | "span";
  className?: string;
  /** Jeda awal sebelum kata pertama (ms). */
  delay?: number;
};

/**
 * Teks kinetik: tiap kata masuk dari kedalaman (putar 3D + blur) dengan jeda berurutan.
 * Murni CSS, jadi aman dirender di server. Teks asli tetap terbaca pembaca layar lewat aria-label.
 */
export function KineticText({ lines, accent = [], tag = "h1", className, delay = 120 }: Props) {
  const accentSet = new Set(accent.map((w) => w.toLowerCase()));
  let index = 0;

  const children = lines.map((line, li) => (
    <Fragment key={li}>
      {li > 0 && <br className="hidden sm:block" />}
      {li > 0 && " "}
      {line.split(" ").map((word, wi, arr) => {
        const i = index++;
        const isAccent = accentSet.has(word.toLowerCase().replace(/[^\p{L}\p{N}]/gu, ""));
        const style = { "--i": i, "--d": `${delay}ms` } as CSSProperties;
        return (
          <Fragment key={wi}>
            <span aria-hidden className={cn("kw", isAccent && "kw-shine")} style={style}>
              {word}
            </span>
            {wi < arr.length - 1 && " "}
          </Fragment>
        );
      })}
    </Fragment>
  ));

  return createElement(tag, { className: cn("kinetic", className), "aria-label": lines.join(" ") }, children);
}
