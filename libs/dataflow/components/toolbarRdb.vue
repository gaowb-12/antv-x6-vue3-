<template>
  <div class="dataflow-designer">
    <div class="dataflow-designer__header">
      <slot name="control-header"></slot>
      <template v-if="!$slots['control-header']">
        <el-button-group key="align-control">
          <el-tooltip effect="light" :content="$t('MoveFront')">
            <el-button
              :size="headerButtonSize"
              icon="el-icon-top"
              @click="elementToFront()"
            />
          </el-tooltip>
          <el-tooltip effect="light" :content="$t('MoveBack')">
            <el-button
              :size="headerButtonSize"
              icon="el-icon-bottom"
              @click="elementToBack()"
            />
          </el-tooltip>
          <el-tooltip effect="light" :content="$t('MoveForward')">
            <el-button
              :size="headerButtonSize"
              icon="el-icon-sort-up"
              @click="elementMoveUp()"
            />
          </el-tooltip>
          <el-tooltip effect="light" :content="$t('MoveBackward')">
            <el-button
              :size="headerButtonSize"
              icon="el-icon-sort-down"
              @click="elementMoveDown()"
            />
          </el-tooltip>
        </el-button-group>
        <el-button-group key="scale-control">
          <el-tooltip effect="light" :content="$t('globalZoomout')">
            <el-button
              :size="headerButtonSize"
              :disabled="curZoomValue <= 0.2"
              icon="el-icon-zoom-out"
              @click="dataflowZoomOut()"
            />
          </el-tooltip>
          <el-button :size="headerButtonSize">{{
              Math.floor(this.curZoomValue * 10 * 10) + "%"
            }}
          </el-button>
          <el-tooltip effect="light" :content="$t('globalZoomin')">
            <el-button
              :size="headerButtonSize"
              :disabled="curZoomValue >= 5"
              icon="el-icon-zoom-in"
              @click="dataflowZoomIn()"
            />
          </el-tooltip>
          <el-tooltip effect="light" :content="$t('Resetviewandcenter')">
            <el-button
              :size="headerButtonSize"
              icon="el-icon-c-scale-to-original"
              @click="dataflowReZoom()"
            />
          </el-tooltip>
        </el-button-group>
        <el-button-group key="stack-control">
          <el-tooltip effect="light" :content="$t('globalSetUp')">
            <el-button
              :size="headerButtonSize"
              :type="headerButtonType"
              icon="el-icon-setting"
            ></el-button>
            <div slot="content">
              <el-button
                :size="headerButtonSize"
                type="text"
                @click="lineageShow(false, true)"
              >{{ $t("ShowAllColumns") }}
              </el-button
              >
              <br />
              <el-button
                :size="headerButtonSize"
                type="text"
                @click="lineageShow(true, false)"
              >{{ $t("ShowAllTables") }}
              </el-button
              >
              <br />
              <el-button
                :size="headerButtonSize"
                type="text"
                @click="lineageShow(false, false)"
              >{{ $t("ShowOnlyRelated") }}
              </el-button
              >
              <br />
              <el-button
                :size="headerButtonSize"
                type="text"
                @click="lineageShow(true, true)"
              >{{ $t("ShowAll") }}
              </el-button
              >
            </div>
          </el-tooltip>
        </el-button-group>
        <el-button-group key="undo-control">
          <el-tooltip
            effect="light"
            :content="isEdit ? '关闭编辑状态' : '打开编辑状态'"
          >
            <el-button
              :size="headerButtonSize"
              :type="headerButtonType"
              :style="isEdit ? 'background: #409EFF' : ''"
              icon="iconfont iconbianji2"
              @click="editStateChange()"
            ></el-button>
          </el-tooltip>
        </el-button-group>
      </template>
    </div>
  </div>
</template>

<script>
import { moveFront, moveBack, moveUp, moveDown } from "../Graph/initGraph.js";

