import { resolveAliasTokenColors } from "./helpers";

export const getSelectedElement = (doc: Document) => {
  const node = doc.getSelection()?.anchorNode;
  return node?.nodeType === 1 ? (node as HTMLElement) : (node?.parentElement ?? null);
};

export const getTagNames = (doc: Document) =>
  Array.from(doc.body.querySelectorAll("span[data-tag]"), (span) => span.getAttribute("data-tag") ?? "");

/** Seçim yoksa komutlar etkisiz kalır; imleç içeriğin sonuna konur. */
export const ensureSelection = (doc: Document) => {
  const selection = doc.getSelection();
  if (!selection || selection.rangeCount > 0) return;

  selection.selectAllChildren(doc.body);
  selection.collapseToEnd();
};

/** Editör ayrı bir belgedir ve sayfanın CSS'ini görmez; token değerleri içine kopyalanır. */
export const applyIframeTheme = (doc: Document, aliasColor?: string) => {
  const rootStyles = getComputedStyle(document.documentElement);
  const token = (name: string, fallback: string) => rootStyles.getPropertyValue(name).trim() || fallback;
  const color = token("--color-text-primary", "CanvasText");
  const fontFamily = token("--font-family-interface", "sans-serif");
  const fontSize = token("--font-size-14", "14px");
  const lineHeight = token("--line-height-20", "20px");
  const paddingY = token("--space-12", "12px");
  const paddingX = token("--space-16", "16px");
  const borderColor = token("--color-border-default", "currentColor");
  const secondaryColor = token("--color-text-secondary", color);
  const linkColor = token("--color-text-brand", "LinkText");
  const heading = (size: number, line: number) =>
    `font-size:${token(`--font-size-${size}`, `${size}px`)};line-height:${token(`--line-height-${line}`, `${line}px`)}`;
  const colorScheme = rootStyles.colorScheme?.trim() || "light";
  const aliasToken = resolveAliasTokenColors(aliasColor, (name) => rootStyles.getPropertyValue(name).trim());
  const head = doc.head ?? doc.documentElement.appendChild(doc.createElement("head"));
  let tag = doc.getElementById("har-text-editor-theme") as HTMLStyleElement | null;

  if (!tag) {
    tag = doc.createElement("style");
    tag.id = "har-text-editor-theme";
    head.appendChild(tag);
  }

  // letter-spacing body'ye yazılırsa tarayıcı, yapıştırılan metne satır içi stil olarak basar; öğelere verilir
  tag.textContent = `html{color-scheme:${colorScheme}}html,body{background-color:transparent;color:${color};caret-color:${color};font-family:${fontFamily}}body{margin:0;padding:${paddingY} ${paddingX};font-size:${fontSize};line-height:${lineHeight};overflow-wrap:anywhere}body *{letter-spacing:-0.01em}p{margin:0 0 4px}ul,ol{margin:0;padding-left:20px}h1,h2,h3{margin:0 0 4px;font-weight:600}h1{${heading(24, 32)}}h2{${heading(20, 28)}}h3{${heading(16, 24)}}blockquote{margin:0 0 4px;padding-left:12px;border-left:3px solid ${borderColor};color:${secondaryColor}}a{color:${linkColor};text-decoration:underline}img{max-width:100%;height:auto}span[data-tag]{display:inline;padding:0 .4em;border-radius:4px;background-color:color-mix(in srgb,${aliasToken.accent} 14%,transparent);color:${aliasToken.text};font-weight:600;white-space:nowrap}`;
};
