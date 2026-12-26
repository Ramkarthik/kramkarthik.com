// The publisher appends each design alongside its matching stylesheet.
export function latestRedesign(history: readonly {
  id: string;
  publishedAt: string;
  expiresAt: string;
  disabled: boolean;
}[]) {
  return history.length ? history[history.length - 1] : undefined;
}

export function redesignStylesheet(id?: string): string {
  const path = "/css/redesign.css";
  return id ? `${path}?v=${encodeURIComponent(id)}` : path;
}
