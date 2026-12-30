// Retry the original request once, without passing the replay through this handler.
async function authRequest(vx, url, send) {
  const response = await send();
  if (response.status !== 401 || /^\/auth\/(login|renew-token)\/?([?#]|$)/i.test(url)) {
    return response;
  }

  if (!vx.pendingRenewal) {
    vx.pendingRenewal = vx.renewAccessToken().finally(() => {
      vx.pendingRenewal = null;
    });
  }
  const renewal = await vx.pendingRenewal;
  const renewed = renewal.status >= 200 && renewal.status < 300;
  const result = renewed ? await send() : response;
  if (result.status === 401 && vx.logined && (renewed || [400, 401, 403].includes(renewal.status))) {
    vx.logined = false;
    vx.me = null;
    vx.$router.replace("/");
  }
  return result;
}

module.exports = { authRequest };
