import { t } from '@/utils'
import { Addon, Graph, Shape } from '@antv/x6-v1'
import insertCss from 'insert-css'
import '@antv/x6-vue-shape'

'use strict'
var __assign
  = (this && this.__assign)
  || function () {
    __assign
      = Object.assign
      || function (t) {
        for (var s, i = 1, n = arguments.length; i < n; i++) {
          s = arguments[i]
          for (let p in s) {
            if (Object.prototype.hasOwnProperty.call(s, p)) {
              t[p] = s[p]
            }
          }
        }
        return t
      }
    return __assign.apply(this, arguments)
  }

const ER_TABLE_WIDTH = 200
const ER_COLUMN_HEIGHT = 24
let dataFlowConfig = null
let editMode = false // 控制编辑状态portBody => magnet: editMode

const magnetAvailabilityHighlighter = {
  name: 'stroke',
  args: {
    padding: 0,
    width: 1,
    attrs: {
      stroke: '5F95FF3F',
      strokeWidth: 1,
      // fill: "#fff",  // 不能设置fill，否则会覆盖区域全部文本
      style: {
        // visibility: "hidden"
      },
    },
  },
}

const routerList = [
  {
    name: 'manhattan',
    args: {
      // 确保箭头间距
      padding: 20,
    },
  },
  {
    name: 'er',
    args: {
      offset: 25,
      direction: 'H',
    },
  },
]

function getImageUrl(name) {
  return new URL(`../assets/images/${name}`, import.meta.url).href
}

export function initGraph(params) {
  // 为了协助代码演示
  // preWork()
  if (!params) {
    params = {
      hasGrid: true,
      hasMinimap: true,
      hasHistory: true,
      hasShortcut: true,
      hasStencil: true,
      enableSelecting: true,
      showNodeSelectionBox: true,
      rubberbandSelecting: false, // 矩形框选
      erRouter: false,
      scroller: false,
    }
  }

  editMode = params.editMode

  // #region 初始化画布
  let graph = new Graph({
    /* panning: { // 按下ctrl才能拖拽
      enabled: true,
      modifiers: "ctrl"
    }, */
    container: document.getElementById('graph-container'),
    grid: params.hasGrid,
    history: params.hasHistory, // 画布撤销/重做能力
    scroller: {
      enabled: params.scroller,
    },
    autoResize: true,
    minimap: {
      enabled: params.hasMinimap,
      container: document.getElementById('minimap-container'),
    },
    mousewheel: {
      enabled: true,
      zoomAtMousePosition: true,
      modifiers: ['ctrl', 'meta'],
      minScale: 0.2,
      maxScale: 5,
    },
    connecting: {
      router: params.erRouter == false ? routerList[0] : routerList[1],
      connector: {
        name: 'rounded',
        args: {
          radius: 8,
        },
      },
      // anchor: "center",
      // connectionPoint: "anchor",
      allowBlank: false,
      snap: {
        radius: 20,
      },
      highlight: true,
      validateMagnet({ magnet }) {
        return magnet.getAttribute('port-group') !== 'in'
      },
      createEdge() {
        return new Shape.Edge({
          attrs: {
            line: {
              stroke: '#A2B1C3',
              strokeWidth: 2,
              targetMarker: {
                name: 'block',
                width: 12,
                height: 8,
              },
            },
          },
          zIndex: 0,
        })
      },
      validateConnection(_a) {
        // 不区分输入输出链接桩
        let targetMagnet = _a.targetMagnet
        return !!targetMagnet
        // // 只能从输出链接桩创建连接
        // if (
        //   !_a.sourceMagnet ||
        //   _a.sourceMagnet.getAttribute("port-group") === "in"
        // ) {
        //   return false;
        // }

        // // 只能连接到输入链接桩
        // if (
        //   !_a.targetMagnet ||
        //   _a.targetMagnet.getAttribute("port-group") !== "in"
        // ) {
        //   return false;
        // }

        // return true;
      },
    },
    highlighting: {
      magnetAvailable: magnetAvailabilityHighlighter,
      magnetAdsorbed: {
        name: 'stroke',
        args: {
          attrs: {
            // fill: "#5F95FF", // 解决不能显示文本的问题
            stroke: '#5F95FF',
          },
        },
      },
    },
    resizing: params.enableSelecting,
    rotating: params.enableSelecting,
    selecting: {
      enabled: params.enableSelecting,
      rubberband: params.rubberbandSelecting,
      showNodeSelectionBox: params.showNodeSelectionBox,
    },
    interacting: params.enableSelecting, // 不允许交互操作，移动节点、边等
    snapline: true,
    keyboard: true,
    clipboard: true,
  })

  let showPorts = function (node, ports, visible) {
    // 这里的操作解决历史栈异常的问题
    graph.history.disable()
    ports.forEach((port) => {
      node.setPortProp(
        port.id,
        'attrs/circle/style/visibility',
        visible === true ? 'visible' : 'hidden',
      )
    })
    graph.history.enable()
  }

  graph.on('node:mouseenter', ({ e, node, view }) => {
    // 不显示所有ports，而是显示当前选中的节点的ports
    let selectedPorts = node != null ? node.getPorts() : null
    if (params.showNodeSelectionBox == true) {
      showPorts(node, selectedPorts, true)
    }
    else {
      showPorts(node, selectedPorts, false)
    }
  })

  graph.on('node:mouseleave', ({ e, node, view }) => {
    let selectedPorts = node != null ? node.getPorts() : null
    showPorts(node, selectedPorts, false)
  })
  // #endregion

  // #region 初始化图形
  let ports = {
    groups: {
      top: {
        position: 'top',
        attrs: {
          circle: {
            r: 4,
            magnet: true,
            stroke: '#5F95FF',
            strokeWidth: 1,
            fill: '#fff',
            style: {
              visibility: 'hidden',
            },
          },
        },
      },
      right: {
        position: 'right',
        attrs: {
          circle: {
            r: 4,
            magnet: true,
            stroke: '#5F95FF',
            strokeWidth: 1,
            fill: '#fff',
            style: {
              visibility: 'hidden',
            },
          },
        },
      },
      bottom: {
        position: 'bottom',
        attrs: {
          circle: {
            r: 4,
            magnet: true,
            stroke: '#5F95FF',
            strokeWidth: 1,
            fill: '#fff',
            style: {
              visibility: 'hidden',
            },
          },
        },
      },
      left: {
        position: 'left',
        attrs: {
          circle: {
            r: 4,
            magnet: true,
            stroke: '#5F95FF',
            strokeWidth: 1,
            fill: '#fff',
            style: {
              visibility: 'hidden',
            },
          },
        },
      },
    },
    items: [
      {
        group: 'top',
      },
      {
        group: 'right',
      },
      {
        group: 'bottom',
      },
      {
        group: 'left',
      },
    ],
  }

  // #region 快捷键与事件
  // copy cut paste
  if (params.hasShortcut == true) {
    defineShortcut(graph)
  }

  // 注册节点
  registerNodes(ports)

  // 注册port layout
  registerPortLayout()

  // // #region 初始化 stencil
  // var stencil;
  // if (params.hasStencil == true) {
  //   stencil = initStencil(graph);
  // }
  // // #endregion

  // //加载面板控件
  // if (params.hasStencil == true) {
  //   loadStencil(graph, stencil);
  // }

  return graph
}

