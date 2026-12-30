<template>
  <el-form-item v-if="kind !== 'hidden'" :label="field.label" :prop="field.name">
    <el-switch v-if="kind === 'el-switch'" v-model="value" :disabled="disabled" />
    <el-checkbox v-else-if="['el-checkbox','checkbox'].includes(kind)" v-model="value" :disabled="disabled" />
    <el-checkbox-group v-else-if="kind === 'el-checkbox-group'" v-model="value" :disabled="disabled">
      <el-checkbox v-for="item in options" :key="item.value" :label="item.value">{{ item.label }}</el-checkbox>
    </el-checkbox-group>
    <el-radio-group v-else-if="['radio','el-radio-group'].includes(kind)" v-model="value" :disabled="disabled">
      <el-radio v-for="item in options" :key="item.value" :label="item.value">{{ item.label }}</el-radio>
    </el-radio-group>
    <el-select v-else-if="['el-select','select'].includes(kind)" v-model="value"
      :multiple="field.multiple" :disabled="disabled" :clearable="field.clearable" filterable>
      <el-option v-for="item in options" :key="item.value" :label="item.label" :value="item.value" :disabled="item.disabled" />
    </el-select>
    <el-input-number v-else-if="['el-input-number','number'].includes(kind)" v-model="value"
      :min="field.min" :max="field.max" :disabled="disabled" />
    <el-date-picker v-else-if="['el-date-picker','date'].includes(kind)" v-model="value"
      :type="field.type || 'date'" :disabled="disabled" value-format="yyyy-MM-dd" />
    <el-tree v-else-if="kind === 'vxTree'" :data="field.data" :node-key="field['node-key']"
      :default-checked-keys="value" :check-strictly="field['check-strictly']" :show-checkbox="field['show-checkbox']"
      :default-expand-all="field['default-expand-all']" @check="(_, state) => value = state.checkedKeys" />
    <input v-else-if="kind === 'file' || kind === 'el-upload'" type="file" :accept="field.accept"
      :disabled="disabled" @change="value = $event.target.files[0]" />
    <vx-tinymce v-else-if="kind === 'FormTinymce'" v-model="value" />
    <el-input v-else-if="inputType" v-model="value" :type="inputType" :disabled="disabled"
      :placeholder="field.placeholder" :show-password="field['show-password']" :rows="field.rows || 4"
      :autocomplete="inputType === 'password' ? 'new-password' : 'off'" />
    <el-alert v-else type="warning" :closable="false" :title="'Unsupported field: ' + kind" />
    <small v-if="field.help" class="ml-1">{{ field.help }}</small>
  </el-form-item>
</template>
<script>
import { optionsOf } from "./forms";
export default {
  props: { field: Object, form: Object },
  computed: {
    kind() { return this.field.$formkit; },
    disabled() { return !!(this.field.disabled || this.field.readonly); },
    value: {
      get() { return this.form[this.field.name]; },
      set(value) { this.$set(this.form, this.field.name, value); }
    },
    options() { return optionsOf(this.field); },
    inputType() {
      if (["password", "el-password"].includes(this.kind)) return "password";
      if (["el-textarea", "textarea"].includes(this.kind)) return "textarea";
      if (["el-input", "text", "email", "tel", "search"].includes(this.kind)) {
        return this.field.type === "password" ? "password" : "text";
      }
      return null;
    }
  }
};
</script>
