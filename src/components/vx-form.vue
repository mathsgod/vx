<template>
  <vx-card v-loading="loading">
    <vx-card-body>
      <hl-form
        @submit.native.prevent
        :model="form"
        ref="form1"
        class="vx-form row"
        :size="size"
      >
        <slot v-bind:form="form"></slot>
      </hl-form>
    </vx-card-body>

    <el-progress v-if="uploadPercent !== null" :percentage="uploadPercent" />
    <vx-card-footer>
      <el-button :disabled="loading" @click="onSubmit()" icon="el-icon-check" type="primary">{{
        $t("Submit")
      }}</el-button>
      <el-button @click="onBack">{{ $t("Back") }}</el-button>
    </vx-card-footer>
  </vx-card>
</template>
<script>
import { formUploads, usesPresigned } from "../services/upload";
export default {
  props: {
    action: String,
    size: String,
    successUrl: String,
    restJWT: String,

    method: {
      type: String,
      default: "post",
    },
    data: {
      type: Object,
      default() {
        return {};
      },
    },
  },
  data() {
    return {
      form: this.data,
      loading: false,
      uploadPercent: null,
    };
  },

  beforeDestroy() {
    if (this.uploadController) this.uploadController.abort();
  },
  methods: {
    onSubmit() {
      this.$refs.form1.validate(async (valid) => {
        if (valid && !this.loading) {
          let action = this.$route.path;
          if (this.action) {
            action = this.action;
          }

          let resp;
          this.loading = true;

          try {
            const inputs = this.$el.querySelectorAll("input.el-upload__input");
            if (inputs.length && usesPresigned(this.$vx)) {
              this.uploadPercent = 0;
              this.uploadController = new AbortController();
              const signal = this.uploadController.signal;
              const ids = await formUploads(this.$vx, inputs, action, percent => {
                this.uploadPercent = percent;
              }, signal);
              if (signal.aborted) return;
              const headers = this.restJWT ? { "rest-jwt": this.restJWT } : {};
              resp = await this.$vx[this.method === "patch" ? "patch" : "post"](
                action, { ...this.form, vx_uploads: ids }, { headers }
              );
            } else if (inputs.length) {
              let formData = new FormData();

              this.$el
                .querySelectorAll("input.el-upload__input")
                .forEach((input) => {
                  if (input.multiple) {
                    input.files.forEach((file) => {
                      formData.append(input.name + "[]", file);
                    });
                  } else {
                    input.files.forEach((file) => {
                      formData.append(input.name, file);
                    });
                  }
                });

              formData.append(
                "vx",
                new Blob([JSON.stringify(this.form)], {
                  type: "application/json",
                })
              );

              resp = await this.$vx.post(action, formData, {
                headers: {
                  "Content-Type": "multipart/form-data",
                  "rest-jwt": this.restJWT,
                },
              });
            } else if (this.method === "patch") {
              resp = await this.$vx.patch(action, this.form);
            } else {
              resp = await this.$vx.post(action, this.form);
            }
          } catch (error) {
            if (!this._isDestroyed) this.$message.error("Submission failed");
            return;
          } finally {
            this.loading = false;
            this.uploadPercent = null;
            this.uploadController = null;
          }
          let data = resp.data;

          if (resp.status >= 200 && resp.status < 300) {
            if (resp.status == 204) {
              this.$message.success("Updated");
            }

            if (resp.status == 201) {
              this.$message.success("Created");
            }


            if (this.successUrl) {
              let url = this.successUrl;
              url = url.replace(
                ":content-location",
                resp.headers["content-location"]
              );
              this.$router.push(url);
              return;
            }

            if (resp.status != 200) {
              if (this.$router.referer.fullPath) {
                this.$router.push(this.$router.referer.fullPath);
              }
            }

            return;
          }

          if (resp.status.toString()[0] == "4") {
            if (resp.status == 401) {
              this.$router.push("/");
              return;
            }

            if (data.error) {
              this.$message.error(data.error.message);
            }
            return;
          }

          if (data.error) {
            this.$message.error(data.error.message);
          }
        }
      });
    },
    onBack() {
      window.history.go(-1);
    },
  },
};
</script>