function registerPortLayout() {
  // 注册ER的port位置
  Graph.registerPortLayout(
    'erPortPosition',
    (portsPositionArgs) => {
      return portsPositionArgs.map((_, index) => {
        return {
          position: {
            x: 0,
            y: (index + 1) * ER_COLUMN_HEIGHT,
          },
          angle: 0,
        }
      })
    },
    true,
  )
}

// 定义快捷键
function defineShortcut(graph) {
  graph.bindKey(['meta+c', 'ctrl+c'], () => {
    let cells = graph.getSelectedCells()
    if (cells.length) {
      graph.copy(cells)
    }
    return false
  })
  graph.bindKey(['meta+x', 'ctrl+x'], () => {
    let cells = graph.getSelectedCells()
    if (cells.length) {
      graph.cut(cells)
    }
    return false
  })
  graph.bindKey(['meta+v', 'ctrl+v'], () => {
    if (!graph.isClipboardEmpty()) {
      let cells = graph.paste({ offset: 32 })
      graph.cleanSelection()
      graph.select(cells)
    }
    return false
  })
  // undo redo
  graph.bindKey(['meta+z', 'ctrl+z'], () => {
    if (graph.history.canUndo()) {
      graph.history.undo()
    }
    return false
  })
  graph.bindKey(['meta+shift+z', 'ctrl+shift+z'], () => {
    if (graph.history.canRedo()) {
      graph.history.redo()
    }
    return false
  })
  // select all
  graph.bindKey(['meta+a', 'ctrl+a'], () => {
    let nodes = graph.getNodes()
    if (nodes) {
      graph.select(nodes)
    }
  })
  // delete
  graph.bindKey(['backspace', 'delete'], () => {
    let cells = graph.getSelectedCells()
    if (cells.length) {
      graph.removeCells(cells)
    }
  })
  // zoom
  graph.bindKey(['ctrl+1', 'meta+1'], () => {
    let zoom = graph.zoom()
    if (zoom < 5) {
      graph.zoom(0.1)
    }
  })
  graph.bindKey(['ctrl+2', 'meta+2'], () => {
    let zoom = graph.zoom()
    if (zoom > 0.2) {
      graph.zoom(-0.1)
    }
  })

  // 图层置顶
  graph.bindKey(['ctrl+alt+F', 'meta+alt+F'], () => {
    moveFront(graph)
  })

  // 图层置底
  graph.bindKey(['ctrl+alt+B', 'meta+alt+B'], () => {
    moveBack(graph)
  })
  // 图层上移
  graph.bindKey(['ctrl+alt+U', 'meta+alt+U'], () => {
    moveUp(graph)
  })
  // 图层下移
  graph.bindKey(['ctrl+alt+D', 'meta+alt+D'], () => {
    moveDown(graph)
  })
}

// 图层上移：所有选中的Cell都上移一层，除了达到最大值
export function moveUp(graph) {
  cellsMoveUp(graph.getSelectedCells())
}

export function cellsMoveUp(cells) {
  if (!cells.length) {
    return
  }
  // 获取索引
  for (let i = 0; i < cells.length; i++) {
    let index = cells[i].getZIndex()
    if (index + 1 > index) {
      cells[i].setZIndex(index + 1)
      console.log('moveUp[', i, ']: zIndex ', index, ' -> ', index + 1)
    }
  }
}

