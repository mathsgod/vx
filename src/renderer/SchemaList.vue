<template>
  <div>
    <el-input v-if="items.length > 12" v-model="search" placeholder="Filter by name or version"
      clearable prefix-icon="el-icon-search" class="mb-1" />
    <el-table :data="rows" stripe>
      <el-table-column prop="name" label="Name" sortable />
      <el-table-column prop="value" :label="label" sortable />
    </el-table>
  </div>
</template>
<script>
export default {
  props: { items: Array, label: { type: String, default: "Value" } },
  data: () => ({ search: "" }),
  computed: {
    rows() {
      const query = this.search.trim().toLowerCase();
      return this.items.filter(row => (row.name + " " + row.value).toLowerCase().includes(query));
    }
  }
};
</script>
