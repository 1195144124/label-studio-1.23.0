import { getEnv, getSnapshot, getType, types } from "mobx-state-tree";
import { observer } from "mobx-react";
import { Tool } from "../components/Toolbar/Tool";
import { kebabCase } from "@humansignal/core/lib/utils/string";

const ToolView = observer(({ item }) => {
  return (
    <Tool
      ariaLabel={kebabCase(getType(item).name)}
      active={item.selected}
      icon={item.iconClass}
      label={item.viewTooltip}
      shortcut={item.shortcut}
      extraShortcuts={item.extraShortcuts}
      tool={item}
      onClick={() => {
        item.manager.selectTool(item, true);
      }}
    />
  );
});

const BaseTool = types
  .model("BaseTool", {
    smart: false,
    unselectRegionOnToolChange: false,
    removeDuplicatesNamed: types.maybeNull(types.string),
  })
  .volatile(() => ({
    dynamic: false,
    index: 1,
    canInteractWithRegions: true,
  }))
  .views((self) => {
    return {
      get toolName() {
        return getType(self).name;
      },
      get isSeparated() {
        return self.control.isSeparated;
      },
      get viewClass() {
        const selected = self.selected;
        const showtoolbar = self.control?.showtoolbar;
        const ctrlType = self.control?.type;

        // 只读标注（readonly: true）下不展示任何标注工具，只保留平移/缩放等导航工具
        if (self.group === "segmentation" && self.manager?.root?.annotationStore?.selected?.isReadOnly?.()) return null;

        // 取消选中标签后不展示任何标注工具（显式 showToolbar="true"、
        // 已选中的工具、以及 allTool() 展示全部工具时除外）
        if (
          self.group === "segmentation" &&
          self.manager?.labelSelected === false &&
          !self.selected &&
          !self.manager?.showAllSegmentation &&
          showtoolbar !== true
        )
          return null;

        let shouldShow;
        if (selected) {
          shouldShow = true;
        } else if (showtoolbar === true) {
          shouldShow = true;
        } else if (showtoolbar === false) {
          // 工具归属由数据层解析：命中的工具通过上面的 selected 分支展示，
          // 标签未指定工具时由 showAllSegmentation 展示全部工具
          shouldShow = self.group === "segmentation" && Boolean(self.manager?.showAllSegmentation);
        } else {
          shouldShow = !(ctrlType === "label" || ctrlType === "labels" || ctrlType?.endsWith?.("labels"));
        }

        if (!shouldShow) return null;
        return () => <ToolView item={self} />;
      },
      get viewTooltip() {
        return null;
      },
      get controls() {
        return null;
      },
      get shouldRenderView() {
        return (self.isSeparated || self.smartEnabled) && self.iconClass;
      },
      get iconClass() {
        if (self.iconComponent) {
          const Icon = self.iconComponent;

          return <Icon />;
        }
        return null;
      },
      get iconComponent() {
        return null;
      },
      get smartEnabled() {
        return self.control?.smartEnabled ?? false;
      },
    };
  })
  .actions((self) => {
    return {
      afterCreate() {
        if (self.smart && self.control?.smart) {
          const currentEnv = getEnv(self);
          const toolType = getType(self);
          const snapshot = {
            ...getSnapshot(self),
            smart: false,
            default: false,
          };
          const env = {
            ...currentEnv,
          };

          const smartCopy = toolType.create(snapshot, env);

          smartCopy.makeDynamic();

          getEnv(self).manager.addTool(`${toolType.name}-smart`, smartCopy, self.control.removeDuplicatesNamed);
        }
      },

      makeDynamic() {
        self.dynamic = true;
      },
    };
  });

export const MIN_SIZE = { X: 3, Y: 3 };

export const DEFAULT_DIMENSIONS = {
  rect: { width: 30, height: 30 },
  ellipse: { radius: 30 },
  polygon: { length: 30 },
  vector: { length: 30 },
};

export default BaseTool;