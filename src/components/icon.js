// Material Symbols names absent from the bundled Material Icons fonts.
const aliases = new Map([
  ["package", "inventory_2"], ["database", "storage"],
  ["php", "code"], ["data_table", "table_chart"],
]);
const styles = { o: "outlined", r: "round", s: "sharp", t: "two-tone" };

function resolveIcon(value) {
  const name = typeof value === "string" ? value.trim() : "";
  if (/^(?:fa[rsbl]?|fa-[\w-]+)(?:\s+fa-[\w-]+)+$/.test(name) ||
      /^el-icon-[\w-]+$/.test(name)) {
    return { className: name, text: "" };
  }
  if (/^fa-[\w-]+$/.test(name)) return { className: "fa " + name, text: "" };

  const match = /^(?:sym_)?(?:([orst])_)?([a-z0-9][a-z0-9_]*)$/.exec(name);
  if (!match) return { className: "fa fa-link", text: "" };
  const [, style, glyph] = match;
  return {
    className: style ? "material-icons-" + styles[style] : "material-icons",
    text: aliases.get(glyph) || glyph,
  };
}

module.exports = { resolveIcon };
