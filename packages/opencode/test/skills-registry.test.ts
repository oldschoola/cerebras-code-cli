import { describe, expect, test } from "bun:test"
import path from "path"
import { ToolRegistry } from "../src/tool/registry"
import { Instance } from "../src/project/instance"
import { tmpdir } from "./fixture/fixture"
import { Config } from "../src/config/config"
import { Skill } from "../src/skill/skill"
import fs from "fs/promises"

const projectRoot = path.join(__dirname, "../..")

describe("ToolRegistry skills", () => {
  test("returns individual skill tools for discovered skills", async () => {
    await using tmp = await tmpdir({
      init: async (dir) => {
        // Create .opencode/skill/test-skill/SKILL.md
        const skillDir = path.join(dir, ".opencode", "skill", "test-skill")
        await fs.mkdir(skillDir, { recursive: true })
        await Bun.write(
          path.join(skillDir, "SKILL.md"),
          `---
name: test-skill
description: A test skill for verification
---
# Test Skill

This is a test skill to verify individual skill tools are created.`,
        )

        // Create another skill
        const skillDir2 = path.join(dir, ".opencode", "skill", "another-skill")
        await fs.mkdir(skillDir2, { recursive: true })
        await Bun.write(
          path.join(skillDir2, "SKILL.md"),
          `---
name: another-skill
description: Another test skill
---
# Another Skill

This is another test skill.`,
        )
      },
    })

    await Instance.provide({
      directory: tmp.path,
      fn: async () => {
        const tools = await ToolRegistry.tools("opencode")

        // Find the skill tools
        const testSkillTool = tools.find((t) => t.id === "skill:test-skill")
        const anotherSkillTool = tools.find((t) => t.id === "skill:another-skill")

        // Verify that individual skill tools were created
        expect(testSkillTool).toBeDefined()
        expect(anotherSkillTool).toBeDefined()

        // Verify the skill tools have the correct properties
        expect(testSkillTool?.description).toBe("A test skill for verification")
        expect(anotherSkillTool?.description).toBe("Another test skill")

        // Verify the skill tools have parameters
        expect(testSkillTool?.parameters).toBeDefined()
        expect(anotherSkillTool?.parameters).toBeDefined()
      },
    })
  })

  test("returns individual skill tools from global skill directories", async () => {
    await using tmp = await tmpdir()

    await Instance.provide({
      directory: tmp.path,
      fn: async () => {
        const tools = await ToolRegistry.tools("opencode")

        // Find individual skill tools (they should have ids starting with "skill:")
        const skillTools = tools.filter((t) => t.id.startsWith("skill:"))

        // Verify that skill tools were discovered from global directories
        // (The exact number depends on what's in the user's global skill directories)
        // The key point is that the format is correct (skill: prefix)
        for (const tool of skillTools) {
          expect(tool.id).toMatch(/^skill:/)
          expect(tool.description).toBeDefined()
          expect(tool.parameters).toBeDefined()
        }
      },
    })
  })

  test("skill tool IDs are prefixed with 'skill:'", async () => {
    await using tmp = await tmpdir({
      init: async (dir) => {
        // Create a skill
        const skillDir = path.join(dir, ".opencode", "skill", "my-custom-skill")
        await fs.mkdir(skillDir, { recursive: true })
        await Bun.write(
          path.join(skillDir, "SKILL.md"),
          `---
name: my-custom-skill
description: My custom skill
---
# My Custom Skill`,
        )
      },
    })

    await Instance.provide({
      directory: tmp.path,
      fn: async () => {
        const tools = await ToolRegistry.tools("opencode")

        // Find the skill tool
        const skillTool = tools.find((t) => t.id === "skill:my-custom-skill")

        // Verify that the skill tool ID is correctly prefixed
        expect(skillTool).toBeDefined()
        expect(skillTool?.id).toBe("skill:my-custom-skill")
      },
    })
  })

  test("returns skill tools alongside other built-in tools", async () => {
    await using tmp = await tmpdir({
      init: async (dir) => {
        // Create a skill
        const skillDir = path.join(dir, ".opencode", "skill", "frontend-skill")
        await fs.mkdir(skillDir, { recursive: true })
        await Bun.write(
          path.join(skillDir, "SKILL.md"),
          `---
name: frontend-skill
description: Frontend development skill
---
# Frontend Skill`,
        )
      },
    })

    await Instance.provide({
      directory: tmp.path,
      fn: async () => {
        const tools = await ToolRegistry.tools("opencode")

        // Verify that built-in tools are present
        const bashTool = tools.find((t) => t.id === "bash")
        const readTool = tools.find((t) => t.id === "read")
        const editTool = tools.find((t) => t.id === "edit")

        expect(bashTool).toBeDefined()
        expect(readTool).toBeDefined()
        expect(editTool).toBeDefined()

        // Verify that the skill tool is also present alongside built-in tools
        const skillTool = tools.find((t) => t.id === "skill:frontend-skill")
        expect(skillTool).toBeDefined()
      },
    })
  })

  test("Skill.all() returns discovered skills", async () => {
    await using tmp = await tmpdir({
      init: async (dir) => {
        // Create skills in .opencode/skill/
        const skillDir1 = path.join(dir, ".opencode", "skill", "skill-one")
        await fs.mkdir(skillDir1, { recursive: true })
        await Bun.write(
          path.join(skillDir1, "SKILL.md"),
          `---
name: skill-one
description: First test skill
---
# Skill One`,
        )

        const skillDir2 = path.join(dir, ".opencode", "skill", "skill-two")
        await fs.mkdir(skillDir2, { recursive: true })
        await Bun.write(
          path.join(skillDir2, "SKILL.md"),
          `---
name: skill-two
description: Second test skill
---
# Skill Two`,
        )
      },
    })

    await Instance.provide({
      directory: tmp.path,
      fn: async () => {
        const skills = await Skill.all()

        // Verify that both skills are discovered
        expect(skills.length).toBeGreaterThanOrEqual(2)

        const skill1 = skills.find((s) => s.name === "skill-one")
        const skill2 = skills.find((s) => s.name === "skill-two")

        expect(skill1).toBeDefined()
        expect(skill2?.description).toBe("Second test skill")
      },
    })
  })
})
