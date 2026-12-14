import { Plugin } from "@opencode/plugin"

export default Plugin.define({
  id: "ui-proof-guard",
  async setup(ctx) {
    const strict = ctx.options.strict === true
    await ctx.storage.set("loaded", true)

    await ctx.command.transform((editor) => {
      editor.add({
        name: "ui-proof-check",
        description: "Verify the current audit package: evidence, manifest, secrets, prefix residue, and baseline",
        execute: async ({ sessionID, prompt, delivery }) => {
          const mode = strict ? " (strict: any missing artifact blocks certification)" : ""
          await ctx.session.prompt({
            ...prompt,
            sessionID,
            text: `Using the evidence-chain and rule-enforcer skills, verify the current audit package${mode}: ` +
              `report.md, report.json, evidence/, manifest.sha256, zero secrets, zero test-prefix residue, ` +
              `and baseline restored. Report verdicts, do not modify product code.\n\n${prompt.text}`,
            delivery,
          })
        },
      })
    })

    ctx.app?.version && console.log(`ui-proof-guard loaded in OpenCode ${ctx.app.version}`)
    return () => ctx.storage.remove("loaded")
  },
})
