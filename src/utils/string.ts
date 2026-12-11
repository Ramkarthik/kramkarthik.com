export const capitalize =(input: string) => {
    return !input ? input : (input.substring(0,1).toUpperCase() + input.substring(1,input.length))
}

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** "2026-03-21T03:06:24.000Z" -> "21 Mar 2026" (UTC, so build TZ never shifts the day) */
export const formatDate = (iso: string, opts: { year?: boolean } = {}) => {
    const d = new Date(iso);
    if (isNaN(+d)) return iso.split("T")[0];
    const base = `${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]}`;
    return opts.year === false ? base : `${base} ${d.getUTCFullYear()}`;
}

/** "2026-03-04T..." -> "2026-03-04" */
export const isoDate = (iso: string) => {
    const d = new Date(iso);
    return isNaN(+d) ? iso.split("T")[0] : d.toISOString().split("T")[0];
}

/** "2026-03-04T..." -> "Mar 04" (fixed width for monospace columns) */
export const shortDate = (iso: string) => {
    const d = new Date(iso);
    return `${MONTHS[d.getUTCMonth()]} ${String(d.getUTCDate()).padStart(2, "0")}`;
}

export const yearOf = (iso: string) => new Date(iso).getUTCFullYear();

export const readingTime = (body: string | undefined) => {
    const words = body?.split(/\s+/).filter(Boolean).length || 0;
    return { words, minutes: Math.max(1, Math.round(words / 230)) };
}

export const categoryLabel: Record<string, string> = {
    essays: "essay",
    notes: "note",
    programming: "programming",
    lists: "list",
};
