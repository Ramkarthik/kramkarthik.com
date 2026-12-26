import assert from "node:assert/strict";
import test from "node:test";
import { redesignStylesheet } from "../src/utils/redesign.ts";

test("stylesheet versions stay in a single query parameter on the local CSS path", () => {
  assert.equal(redesignStylesheet(), "/css/redesign.css");
  assert.equal(redesignStylesheet("2026-12-29-01"), "/css/redesign.css?v=2026-12-29-01");
  assert.equal(redesignStylesheet('a&b="#'), "/css/redesign.css?v=a%26b%3D%22%23");
});
