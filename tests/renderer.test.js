const test = require("node:test");
const assert = require("node:assert/strict");
const { pageResponse } = require("../src/renderer/dispatcher");
const { apiLink, bind, localPath } = require("../src/renderer/binding");
const { components, register, componentProps } = require("../src/renderer/registry");
const { formValues, rulesFor, submission, optionsOf } = require("../src/renderer/forms");

function dispatch(data, type = "application/json", status = 200) {
  return pageResponse({ data, status, headers: { "content-type": type } });
}
test("page negotiation distinguishes HTML, schema and records", () => {
  const html = "<vue><vx-form></vx-form></vue>";
  assert.equal(dispatch(html, "text/html; charset=utf-8").html, html);
  const schema = [{ $cmp: "el-card" }, { $formkit: "vxForm" }, { $el: "div" }];
  for (const type of ["application/json", "application/vnd.puxt-vx.schema+json"]) {
    assert.deepEqual(dispatch(schema, type).nodes, schema);
    assert.deepEqual(dispatch(schema[0], type).nodes, [schema[0]]);
  }
  for (const data of [[], {}, [{ name: "value" }], { data: schema }, [null], [{ $el: "a", $cmp: "b" }], { $cmp: "el-card", props: null },
    { $cmp: "el-card", children: [{ $el: "p", $cmp: "q-card" }] }]) {
    assert.equal(dispatch(data).kind, "error");
  }
  assert.equal(dispatch(html, "text/html", 500).kind, "error");
  assert.equal(dispatch(schema, "application/json", 403).message, "Access denied");
});

test("bindings read own properties only and links stay inside the API mount", () => {
  const scope = { row: { user: { id: 3 } } };
  assert.equal(bind("$row.user.id", scope), 3);
  assert.equal(bind("$row.constructor", scope), undefined);
  assert.equal(bind("$row.__proto__.secret", scope), undefined);
  assert.equal(bind("$row.fn()", scope), "$row.fn()");
  const api = "https://example.test/cms/api/";
  assert.equal(apiLink("/cms/api/download", api), api + "download");
  for (const path of ["/other/path", "//evil.test", "javascript:alert(1)", "data:text/html,hi", "../../"]) {
    assert.equal(apiLink(path, api), undefined);
  }
  for (const path of ["//evil.test", "/../foo", "https://evil.test", "/x/%2e%2e/y", "/x\\y"]) {
    assert.equal(localPath(path), false);
  }
  assert.equal(localPath("/User/2/edit"), true);
});

test("registration restricts component props and camelizes Element attributes", () => {
  register("example", "test-component", ["first-name"]);
  assert.deepEqual(componentProps(components.get("example"), {
    "first-name": "Joe", "innerHTML": "unsafe", "v-on:click": "malicious"
  }, value => value), { firstName: "Joe" });
  assert.equal(components.has("script"), false);
});

test("forms bind nested fields only, keep types and submit only changes when requested", () => {
  const node = { value: { active: "0", email: "old", extra: "ignore", count: "5" }, children: [
    { $cmp: "el-row", children: [
      { $formkit: "el-switch", name: "active" }, { $formkit: "el-input", name: "email" },
      { $formkit: "el-input-number", name: "count" }, { $formkit: "el-input", name: "__proto__" }
    ] }
  ] };
  const values = formValues(node);
  assert.deepEqual(values, { active: false, email: "old", count: 5 });
  assert.deepEqual(submission({ ...values, active: true }, values, true), { active: true });
  assert.deepEqual(submission({ ...values, count: undefined }, values, true), { count: null });
  assert.equal(optionsOf({ options: ["Active", "Disabled"] })[0].value, 0);
  assert.equal(optionsOf({ options: { en: "English" } })[0].value, "en");
  const rules = rulesFor({ validation: "required|email" }, values);
  assert.equal(rules[0].required, true);
  assert.equal(rules[1].type, "email");
  const [confirm] = rulesFor({ name: "password_confirm", validation: "confirm" }, { password: "a" });
  confirm.validator(null, "b", error => assert.ok(error));
  confirm.validator(null, "a", error => assert.equal(error, undefined));
});

const { columnsOf, tableUrl } = require("../src/renderer/table");
const { multipart, validFields } = require("../src/renderer/forms");
const { assetList, loadScripts } = require("../src/services/assets");
const qs = require("qs");

test("page assets tolerate blanks, successes, missing files and timeouts", async () => {
  const urls = assetList([" live.js ", null, "", "missing.js?token=private", "timeout.js"]);
  assert.deepEqual(assetList("a.css\r\n \nb.css"), ["a.css", "b.css"]);
  const calls = [];
  const failed = await loadScripts(urls, async ({ url, timeout }) => {
    assert.ok(timeout > 0);
    calls.push(url);
    if (url !== "live.js") throw Error("unavailable");
  });
  assert.deepEqual(calls, urls);
  assert.deepEqual(failed, ["missing.js", "timeout.js"]);
  assert.deepEqual(await loadScripts(["a.js", "b.js"], async () => {}), []);
});

test("table queries preserve selected fields, relations, permissions and sort defaults", () => {
  const columns = columnsOf({ children: [
    { $cmp: "vx-table-action-column", props: { view: true, edit: true } },
    { $cmp: "vx-column", props: { prop: "User.first_name" } },
    { $cmp: "vx-column", props: { prop: "status", searchable: true, "search-type": "select" } },
    { $cmp: "vx-column", props: { prop: "name", searchable: true } },
    { $cmp: "vx-column", props: { prop: "time", searchable: true, "search-type": "date" } }
  ] });
  const query = "UserLog?fields[]=body&populate[User][fields][]=first_name&sort[]=id:desc";
  const state = { page: 3, pageSize: 20, filters: { name: "A & B", status: 0, time: "2025-01-20" } };
  const url = tableUrl(query, columns, state);
  assert.ok(url.startsWith("/UserLog?"));
  const data = qs.parse(url.split("?")[1]);
  assert.deepEqual(data.fields, ["body", "__canUpdate", "__canRead", "User.first_name", "status", "name", "time"]);
  assert.deepEqual(data.pagination, { page: "3", pageSize: "20" });
  assert.deepEqual(data.sort, ["id:desc"]);
  assert.deepEqual(data.populate.User.fields, ["first_name"]);
  assert.deepEqual(data.filters, {
    name: { $contains: "A & B" }, status: { $eq: "0" },
    time: { $between: ["2025-01-20 00:00:00", "2025-01-20 23:59:59"] },
  });
  const sorted = tableUrl(query, columns, { ...state, sort: "name:asc" });
  assert.deepEqual(qs.parse(sorted.split("?")[1]).sort, ["name:asc"]);
  for (const invalid of ["//host", "../User", "http://host", "User/add"]) {
    assert.throws(() => tableUrl(invalid, columns, state));
  }
});

test("unsupported fields block submission, multipart preserves files and arrays", () => {
  const form = { children: [{ $cmp: "el-row", children: [{ $formkit: "el-upload", name: "file" }] }] };
  assert.equal(validFields(form), true);
  form.children.push({ $formkit: "unknown", name: "hidden" });
  assert.equal(validFields(form), false);
  const file = new Blob(["test"], { type: "text/plain" });
  const data = multipart({ file, groups: [1, 2], missing: null });
  assert.equal(data.get("file").size, file.size);
  assert.deepEqual(data.getAll("groups[]"), ["1", "2"]);
  assert.equal(data.has("missing"), false);
});
