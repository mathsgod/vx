function assetList(entries) {
  const raw = Array.isArray(entries) ? entries : typeof entries === "string" ? entries.split("\n") : [];
  return raw.filter(url => typeof url === "string").map(url => url.trim()).filter(Boolean);
}

async function loadScripts(urls, load) {
  const results = await Promise.all(urls.map(async url => {
    try {
      await load({ url, dataType: "script", timeout: 10000 });
      return null;
    } catch {
      return url.split(/[?#]/)[0];
    }
  }));
  return results.filter(Boolean);
}

module.exports = { assetList, loadScripts };
