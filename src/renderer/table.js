const qs = require("qs");
const { children, fieldName } = require("./binding");

function columnsOf(node) {
  if (node.$cmp === "q-table") {
    return (node.props.columns || []).map(col => ({
      prop: col.field || col.name, label: col.label, sortable: col.sortable, children: [],
    }));
  }
  return children(node).filter(child => ["vx-table-action-column", "vx-column", "el-table-column"].includes(child?.$cmp)).map(child => ({
    ...child.props,
    actions: child.$cmp === "vx-table-action-column",
    children: children(child),
  }));
}

// VX exposes exactly the selected fields plus the primary key. Preserve explicit
// fields, relations and sort defaults from the PHP builder.
function tableUrl(query, columns, { page, pageSize, sort, filters }) {
  const [path, search = ""] = query.split("?");
  if (!/^\/?[\w-]+$/.test(path)) throw new Error("Invalid model path");
  const params = qs.parse(search);
  params.pagination = { page, pageSize };
  const fields = new Set(Array.isArray(params.fields) ? params.fields : []);
  for (const col of columns) {
    if (col.actions) {
      if (col.edit) fields.add("__canUpdate");
      if (col.delete) fields.add("__canDelete");
      if (col.view) fields.add("__canRead");
    }
    if (!col.prop || !col.prop.split(".").every(fieldName)) continue;
    fields.add(col.prop);
    const value = filters[col.prop];
    if (!col.searchable || value == null || value === "") continue;
    const type = col["search-type"];
    const filter = type === "date" ? { $between: [value + " 00:00:00", value + " 23:59:59"] }
      : type === "select" ? { $eq: value } : { $contains: value };
    params.filters = { ...params.filters, [col.prop]: filter };
  }
  params.fields = Array.from(fields);
  if (sort) params.sort = [sort];
  return "/" + path.replace(/^\//, "") + "?" + qs.stringify(params, { arrayFormat: "brackets" });
}

module.exports = { columnsOf, tableUrl };
