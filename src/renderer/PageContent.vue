<template>
  <div>
    <schema-renderer v-if="view && view.kind === 'schema'" :nodes="view.nodes" />
    <el-alert v-else-if="view && view.kind === 'error'" type="error" :title="view.message" :closable="false" />
    <div v-else ref="html"></div>
  </div>
</template>
<script>
import SchemaRenderer from "./SchemaRenderer";
export default {
  components: { SchemaRenderer },
  props: { view: Object },
  mounted() { this.showHtml(); },
  updated() { this.showHtml(); },
  methods: {
    showHtml() {
      // Legacy Twig pages include their own Vue mount points and inline scripts.
      if (this.view?.kind === "html" && this.rendered !== this.view) {
        window.$(this.$refs.html).html(this.view.html);
        this.rendered = this.view;
      }
    }
  }
};
</script>
