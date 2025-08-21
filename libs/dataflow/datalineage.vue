<script setup>
import { FunctionExt } from '@antv/x6-v1'
import { nextTick, onMounted, reactive, ref, watch } from 'vue'
import RightDrawer from './components/RightDrawer'
import Toolbar from './components/toolbar.vue'
import { initGraph, initStencil, loadStencil } from './Graph/initGraph.js'
import '@antv/x6-vue-shape'

// 响应式数据
const widgetLeft = ref(null)
const graph = ref({ type: Object })
const canUndo = ref(true)
const canRedo = ref(false)
const type = ref('grid')
const selectCell = ref(null)
const showTips = ref(false)
const isHidden = ref(false)
const isHiddenR = ref(false)
const activeNames = ref('1')
const colorInfo = ref([])

const grid = reactive({
  // 网格设置
  size: 10, // 网格大小 10px
  visible: true, // 渲染网格背景
  type: 'mesh',
  args: {
    color: '#D0D0D0',
    thickness: 1, // 网格线宽度/网格点大小
    factor: 10,
  },
})

const data = {}

// 方法
function initialGraph(routerType) {
  graph.value = initGraph({
    hasGrid: true,
    hasMinimap: true,
    hasHistory: true,
    hasShortcut: true,
    hasStencil: true,
    enableSelecting: true,
    erRouter: routerType, // 不能设置为 true
    scroller: true,
    editMode: true,
    rubberbandSelecting: true, //
  })
  if (data) {
    graph.value.fromJSON(data)
  }
  graph.value.history.on('change', () => {
    canUndo.value = graph.value.history.canUndo()
    canRedo.value = graph.value.history.canRedo()
  })

  // 解决设置对齐线snapline:true导致多个节点同时拖动时，节点的位置会乱跑
  graph.value.on('node:move', () => {
    if (
      graph.value.getSelectedCells()
      && graph.value.getSelectedCells().length > 1
    ) {
      graph.value.disableSnapline()
    }
    else {
      graph.value.enableSnapline()
    }
  })

  // 鼠标移入移出节点，移入处理在initGraph.js初始化中已处理
  graph.value.on(
    'node:mouseenter',
    FunctionExt.debounce(() => {
      const container = document.getElementById('graph-container')
      const ports = container.querySelectorAll('.x6-port-body')
      showPorts(ports, true)
    }),
    500,
  )
  // 移出不显示ports
  graph.value.on('node:mouseleave', () => {
    const container = document.getElementById('graph-container')
    const ports = container.querySelectorAll('.x6-port-body')
    showPorts(ports, false)
  })

  // 选择画布不显示ports
  graph.value.on('click', () => {
    const container = document.getElementById('graph-container')
    const ports = container.querySelectorAll('.x6-port-body')
    showPorts(ports, false)
  })

  // 鼠标移入移出边，支持调整箭头
  graph.value.on('edge:mouseenter', ({ cell }) => {
    cell.addTools([
      {
        name: 'source-arrowhead',
        args: {
          attrs: {
            fill: '#ccc',
          },
        },
      },
      {
        name: 'target-arrowhead',
        args: {
          attrs: {
            fill: 'red',
          },
        },
      },
      {},
    ])
    if (cell.isEdge()) {
      cell.attr('line/strokeWidth', 4) // 设置边的线条宽度为4
    }
  })
  graph.value.on('edge:mouseleave', ({ cell }) => {
    cell.removeTools()
    if (cell.isEdge()) {
      cell.attr('line/strokeWidth', 2) // 设置边的线条宽度为2
    }
  })

  graph.value.on('blank:click', () => {
    type.value = 'grid'
  })
  graph.value.on('cell:click', ({ cell }) => {
    type.value = cell.isNode() ? 'node' : 'edge'
  })
  graph.value.on('selection:changed', (args) => {
    args.added.forEach((cell) => {
      selectCell.value = cell
      if (cell.isEdge()) {
        cell.isEdge() && cell.attr('line/strokeDasharray', 5) // 虚线蚂蚁线
        cell.addTools([
          {
            name: 'vertices',
            args: {
              padding: 4,
              attrs: {
                strokeWidth: 0.1,
                stroke: '#2d8cf0',
                fill: '#ffffff',
              },
            },
          },
        ])
      }
    })
    args.removed.forEach((cell) => {
      cell.isEdge() && cell.attr('line/strokeDasharray', 0) // 正常线
      cell.removeTools()
    })
  })
}

