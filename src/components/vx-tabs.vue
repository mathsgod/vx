<template>
  <div>
    <ul class="nav" :class="getClass()" role="tablist">
      <slot></slot>
    </ul>
    <div class="tab-content">
      <page-content
        class="tab-pane active"
        role="tabpanel"
        :view="view"
        v-loading="loading"
      />
    </div>
  </div>
</template>

<script>
import PageContent from "../renderer/PageContent";
import { pageHeaders, pageResponse } from "../renderer/dispatcher";
export default {
  components: { PageContent },
  props: {
    type: {
      type: String,
      default: "tabs",
    },
  },
  data() {
    return {
      loading: false,
      view: null,
    };
  },

  async mounted() {
    let tabs = [];
    this.$slots.default.forEach((vnode) => {
      if (vnode.tag == undefined) return;
      tabs.push(vnode.componentInstance);
    });

    let link;
    for (let tab of tabs) {
      tab.$on("selected", (e) => {
        this.loadContent(e);
      });

      if (tab.active) {
        link = tab.link;
      }
    }
    if (link) {
      await this.loadContent(link);
    }
  },
  methods: {
    async loadContent(url) {
      let link;
      if (url[0] != "/") {
        link = this.$route.path + "/" + url;
      } else {
        link = url;
      }
      const request = this.tabRequest = {};
      this.view = null;
      this.loading = true;
      try {
        const response = await this.$vx.get(link, { headers: pageHeaders });
        if (request === this.tabRequest) this.view = pageResponse(response);
      } catch {
        if (request === this.tabRequest) this.view = { kind: "error", message: "Could not load this tab." };
      } finally {
        if (request === this.tabRequest) this.loading = false;
      }
    },
    getClass() {
      return ["nav-" + this.type];
    },
  },
};
</script>