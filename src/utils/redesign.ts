export function redesignStylesheet(id?: string): string {
  const path = "/css/redesign.css";
  return id ? `${path}?v=${encodeURIComponent(id)}` : path;
}
