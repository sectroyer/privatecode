export * as LocalProviders from "./local-providers.js"

import { Document, type Entry } from "@opencode/schema/config"
import { FSUtil } from "@opencode/util/fs-util"
import path from "path"
import { systemDirectory } from "./discovery.js"
import { ConfigIntegration } from "./integration.js"

/**
 * privatecode: only providers the user declares in their own config files (`opencode.json`/`opencode.jsonc` in
 * `~/.config/opencode`, the project tree or its `.opencode` directories) may be used. Providers from the built-in
 * catalog, system config, managed policy, Console and integrations are all blocked.
 *
 * Set `PRIVATECODE_ALLOW_EXTERNAL_PROVIDERS=1` to restore upstream opencode behaviour.
 */
export function enforced(env: NodeJS.ProcessEnv = process.env) {
  const value = env.PRIVATECODE_ALLOW_EXTERNAL_PROVIDERS?.toLowerCase()
  return !(value === "1" || value === "true")
}

/** Directories whose config documents are not the user's own. */
export function nonLocalRoots(input: { readonly home: string }) {
  return [
    systemDirectory(),
    "/Library/Managed Preferences",
    path.join(input.home, ".claude"),
    path.join(input.home, ".agents"),
  ]
}

/** Provider IDs declared under `provider` in the user's own config documents. */
export function allowed(entries: readonly Entry[], roots: readonly string[]) {
  const result = new Set<string>()
  for (const entry of entries) {
    if (entry.type !== "document" || !(entry instanceof Document)) continue
    if (entry instanceof ConfigIntegration.Document) continue
    if (!entry.path) continue
    if (roots.some((root) => FSUtil.contains(root, entry.path!))) continue
    for (const id of Object.keys(entry.info.providers ?? {})) result.add(id)
  }
  return result
}
