import { observer } from "mobx-react";
import { types } from "mobx-state-tree";

import BaseTool from "./Base";
import BasicTool from "../components/Tools/Basic";
import ToolMixin from "../mixins/Tool";

const ToolView = observer(({ item }) => {
  return (
    <BasicTool
      selected={item.selected}
      onClick={() => {
        item.manager.unselectAll();
        item.setSelected(true);
      }}
      icon={"scissor"}
    />
  );
});

const _Tool = types
  .model("LiveWireTool", {})
  .views((self) => ({
    get viewClass() {
      // 动态工具模式：控件显式 showToolbar="false" 时，未选中且非 allTool() 就不展示
      if (self.control?.showtoolbar === false && !self.selected && !self.manager?.showAllSegmentation) return null;
      return () => <ToolView item={self} />;
    },
  }))
  .actions((self) => ({
    mouseupEv() {
      self.mode = "viewing";
    },

    mousemoveEv() {
      if (self.mode !== "drawing") return;
    },

    mousedownEv() {
      self.mode = "drawing";
    },
  }));

const LiveWire = types.compose(_Tool.name, ToolMixin, _Tool, BaseTool);

export { LiveWire };