function showPorts(ports, show) {
  for (let i = 0, len = ports.length; i < len; i = i + 1) {
    ports[i].style.visibility = show ? 'visible' : 'hidden'
  }
}

// 拖拽生成正方形或者圆形
// const startDrag = (type, e) => {
//   startDragToGraph(graph.value, type, e)
// }

// 删除节点
function deleteNode() {
  const cell = graph.value.getSelectedCells()
  graph.value.removeCells(cell)
  type.value = 'grid'
}

function hideDiv() {
  isHidden.value = !isHidden.value
}

function hideDivRight() {
  isHiddenR.value = !isHiddenR.value
}

function getcolorInfoFn(list) {
  colorInfo.value = list
}

// 监听器
watch(selectCell, (newVal) => {
  if (newVal) {
    try {
      // 确保selectCell是一个有效的对象
      if (typeof newVal === 'string') {
        selectCell.value = JSON.parse(newVal)
      }
    }
    catch (error) {
      console.error('selectCell解析错误:', error)
      selectCell.value = null
    }
  }
}, { immediate: true })

// 生命周期
onMounted(() => {
  initialGraph(false)
  // 注：window.onresize只能在项目内触发1次
  window.onresize = function windowResize() {
    // 通过捕获系统的onresize事件触发我们需要执行的事件
    const container = document.getElementById('graph-container-wrap')
    const containerStyle = document.defaultView.getComputedStyle(container)

    const graphElement = document.getElementById('graph-container')
    graphElement.style.width = containerStyle.width - 500
    graphElement.style.height = containerStyle.height

    // 解决问题：窗口放大时，x6-graph-scroller的大小不会调整
    const elements = document.getElementsByClassName('x6-graph-scroller')
    for (let i = 0; i < elements.length; i++) {
      elements[i].style.width = graphElement.style.width
      elements[i].style.height = graphElement.style.height
    }
  }
  setTimeout(() => {
    showTips.value = true
    const stencil = initStencil(graph.value)
    loadStencil(graph.value, stencil)
  }, 1000)
  setTimeout(() => {
    showTips.value = false
  }, 5000)
  nextTick(() => {
    if (widgetLeft.value) {
      widgetLeft.value.style.width = '270px'
    }
  })
})
</script>

<template>
  <div id="container">
    <div id="tooltip" class="custom-tooltip" />
    <Toolbar
      :drawer-type="type"
      :select-cell="selectCell"
      :graph="graph"
      :grid="grid"
      :can-undo="canUndo"
      :can-redo="canRedo"
      @delete-node="deleteNode"
      @getcolor-info-fn="getcolorInfoFn"
    />
    <div class="warp-group">
      <div ref="widgetLeft" class="widget-left" :class="{ collapse: isHidden }">
        <div id="stencil" />
        <div class="flat_icon" @click="hideDiv">
          <img src="./assets/images/zuoce.png" alt="" />
        </div>
      </div>
      <div id="graph-container-wrap">
        <div id="graph-container" />
      </div>
      <div class="widget-right" :class="{ 'hidden-right': isHiddenR }">
        <RightDrawer
          class="right_drawer"
          :drawer-type="type"
          :select-cell="selectCell"
          :graph="graph"
          :grid="grid"
          @delete-node="deleteNode"
        />
        <div class="flat_icon" @click="hideDivRight">
          <img src="./assets/images/youce.png" alt="" />
        </div>
      </div>
      <div v-if="colorInfo.length" class="widget-bottom">
        <div class="widget-bottom-box">
          <el-collapse v-model="activeNames">
            <el-collapse-item title="全局场景" name="1">
              <div class="dataItem-box">
                <div
                  v-for="(item, index) in colorInfo"
                  :key="index"
                  class="dataItem"
                >
                  <span
                    class="dataItem-color"
                    :style="{ background: item.color }"
                  />
                  <span class="dataItem-content">{{ item.infoName }}</span>
                </div>
              </div>
            </el-collapse-item>
          </el-collapse>
        </div>
      </div>
    </div>
  </div>
