export interface RedesignEntry {
  id: string;
  name: string;
  xHandle?: string;
  prompt: string;
  publishedAt: string;
  expiresAt: string;
  baseCommit: string;
  disabled: boolean;
  scene?: string;
  art?: string[][];
}

// The publisher appends each design alongside its matching stylesheet.
export function latestRedesign(history: readonly RedesignEntry[]): RedesignEntry | undefined {
  const latest = history[history.length - 1];
  if (!latest) return undefined;
  // Reused IDs could serve a previous stylesheet or reuse a visitor preference.
  if (history.findIndex(item => item.id === latest.id) !== history.length - 1) {
    throw new Error("Each published redesign needs a unique ID");
  }
  return latest;
}

export function redesignStylesheet(id?: string): string {
  const path = "/css/redesign.css";
  return id ? `${path}?v=${encodeURIComponent(id)}` : path;
}