// 图层下移：所有选中的Cell都下移一层，除了达到最小值
export function moveDown(graph) {
  cellsMoveDown(graph.getSelectedCells())
}

export function cellsMoveDown(cells) {
  if (!cells.length) {
    return
  }
  // 获取索引
  for (let i = 0; i < cells.length; i++) {
    let index = cells[i].getZIndex()
    if (index - 1 < index) {
      cells[i].setZIndex(index - 1)
      console.log('moveDown[', i, ']: zIndex ', index, ' -> ', index - 1)
    }
  }
}

// 图层置顶：多个cell时，保留cell的顺序
export function moveFront(graph) {
  cellsMoveFront(graph.getSelectedCells())
}

export function cellsMoveFront(cells) {
  if (!cells.length) {
    return
  }
  else if (cells.length == 1) {
    cells[0].toFront()
    return
  }

  // 获取索引
  let cellsData = []
  for (let i = 0; i < cells.length; i++) {
    let index = cells[i].getZIndex()
    let cellData = { key: i, value: index }
    cellsData.push(cellData)
  }
  // 升序排列
  sortArray(cellsData, 'value', true)

  // 获取索引，依次置顶
  for (let j = 0; j < cellsData.length; j++) {
    let id = cellsData[j].key
    let cell = cells[id]
    let old = cell.getZIndex()
    cell.toFront()
    console.log('toFront[', id, ']: ', old, ' -> ', cell.getZIndex())
  }
}

// 图层置底：多个cell时，保留cell的顺序
export function moveBack(graph) {
  cellsMoveBack(graph.getSelectedCells())
}

export function cellsMoveBack(cells) {
  if (!cells.length) {
    return
  }
  else if (cells.length == 1) {
    cells[0].toBack()
    return
  }

  // 获取索引
  let cellsData = []
  for (let i = 0; i < cells.length; i++) {
    let index = cells[i].getZIndex()
    let cellData = { key: i, value: index }
    cellsData.push(cellData)
  }
  // 降序排列
  sortArray(cellsData, 'value', false)

  // 获取索引，依次置顶
  for (let j = 0; j < cellsData.length; j++) {
    let id = cellsData[j].key
    let cell = cells[id]
    let old = cell.getZIndex()
    cell.toBack()
    console.log('toBack[', id, ']: ', old, ' -> ', cell.getZIndex())
  }
}

/**
 * 按照数组某一项进行排序
 * @param {string} arr    排序的数组
 * @param {string} prop   排序的属性
 * @param {bool} isAscent 是否升序
 */
function sortArray(arr, fieldname, isAscent) {
  return arr.sort(sortOrder(fieldname, isAscent))
}

function sortOrder(prop, boole) {
  return (a, b) => {
    return boole ? a[prop] - b[prop] : b[prop] - a[prop]
  }
}

// 初始化流程图控件面板
export function initStencil(graph) {
  let stencil = new Addon.Stencil({
    title: '折叠全部',
    target: graph,
    stencilGraphWidth: 270,
    stencilGraphHeight: 240,
    collapsable: true,
    groups: [
      {
        title: '基础组件',
        name: 'group-General',
        graphHeight: 165,
      },
      {
        title: '数据主体',
        name: 'group-datasubject',
        graphHeight: 165,
      },
      {
        title: '数据处理',
        name: 'group-processor',
        graphHeight: 95,
      },
      {
        title: '数据收集',
        name: 'group-collect',
        graphHeight: 235,
      },
      {
        title: '应用',
        name: 'group-usage',
        graphHeight: 95,
      },
      {
        title: '存储和处置',
        name: 'group-storage',
        graphHeight: 165,
        collapsed: true,
      },
      {
        title: '基础流程图',
        name: 'group-basic',
        graphHeight: 320,
        collapsed: true,
      },
    ],
    layoutOptions: {
      columns: 3,
      columnWidth: 80,
      rowHeight: 75,
    },
  })

  let stencilNode = document.getElementById('stencil')
  while (stencilNode.firstChild) {
    stencilNode.removeChild(stencilNode.lastChild)
  }
  // stencil.groups.forEach(group => {
  //   group.graph.getElements().forEach(cell => {
  //     const tooltipText = t("Your Tooltip Text Here"); // 将提示信息从翻译中取得或直接写在这里
  //     cell.attr("text/title", tooltipText); // 设置鼠标悬停提示信息
  //   });
  // });

  stencilNode.appendChild(stencil.container)
  return stencil
}