</template>

<style lang="scss" scoped>
#graph-container-wrap {
  position: relative;
  // width: 100%;
  // height: 100vh;
  height: 82vh;
  display: flex;
  // margin: 24px 28px 0;

  .operating {
    position: absolute;
    top: 0;
    z-index: 10000;
    background-color: #ffffff;
    padding: 20px 10px;
    box-shadow: 1px 1px 4px 0 #0a0a0a2e;
  }
}

#stencil {
  // width: 18vw;
  height: 100%;
  overflow: scroll;
  // width: 300px;
  // height: 100%;
  // position: relative;
  border-right: 1px solid #dfe3e8;
  box-shadow: 0px 1px 4px 0px rgba(0, 0, 0, 0.1);
  // margin: 24px 0 0 28px;
  // position: relative;
}

#graph-container {
  flex: 1;
  width: 100%;
  height: 100%;
}

.x6-graph-scroller {
  flex: 1;
}

:deep(.x6-widget-stencil-content) {
  height: calc(100% - 40px);
  overflow: auto;
}

:deep(.x6-widget-stencil-content::-webkit-scrollbar) {
  // background: red !important;
  display: none;
  // overflow: scroll;
}

:deep(.x6-widget-stencil-content::-webkit-scrollbar-thumb) {
  width: 6px;
  border-radius: 10px;
}

:deep(.x6-graph-scroller::-webkit-scrollbar) {
  display: none !important; /* Chrome、Safari和Opera浏览器不显示滚动条 */
}

.right_drawer {
  flex: 1;
  height: 100%;
  // width: 300px;
  border-left: 1px solid #eee;
  background: #fff;
  box-shadow: 0px 1px 4px 0px rgba(0, 0, 0, 0.1);
  overflow-y: auto;
  overflow-x: hidden;
}

.custom-tooltip {
  position: absolute;
  background-color: rgba(0, 0, 0, 0.65);
  color: #fff;
  padding: 12px;
  border-radius: 4px;
  // border: 1px solid #ccc;
  box-shadow: 0px 1px 16px rgba(0, 0, 0, 0.13);
  display: none;
  pointer-events: none;
  z-index: 999;
  max-width: 200px;
  white-space: normal;
  word-break: break-all;
}

.warp-group {
  // margin: 0px 28px;
  position: relative;

  .widget-left {
    position: absolute;
    top: 0;
    left: 0;
    // width: 18vw;
    height: 100%;
    z-index: 1;
    background: #fff;
    transition: transform 0.3s ease;

    .flat_icon {
      position: absolute;
      top: 86px;
      right: -12px;
      background: #ffffff;
      border-radius: 12px;
      cursor: pointer;
    }
  }

  .collapse {
    transform: translateX(-100%);
  }
}

.widget-right {
  position: absolute;
  top: 0;
  right: 0;
  height: 100%;
  z-index: 999;
  background: #fff;
  transition: transform 0.3s ease;

  .flat_icon {
    position: absolute;
    top: 86px;
    left: -12px;
    background: #ffffff;
    border-radius: 12px;
    cursor: pointer;
  }
}

.hidden-right {
  transform: translateX(100%);
}

.widget-bottom {
  position: absolute;
  bottom: 200px;
  left: 0;
  width: 100%;
  // height: 220px;
  // background: red;
  .widget-bottom-box {
    width: 50%;
    // height: 220px;
    background: #fff;
    margin: 0 auto;
  }
}

.dataItem-box {
  display: grid;
  grid-template-columns: 1fr 1fr;
}

.dataItem {
  background: #f6f8ff;
  display: flex;
  line-height: 24px;
  margin: 12px;
  border-radius: 4px;

  .dataItem-color {
    display: inline-block;
    height: 6px;
    width: 50px;
    border-radius: 4px;
    // background: red;
    margin-top: 9px;
    margin: 9px 20px 0 0;
  }
}

:deep(.el-collapse-item__header) {
  padding-left: 12px !important;
}
</style>
