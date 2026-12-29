const test = require("node:test");
const assert = require("node:assert/strict");
const { upload, formUploads, usesPresigned } = require("../src/services/upload");
const file = { name: "測試.png", type: "image/png", size: 24 };
const context = { source: "manager", path: "/gallery" };

function setup({ sign = 200, put = 200, complete = 200, url = "https://example.test/object?signature=test" } = {}) {
  const calls = [];
  let count = 0;
  const vx = {
    config: { upload_mode: "presigned" },
    axios: {
      async post(path, body) {
        calls.push({ path, body });
        if (path === "/FileManager/presignUpload") {
          return { status: sign, data: { upload_id: String(++count), url, headers: { "Content-Type": file.type, "If-None-Match": "*", "x-amz-meta-vx": "test" } } };
        }
        assert.equal(path, "/FileManager/completeUpload");
        return { status: complete, data: { path: "/gallery/a.png" } };
      },
    },
  };
  global.XMLHttpRequest = class {
    upload = {};
    headers = {};
    open(method, target) {
      assert.equal(method, "PUT");
      assert.equal(target, url);
    }
    setRequestHeader(k, v) { this.headers[k] = v; }
    send(body) {
      assert.equal(this.withCredentials, false);
      assert.deepEqual(this.headers, { "Content-Type": file.type, "If-None-Match": "*", "x-amz-meta-vx": "test" });
      calls.push({ path: "PUT", body });
      this.upload.onprogress({ lengthComputable: true, loaded: 24, total: 24 });
      this.status = put;
      this.onload();
    }
  };
  return { vx, calls };
}

test("legacy mode is the default", () => {
  assert.equal(usesPresigned({ config: {} }), false);
  assert.equal(usesPresigned({ config: { upload_mode: "direct" } }), false);
});

test("sign metadata, PUT raw file, then confirm before reporting success", async () => {
  const { vx, calls } = setup();
  const progress = [];
  const result = await upload(vx, file, context, n => progress.push(n)).promise;
  assert.deepEqual(calls, [
    { path: "/FileManager/presignUpload", body: { ...context, name: file.name, content_type: file.type, size: 24 } },
    { path: "PUT", body: file },
    { path: "/FileManager/completeUpload", body: { upload_id: "1" } },
  ]);
  assert.deepEqual(progress, [99, 100]);
  assert.equal(result.path, "/gallery/a.png");
});

for (const [stage, options, requests] of [
  ["authorization", { sign: 403 }, 1],
  ["insecure URL", { url: "http://example.test/upload" }, 1],
  ["storage", { put: 403 }, 2],
  ["confirmation", { complete: 422 }, 3],
]) {
  test(stage + " failure stops without fallback", async () => {
    const { vx, calls } = setup(options);
    await assert.rejects(upload(vx, file, context).promise);
    assert.equal(calls.length, requests);
  });
}

test("abort before the signed URL arrives suppresses PUT", async () => {
  const { vx, calls } = setup();
  const task = upload(vx, file, context);
  task.abort();
  await assert.rejects(task.promise, /cancelled/);
  assert.equal(calls.length, 1);
});

test("form files return ordered IDs per field", async () => {
  const { vx, calls } = setup();
  const inputs = [{ name: "photos", files: [file, file] }, { name: "cover", files: [file] }];
  const ids = await formUploads(vx, inputs, "/Gallery", () => {}, new AbortController().signal);
  assert.deepEqual({ ...ids }, { photos: ["1", "2"], cover: ["3"] });
  assert.equal(calls[0].body.action, "/Gallery");
  assert.equal(calls[6].body.field, "cover");
});