// 注册节点
function registerNodes(ports) {
  Graph.registerNode(
    'custom-rect',
    {
      inherit: 'rect',
      width: 66,
      height: 36,
      attrs: {
        body: {
          strokeWidth: 1,
          stroke: '#5F95FF',
          fill: '#EFF4FF',
        },
        text: {
          fontSize: 12,
          fill: '#262626',
        },
      },
      ports: __assign({}, ports),
    },
    true,
  )
  Graph.registerNode(
    'custom-polygon',
    {
      inherit: 'polygon',
      width: 66,
      height: 36,
      attrs: {
        body: {
          strokeWidth: 1,
          stroke: '#5F95FF',
          fill: '#EFF4FF',
        },
        text: {
          fontSize: 12,
          fill: '#262626',
        },
      },
      ports: __assign(__assign({}, ports), {
        items: [
          {
            group: 'top',
          },
          {
            group: 'bottom',
          },
        ],
      }),
    },
    true,
  )
  Graph.registerNode(
    'custom-circle',
    {
      inherit: 'circle',
      width: 45,
      height: 45,
      attrs: {
        body: {
          strokeWidth: 1,
          stroke: '#5F95FF',
          fill: '#EFF4FF',
        },
        text: {
          fontSize: 12,
          fill: '#262626',
        },
      },
      ports: __assign({}, ports),
    },
    true,
  )

  Graph.registerNode(
    'custom-cylinder',
    {
      inherit: 'cylinder',
      width: 66,
      height: 45,
      attrs: {
        top: {
          strokeWidth: 1,
          stroke: '#5F95FF',
          fill: '#EFF4FF',
        },
        body: {
          strokeWidth: 1,
          stroke: '#5F95FF',
          fill: '#EFF4FF',
          fillOpacity: 0.8,
        },
        text: {
          fontSize: 12,
          fill: '#262626',
        },
      },
      ports: __assign({}, ports),
    },
    true,
  )

  Graph.registerNode(
    'custom-image',
    {
      inherit: 'rect',
      width: 64,
      height: 64,
      markup: [
        {
          tagName: 'rect',
          selector: 'body',
        },
        {
          tagName: 'image',
        },
        {
          tagName: 'text',
          selector: 'label',
        },
        {
          tagName: 'text',
          selector: 'text',
        },
      ],
      attrs: {
        body: {
          // stroke: "#7395D3", // "#5F95FF",
          // fill: "#12519A" //"#5F95FF"
          stroke: '#F4F5FA', // "#5F95FF",
          fill: '#F4F5FA', // "#5F95FF"
        },
        image: {
          width: 32,
          height: 32,
          refX: 16,
          refY: 8,
        },
        label: {
          refX: 10,
          refY: 2,
          textAnchor: 'left',
          textVerticalAnchor: 'top',
          fontSize: 12,
          fontWeight: 600,
          fill: '#f0f0f0',
        },
        text: {
          refY: '70%',
          textAnchor: 'middle',
          textVerticalAnchor: 'top',
          fontSize: 11,
          fill: '#262626',
        },
      },
      ports: __assign({}, ports),
    },
    true,
  )
  Graph.registerNode(
    'lane',
    {
      inherit: 'rect',
      markup: [
        {
          tagName: 'rect',
          selector: 'body',
        },
        {
          tagName: 'rect',
          selector: 'name-rect',
        },
        {
          tagName: 'text',
          selector: 'name-text',
        },
      ],
      attrs: {
        'body': {
          fill: '#FFF',
          stroke: '#5F95FF',
          strokeWidth: 1,
          width: 50,
          height: 20,
        },
        'name-rect': {
          width: 50,
          height: 10,
          fill: '#5F95FF',
          stroke: '#fff',
          strokeWidth: 1,
          x: -1,
        },
        'name-text': {
          ref: 'name-rect',
          refY: 0.5,
          refX: 0.5,
          textAnchor: 'middle',
          fontWeight: 'bold',
          fill: '#fff',
          fontSize: 12,
        },
      },
    },
    true,
  )

  Graph.registerNode(
    'lane-rect',
    {
      inherit: 'rect',
      width: 100,
      height: 60,
      attrs: {
        body: {
          strokeWidth: 1,
          stroke: '#5F95FF',
          fill: '#EFF4FF',
        },
        text: {
          fontSize: 12,
          fill: '#262626',
        },
      },
    },
    true,
  )

  Graph.registerNode(
    'lane-polygon',
    {
      inherit: 'polygon',
      width: 80,
      height: 80,
      attrs: {
        body: {
          strokeWidth: 1,
          stroke: '#5F95FF',
          fill: '#EFF4FF',
          refPoints: '0,10 10,0 20,10 10,20',
        },
        text: {
          fontSize: 12,
          fill: '#262626',
        },
      },
    },
    true,
  )

  Graph.registerEdge(
    'lane-edge',
    {
      inherit: 'edge',
      attrs: {
        line: {
          stroke: '#A2B1C3',
          strokeWidth: 2,
        },
      },
      label: {
        attrs: {
          label: {
            fill: '#A2B1C3',
            fontSize: 12,
          },
        },
      },
    },
    true,
  )

  // #region 注册UML组件
  Graph.registerNode(
    'class',
    {
      inherit: 'rect',
      markup: [
        {
          tagName: 'rect',
          selector: 'body',
        },
        {
          tagName: 'rect',
          selector: 'name-rect',
        },
        {
          tagName: 'rect',
          selector: 'attrs-rect',
        },
        {
          tagName: 'rect',
          selector: 'methods-rect',
        },
        {
          tagName: 'text',
          selector: 'name-text',
        },
        {
          tagName: 'text',
          selector: 'attrs-text',
        },
        {
          tagName: 'text',
          selector: 'methods-text',
        },
      ],
      attrs: {
        'rect': {
          width: 160,
        },
        'body': {
          stroke: '#fff',
        },
        'name-rect': {
          fill: '#5f95ff',
          stroke: '#fff',
          strokeWidth: 0.5,
        },
        'attrs-rect': {
          fill: '#eff4ff',
          stroke: '#fff',
          strokeWidth: 0.5,
        },
        'methods-rect': {
          fill: '#eff4ff',
          stroke: '#fff',
          strokeWidth: 0.5,
        },
        'name-text': {
          ref: 'name-rect',
          refY: 0.5,
          refX: 0.5,
          textAnchor: 'middle',
          fontWeight: 'bold',
          fill: '#fff',
          fontSize: 12,
        },
        'attrs-text': {
          ref: 'attrs-rect',
          refY: 0.5,
          refX: 5,
          textAnchor: 'left',
          fill: 'black',
          fontSize: 10,
        },
        'methods-text': {
          ref: 'methods-rect',
          refY: 0.5,
          refX: 5,
          textAnchor: 'left',
          fill: 'black',
          fontSize: 10,
        },
      },
      propHooks(meta) {
        const { name, attributes, methods, ...others } = meta

        if (!(name && attributes && methods)) {
          return meta
        }

        const rects = [
          { type: 'name', text: name },
          { type: 'attrs', text: attributes },
          { type: 'methods', text: methods },
        ]

        let offsetY = 0
        rects.forEach((rect) => {
          const height = rect.text.length * 12 + 16
          ObjectExt.setByPath(
            others,
            `attrs/${rect.type}-text/text`,
            rect.text.join('\n'),
          )
          ObjectExt.setByPath(others, `attrs/${rect.type}-rect/height`, height)
          ObjectExt.setByPath(
            others,
            `attrs/${rect.type}-rect/transform`,
            `translate(0,${offsetY})`,
          )
          offsetY += height
        })

        others.size = { width: 160, height: offsetY }

        return others
      },
    },
    true,
  )

  // 继承
  Graph.registerEdge(
    'extends',
    {
      inherit: 'edge',
      attrs: {
        line: {
          strokeWidth: 1,
          targetMarker: {
            name: 'path',
            d: 'M 20 0 L 0 10 L 20 20 z',
            fill: 'white',
            offsetX: -10,
          },
        },
      },
    },
    true,
  )

  // 实现
  Graph.registerEdge(
    'implement',
    {
      inherit: 'edge',
      attrs: {
        line: {
          strokeWidth: 1,
          strokeDasharray: '3,3',
          targetMarker: {
            name: 'path',
            d: 'M 20 0 L 0 10 L 20 20 z',
            fill: 'white',
            offsetX: -10,
          },
        },
      },
    },
    true,
  )

  // 组合
  Graph.registerEdge(
    'composition',
    {
      inherit: 'edge',
      attrs: {
        line: {
          strokeWidth: 1,
          sourceMarker: {
            name: 'path',
            d: 'M 30 10 L 20 16 L 10 10 L 20 4 z',
            fill: 'black',
            offsetX: -10,
          },
          targetMarker: {
            name: 'path',
            d: 'M 6 10 L 18 4 C 14.3333 6 10.6667 8 7 10 L 18 16 z',
            fill: 'black',
            offsetX: -5,
          },
        },
      },
    },
    true,
  )

  // 聚合
  Graph.registerEdge(
    'aggregation',
    {
      inherit: 'edge',
      attrs: {
        line: {
          strokeWidth: 1,
          sourceMarker: {
            name: 'path',
            d: 'M 30 10 L 20 16 L 10 10 L 20 4 z',
            fill: 'white',
            offsetX: -10,
          },
          targetMarker: {
            name: 'path',
            d: 'M 6 10 L 18 4 C 14.3333 6 10.6667 8 7 10 L 18 16 z',
            fill: 'black',
            offsetX: -5,
          },
        },
      },
    },
    true,
  )

  // 关联
  Graph.registerEdge(
    'association',
    {
      inherit: 'edge',
      attrs: {
        line: {
          strokeWidth: 1,
          targetMarker: {
            name: 'path',
            d: 'M 6 10 L 18 4 C 14.3333 6 10.6667 8 7 10 L 18 16 z',
            fill: 'black',
            offsetX: -5,
          },
        },
      },
    },
    true,
  )

  // 注册ER节点
  Graph.registerNode(
    'er-rect',
    {
      inherit: 'rect',
      markup: [
        {
          tagName: 'rect',
          selector: 'body',
        },
        {
          tagName: 'text',
          selector: 'label',
        },
        {
          tagName: 'g',
          selector: 'btnUnfold',
          attrs: {
            class: 'btn unfold',
          },
          children: [
            // {
            //   tagName: "circle",
            //   attrs: {
            //     class: "unfold"
            //   }
            // },
            {
              tagName: 'text',
              attrs: {
                class: 'unfold',
              },
            },
          ],
        },
        {
          tagName: 'g',
          selector: 'btnFold',
          attrs: {
            class: 'btn fold',
          },
          children: [
            // {
            //   tagName: "circle",
            //   attrs: {
            //     class: "fold"
            //   }
            // },
            {
              tagName: 'text',
              attrs: {
                class: 'fold',
              },
            },
          ],
        },
      ],
      attrs: {
        'rect': {
          strokeWidth: 1,
          stroke: '#4B83CF',
          fill: '#4B83CF',
          zindex: 0,
        },
        'label': {
          fontWeight: 'bold',
          fill: '#ffffff',
          fontSize: 12,
          // 绑定click事件
          event: 'node:clickLabel',
        },
        '.btn.unfold': {
          refDx: 18,
          refY: 12,
          event: 'node:unfold',
        },
        '.btn.fold': {
          refDx: 18,
          refY: 12,
          event: 'node:fold',
        },
        // ".btn > circle": {
        //   r: 6,
        //   fill: "transparent",
        //   stroke: "#ddd",
        //   strokeWidth: 0.5
        // },
        '.btn.unfold > text': {
          fontSize: 14,
          fontWeight: 800,
          fill: '#ddd',
          x: -126,
          y: -11.6,
          fontFamily: 'Times New Roman',
          text: '+',
          style: {
            visibility: 'hidden',
          },
        },
        '.btn.fold > text': {
          fontSize: 20,
          fontWeight: 800,
          fill: '#ddd',
          x: -126,
          y: -14,
          fontFamily: 'Times New Roman',
          text: '-',
          style: {
            visibility: 'visible',
          },
        },
      },
      ports: {
        groups: {
          list: {
            markup: [
              {
                tagName: 'rect',
                selector: 'portBody',
              },
              {
                tagName: 'text',
                selector: 'portNameLabel',
              },
              {
                tagName: 'text',
                selector: 'portTypeLabel',
              },
            ],
            attrs: {
              portBody: {
                width: ER_TABLE_WIDTH,
                height: ER_COLUMN_HEIGHT,
                strokeWidth: 1,
                stroke: '#D2E1FF',
                fill: '#F7FAFF',
                zindex: 1,
                // magnet: true
                magnet: editMode, // 编辑模式下才可以连线
              },
              portNameLabel: {
                ref: 'portBody',
                refX: 10,
                refY: 6,
                fontWeight: 'bold',
                fill: '#606060',
                fontSize: 10,
              },
              portTypeLabel: {
                ref: 'portBody',
                refX: (ER_TABLE_WIDTH * 2.6) / 4,
                refY: 6,
                fill: '#808080',
                fontSize: 10,
              },
            },
            position: 'erPortPosition',
          },
        },
      },
    },
    true,
  )
  // #endregion
}

