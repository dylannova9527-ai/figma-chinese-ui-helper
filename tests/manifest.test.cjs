const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const root = path.resolve(__dirname, "..");
const manifest = JSON.parse(fs.readFileSync(path.join(root, "manifest.json"), "utf8"));
test("limits permissions and content scripts to the Figma website", () => {
  assert.equal(manifest.manifest_version, 3);
  assert.deepEqual(manifest.permissions, ["storage"]);
  assert.equal(manifest.host_permissions, undefined);
  assert.equal(manifest.content_scripts.length, 1);
  const script = manifest.content_scripts[0];
  assert.deepEqual(script.matches, ["https://www.figma.com/*", "https://figma.com/*"]);
  assert.equal(script.all_frames, false);
  assert.equal(script.world, "ISOLATED");
});
test("includes the referenced extension files", () => {
  const script = manifest.content_scripts[0];
  const popup = manifest.action.default_popup;
  for (const asset of [popup, ...script.js, ...script.css, "popup/popup.js", "popup/popup.css"]) {
    assert.ok(fs.statSync(path.join(root, asset)).isFile(), asset);
  }
});
