import { createMemo } from "solid-js"
import { DialogSelect } from "@tui/ui/dialog-select"
import { useDialog } from "@tui/ui/dialog"
import { useSDK } from "@tui/context/sdk"
import { useSync } from "@tui/context/sync"
import { Identifier } from "@/id/id"
import type { DialogSelectOption } from "@tui/ui/dialog-select"

export function DialogSkills() {
  const dialog = useDialog()
  const sdk = useSDK()
  const sync = useSync()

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
        // When a skill is selected, invoke it
        const sessionID = sync.data.session.length > 0 ? sync.data.session[0].id : Identifier.ascending("session")
        sdk.client.session.command({
          sessionID,
          command: option.value,
          arguments: "",
        })
        dialog.clear()
      }}
    />
  )
}
