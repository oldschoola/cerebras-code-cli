import z from "zod"
import { Config } from "../config/config"
import { Instance } from "../project/instance"
import { Bus } from "../bus"
import { Identifier } from "../id/id"
import PROMPT_INITIALIZE from "./template/initialize.txt"
import PROMPT_REVIEW from "./template/review.txt"
import PROMPT_SKILLS from "./template/skills.txt"

export namespace Command {
  export const Event = {
    Executed: Bus.event(
      "command.executed",
      z.object({
        name: z.string(),
        sessionID: Identifier.schema("session"),
        arguments: z.string(),
        messageID: Identifier.schema("message"),
      }),
    ),
  }

  export const Info = z
    .object({
      name: z.string(),
      description: z.string().optional(),
      agent: z.string().optional(),
      model: z.string().optional(),
      template: z.string(),
      subtask: z.boolean().optional(),
    })
    .meta({
      ref: "Command",
    })
  export type Info = z.infer<typeof Info>

  export const Default = {
    INIT: "init",
    REVIEW: "review",
    SKILLS: "skills",
  } as const

  const state = Instance.state(async () => {
    const cfg = await Config.get()

    const result: Record<string, Info> = {
      [Default.INIT]: {
        name: Default.INIT,
        description: "create/update AGENTS.md",
        template: PROMPT_INITIALIZE.replace("${path}", Instance.worktree),
      },
      [Default.REVIEW]: {
        name: Default.REVIEW,
        description: "review changes [commit|branch|pr], defaults to uncommitted",
        template: PROMPT_REVIEW.replace("${path}", Instance.worktree),
        subtask: true,
      },
      [Default.SKILLS]: {
        name: Default.SKILLS,
        description: "list all available skills",
        template: PROMPT_SKILLS,
      },
    }

    // Register user-defined commands from config
    for (const [name, command] of Object.entries(cfg.command ?? {})) {
      result[name] = {
        name,
        agent: command.agent,
        model: command.model,
        description: command.description,
        template: command.template,
        subtask: command.subtask,
      }
    }

    // Dynamically register individual skills as commands
    // This makes skills appear in autocomplete and enables /<skillname> syntax
    const { Skill } = await import("../skill")
    const skills = await Skill.all()
    for (const skill of skills) {
      // Only register if not already overridden by user config
      if (!result[skill.name]) {
        result[skill.name] = {
          name: skill.name,
          description: skill.description,
          template: `Load the ${skill.name} skill.\n\nThe skill content will be automatically loaded and processed.\n\n$ARGUMENTS`,
        }
      }
    }

    return result
  })

  export async function get(name: string) {
    return state().then((x) => x[name])
  }

  export async function list() {
    return state().then((x) => Object.values(x))
  }
}