// 设置折叠按钮是否可见
export function setFoldVisible(node, isFold) {
  // console.log("node.getAttrByPath()", node.getAttrByPath());
  if (isFold == true) {
    node.setAttrByPath('.btn.fold > text/style/visibility', 'visible')
    node.setAttrByPath('.btn.unfold > text/style/visibility', 'hidden')
  }
  else {
    node.setAttrByPath('.btn.fold > text/style/visibility', 'hidden')
    node.setAttrByPath('.btn.unfold > text/style/visibility', 'visible')
  }
}

// 加载面板控件
export function loadStencil(graph, stencil) {
  // 创建节点
  if (dataFlowConfig == null) {
    loadStencilGroup(graph, stencil, 'group-datasubject')
    loadStencilGroup(graph, stencil, 'group-processor')
    loadStencilGroup(graph, stencil, 'group-collect')
    loadStencilGroup(graph, stencil, 'group-usage')
    loadStencilGroup(graph, stencil, 'group-storage')
    loadStencilGroup(graph, stencil, 'group-basic')
    loadStencilGroup(graph, stencil, 'group-General')
  }
  else {
    if (dataFlowConfig.stencilGroup && dataFlowConfig.stencilGroup.length > 0) {
      for (let i = 0; i < dataFlowConfig.stencilGroup.length; i++) {
        let group = dataFlowConfig.stencilGroup[i]
        loadStencilGroup(graph, stencil, group.name, group.shapes)
      }
    }
  }
  // #endregion
}

