const test = require("node:test");
const assert = require("node:assert/strict");
const { authRequest } = require("../src/services/auth-request");

function client(status) {
  const calls = [];
  const vx = {
    logined: true,
    $router: { replace(path) { calls.push(path); } },
    async renewAccessToken() { calls.push("renew"); return { status }; }
  };
  return { vx, calls };
}

test("login, renewal and permission failures never trigger renewal", async () => {
  for (const [path, status] of [
    ["/auth/login", 401], ["/auth/login?next=/", 401], ["/auth/renew-token", 401],
    ["/auth/login", 422], ["/auth/login", 423], ["/User", 403]
  ]) {
    const { vx, calls } = client(204);
    const response = await authRequest(vx, path, async () => {
      calls.push(path);
      return { status };
    });
    assert.equal(response.status, status);
    assert.deepEqual(calls, [path]);
  }
});

test("failed renewal does not replay a request", async () => {
  for (const status of [400, 401, 403, 500]) {
    const { vx, calls } = client(status);
    const response = await authRequest(vx, "/User", async () => {
      calls.push("send");
      return { status: 401 };
    });
    assert.equal(response.status, 401);
    assert.deepEqual(calls, status === 500 ? ["send", "renew"] : ["send", "renew", "/"]);
    assert.equal(vx.logined, status === 500);
  }
});

test("a second 401 ends the session without another renewal", async () => {
  const { vx, calls } = client(204);
  await authRequest(vx, "/User", async () => {
    calls.push("send");
    return { status: 401 };
  });
  assert.deepEqual(calls, ["send", "renew", "send", "/"]);
});

test("simultaneous requests share renewal and replay once each", async () => {
  const { vx, calls } = client(200);
  const results = await Promise.all(["/User", "/Role"].map(path => {
    let count = 0;
    return authRequest(vx, path, async () => ({ status: ++count === 1 ? 401 : 200 }));
  }));
  assert.deepEqual(results.map(r => r.status), [200, 200]);
  assert.deepEqual(calls, ["renew"]);
  assert.equal(vx.pendingRenewal, null);
});

test("network failure clears pending renewal without replay", async () => {
  const { vx, calls } = client();
  vx.renewAccessToken = async () => { throw new Error("offline"); };
  await assert.rejects(authRequest(vx, "/User", async () => ({ status: 401 })), /offline/);
  assert.equal(vx.pendingRenewal, null);
  assert.deepEqual(calls, []);
});
