export interface RedesignEntry {
  id: string;
  name: string;
  xHandle?: string;
  prompt: string;
  publishedAt: string;
  expiresAt: string;
  baseCommit: string;
  disabled: boolean;
}

// The publisher appends each design alongside its matching stylesheet.
export function latestRedesign(history: readonly RedesignEntry[]): RedesignEntry | undefined {
  return history.length ? history[history.length - 1] : undefined;
}

export function redesignStylesheet(id?: string): string {
  const path = "/css/redesign.css";
  return id ? `${path}?v=${encodeURIComponent(id)}` : path;
}
