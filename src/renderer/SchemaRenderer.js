import { apiLink, bind, children, fieldName, localPath } from "./binding";
import { components, elements, componentProps, layout } from "./registry";
import SchemaForm from "./SchemaForm";
import SchemaField from "./SchemaField";
import SchemaList from "./SchemaList";
import SchemaTable from "./SchemaTable";

// A two-section Quasar list can use the sortable detail grid. Rich lists
// (captions, badges, nested components) keep their full child structure.
function listRows(node) {
  const rows = [];
  for (const item of children(node)) {
    if (item?.$cmp !== "q-item") return;
    const sections = children(item);
    if (!sections.length || sections.length > 2 || sections.some(section => section?.$cmp !== "q-item-section" ||
        children(section).some(child => typeof child === "object"))) return;
    const [name, value = ""] = sections.map(section => children(section).join(""));
    rows.push({ name, value });
  }
  return rows.length ? rows : null;
}

export default {
  name: "SchemaRenderer",
  props: { nodes: { type: Array, required: true } },
  render(h) {
    const warning = name => h("el-alert", { props: { title: "Unsupported page component: " + name, type: "warning", closable: false } });
    const renderNode = (node, scope, key) => {
      if (node == null) return null;
      if (typeof node !== "object") return String(bind(node, scope) ?? "");
      const resolve = value => bind(value, scope);
      const nested = () => children(node).map((child, index) => renderNode(child, scope, index));
      const { $formkit: field, $cmp: cmp, $el: el, props = {}, attrs = {} } = node;
      if (field === "vxForm" || field === "form") {
        return h(SchemaForm, { key, props: { node }, scopedSlots: {
          default: ({ form }) => children(node).map((child, i) => renderNode(child, { ...scope, form }, i))
        } });
      }
      if (field) {
        if (!scope.form || !fieldName(node.name)) return warning(field);
        return h(SchemaField, { key, props: { field: node, form: scope.form } });
      }
      if (el === "a") {
        const href = apiLink(resolve(attrs.href), this.$vx.endpoint);
        return href ? h("a", { key, attrs: { href } }, nested()) : warning("link");
      }
      if (el === "iframe") {
        // Mail bodies and diagnostic reports are untrusted HTML, never Vue templates.
        const policy = '<meta http-equiv="Content-Security-Policy" content="default-src \'none\'; style-src \'unsafe-inline\'; img-src data:">';
        return h("iframe", { key, attrs: { sandbox: "", title: "Preview", width: "100%", height: 500,
          srcdoc: policy + String(resolve(attrs.srcdoc) || "") } });
      }
      if (el) {
        if (!elements.has(el)) return warning(el);
        return h(el, { key, class: attrs.class, attrs: { title: resolve(attrs.title) } }, nested());
      }
      if (cmp === "el-table" || cmp === "vx-table" || cmp === "q-table") {
        if (cmp === "q-table" && !Array.isArray(props.columns)) return warning("q-table columns");
        const tableNode = { ...node, props: { ...props, data: resolve(cmp === "q-table" ? props.rows : props.data) } };
        const table = h(SchemaTable, { key, props: { node: tableNode }, scopedSlots: {
          default: ({ row, nodes }) => nodes.map((child, i) => renderNode(child, { ...scope, row }, i))
        } });
        return cmp === "el-table" ? table : h("el-card", { key, props: { header: props.title, shadow: "never" } }, [table]);
      }
      if (cmp === "q-icon" || cmp === "vx-icon") {
        return h("vx-icon", { key, class: props.class, props: { icon: resolve(props.name ?? props.icon) } });
      }
      if (cmp === "q-list") {
        const items = listRows(node);
        if (items) return h(SchemaList, { key, props: { items, label: props["value-label"] } });
      }
      if (cmp === "q-tabs" && children(node).some(tab => tab?.$cmp === "q-route-tab")) {
        return h("nav", { key, class: "nav nav-tabs mb-1" }, nested());
      }
      if (cmp === "q-route-tab" || cmp === "router-link" || cmp === "vx-link") {
        const to = resolve(props.to);
        const tab = cmp === "q-route-tab";
        const links = nested();
        if (!links.length && props.label) links.push(String(resolve(props.label)));
        return localPath(to) ? h("router-link", {
          key, class: tab ? "nav-link" : null, props: { to, exactActiveClass: tab ? "active" : undefined }
        }, links) : warning("link");
      }
      const entry = components.get(cmp);
      if (!entry) return warning(cmp);
      const data = { key, props: componentProps(entry, props, resolve), class: [props.class, layout[cmp]], on: {} };
      if (cmp === "q-card") data.props.shadow = "never";
      if (cmp === "q-item-label" && props.caption) data.class.push("small text-muted");
      const content = nested();
      if (!content.length && props.label != null) content.push(String(resolve(props.label)));
      if (cmp === "q-btn" || cmp === "el-button") {
        const to = resolve(props.to);
        if (typeof to === "string" && (localPath(to) || /^[\w-]+$/.test(to))) {
          data.on.click = () => this.$router.push(to);
        }
        if (cmp === "q-btn") Object.assign(data.props, { type: props.color, plain: props.outline, round: props.rounded });
        const icon = resolve(props.icon);
        if (icon) {
          delete data.props.icon;
          content.unshift(h("vx-icon", { class: content.length ? "mr-50" : "", props: { icon } }));
        }
      }
      return h(entry.component, data, content);
    };
    return h("div", { class: "vx-schema" }, this.nodes.map((node, i) => renderNode(node, {}, i)));
  }
};
