const test = require("node:test");
const assert = require("node:assert/strict");
const { resolveIcon } = require("../src/components/icon");

test("module actions render Material ligatures instead of empty class names", () => {
  for (const text of ["add", "list", "link", "search", "visibility_off"]) {
    assert.deepEqual(resolveIcon(text), { className: "material-icons", text });
  }
});

test("Quasar and Symbols prefixes select available Material fonts and glyphs", () => {
  for (const [value, text] of [
    ["sym_o_person", "person"], ["o_settings", "settings"], ["sym_o_package", "inventory_2"],
    ["sym_o_database", "storage"], ["sym_o_data_table", "table_chart"], ["sym_o_php", "code"],
  ]) {
    assert.deepEqual(resolveIcon(value), { className: "material-icons-outlined", text });
  }
  assert.equal(resolveIcon("r_star").className, "material-icons-round");
  assert.equal(resolveIcon("sym_s_star").className, "material-icons-sharp");
  assert.equal(resolveIcon("t_star").className, "material-icons-two-tone");
});

test("Font Awesome and Element UI keep their CSS icons without ligature text", () => {
  for (const className of ["fa fa-link", "fas fa-folder-plus", "far fa-circle", "fab fa-github", "el-icon-user"]) {
    assert.deepEqual(resolveIcon(" " + className + " "), { className, text: "" });
  }
  assert.equal(resolveIcon("fa-user").className, "fa fa-user");
});

test("empty and malformed icon names use the default link", () => {
  for (const value of [null, undefined, " ", 2, {}, "fas fa-user hidden", "<img>", "__proto__"]) {
    assert.deepEqual(resolveIcon(value), { className: "fa fa-link", text: "" });
  }
});
