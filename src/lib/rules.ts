import "server-only";
import fs from "node:fs";
import path from "node:path";
import YAML from "yaml";
import type { RuleSet } from "./rules-engine";

let cache: RuleSet | null = null;
export function loadRules(): RuleSet {
  if (!cache) cache = YAML.parse(fs.readFileSync(path.join(process.cwd(), "config/rules.yaml"), "utf8")) as RuleSet;
  return cache;
}
