<template>
  <el-card shadow="never" :header="node.header" class="mb-1">
    <el-form ref="form" :model="values" :rules="rules" label-position="top" @submit.native.prevent="submit">
      <slot :form="values" />
      <el-button type="primary" native-type="submit" :loading="saving" :disabled="!canSubmit">
        {{ node['submit-label'] || 'Save' }}
      </el-button>
      <el-button v-if="node['show-back'] !== false" @click="$router.back()">Back</el-button>
    </el-form>
  </el-card>
</template>
<script>
import { localPath } from "./binding";
import { validFields, multipart, fieldsOf, formValues, submission, rulesFor } from "./forms";

export default {
  props: { node: { type: Object, required: true } },
  data() {
    const values = formValues(this.node);
    const rules = {};
    for (const field of fieldsOf(this.node)) rules[field.name] = rulesFor(field, values);
    return { values, original: formValues(this.node), rules, saving: false };
  },
  computed: {
    method() { return (this.node.method || "post").toLowerCase(); },
    canSubmit() { return validFields(this.node) && localPath(this.node.action) && ["post", "put", "patch"].includes(this.method); }
  },
  methods: {
    async submit() {
      if (!this.canSubmit || this.saving) return;
      this.saving = true;
      try {
        if (!await this.$refs.form.validate().catch(() => false)) return;
        const body = submission(this.values, this.original, this.node["changes-only"]);
        if (!Object.keys(body).length) return this.$message.info("No changes");
        if (this.node.confirm && !await this.$confirm(this.node.confirm, "Confirm", { type: "warning" }).catch(() => false)) return;
        const payload = this.node.enctype === "multipart/form-data" ? multipart(body) : body;
        const { status, data } = await this.$vx[this.method](this.node.action, payload);
        if (this._isDestroyed) return;
        if (status < 200 || status >= 300 || data?.error) {
          this.$message.error(data?.error?.message || "Request failed (" + status + ")");
          return;
        }
        Object.assign(this.original, body);
        this.$message.success(this.node["success-message"] || "Saved");
        if (localPath(this.node["success-url"])) this.$router.push(this.node["success-url"]);
        else if (this.node["back-on-success"]) this.$router.back();
      } catch {
        this.$message.error("Could not submit the form.");
      } finally {
        this.saving = false;
      }
    }
  }
};
</script>
