// Read data paths only. Never evaluate scripts, templates or arbitrary expressions.
const blocked = new Set(["__proto__", "constructor", "prototype", "__ob__"]);
function fieldName(name) {
  return typeof name === "string" && /^[\w-]+$/.test(name) && !blocked.has(name);
}

function readPath(data, path) {
  for (const key of path.split(".")) {
    if (data == null || !fieldName(key) || !Object.prototype.hasOwnProperty.call(data, key)) return;
    data = data[key];
  }
  return data;
}

function bind(value, scope) {
  if (typeof value !== "string" || !/^\$(row|form)\.[\w.-]+$/.test(value)) return value;
  return readPath(scope, value.slice(1));
}

function localPath(path) {
  return typeof path === "string" && /^\/[\w-]/.test(path) && !/[\\\s]/.test(path) &&
    !/(^|\/)\.{1,2}(\/|$)/.test(path) && !/%(2e|2f|5c)/i.test(path.split("?")[0]);
}

function apiLink(href, endpoint) {
  if (typeof href !== "string" || !href) return;
  try {
    const base = new URL(endpoint);
    const url = new URL(href, base);
    const mount = base.pathname.replace(/\/?$/, "/");
    if (url.origin === base.origin && !url.username && !url.password && url.pathname.startsWith(mount)) return url.href;
  } catch {
    return;
  }
}

function children(node) {
  if (node.children == null) return [];
  return Array.isArray(node.children) ? node.children : [node.children];
}

module.exports = { fieldName, readPath, bind, localPath, apiLink, children };
