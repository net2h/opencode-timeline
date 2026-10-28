import { Plugin } from "@opencode/plugin"

/**
 * OpenCode Timeline ships no server-side behaviour: the GUI part reads the session transcript through the
 * official SDK. This part only declares the plugin's id (`opencode-timeline`), which the GUI inherits.
 */
export default Plugin.define({
  id: "opencode-timeline",
  setup() {},
})
