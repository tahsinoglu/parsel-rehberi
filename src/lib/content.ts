import "server-only";
import fs from "node:fs";
import path from "node:path";
import matter from "gray-matter";

export type Post = { slug: string; title: string; description: string; order: number; taslak: boolean; koyler: string[]; body: string };
export type Bulletin = { slug: string; title: string; date: string; summary: string; body: string };

const dir = (d: string) => path.join(process.cwd(), "content", d);

export function posts(): Post[] {
  if (!fs.existsSync(dir("rehber"))) return [];
  return fs
    .readdirSync(dir("rehber"))
    .filter((f) => f.endsWith(".mdx"))
    .map((f) => {
      const { data, content } = matter(fs.readFileSync(path.join(dir("rehber"), f), "utf8"));
      return { slug: f.replace(/\.mdx$/, ""), title: data.title, description: data.description, order: data.order ?? 99, taslak: !!data.taslak, koyler: data.koyler ?? [], body: content };
    })
    .sort((a, b) => a.order - b.order);
}

export function bulletins(): Bulletin[] {
  if (!fs.existsSync(dir("bulten"))) return [];
  return fs
    .readdirSync(dir("bulten"))
    .filter((f) => /^\d{4}-\d{2}\.md$/.test(f))
    .map((f) => {
      const { data, content } = matter(fs.readFileSync(path.join(dir("bulten"), f), "utf8"));
      return { slug: f.replace(/\.md$/, ""), title: data.title ?? f, date: String(data.date ?? ""), summary: data.summary ?? "", body: content };
    })
    .sort((a, b) => (a.slug < b.slug ? 1 : -1));
}
