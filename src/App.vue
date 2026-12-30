<template>
  <div>
    <template v-if="ready">
      <router-view></router-view>
    </template>
    <el-alert v-else-if="failed" title="Could not load the CMS. Refresh the page to retry." type="error" :closable="false" />
    <template v-else> loading... </template>
  </div>
</template>

<script>
export default {
  data() {
    return {
      ready: false,
      failed: false,
      logined: false,
      version: "v1",
    };
  },
  async beforeCreate() {
    let resp;
    if (process.env.NODE_ENV == "development") {
      resp = {
        endpoint: "http://localhost:8001/api/",
      };
    } else {
      let base = document.querySelector("base").href;
      resp = {
        endpoint: base + "api/",
      };
    }

    try {
      await this.$vx.init(resp);
    } catch (e) {
      this.failed = true;
      return;
    }

    this.$vx.loadCSS();
    document.title = this.$vx.config.company ?? "vx";

    this.logined = this.$vx.logined;

    const failedScripts = await this.$vx.loadJS();
    if (failedScripts.length) {
      this.$message.warning("Failed to load scripts: " + failedScripts.join(", "));
    }

    this.ready = true;
    this.$vx.setRouter(this.$router);

    if (this.logined) {
      if (this.$route.path == "/") {
        this.$router.push(this.$vx.me.default_page);
        return;
      }
    }
  },
  methods: {
    async logout() {
      await this.$vx.logout();
      this.logined = false;
    },
  },
};
</script>
