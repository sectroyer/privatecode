import { describe, expect, test } from "bun:test"
import path from "node:path"
import { Document, Info } from "@opencode/schema/config"
import { AbsolutePath } from "@opencode/schema/schema"
import { LocalProviders } from "@opencode/core/config/local-providers"
import { Schema } from "effect"

const decode = Schema.decodeUnknownSync(Info)
const home = path.resolve("/home/user")
const config = path.join(home, ".config", "opencode")
const roots = LocalProviders.nonLocalRoots({ home })

const document = (file: string | undefined, providers: Record<string, unknown>) =>
  new Document({
    type: "document",
    ...(file ? { path: AbsolutePath.make(file) } : {}),
    info: decode({ providers }),
  })

describe("LocalProviders", () => {
  test("is enforced unless explicitly opted out", () => {
    expect(LocalProviders.enforced({})).toBe(true)
    expect(LocalProviders.enforced({ PRIVATECODE_ALLOW_EXTERNAL_PROVIDERS: "0" })).toBe(true)
    expect(LocalProviders.enforced({ PRIVATECODE_ALLOW_EXTERNAL_PROVIDERS: "1" })).toBe(false)
    expect(LocalProviders.enforced({ PRIVATECODE_ALLOW_EXTERNAL_PROVIDERS: "TRUE" })).toBe(false)
  })

  test("allows only providers declared in the user's own documents", () => {
    const project = path.resolve("/work/repo")
    const allowed = LocalProviders.allowed(
      [
        document(path.join(project, "opencode.json"), { local: { name: "Local LLM" } }),
        document(path.join(project, ".opencode", "opencode.jsonc"), { other: {} }),
        document(path.join(config, "opencode.json"), { afine: {} }),
        document(path.join(config, "project", "abc", "opencode.json"), { personal: {} }),
        document(path.join(LocalProviders.nonLocalRoots({ home })[0]!, "opencode.json"), { system: {} }),
        document(undefined, { console: {} }),
      ],
      roots,
    )
    expect([...allowed].sort()).toEqual(["afine", "local", "other", "personal"])
  })

  test("allows nothing without a user-declared provider", () => {
    expect(LocalProviders.allowed([document(undefined, { openai: {} })], roots).size).toBe(0)
  })
})
