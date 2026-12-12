import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const html = await readFile(new URL("../index.html", import.meta.url), "utf8");

test("dashboard includes the core French sections", () => {
  for (const label of ["Vue d'ensemble", "Contacts", "Campagnes", "Configuration"]) {
    assert.ok(html.includes(label), `Missing section: ${label}`);
  }
});

test("contact workflow supports CSV and consent", () => {
  assert.match(html, /type="file"[^>]*accept="\.csv,text\/csv"/);
  assert.match(html, /Consentement confirmé/);
  assert.match(html, /contacts\.some\(c=>c\.phone===phone\)/);
});

test("campaigns are drafts and do not send messages", () => {
  assert.match(html, /Aucun message ne sera envoyé/);
  assert.match(html, /Brouillon/);
  assert.doesNotMatch(html, /graph\.facebook\.com/);
  assert.doesNotMatch(html, /fetch\s*\(/);
  assert.doesNotMatch(html, /XMLHttpRequest/);
});

test("prototype does not contain a hard-coded Meta access token", () => {
  assert.doesNotMatch(html, /EAA[A-Za-z0-9]{20,}/);
  assert.doesNotMatch(html, /META_ACCESS_TOKEN\s*=\s*["'][^"']+["']/);
});
