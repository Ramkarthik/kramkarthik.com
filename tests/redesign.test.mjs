import assert from "node:assert/strict";
import test from "node:test";
import { latestRedesign, redesignStylesheet } from "../src/utils/redesign.ts";

test("only the last publication selects the stylesheet and empty history is safe", () => {
  assert.equal(latestRedesign([]), undefined);
  const current = { id: "2026-12-29-01" };
  assert.equal(latestRedesign([{ id: "2026-12-28-01" }, current]), current);
});

test("same-day publications have independent versions and cannot reuse an ID", () => {
  const first = { id: "2026-12-29-01" };
  const second = { id: "2026-12-29-02" };
  const latest = latestRedesign([first, second]);
  assert.equal(latest, second);
  assert.notEqual(redesignStylesheet(first.id), redesignStylesheet(latest.id));
  assert.throws(() => latestRedesign([first, second, first]), /unique ID/);
});

test("stylesheet versions stay in a single query parameter on the local CSS path", () => {
  assert.equal(redesignStylesheet(), "/css/redesign.css");
  assert.equal(redesignStylesheet("2026-12-29-01"), "/css/redesign.css?v=2026-12-29-01");
  assert.equal(redesignStylesheet('a&b="#'), "/css/redesign.css?v=a%26b%3D%22%23");
});

import { marginStyle } from "../src/utils/illustration.js";
test("a drawing cannot inject elements, external references or declarations",()=>{
  for(const shape of ['red none 0 M1 1', '#abcdef none 0 M1 1"/><script>', 'url(foo) none 1 M0 0', 'none #456abc 55 M1 1', '#ffffff none 0 M1 1;opacity:0']){
    assert.throws(()=>marginStyle([Array(3).fill(shape),Array(3).fill(shape)]));
  }
});

import { motifs, panel } from "../src/utils/illustration.js";
test("motifs are local, bounded, painted and free of injected markup",()=>{
  for(const name of motifs) {
    const url=panel(Array(3).fill("@"+name+" 84 200 168 -20 #ff7799 #40ddcc"));
    const svg=atob(url.split(",")[1].slice(0,-1));
    assert.match(svg,/translate\(84 200\) rotate\(-20\) scale\(1.68\)/);
    assert.match(svg,/#ff7799/);
    assert.doesNotMatch(svg,/"[AB]"|href|<script/);
  }
  for(const item of ["@constructor","@unknown","@tree 400 0 33 0 #000000 #eeeeee","@star 1 1 1 0 #ff88ff #ff0011\" onload=\"go","@moon 1 1 999 0 #abc123 #ff0011"]){
    assert.throws(()=>panel(Array(3).fill(item)));
  }
});
