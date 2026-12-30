<template>
  <li :class="{ 'has-sub': submenu, active: isActive(), open: isOpen() }">
    <template v-if="submenu">
      <a class="d-flex align-items-center" href="javascript:void(0)">
        <vx-icon :icon="value.icon" />
        <span class="menu-title text-truncate">{{ value.label }}</span>
      </a>
      <ul class="menu-content">
        <nav-item
          v-for="(m, index) in submenu"
          :key="index"
          :value="m"
          ref="nav_item"
        ></nav-item>
      </ul>
    </template>
    <template v-else>
      <router-link :to="value.link" class="d-flex align-items-center">
        <vx-icon :icon="value.icon" />
        <span class="menu-item">{{ value.label }}</span>
      </router-link>
    </template>
  </li>
</template>
<script>
export default {
  name: "nav-item",
  props: {
    value: Object,
  },
  data() {
    return {
      open: false,
      active: false,
    };
  },
  created() {
    this.active = this.$route.path == this.value.link;
  },
  mounted() {
    this.open = this.isOpen();
    this.$forceUpdate();
  },
  computed: {
    submenu() {
      const items = this.value.submenu || this.value.menus;
      return items?.length ? items : null;
    },
  },
  watch: {
    $route(to) {
      this.active = to.path == this.value.link;
      this.open = this.isOpen();
    },
  },
  methods: {
    isActive() {
      if (!this.submenu) {
        return this.$route.path == this.value.link;
      }
      return false;
    },
    isOpen() {
      if (this.$refs.nav_item) {
        //get module path
        let p = this.$route.path.split("/");
        if (p.length >= 2) {
          let module = p[1];
          if (this.value.name == module) {
            return true;
          }
        }

        if (this.$route.path.substr(0, (this.value.link || "").length) == this.value.link) {
          return true;
        }

        for (let n of this.$refs.nav_item) {
          if (n.isOpen()) {
            return true;
          }
          if (n.isActive()) {
            return true;
          }
        }
      }

      return false;
    },
    clickLink() {
      this.$router.push(this.value.link);
    },
  },
};
</script>

<style>
/* Keep text aligned across icon families and desktop/overlay menu layouts. */
#main-menu-navigation .vx-icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex: 0 0 20px;
  width: 20px;
  height: 20px;
  margin-right: 1rem;
  font-size: 20px;
}
#main-menu-navigation .vx-icon::before {
  font-size: inherit;
}
#main-menu-navigation .menu-content > li {
  margin-left: 0;
}
#main-menu-navigation .menu-content .menu-content > li > a {
  padding-left: 25px;
}
#main-menu-navigation .menu-content .vx-icon {
  font-size: 18px;
}
#main-menu-navigation .menu-content .menu-content .vx-icon {
  font-size: 16px;
}
</style>
