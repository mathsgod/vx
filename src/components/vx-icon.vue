<script>
import feather from "feather-icons";
import { resolveIcon } from "./icon";

export default {
  name: "VxIcon",
  props: {
    // Legacy name="list" selects Feather. Backend icon="list" selects Material.
    name: String,
    icon: String,
  },
  render(h) {
    const attrs = { "aria-hidden": "true" };
    if (this.icon === undefined && Object.prototype.hasOwnProperty.call(feather.icons, this.name)) {
      const svg = feather.icons[this.name];
      return h("svg", {
        class: "vx-icon",
        attrs: { ...svg.attrs, ...attrs },
        domProps: { innerHTML: svg.contents },
      });
    }
    const { className, text } = resolveIcon(this.icon === undefined ? this.name : this.icon);
    return h("i", { class: ["vx-icon", className], attrs }, text ? [text] : []);
  },
};
</script>

<style>
i.vx-icon {
  font-size: 1em;
  line-height: 1;
  vertical-align: middle;
}
</style>