function loadStencilGroup(graph, stencil, name, shapes) {
  switch (name) {
    case 'group-datasubject':
      loadStencilGroupDataSubject(graph, stencil, shapes)
      break
    case 'group-processor':
      loadStencilGroupProcessor(graph, stencil, shapes)
      break
    case 'group-collect':
      loadStencilGroupCollect(graph, stencil, shapes)
      break
    case 'group-usage':
      loadStencilGroupUsage(graph, stencil, shapes)
      break
    case 'group-storage':
      loadStencilGroupStorage(graph, stencil, shapes)
      break
    case 'group-basic':
      loadStencilGroupBasic(graph, stencil, shapes)
      break
    case 'group-General':
      loadStencilGroupGeneral(graph, stencil, shapes)
  }
}

// 个人
function loadStencilGroupDataSubject(graph, stencil, shapes) {
  let imageShapes = [
    {
      label: '消费者',
      image: getImageUrl('svg/xiaofeizhe.svg'),
      tooltip: 'This is an APP node.', // 添加提示文本
    },
    {
      label: '男士',
      image: getImageUrl('svg/nanshi.svg'),
    },
    {
      label: '女士',
      image: getImageUrl('svg/nushi.svg'),
    },
    {
      label: '未成年',
      image: getImageUrl('svg/weichengnian.svg'),
    },
    {
      label: '患者',
      image: getImageUrl('svg/huanzhe.svg'),
    },
    {
      label: '公众',
      image: getImageUrl('svg/gongzhong.svg'),
    },
  ]
  let imageNodes = mapImageNodes(graph, shapes || imageShapes)
  stencil.load(imageNodes, 'group-datasubject')
  // 获取包含画布的HTML元素
  const canvasElement = document.getElementById('stencil') // 将 'your-canvas-id' 替换为你的画布 ID

  // 获取提示框的 HTML 元素
  const tooltipDiv = document.getElementById('tooltip')

  // 监听鼠标悬停事件
  document.addEventListener('mousemove', (event) => {
    const node = event.target.closest('.x6-node') // 获取鼠标所在的节点
    if (node) {
      const tooltipText = node.children[0].getAttribute('label')
      tooltipDiv.textContent = tooltipText
      if (tooltipText) {
        tooltipDiv.style.display = 'block'
      }
      tooltipDiv.style.left = `${event.offsetX + 60}px`
      tooltipDiv.style.top = `${event.y}px`
    }
    else {
      tooltipDiv.style.display = 'none'
    }
  })

  canvasElement.addEventListener('mousedown', (event) => {
    tooltipDiv.style.display = 'none'
  })
}

