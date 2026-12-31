// A drawing consists only of bounded paint, geometry and stroke data.
// Never accept SVG markup, CSS, links, text or instructions from the artist.
const paint = /^(?:none|#[0-9a-f]{6})$/i;

/** @param {string} line */
function shape(line) {
  if (typeof line !== "string" || line.length > 680) throw Error("Invalid shape");
  const [fill, stroke, width, ...parts] = line.trim().split(/\s+/);
  const path = parts.join(" ");
  if (!paint.test(fill) || !paint.test(stroke) || (fill === "none" && stroke === "none") ||
      !/^(?:[0-9]|1[0-2])$/.test(width) || (fill === "none" && width === "0")) {
    throw Error("Invalid paint");
  }
  const style = `fill="${fill}" stroke="${stroke}" stroke-width="${width}"`;
  const circle = /^O (\d{1,3}) (\d{1,3}) ([1-9]\d{0,2})$/.exec(path);
  if (circle) return `<circle ${style} cx="${circle[1]}" cy="${circle[2]}" r="${circle[3]}"/>`;
  if (!/^M[MLHVQCSTAZmlhvqcstaz0-9., -]+$/.test(path) || /\d{5}/.test(path) ||
      !/\d/.test(path)) throw Error("Invalid path");
  return `<path ${style} d="${path}"/>`;
}

/** @param {string[]} lines */
export function panel(lines) {
  if (!Array.isArray(lines) || lines.length < 3 || lines.length > 44) throw Error("Invalid panel");
  const body = lines.map(shape).join("");
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 640" stroke-linejoin="round" stroke-linecap="round">${body}</svg>`;
  return "url(data:image/svg+xml;base64," + btoa(svg) + ")";
}

/** @param {unknown} art */
export function marginStyle(art) {
  if (!Array.isArray(art) || art.length !== 2 || JSON.stringify(art).length > 6000) {
    throw Error("Invalid illustration");
  }
  return "--left-art:" + panel(art[0]) + ";--right-art:" + panel(art[1]);
}
