// markdown-it ships without TypeScript types. This shim covers the small
// surface the markdown viewer (src/pages/utils/markdown-viewer.astro) uses.
declare module "markdown-it" {
  interface MarkdownItOptions {
    html?: boolean;
    linkify?: boolean;
    typographer?: boolean;
    breaks?: boolean;
  }
  export default class MarkdownIt {
    constructor(options?: MarkdownItOptions);
    render(src: string): string;
  }
}
