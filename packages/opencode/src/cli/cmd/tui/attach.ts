import { cmd } from "../cmd"
import { tui } from "./app"
import { Instance } from "@/project/instance"
import { InstanceBootstrap } from "@/project/bootstrap"
import { Log } from "@/util/log"

export const AttachCommand = cmd({
  command: "attach <url>",
  describe: "attach to a running opencode server",
  builder: (yargs) =>
    yargs
      .positional("url", {
        type: "string",
        describe: "http://localhost:4096",
        demandOption: true,
      })
      .option("dir", {
        type: "string",
        description: "directory to run in",
      }),
  handler: async (args) => {
    const targetDir = args.dir ? args.dir : process.cwd()
    await Instance.provide({
      directory: targetDir,
      init: async () => {
        try {
          await InstanceBootstrap()
        } catch (error) {
          // Non-fatal: allow TUI to start even if bootstrap fails
          Log.Default.warn("TUI instance bootstrap skipped or failed", {
            error: error instanceof Error ? error.message : String(error),
          })
        }
      },
      async fn() {
        await tui({
          url: args.url,
          args: {},
        })
      },
    })
  },
})
