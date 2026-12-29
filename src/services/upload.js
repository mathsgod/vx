// Keep CMS credentials on the API client. The signed PUT uses an isolated XHR.
function usesPresigned(vx) {
  const mode = vx.config.upload_mode;
  return mode != null && mode !== "direct";
}

async function api(vx, endpoint, payload) {
  const { status, data } = await vx.axios.post("/FileManager/" + endpoint, payload, { timeout: 30000 });
  if (status < 200 || status >= 300 || !data || data.error) {
    throw new Error("Upload request rejected");
  }
  return data;
}

function upload(vx, file, context, progress = () => {}) {
  let xhr;
  let cancelled = false;
  function check() {
    if (cancelled) throw new Error("Upload cancelled");
  }

  async function run() {
    if (vx.config.upload_mode !== "presigned") throw new Error("Invalid upload mode");
    const type = file.type || "application/octet-stream";
    const { upload_id, url, headers = {} } = await api(vx, "presignUpload", {
      ...context, name: file.name, size: file.size, content_type: type,
    });
    check();
    if (typeof upload_id !== "string" || !upload_id || new URL(url).protocol !== "https:") {
      throw new Error("Invalid upload authorization");
    }

    await new Promise((resolve, reject) => {
      xhr = new XMLHttpRequest();
      xhr.open("PUT", url);
      xhr.withCredentials = false;
      xhr.timeout = 900000;
      let hasType = false;
      for (const [name, value] of Object.entries(headers)) {
        if (!/^(content-type|if-none-match|content-disposition|cache-control|x-amz-[a-z0-9-]+)$/i.test(name)) {
          throw new Error("Unsupported upload header");
        }
        if (name.toLowerCase() === "content-type") hasType = true;
        xhr.setRequestHeader(name, value);
      }
      if (!hasType) xhr.setRequestHeader("Content-Type", type);
      xhr.upload.onprogress = e => {
        if (e.lengthComputable && e.total) progress(Math.min(99, 100 * e.loaded / e.total));
      };
      const fail = () => reject(new Error("Object upload failed"));
      xhr.onerror = xhr.onabort = xhr.ontimeout = fail;
      xhr.onload = () => xhr.status >= 200 && xhr.status < 300 ? resolve() : fail();
      xhr.send(file);
    });
    check();
    const result = await api(vx, "completeUpload", { upload_id });
    check();
    if (typeof result.path !== "string" || !result.path) throw new Error("Invalid upload confirmation");
    progress(100);
    return { ...result, upload_id };
  }

  return {
    promise: run(),
    abort() {
      cancelled = true;
      if (xhr) xhr.abort();
    },
  };
}

async function formUploads(vx, inputs, action, progress, signal) {
  const files = Array.from(inputs).flatMap(input =>
    Array.from(input.files).map(file => ({ file, field: input.name }))
  );
  const ids = Object.create(null);
  for (const [index, { file, field }] of files.entries()) {
    if (!field || signal.aborted) throw new Error("Invalid or cancelled form upload");
    const task = upload(vx, file, { source: "form", action, field },
      percent => progress(Math.floor((100 * index + percent) / files.length)));
    signal.addEventListener("abort", task.abort);
    try {
      const { upload_id } = await task.promise;
      if (!ids[field]) ids[field] = [];
      ids[field].push(upload_id);
    } finally {
      signal.removeEventListener("abort", task.abort);
    }
  }
  return ids;
}

module.exports = { usesPresigned, upload, formUploads };