// 数据处理者
function loadStencilGroupProcessor(graph, stencil, shapes) {
  let imageShapes = [
    {
      label: '企业',
      image: getImageUrl('svg/qiye.svg'),
    },
    {
      label: '非企业',
      image: getImageUrl('svg/feiqiye.svg'),
    },
  ]
  let imageNodes = mapImageNodes(graph, shapes || imageShapes)
  stencil.load(imageNodes, 'group-processor')
}

// 数据处理者
function loadStencilGroupCollect(graph, stencil, shapes) {
  let imageShapes = [
    {
      label: 'APP',
      image: getImageUrl('svg/APP1.svg'),
    },
    {
      // label: "终端",
      label: 'Mobile',
      image: getImageUrl('svg/mobile 2.svg'),
    },
    {
      // label: "智能家电",
      label: 'UE-2',
      image: getImageUrl('svg/UE-2.svg'),
    },
    {
      label: '智能家居',
      image: getImageUrl('svg/zhinengjiaju.svg'),
    },
    {
      label: 'IoT',
      image: getImageUrl('svg/iot 2.svg'),
    },
    {
      label: 'APP SDK',
      image: getImageUrl('svg/sdk 2.svg'),
    },
    {
      label: 'Web SDK',
      image: getImageUrl('svg/web sdk.svg'),
    },
  ]
  let imageNodes = mapImageNodes(graph, shapes || imageShapes)
  stencil.load(imageNodes, 'group-collect')
}

// 加工与使用
function loadStencilGroupUsage(graph, stencil, shapes) {
  let imageShapes = [
    {
      label: '应用',
      image: getImageUrl('svg/yingyong.svg'),
    },
    {
      label: 'Web服务',
      image: getImageUrl('svg/webfuwu.svg'),
    },
  ]
  let imageNodes = mapImageNodes(graph, shapes || imageShapes)
  stencil.load(imageNodes, 'group-usage')
}

// 存储与处置
function loadStencilGroupStorage(graph, stencil, shapes) {
  let imageShapes = [
    {
      label: '本地存储',
      image: getImageUrl('svg/bendicunchu.svg'),
    },
    {
      label: '云存储',
      image: getImageUrl('svg/yuncunchu.svg'),
    },
    {
      label: '匿名化',
      image: getImageUrl('svg/niminghua.svg'),
    },
    {
      label: '销毁',
      image: getImageUrl('svg/shanchu.svg'),
    },
  ]
  let imageNodes = mapImageNodes(graph, shapes || imageShapes)
  stencil.load(imageNodes, 'group-storage')
}

function loadStencilGroupDesign(graph, stencil, shapes) {
  let imageShapes = [
    {
      label: 'Client',
      image: getImageUrl('svg/client.svg'),
    },
    {
      label: 'Service',
      image: getImageUrl('svg/service.svg'),
    },
    {
      label: 'API',
      image: getImageUrl('svg/api.svg'),
    },
    {
      label: 'SDK',
      image: getImageUrl('svg/sdk.svg'),
    },
    {
      label: 'Local DB',
      image: getImageUrl('svg/db.svg'),
    },
    {
      label: 'Clound',
      image: getImageUrl('svg/cloud.svg'),
    },
  ]
  let imageNodes = mapImageNodes(graph, shapes || imageShapes)
  stencil.load(imageNodes, 'group-design')
}

// 通用
function loadStencilGroupGeneral(graph, stencil, shapes) {
  let imageShapes = [
    {
      label: '收集',
      image: getImageUrl('svg/shouji.svg'),
    },
    {
      label: '系统',
      image: getImageUrl('svg/xitong.svg'),
    },
    {
      label: '存储',
      image: getImageUrl('svg/cunchu.svg'),
    },
    {
      label: '策略',
      image: getImageUrl('svg/celve.svg'),
    },
  ]
  let imageNodes = mapImageNodes(graph, shapes || imageShapes)
  stencil.load(imageNodes, 'group-General')
}

