import { createMemo } from "solid-js"
import { DialogSelect } from "@tui/ui/dialog-select"
import { useDialog } from "@tui/ui/dialog"
import { useSync } from "@tui/context/sync"
import { usePromptRef } from "../context/prompt"
import type { DialogSelectOption } from "@tui/ui/dialog-select"

export function DialogSkills() {
  const dialog = useDialog()
  const sync = useSync()
  const promptRef = usePromptRef()

  // Get skills from the sync state
  const options = createMemo((): DialogSelectOption[] => {
    const skills = sync.data.skill || []
    if (skills.length === 0) {
      return [{
        value: "",
        title: "No skills found",
        description: "Create skills in ~/.config/cerebras/skills/<name>/SKILL.md",
      }]
    }
    return skills.map((skill) => ({
      value: skill.name,
      title: skill.name,
      description: skill.description,
    }))
  })

  return (
    <DialogSelect
      title="Skills"
      options={options()}
      onSelect={(option) => {
        if (!option.value) {
          dialog.clear()
          return
        }
        // When a skill is selected, insert the command into the prompt
        // so the user can type additional arguments after the skill name
        const command = `/${option.value} `
        promptRef.current?.set({ input: command, parts: [] })
        promptRef.current?.focus()
        dialog.clear()
      }}
    />
  )
}
