import { QuartzEmitterPlugin } from "../types"
import { write } from "./helpers"
import { FullSlug, simplifySlug } from "../../util/path"

const truncate = (text: string, max = 200) => {
  const clean = text.replace(/\s+/g, " ").trim()
  return clean.length > max ? clean.slice(0, max - 1).trimEnd() + "…" : clean
}

const encodePath = (path: string) =>
  path
    .split("/")
    .map((segment) => encodeURIComponent(segment))
    .join("/")

export const LLMsTxt: QuartzEmitterPlugin = () => ({
  name: "LLMsTxt",
  async *emit(ctx, content) {
    const cfg = ctx.cfg.configuration
    if (!cfg.baseUrl) {
      return
    }

    const baseUrl = `https://${cfg.baseUrl}`
    const pages = content
      .filter(([, file]) => {
        const frontmatter = file.data.frontmatter
        return (
          frontmatter?.publish !== false &&
          frontmatter?.draft !== true &&
          frontmatter?.draft !== "true"
        )
      })
      .sort(([, a], [, b]) => {
        const aDate = a.data.dates?.modified?.getTime() ?? 0
        const bDate = b.data.dates?.modified?.getTime() ?? 0
        return bDate - aDate
      })

    const entries: string[] = []
    for (const [, file] of pages) {
      const simpleSlug = simplifySlug(file.data.slug!)
      if (simpleSlug === "/") {
        continue
      }

      const title = file.data.frontmatter?.title ?? simpleSlug
      const url = `${baseUrl}/${encodePath(simpleSlug)}`
      const description = file.data.description ? `: ${truncate(file.data.description)}` : ""
      entries.push(`- [${title}](${url})${description}`)
    }

    const summary = `${cfg.pageTitle}. Заметки о предпринимательстве, философии, здоровье и технологиях.`

    const llmsTxt = [
      `# ${cfg.pageTitle}`,
      "",
      `> ${summary}`,
      "",
      "## Заметки",
      "",
      ...entries,
      "",
    ].join("\n")

    yield write({
      ctx,
      content: llmsTxt,
      slug: "llms" as FullSlug,
      ext: ".txt",
    })
  },
  async *partialEmit() {},
})
