import { i18n } from "../i18n"
import { FullSlug, getFileExtension, isAbsoluteURL, joinSegments, pathToRoot } from "../util/path"
import { CSSResourceToStyleElement, JSResourceToScriptElement } from "../util/resources"
import { googleFontHref, googleFontSubsetHref } from "../util/theme"
import { QuartzComponent, QuartzComponentConstructor, QuartzComponentProps } from "./types"
import { unescapeHTML } from "../util/escape"
import { CustomOgImagesEmitterName } from "../plugins/emitters/ogImage"
export default (() => {
  const Head: QuartzComponent = ({
    cfg,
    fileData,
    externalResources,
    ctx,
  }: QuartzComponentProps) => {
    const titleSuffix = cfg.pageTitleSuffix ?? ""
    const title =
      (fileData.frontmatter?.title ?? i18n(cfg.locale).propertyDefaults.title) + titleSuffix
    const description =
      fileData.frontmatter?.socialDescription ??
      fileData.frontmatter?.description ??
      unescapeHTML(fileData.description?.trim() ?? i18n(cfg.locale).propertyDefaults.description)

    const { css, js, additionalHead } = externalResources

    const url = new URL(`https://${cfg.baseUrl ?? "example.com"}`)
    const path = url.pathname as FullSlug
    const baseDir = fileData.slug === "404" ? path : pathToRoot(fileData.slug!)
    const iconPath = joinSegments(baseDir, "static/icon.png")

    const siteUrl = url.toString().replace(/\/$/, "")
    const isHome = fileData.slug === "index"
    const is404 = fileData.slug === "404"
    const isArticle = fileData.filePath !== undefined && !isHome && !is404
    const isFolderIndex = !isHome && fileData.slug!.endsWith("/index")
    const canonicalSlug = isFolderIndex ? fileData.slug!.slice(0, -"/index".length) : fileData.slug!
    const encodeSlugPath = (slug: string) =>
      slug
        .split("/")
        .map((segment) => encodeURIComponent(segment))
        .join("/")

    // Url of current page
    const socialUrl = is404
      ? `${siteUrl}/`
      : isHome
        ? `${siteUrl}/`
        : `${siteUrl}/${encodeSlugPath(canonicalSlug)}${isFolderIndex ? "/" : ""}`
    const canonicalUrl = is404 ? undefined : socialUrl

    const usesCustomOgImage = ctx.cfg.plugins.emitters.some(
      (e) => e.name === CustomOgImagesEmitterName,
    )
    const ogImageDefaultPath = `https://${cfg.baseUrl}/static/og-image.png`
    const ogImageDefaultType = `image/${(getFileExtension(ogImageDefaultPath) ?? "png").replace(
      /^\./,
      "",
    )}`

    const generatedOgImagePath =
      usesCustomOgImage && fileData.filePath !== undefined && !is404
        ? `${siteUrl}/${encodeSlugPath(fileData.slug!)}-og-image.webp`
        : undefined
    const customSocialImage = fileData.frontmatter?.socialImage
    const socialImagePath = customSocialImage
      ? isAbsoluteURL(customSocialImage)
        ? customSocialImage
        : `${siteUrl}/static/${customSocialImage}`
      : (generatedOgImagePath ?? ogImageDefaultPath)

    const explicitPublished = fileData.frontmatter?.published ?? fileData.frontmatter?.created
    const parsedPublished = explicitPublished ? new Date(explicitPublished) : undefined
    const modified = fileData.dates?.modified ?? fileData.dates?.created
    const published =
      parsedPublished && !Number.isNaN(parsedPublished.getTime())
        ? parsedPublished
        : (modified ?? fileData.dates?.created)
    const ogLocale = cfg.locale.replace("-", "_")
    const author = cfg.author

    let jsonLd: Record<string, unknown> | undefined
    if (!is404) {
      if (isArticle) {
        jsonLd = {
          "@context": "https://schema.org",
          "@type": "BlogPosting",
          headline: title,
          name: title,
          description,
          url: socialUrl,
          mainEntityOfPage: { "@type": "WebPage", "@id": socialUrl },
          image: [socialImagePath],
          inLanguage: cfg.locale,
          datePublished: published?.toISOString(),
          dateModified: modified?.toISOString(),
          author: author ? { "@type": "Person", name: author } : undefined,
          publisher: author ? { "@type": "Person", name: author } : undefined,
          keywords: fileData.frontmatter?.tags?.join(", "),
        }
      } else if (isHome) {
        jsonLd = {
          "@context": "https://schema.org",
          "@type": "WebSite",
          name: cfg.pageTitle,
          url: `${siteUrl}/`,
          description,
          inLanguage: cfg.locale,
        }
      } else {
        jsonLd = {
          "@context": "https://schema.org",
          "@type": "WebPage",
          name: title,
          url: socialUrl,
          description,
          inLanguage: cfg.locale,
        }
      }
    }

    return (
      <head>
        <title>{title}</title>
        <meta charSet="utf-8" />
        {cfg.theme.cdnCaching && cfg.theme.fontOrigin === "googleFonts" && (
          <>
            <link rel="preconnect" href="https://fonts.googleapis.com" />
            <link rel="preconnect" href="https://fonts.gstatic.com" />
            <link rel="stylesheet" href={googleFontHref(cfg.theme)} />
            {cfg.theme.typography.title && (
              <link rel="stylesheet" href={googleFontSubsetHref(cfg.theme, cfg.pageTitle)} />
            )}
          </>
        )}
        <link rel="preconnect" href="https://cdnjs.cloudflare.com" crossOrigin="anonymous" />
        <meta name="viewport" content="width=device-width, initial-scale=1.0" />

        <meta name="og:site_name" content={cfg.pageTitle}></meta>
        <meta property="og:title" content={title} />
        <meta property="og:type" content={isArticle ? "article" : "website"} />
        <meta property="og:locale" content={ogLocale} />
        {author && <meta name="author" content={author} />}
        {isArticle && published && (
          <meta property="article:published_time" content={published.toISOString()} />
        )}
        {isArticle && modified && (
          <meta property="article:modified_time" content={modified.toISOString()} />
        )}
        {isArticle && author && <meta property="article:author" content={author} />}
        {is404 && <meta name="robots" content="noindex, follow" />}
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:title" content={title} />
        <meta name="twitter:description" content={description} />
        <meta property="og:description" content={description} />
        <meta property="og:image:alt" content={description} />

        {!usesCustomOgImage && (
          <>
            <meta property="og:image" content={ogImageDefaultPath} />
            <meta property="og:image:url" content={ogImageDefaultPath} />
            <meta name="twitter:image" content={ogImageDefaultPath} />
            <meta property="og:image:type" content={ogImageDefaultType} />
          </>
        )}

        {cfg.baseUrl && (
          <>
            <meta property="twitter:domain" content={cfg.baseUrl}></meta>
            <meta property="og:url" content={socialUrl}></meta>
            <meta property="twitter:url" content={socialUrl}></meta>
            {canonicalUrl && <link rel="canonical" href={canonicalUrl} />}
          </>
        )}

        <link rel="icon" href={iconPath} />
        <meta name="description" content={description} />
        <meta name="generator" content="Quartz" />

        {css.map((resource) => CSSResourceToStyleElement(resource, true))}
        {js
          .filter((resource) => resource.loadTime === "beforeDOMReady")
          .map((res) => JSResourceToScriptElement(res, true))}
        {additionalHead.map((resource) => {
          if (typeof resource === "function") {
            return resource(fileData)
          } else {
            return resource
          }
        })}
        {jsonLd && (
          <script
            type="application/ld+json"
            dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
          />
        )}
      </head>
    )
  }

  return Head
}) satisfies QuartzComponentConstructor
