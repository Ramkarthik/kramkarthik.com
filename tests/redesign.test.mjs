import assert from "node:assert/strict";
import test from "node:test";
import { latestRedesign, redesignStylesheet } from "../src/utils/redesign.ts";

test("only the last publication selects the stylesheet and empty history is safe", () => {
  assert.equal(latestRedesign([]), undefined);
  const current = { id: "2026-12-29-01" };
  assert.equal(latestRedesign([{ id: "2026-12-28-01" }, current]), current);
});

test("stylesheet versions stay in a single query parameter on the local CSS path", () => {
  assert.equal(redesignStylesheet(), "/css/redesign.css");
  assert.equal(redesignStylesheet("2026-12-29-01"), "/css/redesign.css?v=2026-12-29-01");
  assert.equal(redesignStylesheet('a&b="#'), "/css/redesign.css?v=a%26b%3D%22%23");
});
