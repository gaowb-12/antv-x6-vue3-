import dagre from 'dagre'
// https://github.com/dagrejs/dagre/wiki

// 默认节点大小
const nodeWidth = 200
const nodeHeight = 90
const nodeHeightNarrow = 50
const ER_TABLE_WIDTH = 200
const ER_COLUMN_HEIGHT = 24
const config = {
  rankdir: 'LR', // 默认'TB'，从 top 到 bottom 也就是从上到下的布局方式
  align: 'DL',
  nodesep: 50,
  edgesep: 50,
  ranksep: 100,
  marginx: 50,
  marginy: 50,
}

const configNarrow = {
  rankdir: 'LR', // 默认'TB'，从 top 到 bottom 也就是从上到下的布局方式
  align: 'DL',
  nodesep: 50,
  edgesep: 50,
  ranksep: 50,
  marginx: 50,
  marginy: 50,
}

// new node
export function newNode(
  id,
  shape,
  label,
  width = ER_TABLE_WIDTH,
  height = ER_COLUMN_HEIGHT,
) {
  let node = {
    id: id.toString(),
    shape,
    label,
    width: width || ER_TABLE_WIDTH,
    height: height || ER_COLUMN_HEIGHT,
    outPorts: 0,
    inPorts: 0,
    outPortList: [],
    inPortList: [],
    ports: [],
  }
  return node
}

// new port
export function newPort(id, name, type = 'String') {
  let port = {
    id: id.toString(),
    group: 'list',
    attrs: {
      portNameLabel: {
        text: name,
      },
      portTypeLabel: {
        text: type || 'String',
      },
    },
  }
  return port
}

// 自动布局
export function layoutAutoDagre(graph, isNarrow) {
  if (isNarrow == true) {
    layoutDagre(graph, nodeWidth, nodeHeightNarrow, configNarrow)
  }
  else {
    layoutDagre(graph, nodeWidth, nodeHeight, config)
  }
}

// 自动布局，指定节点大小，间距
export function layoutDagre(graph, width, height, config) {
  const nodes = graph.getNodes()
  const edges = graph.getEdges()
  const g = new dagre.graphlib.Graph()
  const dir = config.rankdir
  g.setGraph(config)
  g.setDefaultEdgeLabel(() => ({}))

  nodes.forEach((node) => {
    g.setNode(node.id, { width, height })
  })

  edges.forEach((edge) => {
    const source = edge.getSource()
    const target = edge.getTarget()
    g.setEdge(source.cell, target.cell)
  })

  dagre.layout(g)

  graph.freeze()

  g.nodes().forEach((id) => {
    const node = graph.getCell(id)
    if (node) {
      const pos = g.node(id)
      node.position(pos.x, pos.y)
      console.log('node: ', id, '[x,y] = [', pos.x, pos.y, ']')
    }
  })

  edges.forEach((edge) => {
    const source = edge.getSourceNode()
    const target = edge.getTargetNode()
    const sourceBBox = source.getBBox()
    const targetBBox = target.getBBox()

    console.log(sourceBBox, targetBBox)

    if ((dir === 'LR' || dir === 'RL') && sourceBBox.y !== targetBBox.y) {
      const gap
        = dir === 'LR'
          ? targetBBox.x - sourceBBox.x - sourceBBox.width
          : -sourceBBox.x + targetBBox.x + targetBBox.width
      const fix = dir === 'LR' ? sourceBBox.width : 0
      const x = sourceBBox.x + fix + gap / 2
      // edge.setVertices([
      //   { x, y: sourceBBox.center.y },
      //   { x, y: targetBBox.center.y }
      // ]);
      edge.setVertices([])
    }
    else if (
      (dir === 'TB' || dir === 'BT')
      && sourceBBox.x !== targetBBox.x
    ) {
      const gap
        = dir === 'TB'
          ? targetBBox.y - sourceBBox.y - sourceBBox.height
          : -sourceBBox.y + targetBBox.y + targetBBox.height
      const fix = dir === 'TB' ? sourceBBox.height : 0
      const y = sourceBBox.y + fix + gap / 2
      // edge.setVertices([
      //   { x: sourceBBox.center.x, y },
      //   { x: targetBBox.center.x, y }
      // ]);
      edge.setVertices([])
    }
    else {
      // console.log("layoutDagre", graph, width, height, config, edge);
      edge.setVertices([])
    }
  })

  graph.unfreeze()
}
