const assert = require("node:assert/strict");
const test = require("node:test");

const core = require("../src/translator-core.js");
const dictionaries = require("../src/dictionaries.js");

test("translates exact visible UI text", () => {
  assert.equal(
    core.translate("Recents", dictionaries.visible, dictionaries.patterns),
    "最近使用"
  );
});

test("preserves surrounding whitespace", () => {
  assert.equal(
    core.translate("  Settings  ", dictionaries.visible, dictionaries.patterns),
    "  设置  "
  );
});

test("translates supported dynamic timestamps", () => {
  assert.equal(
    core.translate("Edited 6 minutes ago", dictionaries.visible, dictionaries.patterns),
    "6 分钟前编辑"
  );
});

test("leaves unknown and user-authored text unchanged", () => {
  assert.equal(
    core.translate("My client homepage", dictionaries.visible, dictionaries.patterns),
    "My client homepage"
  );
});

test("only approved attributes are translatable", () => {
  assert.equal(core.shouldTranslateAttribute("aria-label"), true);
  assert.equal(core.shouldTranslateAttribute("title"), true);
  assert.equal(core.shouldTranslateAttribute("placeholder"), true);
  assert.equal(core.shouldTranslateAttribute("value"), false);
});
