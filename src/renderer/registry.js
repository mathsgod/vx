// Only trusted application code can register components. JSON never selects a
// global Vue component or supplies a render function or event handler.
const elements = new Set("div span p small strong em b i br h1 h2 h3 h4 h5 h6 ul ol li pre code section header footer hr label table thead tbody tr th td".split(" "));
const components = new Map();

function register(name, component, props = []) {
  components.set(name, { component, props });
}

for (const [name, props] of Object.entries({
  "el-card": "header shadow body-style",
  "el-row": "gutter type justify align",
  "el-col": "span offset xs sm md lg xl",
  "el-divider": "direction content-position",
  "el-button": "type size plain round disabled icon",
  "el-tag": "type size effect",
  "el-badge": "value type",
  "el-alert": "title type description closable show-icon",
  "el-tabs": "type tab-position stretch",
  "el-tab-pane": "label name disabled lazy",
  "el-timeline": "reverse",
  "el-timeline-item": "timestamp type icon size placement",
  "el-collapse": "accordion",
  "el-collapse-item": "title name disabled",
  "el-descriptions": "title column border size",
  "el-descriptions-item": "label span",
  "el-empty": "description",
})) {
  register(name, name, props.split(" "));
}

register("vx-file-manager", "vx-file-manager");
register("el-text", "span");
register("q-card", "el-card", ["header"]);
register("q-btn", "el-button", ["disabled"]);
register("q-badge", "el-tag");
register("q-separator", "el-divider");
register("q-tabs", "el-tabs");
register("q-tab", "el-tab-pane", ["name", "label", "disabled"]);

const layout = {
  "q-toolbar": "d-flex flex-wrap mb-1",
  "q-card-section": "py-1",
  "q-card-actions": "d-flex mt-1",
  "q-list": "list-group list-group-flush",
  "q-item": "list-group-item d-flex justify-content-between",
  "q-item-section": "text-break",
  "q-item-label": "text-break",
};
for (const name of Object.keys(layout)) register(name, "div");

function componentProps(entry, props, resolve) {
  const values = {};
  for (const key of entry.props) {
    if (Object.prototype.hasOwnProperty.call(props, key)) {
      values[key.replace(/-([a-z])/g, (_, c) => c.toUpperCase())] = resolve(props[key]);
    }
  }
  return values;
}

module.exports = { register, components, elements, layout, componentProps };
