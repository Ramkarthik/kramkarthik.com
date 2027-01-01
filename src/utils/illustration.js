// A drawing consists only of bounded paint, geometry and stroke data.
// Never accept SVG markup, CSS, links, text or instructions from the artist.
const paint = /^(?:none|#[0-9a-f]{6})$/i;

/** @param {string} line */
function shape(line) {
  if (typeof line !== "string" || line.length > 680) throw Error("Invalid shape");
  if(line.startsWith("@"))return stamp(line);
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
  return ["left","right"].map((side,i)=>{
    const lines=art[i];
    const full=panel(lines);
    const largest=lines.filter(line=>line.startsWith("@")).sort((a,b)=>Number(b.split(" ")[3])-Number(a.split(" ")[3]))[0];
    let css="--"+side+"-art:"+full;
    if(largest){
      const [name,,,,angle,a,b]=largest.split(" ");
      const body=stamp([name,50,50,90,angle,a,b].join(" "));
      css+=";--"+side+"-detail:url(data:image/svg+xml;base64,"+btoa('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" stroke-linejoin="round" stroke-linecap="round">'+body+'</svg>')+")";
    }
    return css;
  }).join(";");
}

// Original vector pieces in a local 100-unit square. The model composes the scene.
// All geometry below is constant. A and B stand for the two validated inks.
const ink = "#10213c";
const white = "#fff9e6";
const paths = (d, fill = "none", stroke = "none", width = 2) =>
  `<path d="${d}" fill="${fill}" stroke="${stroke}" stroke-width="${width}"/>`;
const dot = (x, y, r, fill, stroke = "none", width = 2) =>
  `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" stroke="${stroke}" stroke-width="${width}"/>`;
const spin = (n, body) => Array.from({length:n}, (_,i)=>`<g transform="rotate(${360*i/n})">${body}</g>`).join("");
const sparkle = "M0-48Q3-4 35 0Q3 4 0 48Q-3 4-35 0Q-3-4 0-48Z";
const star = "M0-48L12-15L46-14L19 7L28 41L0 21L-28 41L-19 7L-46-14L-12-15Z";
const eyes = dot(-10,0,3,ink)+dot(10,0,3,ink)+paths("M-4 5Q0 10 4 5","none",ink,1.8);
const art = {
  jellyfish: paths("M-26-4C-38 25-6 16-25 42M-13-3C-27 15 2 27-7 47M18-6C8 13 38 18 24 39M3-6C-7 10 19 21 9 48","none","B",5)
    +paths("M-31-6C-45 20-11 18-36 37M-4-4C-19 23 14 17-1 38M26-8C45 18 17 20 40 31","none","A",2.5)
    +paths("M-39-5C-40-58 38-61 39-5Q38 5 27-1Q19 9 10 0Q0 11-10 0Q-19 9-27-1Q-38 6-39-5Z","A",ink)
    +paths("M-37-9Q-4-1 37-13L37-5Q36 2 27-4Q19 6 10-3Q0 7-10-3Q-19 6-27-4Q-36 2-37-5Z","B")
    +paths("M-28-23Q-22-34-8-37","none",white,4)+dot(0,-38,2,white)
    +'<g transform="translate(2 -19)">'+eyes+"</g>"+dot(-17,-15,3,"B")+dot(21,-15,3,"B"),
  submarine: paths("M-24-14V-35H-7V-30H-18V-14Z","B",ink)
    +paths("M-17-11V-24Q-17-28-12-28H8Q14-28 14-22V-11","A",ink)
    +paths("M-29 2L-45-9V23L-29 13","B",ink)
    +paths("M-38 7Q-33-19 6-18Q44-17 47 5Q47 29 10 30Q-32 31-38 7Z","A",ink,2.6)
    +paths("M-34 12Q9 26 44 8Q41 28 8 28Q-24 28-34 12Z","B")
    +paths("M-20-10Q-5-17 18-12","none",white,2.5)
    +[-18,3,24].map(x=>dot(x,5,8,ink,white,1.7)+dot(x-1,4,5,"#3bc7e0")+dot(x-2,2,2,white)).join("")
    +[-14,-6,2,10,18,26].map(x=>dot(x,21,0.9,ink)).join("")
    +paths("M-47 7Q-58-13-47-9L-47 7Q-36 27-47 23Z","A",ink,1.4),
  bubble: dot(0,0,40,"none","A",3)+paths("M-30-9Q-26-25-12-29","none",white,5)+dot(19,23,4,"B"),
  fish: paths("M-26-5L-43-25L-42 22L-27 8Q9 43 46 0Q14-40-26-5Z","A",ink)
    +paths("M6-17Q-12 0 6 18M-8-13Q-23 0-8 13","none","B",7)+dot(29,-4,4,ink),
  kelp: paths("M-8 48Q9 24-2-7T8-46","none","A",3)
    +paths("M0 31Q-36 24-30 4Q-14 4 0 31M1 19Q11-8 33-9Q32 13 1 19M-3-4Q-30-10-25-32Q-6-22-3-4","A")
    +paths("M-4-12Q6-33 25-33Q20-15-4-12M-8 47Q9 23 30 27Q20 45-8 47","B"),
  tree: paths("M-6 26H6V48H-6Z","B",ink)
    +paths("M0-43L-25-10H-16L-36 13H-23L-45 36Q0 45 45 36L23 13H36L16-10H25Z","A",ink)
    +paths("M-24-10L0-43L24-10L5-21L1-14L-5-21ZM-35 13L-17-9L-22 4L-11 3ZM45 36L23 14L30 28L21 26Z",white)
    +paths("M-15-12Q-4-1 15-11M-24 8Q0 19 23 7M-32 28Q2 38 32 25","none","B",2)
    +[[-9,-4],[13,3],[-18,19],[5,23],[27,30]].map(([x,y])=>dot(x,y,3.4,"#ff5260",ink,1)+dot(x-1,y-1,1,white)).join("")
    +'<g transform="translate(0 -40) scale(.24)">'+paths(star,"B",ink,4)+"</g>",
  snowflake: spin(6,paths("M0 0V-45M-10-35L0-24L10-35M-8-20L0-12L8-20","none","A",4))+dot(0,0,7,"B"),
  bauble: paths("M0-50V-32M-7-24V-32H7V-24","B","B",3)+dot(0,9,35,"A",ink)
    +paths("M-33 2Q0 18 33 2M-31 19Q0 33 31 19","none","B",4)+paths("M-23-5Q-18-13-11-14","none",white,4),
  moon: paths("M17-43A45 45 0 1 0 44 19Q-18 23 17-43Z","A")
    +'<g transform="translate(24 -15) scale(.33)">'+paths(sparkle,"B")+"</g>",
  star: paths(star,"A","B",2),
  glint: paths(sparkle,"A"),
  sun: spin(12,paths("M0-36V-47","none","B",4))+dot(0,0,28,"A"),
  planet: dot(0,0,33,"A",ink)+paths("M-29-12Q0 2 29-12M-29 13Q0 24 29 13","none","B",5)
    +paths("M-32-7C-82 9 83 13 32-7","none",white,4),
  rocket: paths("M0-47Q26-28 14 21H-14Q-26-28 0-47","A",ink)
    +paths("M0-47Q11-38 14-26H-14Q-11-38 0-47M-16 1L-28 26L-14 20M16 1L28 26L14 20","B",ink)
    +dot(0,-9,9,"#50dcff",ink)+dot(-3,-12,3,white)+paths("M-9 22L0 49L9 22","B"),
  cloud: paths("M-32 20C-54 20-51-9-30-9C-29-37 10-36 16-15C38-21 54 14 32 20Z","A","B"),
  peaks: paths("M-50 34L-13-39L5-6L20-30L50 34Z","A")+paths("M-13-39L3-10L-12-19L-19-12L-25-17ZM20-30L32-5L19-15L13-10L8-10Z","B"),
  flower: spin(8,paths("M0 0C-32-59 32-59 0 0","A",ink,1))+dot(0,0,15,"B",ink),
  bolt: paths("M8-47L-32 5H-6L-18 47L36-10H8L25-47Z","A","B",3),
  heart: paths("M0 42C-95-23-26-60 0-25C26-60 95-23 0 42Z","A","B",3),
  cat: paths("M-40 0L-38-41L-16-23Q0-29 16-23L38-41L40 0Q44 36 0 36Q-44 36-40 0Z","A",ink)
    +paths("M-31-29L-20-19L-33-14ZM31-29L20-19L33-14Z","B")+eyes
    +paths("M-22 7L-48 4M-22 11L-45 16M22 7L48 4M22 11L45 16","none",ink),
  orbit: '<ellipse rx="48" ry="19" fill="none" stroke="A" stroke-width="1.4" stroke-dasharray="3 4"/>'+dot(33,-14,5,"B"),
  streak: paths("M-47-10H18M-31 0H47M-15 10H9","none","A",4),
  wave: paths("M-49-7Q-24-27 0-7T49-7M-49 8Q-24-12 0 8T49 8","none","A",4),
  confetti: Array.from({length:19},(_,i)=>dot((i*31)%94-47,(i*i*17)%89-44,i%3+1,i%2?"A":"B")).join(""),
};
export const motifs = Object.keys(art);

// Only these seven tokens can influence an instance. No arbitrary SVG attributes.
function stamp(line) {
  const match = /^@([a-z]+) (\d{1,3}) (\d{1,3}) (\d{1,3}) (-?\d{1,3}) (#[0-9a-fA-F]{6}) (#[0-9a-fA-F]{6})$/.exec(line);
  if (!match) throw Error("Invalid motif");
  const [,name,x,y,size,angle,a,b] = match;
  if (!Object.hasOwn(art,name) || +x>200 || +y>640 || +size<1 || +size>260 || Math.abs(+angle)>360) throw Error("Invalid placement");
  const body = art[name].replaceAll('"A"','"'+a+'"').replaceAll('"B"','"'+b+'"');
  return `<g transform="translate(${+x} ${+y}) rotate(${+angle}) scale(${+size/100})">${body}</g>`;
}