export default {
  name: "rdbtoolbar",
  componentName: "rdbtoolbar",
  props: {
    isEdit: {
      type: Boolean,
      default: false
    },
    drawerType: {
      type: String
    },
    selectCell: {
      // eslint-disable-next-line vue/require-prop-type-constructor
      type: String | Object
    },
    graph: {
      // eslint-disable-next-line vue/require-prop-type-constructor
      type: String | Object
    },
    grid: {
      type: Object
    },
    canUndo: Boolean,
    canRedo: Boolean,
    xml: String,
    value: String, // xml 字符串
    dataflowName: String,
    translations: Object, // 自定义的翻译文件
    additionalModel: [Object, Array], // 自定义model
    moddleExtension: Object, // 自定义moddle
    keyboard: {
      type: Boolean,
      default: true
    },
    prefix: {
      type: String,
      default: "vflow"
    },
    events: {
      type: Array,
      default: () => ["element.click"]
    },
    headerButtonSize: {
      type: String,
      default: "small",
      validator: value =>
        ["default", "medium", "small", "mini"].indexOf(value) !== -1
    },
    headerButtonType: {
      type: String,
      default: "default",
      validator: value =>
        ["default", "primary", "success", "warning", "danger", "info"].indexOf(
          value
        ) !== -1
    }
  },
  data() {
    return {
      name: "toolbarRdb",
      lineType: "line",
      curZoomValue: 1,
      editState: false
    };
  },
  watch: {
    lineType(value) {
      this.$emit("change-edge", value);
    }
  },
  computed: {},
  async mounted() {
  },
  methods: {
    editStateChange() {
      this.$emit("update:isEdit", !this.isEdit);
    },
    // 显示设置
    lineageShow(showAllTables, showAllColumns) {
      let obj = {
        showAllTables: showAllTables,
        showAllColumns: showAllColumns
      };
      this.$emit("lineageShowChange", obj);
    },
    // 放大
    dataflowZoomIn(zoomStep = 0.1) {
      var zoom = this.graph.zoom();
      if (zoom < 5) {
        this.curZoomValue = zoom + zoomStep;
        this.graph.zoom(zoomStep);
      }
    },
    // 缩小
    dataflowZoomOut(zoomStep = -0.1) {
      var zoom = this.graph.zoom();
      if (zoom > 0.2) {
        this.curZoomValue = zoom + zoomStep;
        this.graph.zoom(zoomStep);
      }
    },
    // 指定缩放大小
    dataflowZoomTo(newZoom = 1) {
      if (newZoom <= 0.2) {
        return;
      }
      if (newZoom >= 5) {
        return;
      }
      this.curZoomValue = newZoom;
      this.graph.zoom(newZoom);
    },
    // 恢复原始大小
    dataflowReZoom() {
      var zoom = this.graph.zoom();
      this.graph.zoom(1.0 - zoom);
      this.curZoomValue = 1;
    },
    // moveFront, moveBack, moveUp, moveDown
    elementToFront() {
      moveFront(this.graph);
    },
    elementToBack() {
      moveBack(this.graph);
    },
    elementMoveUp() {
      moveUp(this.graph);
    },
    elementMoveDown() {
      moveDown(this.graph);
    }
  }
};
</script>
<style lang="scss" scoped>
.dataflow-designer {
  display: flex;
  text-align: center;
  flex-direction: column;
  width: 100%;
  height: 100%;
  max-height: 40px;
  box-sizing: border-box;

  .dataflow-designer__header {
    width: 100%;
    min-height: 36px;
    //background-color: rgba(0, 0, 0, 0.03);
    .el-button {
      text-align: center;
      height: 30px;
    }

    .el-button-group {
      margin: 4px;
    }

    .el-tooltip__popper {
      .el-button {
        width: 100%;
        text-align: left;
        padding-left: 8px;
        padding-right: 8px;
      }

      .el-button:hover {
        background: rgba(64, 158, 255, 0.8);
        color: #ffffff;
      }
    }

    .align {
      position: relative;

      i {
        &:after {
          content: "|";
          position: absolute;
          transform: rotate(90deg) translate(200%, 60%);
        }
      }
    }

    .align.align-left i {
      transform: rotate(90deg);
    }

    .align.align-right i {
      transform: rotate(-90deg);
    }

    .align.align-top i {
      transform: rotate(180deg);
    }

    .align.align-bottom i {
      transform: rotate(0deg);
    }

    .align.align-center i {
      transform: rotate(90deg);

      &:after {
        transform: rotate(90deg) translate(0, 60%);
      }
    }

    .align.align-middle i {
      transform: rotate(0deg);

      &:after {
        transform: rotate(90deg) translate(0, 60%);
      }
    }
  }
}
</style>
