<template>
  <div id="container">
    <!-- <toolbar
      :drawerType="type"
      :selectCell="selectCell"
      :graph="graph"
      :grid="grid"
      :canUndo="canUndo"
      :canRedo="canRedo"
      @deleteNode="deleteNode"
    /> -->
    <div id="graph-container-wrap" v-if="isContent">
      <div id="graph-container" />
    </div>
    <div class="empty-div" v-else>
      <el-empty :image-size="100" :description="$t('Nocontent')"></el-empty>
    </div>
  </div>
</template>
<script>
// import Toolbar from "./components/toolbar";
import { initGraph } from "./Graph/initGraph.js";
import { getLineage } from "@api/dataMange/activity.js";

export default {
  name: "datalineagemini",
  data() {
    return {
      graph: {
        type: Object
      },
      value1: true,
      type: "grid",
      selectCell: "",
      connectEdgeType: {
        //连线方式
        connector: "normal",
        router: {
          name: ""
        }
      },
      showTips: false,
      currentArrow: 1,
      grid: {
        // 网格设置
        size: 20, // 网格大小 10px
        visible: true, // 渲染网格背景
        type: "mesh",
        args: {
          color: "#D0D0D0",
          thickness: 1, // 网格线宽度/网格点大小
          factor: 10
        }
      },
      isContent: false
    };
  },
  props: {
    jsonData: {
      type: String
    }
  },
  watch: {
    jsonData(val) {
      // console.log(val);
      // this.graph.clearCells();
      // this.isContent = !!val;
      // let cellsData = JSON.parse(val);
      // if (cellsData) {
      //   this.$nextTick(() => {
      //     this.initialGraph(cellsData);
      //   });
      // }
      if (val) {
        let newval = JSON.parse(val);
        newval.cells.forEach(item => {
          item.ports = {};
        });
        this.graph.fromJSON(newval);
      }
    }
  },
  methods: {
    initialGraph(cellsData) {
      this.graph = initGraph({
        hasGrid: false,
        hasMinimap: false,
        hasHistory: false,
        hasShortcut: false,
        hasStencil: false,
        enableSelecting: false,
        erRouter: false,
        scroller: true
      });
      let cells = [];

      // this.loadDataflow();
      if (cellsData == null) {
        return;
      }
      cellsData.cells.forEach(item => {
        if (item.shape === "edge") {
          cells.push(this.graph.createEdge(item));
        } else {
          cells.push(this.graph.createNode(item));
        }
      });
      this.graph.resetCells(cells);
      // this.graph.zoomTo({ factor: 1})
      this.graph.zoomToFit({ padding: 10, maxScale: 1 });
      this.graph.enablePanning(); // 启用画布平移
    },
    async loadDataflow() {
      let req = { processId: this.$route.query.id };
      let { code, data } = await getLineage(req);
      if (this.$route.query.version) {
        data.lineage = this.$store.state.activity.versionMap?.lineage;
      }
      if (code == "00000") {
        this.isContent = !!data;
        if (data && data.lineage) {
          let cellsData = JSON.parse(data.lineage);
          if (cellsData) {
            this.$nextTick(() => {
              cellsData.cells.forEach(item => {
                item.ports = {};
              });
              this.initialGraph(cellsData);
            });
          }
        } else {
          this.$nextTick(() => {
            this.initialGraph({ "cells": [] });
          });
        }
      }
    }
  },
  mounted() {
    this.loadDataflow();
    setTimeout(() => {
      this.showTips = true;
    }, 1000);
    setTimeout(() => {
      this.showTips = false;
    }, 5000);
  }
};
</script>
<style lang="scss" scoped>
#container {
  width: 100%;
  height: 100%;
}

#graph-container-wrap {
  position: relative;
  width: 100%;
  height: 100%;
  display: flex;

  .operating {
    position: absolute;
    top: 0;
    z-index: 10000;
    background-color: #ffffff;
    padding: 20px 10px;
    box-shadow: 1px 1px 4px 0 #0a0a0a2e;
  }
}

#graph-container {
  width: 100%;
  height: 100%;
}

.empty-div {
  width: 100%;
  height: 100%;
}
</style>
