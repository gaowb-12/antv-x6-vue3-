<template>
  <div id="container">
    <rdbtoolbar
      v-if="parameters.showToolbar"
      :drawerType="type"
      :selectCell="selectCell"
      :graph="graph"
      :grid="grid"
      :isEdit.sync="isEdit"
      @lineageShowChange="lineageShowChange"
    />

    <!--    <el-button @click='dispose'>
      销毁
      </el-button><el-button @click='initialGraph'>
      创建
    </el-button>-->
    <div id="graph-container-wrap">
      <div id="graph-container" />
    </div>

    <erDrawer
      ref="erDrawer"
      :type="params.selectType"
      :id="selectId"
      key="1"
      v-if="drawer"
      @close="closeDrawer"
    />
  </div>
</template>
<script>
import rdbtoolbar from "./components/toolbarRdb";
import { initGraph, setFoldVisible } from "./Graph/initGraph.js";
import { layoutAutoDagre, newNode, newPort } from "./Graph/layout.js";
import erDrawer from "./components/erDrawer";

export default {
  name: "rdblineage",
  data() {
    return {
      selectId: "", // 选中的节点id
      drawer: false,
      isEdit: false, // 是否编辑状态
      graph: {
        type: Object
      },
      canUndo: false,
      canRedo: false,
      value1: true,
      type: "grid",
      selectCell: false,
      connectEdgeType: {
        //连线方式
        connector: "normal",
        router: {
          name: ""
        }
      },
      showTips: false,
      showAllTables: false,
      showAllColumns: true,
      currentArrow: 1,
      currentNodeZindex: 0,
      grid: {
        // 网格设置
        size: 10, // 网格大小 10px
        visible: true, // 渲染网格背景
        type: "mesh",
        args: {
          color: "#D0D0D0",
          thickness: 1, // 网格线宽度/网格点大小
          factor: 10
        }
      },
      selectLine: [] // 记录选择的edge
    };
  },
  props: {
    dataType: String,
    data: {},
    params: {
      // 数据对象传递的参数:文件类型
      type: Object,
      default: () => {
        return {
          selectType: "table"
        };
      }
    },
    parameters: {
      // 参数配置传递的参数
      type: Object,
      default: () => {
        return {
          showAllTables: false,
          showAllColumns: true,
          showToolbar: true
        };
      }
    }
  },
  created() {
    // 在主体权力的查看数据地图中要查看只有关系的
    this.showAllTables = this.parameters.showAllTables;
    this.showAllColumns = this.parameters.showAllColumns;
  },
  beforeDestroy() {
    this.dispose();
  },
  components: {
    rdbtoolbar,
    erDrawer
  },
  watch: {
    isEdit: {
      // 监听切换编辑模式
      handler: function(val, oldVal) {
        // console.log("graph实例", this.graph.getConnectedEdges());
        this.graph.dispose();
        // 要重新拉去数据并且返回数据后init
        this.$emit("getMapData", () => {
          this.initialGraph();
        });
      },
      deep: true
    }
  },
  methods: {
    closeDrawer() {
      this.drawer = false;
    },
    dispose() {
      console.log("触发销毁");
      this.graph.dispose();
    },
    initialGraph() {
      let that = this;
      // 判断是否已经初始化过,如果已经初始化过，先销毁
      //   this.graph.dispose()方法是否存在
      if (this.graph.dispose) {
        this.graph.dispose();
      }
      this.graph = initGraph({
        hasGrid: false,
        hasMinimap: false,
        hasHistory: false,
        hasShortcut: false,
        hasStencil: false,
        enableSelecting: true,
        showNodeSelectionBox: false,
        rubberbandSelecting: false,
        erRouter: true, // rdb需要设置为true，会影响连线样式
        scroller: true,
        editMode: that.isEdit
      });
      /*// 禁用连线
      that.graph.setConnectable(false);
      // 禁用连接器
      that.graph.getConnections().forEach(conn => {
        console.log("禁用连接器", conn);
        conn.setConnectable(false);
      });
      ;*/
      // 点击unfold触发，显示
      that.graph.on("node:unfold", function({ e, node }) {
        e.stopPropagation();
        console.log("Enter event node:unfold. ", node);
        // 进行unfold操作
        that.restorePorts(node);

        // 完成操作后，切换显示为fold图标
        setFoldVisible(node, true);
      });

      // 点击fold触发，显示
      that.graph.on("node:fold", function({ e, node }) {
        e.stopPropagation();
        console.log("Enter event node:fold. ", node);
        // 进行fold操作，删除没有边的Ports
        that.removePortsWithoutEdge(node);

        // 完成操作后，切换显示为unfold图标
        setFoldVisible(node, false);
      });

      // 点击节点的时候触发
      that.graph.on("node:clickLabel", function(args) {
        if (that.$route.name !== "dm-dict-directory") {
          return;
        }
        if (that.drawer) {
          that.selectId = args.node.id;
          // that.$refs.erDrawer.getObjDetails();
        } else {
          that.selectId = args.node.id;
          that.drawer = true;
        }
        console.log("Enter event node:click. ", args, that.$route);
      });

      that.graph.on("edge:connected", args => {
        const data = args.edge.store.data;
        // source target
        this.$emit("connectionChange", data, res => {
          console.log("接口返回", res);
          // id赋值方法在这里,接口返回后赋值
          if (res.code == "00000") {
            args.edge.prop("id", res.data.id);
            this.$message({
              type: "success",
              message: "链接成功!"
            });
          } else {
            args.edge.remove();
            this.$message({
              type: "error",
              message: "链接失败!"
            });
          }
          console.log(" args.edge", args.edge);
        });
        console.log("edge:connected", args, data);
      });
      // 监听键盘删除键，删除连接线(边)
      this.graph.bindKey(["Backspace", "Delete"], e => {
        if (this.selectLine.length) {
          this.$confirm("确认删除连线吗?", "提示", {
            confirmButtonText: "确定",
            cancelButtonText: "取消",
            type: "warning"
          }).then(() => {
            this.$emit("selectLineRemove", this.selectLine[0], res => {
              // q: 这里的res是什么？
              // a: 这里的res是接口返回的数据
              //q:为什么我res是undefined
              //a:因为你没有返回数据
              // q:那我怎么返回数据
              // a:你可以在接口返回的时候，把数据返回回来
              console.log("接口返回", res);
              if (res.code != "00000") {
                this.$message({
                  type: "error",
                  message: "删除失败!"
                });
                return;
              }
              this.selectLine[0].remove();
              this.$message({
                type: "success",
                message: "删除成功!"
              });
            });
          });
        }
      });

      // 选择连接线(边)事件  added是一个数组，当前选择的cell。  removed是一个数组，当前要取消选择的cell
      that.graph.on("selection:changed", ({ added, removed }) => {
        if (!this.isEdit) {
          return;
        }
        that.selectLine = added;
        console.log("selection:changed", added, removed);
        added.forEach(cell => {
          const args = { size: 15 };
          cell.setAttrs({
            line: {
              stroke: "#2D8CF0",
              strokeWidth: 4
            }
          });
        });
        removed.forEach(cell => {
          const args = { size: 8 };
          cell.setAttrs({
            line: {
              stroke: "#A8C0E1", //"#A2B1C3"
              strokeWidth: 2
            }
          });
        });
      });

      /*// 鼠标进入事件，置顶
      that.graph.on("node:mouseenter", function({ e, node }) {
        cellsMoveFront(node.cells);
      });

      // 鼠标离开事件，恢复zIndex
      this.graph.on("node:mouseleave", function({ e, node }) {
        node.zIndex = currentNodeZindex;
      });*/

      this.loadRdbLineage(this.showAllTables, this.showAllColumns);

      this.graph.enablePanning(); // 启用画布平移
    },
    logGraph(graph) {
      console.log("this.graph", graph);
    },
    lineageShowChange(showSettings) {
      this.showAllTables = showSettings.showAllTables;
      this.showAllColumns = showSettings.showAllColumns;
      this.loadRdbLineage(this.showAllTables, this.showAllColumns);
    },
    showPorts(ports, show) {
      for (let i = 0, len = ports.length; i < len; i = i + 1) {
        ports[i].style.visibility = show ? "visible" : "hidden";
      }
    },
    // add table node
    addTable(jsonData, table, showAllColumns) {
      let erRect = newNode(table.id, "er-rect", table.name);
      //add ports info
      for (let k = 0, fields = table.children.length; k < fields; k++) {
        let field = table.children[k];
        //如果显示所有列时，在此处插入字段
        if (field.id > 0 && showAllColumns) {
          this.addField(erRect, field);
        }
        // 初始化连接端口信息
        if (
          field.id > 0 &&
          field.columnType != null &&
          field.columnLength != null
        ) {
          erRect.outPortList.push(0);
          erRect.inPortList.push(0);
        }
      }
      //add node: table info
      jsonData.push(erRect);
      // console.log("erRect added: ", erRect);
    },
    // add table fields
    addTableFields(node) {
      let table = this.getSourceTableFromId(this.data, node.id);
      //add ports info
      for (let k = 0, fields = table.children.length; k < fields; k++) {
        let field = table.children[k];
        //去掉表头和分隔栏
        if (
          field.id > 0 &&
          field.columnType != null &&
          field.columnLength != null
        ) {
          let port = this.newPort(field);
          node.addPort(port);
        }
      }
      console.log("addTableFields OK: ", node);
    },
    // add field
    addField(erRect, field) {
      //去掉表头
      if (field.columnType == null && field.columnLength == null) {
        return;
      }
      let port = this.newPort(field);
      erRect.ports.push(port);
    },
    newPort(field) {
      let fieldType = field.columnType;
      if (field.columnLength > 0) {
        fieldType += "(" + field.columnLength + ")";
      }
      let port = newPort(field.id, field.name, fieldType);
      return port;
    },
    // insert field by id
    insertFieldById(jsonData, tableId, field) {
      for (let i = 0; i < jsonData.length; i++) {
        if (jsonData[i].shape !== "er-rect") {
          continue;
        }
        let table = jsonData[i];
        if (tableId != table.id) {
          continue;
        }

        this.insertFieldToTable(field, table);
        return;
      }
    },
    // 根据索引插入字段信息
    insertFieldByIndex(jsonData, tableIndex, field) {
      if (tableIndex >= jsonData.length) {
        return;
      }

      if (jsonData[tableIndex].shape !== "er-rect") {
        return;
      }

      let table = jsonData[tableIndex];

      this.insertFieldToTable(field, table);
    },
    //将字段插入表中
    insertFieldToTable(field, table) {
      // if field exists, then do nothing and return
      for (let j = 0; j < table.ports.length; j++) {
        if (field.id == table.ports[j].id) {
          return;
        }
      }

      // insert field info
      let fieldType = field.columnType;
      if (field.columnLength > 0) {
        fieldType += "(" + field.columnLength + ")";
      }
      let port = newPort(field.id, field.name, fieldType);
      table.ports.push(port);
    },
    addEdge(jsonData, index, fromTableId, fromFieldId, toTableId, toFieldId) {
      console.log("addEdge", fromTableId, fromFieldId, toTableId, toFieldId);
      let edge = {
        // id: "edge_" + index,
        id: toFieldId.id, // 更改为后端传输线id
        shape: "edge",
        // toTable as source
        source: {
          cell: toTableId.toString(),
          port: toFieldId.dependentId.toString()
        },
        // fromTable as target
        target: {
          cell: fromTableId.toString(),
          port: fromFieldId.toString()
        },
        attrs: {
          line: {
            stroke: "#A8C0E1", //"#A2B1C3"
            strokeWidth: 2
          }
        },
        zIndex: 0
      };
      jsonData.push(edge);
    },
    // 根据字段ID获取表信息
    getTableByField(jsonData, fieldId) {
      for (let i = 0; i < jsonData.length; i++) {
        if (jsonData[i].shape !== "er-rect") {
          continue;
        }
        let table = jsonData[i];
        for (let j = 0; j < table.ports.length; j++) {
          let field = table.ports[j];
          if (field.id == fieldId) {
            return table;
          }
        }
      }
      return null;
    },
    getTableIndexById(jsonData, id) {
      for (let i = 0; i < jsonData.length; i++) {
        if (jsonData[i].shape !== "er-rect") {
          continue;
        }
        let table = jsonData[i];
        if (table.id == id) {
          return i;
        }
      }
      return null;
    },
    // 根据字段ID获取原始数据中的字段信息
    getTableFromSource(data, fieldId) {
      for (let i = 0, sources = data.sources.length; i < sources; i++) {
        let dataSource = data.sources[i];
        for (let j = 0, tables = dataSource.children.length; j < tables; j++) {
          let table = dataSource.children[j];
          for (let k = 0, fields = table.children.length; k < fields; k++) {
            let field = table.children[k];
            if (field.id == fieldId.dependentId) {
              return table;
            }
          }
        }
      }
      console.log("getTableFromSource", data, fieldId);
      return null;
    },
    // 根据表ID获取原始数据中的表信息
    getSourceTableFromId(data, tableId) {
      for (let i = 0, sources = data.sources.length; i < sources; i++) {
        let dataSource = data.sources[i];
        for (let j = 0, tables = dataSource.children.length; j < tables; j++) {
          let table = dataSource.children[j];
          if (table.id == tableId) {
            return table;
          }
        }
      }
      return null;
    },
    // 根据字段ID获取原始数据中的字段信息
    getFieldFromSourceTable(table, fieldId) {
      for (let k = 0, fields = table.children.length; k < fields; k++) {
        let field = table.children[k];
        if (field.id == fieldId.dependentId) {
          return field;
        }
      }
      return null;
    },
    // 根据字段index获取原始数据中的字段信息
    getFieldIndexFromTable(table, fieldId) {
      for (let k = 0, fields = table?.children.length; k < fields; k++) {
        let field = table.children[k];
        if (field.id == fieldId.dependentId) {
          return k;
        }
      }
      return null;
    },
    removeNoRelationTable(jsonData) {
      let data = [];
      jsonData.forEach(item => {
        if (item.shape === "edge") {
          data.push(item);
        } else {
          if (item.outPorts > 0 || item.inPorts > 0) {
            data.push(item);
          }
        }
      });
      return data;
    },
    //删除没有连接的ports
    removePortsWithoutEdge(node) {
      let nodeData = node.store.data;
      if (nodeData.outPorts == 0 && nodeData.inPorts == 0) {
        node.removePorts(null);
        return;
      }
      if (nodeData.outPortList.length == 0) {
        console.log("removePortsWithoutEdge: outPortList length is zero.");
        return;
      }
      //删除没有连接的port
      for (let i = nodeData.outPortList.length - 1; i >= 0; i--) {
        if (nodeData.outPortList[i] + nodeData.inPortList[i] == 0) {
          node.removePortAt(i);
        }
      }
    },
    // 添加不带边的表字段
    addTableFieldsWithoutEdge(node) {
      let nodeData = node.store.data;
      let table = this.getSourceTableFromId(this.data, node.id);
      //add ports info
      for (let k = 0, fields = table.children.length; k < fields; k++) {
        let field = table.children[k];
        //去掉表头和分隔栏
        if (
          field.id > 0 &&
          field.columnType != null &&
          field.columnLength != null
        ) {
          //对于没有连接的port，在相应的位置进行插入
          if (nodeData.outPortList[k] + nodeData.inPortList[k] == 0) {
            let port = this.newPort(field);
            node.insertPort(k, port);
          }
        }
      }
      console.log("addTableFields OK: ", node);
    },
    //恢复显示所有ports
    restorePorts(node) {
      let nodeData = node.store.data;
      if (nodeData.outPorts == 0 && nodeData.inPorts == 0) {
        this.addTableFields(node);
        return;
      }
      this.addTableFieldsWithoutEdge(node);
    },
    //对输入的mapdata进行解析
    parseMapData(data, showAllTables, showAllColumns) {
      console.log("parseMapData: ", data);
      if (data.sources == null) {
        return;
      }
      let jsonData = [];

      //add nodes: tables
      for (let i = 0, sources = data.sources.length; i < sources; i++) {
        let dataSource = data.sources[i];
        console.log("DataSource: ", dataSource);
        for (let j = 0, tables = dataSource.children.length; j < tables; j++) {
          let table = dataSource.children[j];
          this.addTable(jsonData, table, showAllColumns);
        }
      }
      //add edges: relations
      let edges = 0;
      for (let i = 0, sources = data.sources.length; i < sources; i++) {
        let dataSource = data.sources[i];
        for (let j = 0, tables = dataSource.children.length; j < tables; j++) {
          let table = dataSource.children[j];
          let toTableIndex = this.getTableIndexById(jsonData, table.id);
          for (let k = 0, fields = table.children.length; k < fields; k++) {
            let field = table.children[k];
            //根据pointTo和verified添加边节点列表
            /*if (field.id > 0 && field.pointTo.length > 0 && field.verify) {
              for (let l = 0; l < field.pointTo.length; l++) {
                let fromTable = this.getTableFromSource(data, field.pointTo[l]);
                let fromFieldIndex = this.getFieldIndexFromTable(
                  fromTable,
                  field.pointTo[l]
                );
                let fromTableIndex = this.getTableIndexById(
                  jsonData,
                  fromTable.id
                );
                //如果不显示所有列时，在此处插入字段
                if (showAllColumns == false) {
                  this.insertFieldByIndex(jsonData, toTableIndex, field);
                  let fromField = this.getFieldFromSourceTable(
                    fromTable,
                    field.pointTo[l]
                  );
                  this.insertFieldByIndex(jsonData, fromTableIndex, fromField);
                }

                this.addEdge(
                  jsonData,
                  edges++,
                  table.id,
                  field.id,
                  fromTable.id,
                  field.pointTo[l]
                );
                jsonData[fromTableIndex].outPorts++;
                jsonData[fromTableIndex].outPortList[fromFieldIndex]++;
                jsonData[toTableIndex].inPorts++;
                jsonData[toTableIndex].inPortList[k]++;
              }
            }*/
            if (field.id > 0 && field.children.length > 0 && field.verified) {
              //
              for (let l = 0; l < field.children.length; l++) {
                let fromTable = this.getTableFromSource(
                  data,
                  field.children[l]
                );
                console.log(
                  "根据字段ID获取原始数据中的字段信息",
                  "fromTable:",
                  fromTable,
                  "field",
                  field
                );
                let fromFieldIndex = this.getFieldIndexFromTable(
                  fromTable,
                  field.children[l]
                );
                let fromTableIndex = this.getTableIndexById(
                  jsonData,
                  fromTable.id
                );
                //如果不显示所有列时，在此处插入字段
                if (showAllColumns == false) {
                  this.insertFieldByIndex(jsonData, toTableIndex, field);
                  let fromField = this.getFieldFromSourceTable(
                    fromTable,
                    field.children[l]
                  );
                  this.insertFieldByIndex(jsonData, fromTableIndex, fromField);
                }

                this.addEdge(
                  jsonData,
                  edges++,
                  table.id,
                  field.id,
                  fromTable.id,
                  field.children[l]
                );
                jsonData[fromTableIndex].outPorts++;
                jsonData[fromTableIndex].outPortList[fromFieldIndex]++;
                jsonData[toTableIndex].inPorts++;
                jsonData[toTableIndex].inPortList[k]++;
              }
            }
          }
        }
      }
      //if not show all tables, then remove the talbes without relation or edge.
      if (!showAllTables) {
        jsonData = this.removeNoRelationTable(jsonData);
      }
      return jsonData;
    },
    async loadRdbLineage(showAllTables, showAllColumns) {
      if (this.data == null) {
        return;
      }

      if (this.dataType == "MapData") {
        console.log("Enter parse MapData: ", this.data);
        //不显示所有表，只显示有血缘关系的表和列
        this.jsonData = this.parseMapData(
          this.data,
          showAllTables,
          showAllColumns
        );
        console.log("The jsonData parsed: ", this.jsonData);
      }

      if (this.jsonData == null) {
        return;
      }

      var cells = [];
      console.log("jsonData: ", this.jsonData);
      this.jsonData.forEach(item => {
        if (item.shape === "edge") {
          cells.push(this.graph.createEdge(item));
        } else {
          var node = this.graph.createNode(item);
          //set fold flag
          // setFoldVisible(node, showAllColumns == true);
          // console.log("处理后的node", node);
          cells.push(node);
        }
      });
      this.graph.resetCells(cells);

      //自动布局
      if (showAllColumns == true) {
        layoutAutoDagre(this.graph, false);
      } else {
        layoutAutoDagre(this.graph, true);
      }

      this.graph.zoomToFit({ padding: 10, maxScale: 1 });
    }
  },
  mounted() {
    this.initialGraph();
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
  position: relative;
}

#graph-container-wrap {
  position: relative;
  width: 100%;
  height: calc(100% - 40px);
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
  flex: 1;
  width: 100%;
  height: 100%;
  overflow: hidden;
}

.x6-graph-scroller {
  flex: 1;
}
</style>
