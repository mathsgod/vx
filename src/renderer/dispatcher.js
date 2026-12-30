// Only page GETs use this header. CRUD and named entries keep their JSON contract.
const schemaType = "application/vnd.puxt-vx.schema+json";
const pageHeaders = { Accept: schemaType + ", text/html" };
const nodeKeys = ["$cmp", "$el", "$formkit"];

function isNode(node) {
  if (!node || typeof node !== "object" || Array.isArray(node)) return false;
  const markers = nodeKeys.filter(key => Object.prototype.hasOwnProperty.call(node, key));
  if (markers.length !== 1 || typeof node[markers[0]] !== "string" || !node[markers[0]]) return false;
  for (const key of ["attrs", "props"]) {
    if (key in node && (!node[key] || typeof node[key] !== "object")) return false;
  }
  const children = Array.isArray(node.children) ? node.children : [node.children];
  return children.every(child => child == null || typeof child !== "object" || isNode(child));
}

function pageResponse({ status, headers = {}, data }) {
  const type = (headers["content-type"] || "").split(";")[0].trim().toLowerCase();
  if (status < 200 || status >= 300) {
    const message = { 401: "Sign in to continue", 403: "Access denied", 404: "Page not found" }[status];
    return { kind: "error", message: message || data?.error?.message || "Request failed (" + status + ")" };
  }
  if (type === "text/html" && typeof data === "string" && data.trim()) {
    return { kind: "html", html: data };
  }
  if (type === schemaType || type === "application/json") {
    const nodes = Array.isArray(data) ? data : [data];
    if (nodes.length && nodes.every(isNode)) return { kind: "schema", nodes };
  }
  return { kind: "error", message: "No page view is available for this response." };
}

module.exports = { pageHeaders, pageResponse };