function loadStencilGroupBasic(graph, stencil, shapes) {
  let customShapes = [
    {
      shape: 'custom-rect',
      label: '个人',
      attrs: {
        body: {
          rx: 20,
          ry: 26,
          stroke: '#4C74FF',
        },
        label: {
          fill: '#4C74FF',
        },
      },
    },
    {
      shape: 'custom-rect',
      label: '收集',
      attrs: {
        label: {
          fill: '#4C74FF',
        },
      },
    },
    {
      shape: 'custom-rect',
      attrs: {
        body: {
          rx: 6,
          ry: 6,
        },
        label: {
          fill: '#4C74FF',
        },
      },
      label: '处理',
    },
    {
      shape: 'custom-polygon',
      attrs: {
        body: {
          refPoints: '0,10 10,0 20,10 10,20',
        },
        label: {
          fill: '#4C74FF',
        },
      },
      label: '决策',
    },
    {
      shape: 'custom-cylinder',
      width: 66,
      height: 45,
      attrs: {
        top: {
          strokeWidth: 1,
          stroke: '#5F95FF',
          fill: '#EFF4FF',
        },
        body: {
          strokeWidth: 1,
          stroke: '#5F95FF',
          fill: '#EFF4FF',
          fillOpacity: 0.8,
        },
        text: {
          fontSize: 12,
          fill: '#262626',
        },
        label: {
          fill: '#4C74FF',
        },
      },
      label: t('存储'),
    },
    {
      shape: 'custom-circle',
      label: t('处置'),
      attrs: {
        label: {
          fill: '#4C74FF',
        },
      },
    },
    {
      shape: 'custom-rect',
      attrs: {
        label: {
          fill: '#4C74FF',
        },
        body: {
          rx: 6,
          ry: 6,
        },
      },
      label: '描述',
    },
    // {
    //   shape: "text-block",
    //   width: 66,
    //   height: 36,
    //   attrs: {
    //     // label: {
    //     //   fill: '#4C74FF',
    //     // },
    //     body: {
    //       strokeWidth: 1,
    //       stroke: "#5F95FF",
    //       fill: "#EFF4FF",
    //       rx: 4,
    //       ry: 4
    //     },
    //     text: {
    //       fontSize: 12,
    //       fill: "#262626"
    //     }
    //   },
    //   text: "描述"
    // }
  ]
  let nodes = mapNodes(graph, shapes || customShapes)
  stencil.load(nodes, 'group-basic')
}

function mapNodes(graph, shapes) {
  let nodes = shapes.map((item) => {
    return graph.createNode(item)
  })
  return nodes
}

function mapImageNodes(graph, imageShapes) {
  let imageNodes = imageShapes.map((item) => {
    return graph.createNode({
      shape: 'custom-image',
      label: item.label,
      attrs: {
        image: {
          'xlink:href': item.image,
        },
        body: item.body || {
          rx: 8,
          ry: 8,
        },
      },
    })
  })
  return imageNodes
}

function preWork() {
  // 初始化配置
  dataFlowConfig = [
    {
      flag: false,
      data: [
        {
          attributeId: 0,
          attributeKey: null,
          attributeName: null,
          dynamicName: null,
          dynamicTitle: null,
          levelId: 1,
          level: '1级',
          levelName: '匿名化后的个人信息',
          levelColor: '#30BF78',
          selected: false,
          label: '匿名化后的个人信息',
        },
        {
          attributeId: 0,
          attributeKey: null,
          attributeName: null,
          dynamicName: null,
          dynamicTitle: null,
          levelId: 2,
          level: '2级',
          levelName: '去标识化后的个人信息',
          levelColor: '#6DC8EC',
          selected: false,
          label: '去标识化后的个人信息',
        },
        {
          attributeId: 0,
          attributeKey: null,
          attributeName: null,
          dynamicName: null,
          dynamicTitle: null,
          levelId: 3,
          level: '3级',
          levelName: '一般个人信息',
          levelColor: '#FF9E05',
          selected: false,
          label: '一般个人信息',
        },
        {
          attributeId: 0,
          attributeKey: null,
          attributeName: null,
          dynamicName: null,
          dynamicTitle: null,
          levelId: 4,
          level: '4级',
          levelName: '敏感个人信息',
          levelColor: '#F23434',
          selected: false,
          label: '敏感个人信息',
        },
        {
          attributeId: 0,
          attributeKey: null,
          attributeName: null,
          dynamicName: null,
          dynamicTitle: null,
          levelId: 82,
          level: '5级',
          levelName: '敏感信息',
          levelColor: '#340303',
          selected: false,
          label: '敏感信息',
        },
      ],
      name: '数据属性',
    },
  ]
  // insert css
  insertcss()
}

function insertcss() {
  insertCss(`
    .x6-widget-stencil  {
      
      background: #fff !important;
    }
    .x6-widget-stencil-title {
      background-color: #fff;
    }
    .x6-widget-stencil-group-title {
      background: #fff !important;
    }
    .x6-widget-transform {
      margin: -1px 0 0 -1px;
      padding: 0px;
      border: 1px solid #239edd;
    }
    .x6-widget-transform > div {
      border: 1px solid #239edd;
    }
    .x6-widget-transform > div:hover {
      background-color: #3dafe4;
    }
    .x6-widget-transform-active-handle {
      background-color: #3dafe4;
    }
    .x6-widget-transform-resize {
      border-radius: 0;
    }
    .x6-widget-selection-inner {
      border: 1px solid #239edd;
    }
    .x6-widget-selection-box {
      opacity: 0;
    }
    .x6-cell {
      cursor: default;
    }
    .x6-node .btn {
      cursor: pointer;
    }
    .vp-svg-path {
      fill: #ffff88;
    }
  `)
}
