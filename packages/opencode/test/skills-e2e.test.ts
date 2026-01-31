import { describe, expect, test } from "bun:test"
import path from "path"
import { ToolRegistry } from "../src/tool/registry"
import { Instance } from "../src/project/instance"
import { tmpdir } from "./fixture/fixture"
import { Config } from "../src/config/config"
import { Skill } from "../src/skill/skill"
import fs from "fs/promises"

const ctx = {
  sessionID: "test-e2e",
  messageID: "test-message",
  toolCallID: "test-call",
  agent: "build",
  abort: AbortSignal.any([]),
  metadata: () => {},
}

describe("skills e2e", () => {
  test("end-to-end: discover skill as tool and execute it", async () => {
    await using tmp = await tmpdir({
      init: async (dir) => {
        // Create a skill in .opencode/skill/test-e2e-skill/
        const skillDir = path.join(dir, ".opencode", "skill", "test-e2e-skill")
        await fs.mkdir(skillDir, { recursive: true })
        await Bun.write(
          path.join(skillDir, "SKILL.md"),
          `---
name: test-e2e-skill
description: An end-to-end test skill for verification
---
# Test E2E Skill

This is a test skill to verify end-to-end skill invocation through the tool system.

## Steps

1. First step
2. Second step
3. Third step`,
        )
      },
    })

    await Instance.provide({
      directory: tmp.path,
      fn: async () => {
        // Step 1: Verify skill is discovered
        const skills = await Skill.all()
        const testSkill = skills.find((s) => s.name === "test-e2e-skill")
        expect(testSkill).toBeDefined()
        expect(testSkill?.description).toBe("An end-to-end test skill for verification")

        // Step 2: Verify skill is registered as a tool
        const tools = await ToolRegistry.tools("opencode")
        const skillTool = tools.find((t) => t.id === "skill:test-e2e-skill")
        expect(skillTool).toBeDefined()
        expect(skillTool?.description).toBe("An end-to-end test skill for verification")

        // Step 3: Execute the skill tool
        const toolInfo = skillTool!
        const result = await toolInfo.execute({}, ctx)

        // Step 4: Verify the result
        expect(result.title).toContain("test-e2e-skill")
        expect(result.output).toContain("## Skill: test-e2e-skill")
        expect(result.output).toContain("This is a test skill to verify end-to-end skill invocation")
        expect(result.output).toContain("**Base directory**")
        expect(result.metadata.name).toBe("test-e2e-skill")
        expect(result.metadata.dir).toBeDefined()
      },
    })
  })

  test("end-to-end: multiple skills can be discovered and executed", async () => {
    await using tmp = await tmpdir({
      init: async (dir) => {
        // Create multiple skills
        const skills = [
          {
            name: "frontend-skill",
            description: "Frontend development expertise",
            content: "# Frontend Skill\n\nReact, Vue, and Angular guidance.",
          },
          {
            name: "backend-skill",
            description: "Backend development expertise",
            content: "# Backend Skill\n\nNode.js, Python, and Go guidance.",
          },
          {
            name: "devops-skill",
            description: "DevOps and deployment expertise",
            content: "# DevOps Skill\n\nCI/CD and infrastructure guidance.",
          },
        ]

        for (const skill of skills) {
          const skillDir = path.join(dir, ".opencode", "skill", skill.name)
          await fs.mkdir(skillDir, { recursive: true })
          await Bun.write(
            path.join(skillDir, "SKILL.md"),
            `---
name: ${skill.name}
description: ${skill.description}
---
${skill.content}`,
          )
        }
      },
    })

    await Instance.provide({
      directory: tmp.path,
      fn: async () => {
        // Verify all skills are discovered
        const skills = await Skill.all()
        expect(skills.length).toBeGreaterThanOrEqual(3)

        // Verify all skills are registered as tools
        const tools = await ToolRegistry.tools("opencode")
        const frontendTool = tools.find((t) => t.id === "skill:frontend-skill")
        const backendTool = tools.find((t) => t.id === "skill:backend-skill")
        const devopsTool = tools.find((t) => t.id === "skill:devops-skill")

        expect(frontendTool).toBeDefined()
        expect(backendTool).toBeDefined()
        expect(devopsTool).toBeDefined()

        // Execute each skill tool and verify results
        const frontendResult = await frontendTool!.execute({}, ctx)
        expect(frontendResult.title).toContain("frontend-skill")
        expect(frontendResult.output).toContain("React, Vue, and Angular")

        const backendResult = await backendTool!.execute({}, ctx)
        expect(backendResult.title).toContain("backend-skill")
        expect(backendResult.output).toContain("Node.js, Python, and Go")

        const devopsResult = await devopsTool!.execute({}, ctx)
        expect(devopsResult.title).toContain("devops-skill")
        expect(devopsResult.output).toContain("CI/CD and infrastructure")
      },
    })
  })

  test("end-to-end: skill with markdown content is properly rendered", async () => {
    await using tmp = await tmpdir({
      init: async (dir) => {
        const skillDir = path.join(dir, ".opencode", "skill", "markdown-skill")
        await fs.mkdir(skillDir, { recursive: true })
        await Bun.write(
          path.join(skillDir, "SKILL.md"),
          `---
name: markdown-skill
description: Tests markdown rendering in skills
---
# Markdown Skill

This skill tests **bold** and *italic* text.

## Code Example

\`\`\`typescript
const greeting = "Hello, World!"
console.log(greeting)
\`\`\`

## Lists

- Item 1
- Item 2
  - Nested item

## Links

[OpenAI](https://openai.com)`,
        )
      },
    })

    await Instance.provide({
      directory: tmp.path,
      fn: async () => {
        const tools = await ToolRegistry.tools("opencode")
        const skillTool = tools.find((t) => t.id === "skill:markdown-skill")
        expect(skillTool).toBeDefined()

        const result = await skillTool!.execute({}, ctx)

        // Verify markdown content is preserved
        expect(result.output).toContain("**bold**")
        expect(result.output).toContain("*italic*")
        expect(result.output).toContain("```typescript")
        expect(result.output).toContain('const greeting = "Hello, World!"')
        expect(result.output).toContain("- Item 1")
        expect(result.output).toContain("[OpenAI](https://openai.com)")
      },
    })
  })

  test("end-to-end: skill execution includes base directory path", async () => {
    await using tmp = await tmpdir({
      init: async (dir) => {
        const skillDir = path.join(dir, ".opencode", "skill", "path-skill")
        await fs.mkdir(skillDir, { recursive: true })
        await Bun.write(
          path.join(skillDir, "SKILL.md"),
          `---
name: path-skill
description: Tests that base directory is included
---
# Path Skill

This skill verifies the base directory path is included in the output.`,
        )
      },
    })

    await Instance.provide({
      directory: tmp.path,
      fn: async () => {
        const tools = await ToolRegistry.tools("opencode")
        const skillTool = tools.find((t) => t.id === "skill:path-skill")
        expect(skillTool).toBeDefined()

        const result = await skillTool!.execute({}, ctx)

        // Verify base directory is included
        expect(result.output).toContain("**Base directory**:")
        expect(result.metadata.dir).toContain(".opencode")
        expect(result.metadata.dir).toContain("skill")
        expect(result.metadata.dir).toContain("path-skill")
      },
    })
  })

  test("end-to-end: skill tools appear alongside built-in tools", async () => {
    await using tmp = await tmpdir({
      init: async (dir) => {
        const skillDir = path.join(dir, ".opencode", "skill", "integration-skill")
        await fs.mkdir(skillDir, { recursive: true })
        await Bun.write(
          path.join(skillDir, "SKILL.md"),
          `---
name: integration-skill
description: Integration test skill
---
# Integration Skill`,
        )
      },
    })

    await Instance.provide({
      directory: tmp.path,
      fn: async () => {
        const tools = await ToolRegistry.tools("opencode")

        // Verify built-in tools are present
        const builtInTools = ["bash", "read", "edit", "write", "glob", "grep"]
        for (const toolId of builtInTools) {
          const tool = tools.find((t) => t.id === toolId)
          expect(tool).toBeDefined()
        }

        // Verify skill tool is present alongside built-in tools
        const skillTool = tools.find((t) => t.id === "skill:integration-skill")
        expect(skillTool).toBeDefined()

        // Verify both built-in and skill tools can be listed together
        const allToolIds = tools.map((t) => t.id)
        expect(allToolIds).toContain("bash")
        expect(allToolIds).toContain("read")
        expect(allToolIds).toContain("skill:integration-skill")
      },
    })
  })

})
