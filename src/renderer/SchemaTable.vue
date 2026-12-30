<template>
  <div class="vx-schema-table">
    <el-form v-if="searchable.length" inline size="small" @submit.native.prevent="search">
      <el-form-item v-for="col in searchable" :key="col.prop" :label="col.label">
        <el-select v-if="col['search-type'] === 'select'" v-model="draft[col.prop]" clearable>
          <el-option v-for="opt in col['search-options']" :key="opt.value" :value="opt.value" :label="opt.label" />
        </el-select>
        <el-date-picker v-else-if="col['search-type'] === 'date'" v-model="draft[col.prop]"
          type="date" value-format="yyyy-MM-dd" />
        <el-input v-else v-model="draft[col.prop]" clearable />
      </el-form-item>
      <el-form-item>
        <el-button type="primary" icon="el-icon-search" aria-label="Search" native-type="submit">Search</el-button>
        <el-button @click="reset">Reset</el-button>
      </el-form-item>
    </el-form>
    <el-alert v-if="error" type="error" :title="error" :closable="false" />
    <el-table v-loading="loading" :data="rows" :size="node.props.size || 'small'" stripe @sort-change="sortChanged">
      <template v-for="(col, index) of columns">
        <el-table-column v-if="col.actions" :key="index" label="Actions" width="160">
          <template #default="{ row }">
            <span>
              <el-button v-if="col.view && row.__canRead" type="text" @click="open(row, 'view')">View</el-button>
              <el-button v-if="col.edit && row.__canUpdate" type="text" @click="open(row, 'edit')">Edit</el-button>
              <el-button v-if="col.delete && row.__canDelete" type="text" class="text-danger" @click="remove(row)">Delete</el-button>
            </span>
          </template>
        </el-table-column>
        <el-table-column v-else-if="col.children.length" :key="index" :type="col.type" :label="col.label"
          :prop="col.prop" :width="col.width" :sortable="col.sortable ? (remote ? 'custom' : true) : false">
          <template #default="{ row }"><slot :row="row" :nodes="col.children" /></template>
        </el-table-column>
        <el-table-column v-else :key="index" :prop="col.prop" :label="col.label" :type="col.type"
          :show-overflow-tooltip="col['show-overflow-tooltip'] !== false"
          :min-width="Math.max(95, col.width || 145)" :sortable="col.sortable ? (remote ? 'custom' : true) : false" />
      </template>
    </el-table>
    <el-pagination v-if="remote" class="mt-1" :total="total" :current-page="page" :page-size="pageSize"
      :page-sizes="[10, 20, 50, 100]" layout="total, sizes, prev, pager, next"
      @current-change="load" @size-change="resize" />
  </div>
</template>
<script>
import { columnsOf, tableUrl } from "./table";
import { fieldName } from "./binding";

export default {
  props: { node: { type: Object, required: true } },
  data() {
    return {
      rows: Array.isArray(this.node.props.data) ? this.node.props.data : [], meta: {}, loading: false, error: "",
      page: 1, pageSize: 10, sort: null, filters: {}, draft: {}, total: 0
    };
  },
  computed: {
    columns() { return columnsOf(this.node); },
    remote() { return this.node.props.query; },
    searchable() { return this.remote ? this.columns.filter(c => c.prop && c.searchable) : []; }
  },
  created() {
    if (this.remote) this.load(1);
  },
  methods: {
    search() { this.filters = { ...this.draft }; this.load(1); },
    reset() { this.draft = {}; this.search(); },
    resize(size) { this.pageSize = size; this.load(1); },
    sortChanged({ prop, order }) {
      if (!this.remote) return;
      this.sort = order ? prop + ":" + (order === "ascending" ? "asc" : "desc") : null;
      this.load(1);
    },
    async load(page) {
      const request = this.request = {};
      this.page = page;
      this.loading = true;
      this.error = "";
      try {
        const url = tableUrl(this.remote, this.columns, this);
        const { data, status } = await this.$vx.get(url, { headers: { Accept: "application/json" } });
        if (request !== this.request) return;
        if (status !== 200 || !Array.isArray(data?.data) || !data.meta) {
          this.error = status === 403 ? "Access denied" : "Unable to load records (" + status + ")";
          this.rows = [];
          this.total = 0;
          return;
        }
        this.rows = data.data;
        this.meta = data.meta;
        this.total = Number(data.meta.total);
      } catch {
        if (request === this.request) {
          this.error = "Unable to load records";
          this.rows = [];
          this.total = 0;
        }
      } finally {
        if (request === this.request) this.loading = false;
      }
    },
    recordPath(row) {
      if (!fieldName(this.meta.model) || !fieldName(this.meta.primaryKey)) return;
      const id = row[this.meta.primaryKey];
      if (/^\d+$/.test(id)) return "/" + this.meta.model + "/" + id;
    },
    open(row, action) {
      const path = this.recordPath(row);
      if (path) this.$router.push(path + "/" + action);
    },
    async remove(row) {
      const path = this.recordPath(row);
      if (!path || !await this.$confirm("Delete this record?", "Confirm deletion", { type: "warning" }).catch(() => false)) return;
      try {
        const { status } = await this.$vx.delete(path);
        if (status < 200 || status >= 300) throw new Error();
        this.$message.success("Deleted");
        this.load(this.page > 1 && this.rows.length === 1 ? this.page - 1 : this.page);
      } catch {
        this.$message.error("Could not delete the record");
      }
    }
  }
};
</script>
<style scoped>
.vx-schema-table { overflow-x: auto; }
</style>
