<template>
  <div class="drawer_container">
    <div id="minimap-container" class="navigator"></div>
    <el-tabs
      v-show="drawerType === 'grid'"
      v-model="activeName"
      @tab-click="handleClick"
    >
      <el-tab-pane
        label="样式-画布"
        name="style"
      >
        <div class="drawer_wrap">
          <p>线条策略</p>
          <div class="mode_line">
            <div
              :class="activeMode == 1 ? 'activeStyle' : ''"
              class="mode_line_left"
              @click="setMode(1)"
            >
            </div>
            <div
              :class="activeMode == 2 ? 'activeStyle' : ''"
              class="mode_line_right"
              @click="setMode(2)"
            >
            </div>
          </div>
          <div class="mode_center">
            <div>智能正交路由</div>
            <div>实体关系路由</div>
          </div>
          <el-form label-position="left" label-width="80px">
            <el-form-item label="显示网格">
              <el-switch v-model="showGrid" @change="changeGrid" />
            </el-form-item>
            <div v-if="showGrid">
              <el-form-item label="网格类型">
                <el-radio-group v-model="grid.type" @change="changeGridType">
                  <el-radio
                    v-for="item in gridTypeList"
                    :label="item.value"
                    :key="item.value"
                  >
                    <span>{{ item.label }}</span>
                  </el-radio>
                </el-radio-group>
              </el-form-item>
              <el-form-item label="网格大小">
                <el-slider
                  v-model="grid.size"
                  :min="1"
                  :max="100"
                  @change="changeGridStyle"
                ></el-slider>
              </el-form-item>
              <el-form-item label="网格宽度">
                <el-slider
                  v-model="grid.args.thickness"
                  :min="0"
                  :max="20"
                  @change="changeGridStyle"
                ></el-slider>
              </el-form-item>
              <el-form-item label="网格颜色">
                <el-color-picker
                  v-model="grid.args.color"
                  @change="changeGridStyle"
                />
              </el-form-item>
            </div>
          </el-form>
        </div>
      </el-tab-pane>
    </el-tabs>
    <el-tabs
      v-show="drawerType === 'node'"
      v-model="activeName"
      @tab-click="handleClick"
    >
      <el-tab-pane
        label="样式-对象"
        name="style"
      >
        <div class="drawer_wrap">
          <el-form label-position="left" label-width="80px">
            <el-form-item label="数据标签">
              <el-input
                v-model="drawerNode.nodeLabel"
                @change="changeNodeLabel"
              ></el-input>
            </el-form-item>
            <el-form-item label="文本内容">
              <el-input
                v-model="drawerNode.nodeText"
                @change="changeNodeText"
              ></el-input>
            </el-form-item>
            <el-form-item label="全局背景">
              <el-color-picker v-model="drawerNode.fill" @change="changeFill" />
            </el-form-item>
            <el-form-item label="全局字体">
              <el-slider
                v-model="drawerNode.fontSize"
                :min="1"
                :max="100"
                @change="changefontSize"
              ></el-slider>
            </el-form-item>
            <el-form-item label="全局字体颜色">
              <el-color-picker
                v-model="drawerNode.fontFill"
                @change="changeFontFill"
              />
            </el-form-item>
            <el-form-item label="边框宽度">
              <el-slider
                v-model="drawerNode.strokeWidth"
                :min="0"
                :max="100"
                @change="changeStrokeWidth"
              ></el-slider>
            </el-form-item>
            <el-form-item label="边框颜色">
              <el-color-picker
                v-model="drawerNode.stroke"
                @change="changeStroke"
              />
            </el-form-item>
            <el-form-item label="图标">
              <el-input
                maxlength="256"
                v-model="drawerNode.image['xlink:href']"
                @change="changeImage"
              />
            </el-form-item>
          </el-form>
        </div>
      </el-tab-pane>
      <el-tab-pane
        v-if="mode !== 'geely'"
        label="属性-对象"
        name="attribute"
      >
        <div class="drawer_wrap">
          <el-collapse accordion v-model="nodeAttrShow">
            <el-collapse-item>
              <template #title>
                <div class="row-title">
                  <span>收集</span>
                  <span class="number-span" v-show="collectNumber">
                    {{ collectNumber }}
                  </span>
                </div>
              </template>
            </el-collapse-item>
          </el-collapse>
        </div>
      </el-tab-pane>
    </el-tabs>

    <el-tabs
      v-show="drawerType === 'edge'"
      v-model="activeName"
      @tab-click="handleClick"
    >
      <el-tab-pane
        label="样式-数据流"
        name="style"
      >
        <div class="drawer_wrap">
          <el-form label-position="left" label-width="80px">
            <el-form-item label="全局宽度">
              <el-slider
                v-model="drawerEdge.edgeWidth"
                :min="1"
                :max="100"
                @change="changeEdgeWidth"
              ></el-slider>
            </el-form-item>
            <el-form-item label="全局透明度">
              <el-slider
                v-model="drawerEdge.opacity"
                :min="0.1"
                :max="1"
                :step="0.1"
                @change="changeEdgeOpacity"
              ></el-slider>
            </el-form-item>
            <el-form-item label="颜色">
              <el-color-picker
                v-model="drawerEdge.edgeColor"
                @change="changeEdgeColor"
              />
            </el-form-item>
          </el-form>
        </div>
      </el-tab-pane>
      <el-tab-pane
        label="属性-数据元素"
        name="attribute"
      >
        <div class="drawer_wrap">
          <p>数据元素</p>
          <el-cascader
            :props="{ multiple: true }"
            style="width: 100%"
            :options="options"
            v-model="cascaderVal"
            @change="onChange"
          ></el-cascader>
        </div>
      </el-tab-pane>
    </el-tabs>
  </div>
</template>

<script setup>
import { ref, reactive, computed, watch, onMounted } from 'vue'
import { useRoute } from 'vue-router'

// 路由
const route = useRoute()

// Props
const props = defineProps({
  drawerType: {
    type: String
  },
  selectCell: {
    type: [String, Object]
  },
  graph: {
    type: [String, Object]
  },
  grid: {
    type: Object
  }
})

// Emits
const emit = defineEmits(['deleteNode'])

// 响应式数据
const gridTypeList = ref([
  {
    label: "Dot",
    value: "dot"
  },
  {
    label: "Mesh",
    value: "mesh"
  }
])

const showGrid = ref(true)
const drawerNode = reactive({
  fill: "",
  nodeLabel: "", //label
  nodeText: "",
  fontSize: null,
  fontFill: "",
  strokeWidth: null,
  stroke: "",
  image: {
    height: 26,
    refX: 13,
    refY: 16,
    width: 26,
    "xlink:href": ""
  }
})

const nodeAttrShow = ref("")
const drawerEdge = reactive({
  EdgeText: "",
  edgeWidth: null,
  edgeColor: "",
  dataElements: [],
  opacity: null
})

const dynamicData = ref({})
const lineFormData = ref({})
const lineDynamicDataObj = ref({})
const currentObjectId = ref("")
const currentObjectType = ref("")
const collectFormData = ref({})
const collectDynamicDataObj = ref({})
const collectNumber = ref(0)
const processFormData = ref({})
const processDynamicDataObj = ref({})
const processNumber = ref(0)
const storageFormData = ref({})
const storageDynamicDataObj = ref({})
const storageNumber = ref(0)
const retainedFormData = ref({})
const retainedDynamicDataObj = ref({})
const retainedNumber = ref(0)
const activeName = ref("style")
const activeMode = ref(1)
const options = ref([])
const cascaderVal = ref([])

// 计算属性
const mode = computed(() => {
  return import.meta.env.MODE
})

// 生命周期
onMounted(() => {
  props.grid.type = "dot"
})

// 监听器
watch(() => props.selectCell, (val) => {
  console.log("Enter selectCell.handler: ", val)
  if (val) {
    //对象ID
    currentObjectId.value = val.id
    if (val.isNode()) {
      console.log("进来")
      //节点
      currentObjectType.value = "node"
      drawerNode.fill = val.store.data.attrs.body.fill
      drawerNode.nodeText = val.store.data.attrs.text.text
      //修改为label.fill，而不是text.fill
      drawerNode.fontFill = val.store.data.attrs.text.fill
      if (val.store.data.attrs.label) {
        drawerNode.labelfontFill = val.store.data.attrs.label.fill
      }
      drawerNode.fontSize = Number(
        val.store.data.attrs.text.fontSize
      )
      drawerNode.strokeWidth = Number(
        val.store.data.attrs.body.strokeWidth
      )
      drawerNode.stroke = val.store.data.attrs.body.stroke
      if (val.store.data.attrs.image) {
        drawerNode.image = val.store.data.attrs.image
        console.log("href: ", val.store.data.attrs.image["xlink:href"])
      }
      console.log(
        collectFormData.value,
        JSON.parse(JSON.stringify(val.store.data.attrs.body))
      )

      if (val.store.data.attrs.body?.collectFormData) {
        console.log("collectFormData--")
        // 这里需要ref引用，暂时注释掉
        // this.$refs.collectForm.setData(
        //   val.store.data.attrs.body?.collectFormData
        // )
        const extractedColumns = collectFormData.value.list
          .map(item => item.columns)
          .flat()
        extractedColumns.forEach(item => {
          if (item.list[0].options.identifier == 1) {
            item.list[0].options.hidden = true
          }
        })
        const matchedObject = extractedColumns.reduce((result, item) => {
          if (
            val.store.data.attrs.body.collectFormData.hasOwnProperty(
              item.list[0].model
            )
          ) {
            result[item.list[0].model] =
              val.store.data.attrs.body.collectFormData[
              item.list[0].model
              ]
          }
          return result
        }, {})
        collectNumber.value = Object.keys(matchedObject).length
      } else if (val.store.data.attrs.body.lifecycle == 0) {
        val.store.data.attrs.body.collectFormData = JSON.parse(
          JSON.stringify(val.store.data.attrs.body)
        )
        // 这里需要ref引用，暂时注释掉
        // this.$refs.collectForm.setData(
        //   val.store.data.attrs.body?.collectFormData
        // )
        const extractedColumns = collectFormData.value.list
          .map(item => item.columns)
          .flat()
        extractedColumns.forEach(item => {
          if (item.list[0].options.identifier == 1) {
            item.list[0].options.hidden = true
          }
        })
        const matchedObject = extractedColumns.reduce((result, item) => {
          if (
            val.store.data.attrs.body.collectFormData.hasOwnProperty(
              item.list[0].model
            )
          ) {
            result[item.list[0].model] =
              val.store.data.attrs.body.collectFormData[
              item.list[0].model
              ]
          }
          return result
        }, {})
        collectNumber.value = Object.keys(matchedObject).length
      } else {
        console.log("else, reset")
        // 这里需要ref引用，暂时注释掉
        // this.$refs.collectForm.reset()
        collectNumber.value = 0
      }

      if (val.store.data.attrs.body?.processFormData) {
        // 这里需要ref引用，暂时注释掉
        // this.$refs.processForm.setData(
        //   val.store.data.attrs.body?.processFormData
        // )
        const extractedColumns = processFormData.value.list
          .map(item => item.columns)
          .flat()
        extractedColumns.forEach(item => {
          if (item.list[0].options.identifier == 1) {
            item.list[0].options.hidden = true
          }
        })
        const matchedObject = extractedColumns.reduce((result, item) => {
          if (
            val.store.data.attrs.body.processFormData.hasOwnProperty(
              item.list[0].model
            )
          ) {
            result[item.list[0].model] =
              val.store.data.attrs.body.processFormData[
              item.list[0].model
              ]
          }
          return result
        }, {})
        processNumber.value = Object.keys(matchedObject).length
      } else if (val.store.data.attrs.body.lifecycle == 1) {
        val.store.data.attrs.body.processFormData = JSON.parse(
          JSON.stringify(val.store.data.attrs.body)
        )
        // 这里需要ref引用，暂时注释掉
        // this.$refs.processForm.setData(
        //   val.store.data.attrs.body?.processFormData
        // )
        const extractedColumns = processFormData.value.list
          .map(item => item.columns)
          .flat()
        extractedColumns.forEach(item => {
          if (item.list[0].options.identifier == 1) {
            item.list[0].options.hidden = true
          }
        })
        const matchedObject = extractedColumns.reduce((result, item) => {
          if (
            val.store.data.attrs.body.processFormData.hasOwnProperty(
              item.list[0].model
            )
          ) {
            result[item.list[0].model] =
              val.store.data.attrs.body.processFormData[
              item.list[0].model
              ]
          }
          return result
        }, {})
        processNumber.value = Object.keys(matchedObject).length
      } else {
        // 这里需要ref引用，暂时注释掉
        // this.$refs.processForm.reset()
        processNumber.value = 0
      }
      if (val.store.data.attrs.body?.storageFormData) {
        // 这里需要ref引用，暂时注释掉
        // this.$refs.storageForm.setData(
        //   val.store.data.attrs.body?.storageFormData
        // )
        const extractedColumns = storageFormData.value.list
          .map(item => item.columns)
          .flat()
        extractedColumns.forEach(item => {
          if (item.list[0].options.identifier == 1) {
            item.list[0].options.hidden = true
          }
        })
        const matchedObject = extractedColumns.reduce((result, item) => {
          if (
            val.store.data.attrs.body.storageFormData.hasOwnProperty(
              item.list[0].model
            )
          ) {
            result[item.list[0].model] =
              val.store.data.attrs.body.storageFormData[
              item.list[0].model
              ]
          }
          return result
        }, {})
        storageNumber.value = Object.keys(matchedObject).length
      } else if (val.store.data.attrs.body.lifecycle == 2) {
        val.store.data.attrs.body.storageFormData = JSON.parse(
          JSON.stringify(val.store.data.attrs.body)
        )
        // 这里需要ref引用，暂时注释掉
        // this.$refs.storageForm.setData(
        //   val.store.data.attrs.body?.storageFormData
        // )
        const extractedColumns = storageFormData.value.list
          .map(item => item.columns)
          .flat()
        extractedColumns.forEach(item => {
          if (item.list[0].options.identifier == 1) {
            item.list[0].options.hidden = true
          }
        })
        const matchedObject = extractedColumns.reduce((result, item) => {
          if (
            val.store.data.attrs.body.storageFormData.hasOwnProperty(
              item.list[0].model
            )
          ) {
            result[item.list[0].model] =
              val.store.data.attrs.body.storageFormData[
              item.list[0].model
              ]
          }
          return result
        }, {})
        storageNumber.value = Object.keys(matchedObject).length
      } else {
        // 这里需要ref引用，暂时注释掉
        // this.$refs.storageForm.reset()
        storageNumber.value = 0
      }
      if (val.store.data.attrs.body?.retainedFormData) {
        // 这里需要ref引用，暂时注释掉
        // this.$refs.retainedForm.setData(
        //   val.store.data.attrs.body?.retainedFormData
        // )
        const extractedColumns = retainedFormData.value.list
          .map(item => item.columns)
          .flat()
        extractedColumns.forEach(item => {
          if (item.list[0].options.identifier == 1) {
            item.list[0].options.hidden = true
          }
        })
        const matchedObject = extractedColumns.reduce((result, item) => {
          if (
            val.store.data.attrs.body.retainedFormData.hasOwnProperty(
              item.list[0].model
            )
          ) {
            result[item.list[0].model] =
              val.store.data.attrs.body.retainedFormData[
              item.list[0].model
              ]
          }
          return result
        }, {})
        retainedNumber.value = Object.keys(matchedObject).length
      } else if (val.store.data.attrs.body.lifecycle == 3) {
        val.store.data.attrs.body.retainedFormData = JSON.parse(
          JSON.stringify(val.store.data.attrs.body)
        )
        // 这里需要ref引用，暂时注释掉
        // this.$refs.retainedForm.setData(
        //   val.store.data.attrs.body?.retainedFormData
        // )
        const extractedColumns = retainedFormData.value.list
          .map(item => item.columns)
          .flat()
        extractedColumns.forEach(item => {
          if (item.list[0].options.identifier == 1) {
            item.list[0].options.hidden = true
          }
        })
        const matchedObject = extractedColumns.reduce((result, item) => {
          if (
            val.store.data.attrs.body.retainedFormData.hasOwnProperty(
              item.list[0].model
            )
          ) {
            result[item.list[0].model] =
              val.store.data.attrs.body.retainedFormData[
              item.list[0].model
              ]
          }
          return result
        }, {})
        retainedNumber.value = Object.keys(matchedObject).length
      } else {
        // 这里需要ref引用，暂时注释掉
        // this.$refs.retainedForm.reset()
        retainedNumber.value = 0
      }
    } else {
      //边
      currentObjectType.value = "edge"
      cascaderVal.value = []
      drawerEdge.EdgeText = val.store.data.labels
        ? val.store.data.labels[0].attrs.label.text ||
        val.store.data.labels[0].text
        : ""
      drawerEdge.edgeWidth = Number(
        val.store.data.attrs.line.strokeWidth
      )
      drawerEdge.edgeColor = val.store.data.attrs.line.stroke
      drawerEdge.opacity = val.store.data.attrs.line.opacity
      if (val.store.data.attrs.lineage) {
        drawerEdge.dataElements =
          val.store.data.attrs.lineage.elements
      } else {
        drawerEdge.dataElements = []
      }
      if (val.store.data.attrs.line?.formData) {
        console.log(
          "val.store.data.attrs.line?.formData",
          val.store.data.attrs.line?.formData
        )

        cascaderVal.value =
          val.store.data.attrs.line.formData.globalDataElement
        console.log(cascaderVal.value)
        // 如果是字符串，将其解析为数组
        if (typeof cascaderVal.value === "string") {
          cascaderVal.value = JSON.parse(cascaderVal.value)
        } else {
          cascaderVal.value = JSON.parse(cascaderVal.value)
        }
      } else {
        // 这里需要ref引用，暂时注释掉
        // this.$refs.form.reset();
      }
    }
  }
}, { immediate: true, deep: false })

// 方法
// 网格设置
const changeGrid = () => {
  showGrid.value ? props.graph.showGrid() : props.graph.hideGrid()
}

const changeGridType = (e) => {
  props.grid.type = e
  props.graph.drawGrid({
    ...props.grid
  })
}

const changeGridStyle = (e) => {
  props.graph.drawGrid({
    ...props.grid
  })
}

// 节点设置
const changeStrokeWidth = (val) => {
  props.selectCell.attr("body/strokeWidth", val)
}

const changefontSize = (val) => {
  // 设置label/text属性，不设置text/text属性
  props.selectCell.attr("label/fontSize", val)
  props.selectCell.attr("text/fontSize", val)
}

const changeNodeText = () => {
  // 设置text/text属性，不设置label/text属性
  props.selectCell.attr("text/text", drawerNode.nodeText)
}

const changeNodeLabel = () => {
  // 设置label/text属性, 不设置text/text属性
  props.selectCell.attr("label/text", drawerNode.nodeLabel)
}

const changeStroke = (val) => {
  drawerNode.stroke = val
  props.selectCell.attr("body/stroke", drawerNode.stroke)
}

const changeFontFill = (val) => {
  drawerNode.fontFill = val
  props.selectCell.attr("label/fill", drawerNode.fontFill)
  props.selectCell.attr("text/fill", drawerNode.fontFill)
}

const changeFill = (val) => {
  drawerNode.fill = val
  props.selectCell.attr("body/fill", val)
}

const changeImage = (val) => {
  drawerNode.image["xlink:href"] = val
  //为了实时刷新图片，先添加一个随机值，然后再恢复为val
  props.selectCell.attr("image/xlink:href", val + "&rnd=" + Math.random())
  props.selectCell.attr("image/xlink:href", val)
}

// 边设置
const changeEdgeText = () => {
  props.selectCell.setLabels([
    { attrs: { label: { text: drawerEdge.EdgeText } } }
  ])
}

const changeEdgeWidth = (val) => {
  drawerEdge.edgeWidth = val
  props.selectCell.attr("line/strokeWidth", drawerEdge.edgeWidth)
}

const changeEdgeOpacity = (val) => {
  console.log(val)
  drawerEdge.opacity = val
  props.selectCell.attr("line/opacity", drawerEdge.opacity)
}

const changeEdgeColor = (val) => {
  drawerEdge.stroke = val
  props.selectCell.attr("line/stroke", drawerEdge.stroke)
}

const changeEdgeDataElements = (val) => {
  props.selectCell.attr("lineage/elements", drawerEdge.dataElements)
}

// 删除
const deleteNode = () => {
  emit("deleteNode")
}

// 获取选项信息
const selectOptionFN = async (optionName) => {
  // 这里需要API调用，暂时注释掉
  // const { data } = await DataActivityApi.formSelectOptionApi(optionName)
  // dynamicData.value[optionName] = data
}

const getLineForm = async () => {
  // 这里需要API调用，暂时注释掉
  // const { code, data } = await newDynamicForm({
  //   module: 6,
  //   submodule: 6001,
  //   templateId: parseInt(route.query.templateId)
  // })
  // if (code === "00000") {
  //   // 处理数据...
  // }
}

const RecursionFn = async (attr, data) => {
  if (data) {
    for (const i of data) {
      if (
        [
          "select",
          "cascader",
          "binaryMultipleSelect",
          "treeSelect",
          "newCascader",
          "autoTemplate"
        ].includes(i.type)
      ) {
        let deployId = route.query.deploymentId || deploymentId
        // 这里需要API调用，暂时注释掉
        // let data = await getFromKeyFn(i, route.query, deployId)
        // setKFrom(attr, i, data)
      } else {
        RecursionFn(attr, i.columns || i.list)
      }
    }
  }
}

const setKFrom = (attr, req, data) => {
  // 这里需要动态设置属性，暂时注释掉
  // this.$set(this[attr], req.options.dynamicKey, data)
}

const lineChangeValueFn = async () => {
  setTimeout(async () => {
    // 这里需要ref引用，暂时注释掉
    // let data = await this.$refs.form.getData()
    // props.selectCell.attr("line/formData", data)
    // props.selectCell.attr(
    //   "line/formData/globalDataElement",
    //   data.globalDataElement
    // )
  }, 1000)
}

const collectChangeValueFn = async (value, key) => {
  if (props.selectCell.store.data.attrs.body?.collectFormData) {
    props.selectCell.store.data.attrs.body.collectFormData[value.model] =
      value.value
    const extractedColumns = collectFormData.value.list
      .map(item => item.columns)
      .flat()
    extractedColumns.forEach(item => {
      if (item.list[0].options.identifier == 1) {
        item.list[0].options.hidden = true
      }
    })
    const matchedObject = extractedColumns.reduce((result, item) => {
      if (
        props.selectCell.store.data.attrs.body.collectFormData.hasOwnProperty(
          item.list[0].model
        )
      ) {
        result[
          item.list[0].model
        ] = props.selectCell.store.data.attrs.body.collectFormData[
          item.list[0].model
          ]
      }
      return result
    }, {})
    collectNumber.value = Object.keys(matchedObject).length
  } else {
    let obj = {}
    obj[value.model] = value.value
    props.selectCell.attr("body/collectFormData", obj)
    collectNumber.value = 1
  }
}

const processChangeValueFn = async (value, key) => {
  if (props.selectCell.store.data.attrs.body?.processFormData) {
    props.selectCell.store.data.attrs.body.processFormData[value.model] =
      value.value
    const extractedColumns = storageFormData.value.list
      .map(item => item.columns)
      .flat()
    extractedColumns.forEach(item => {
      if (item.list[0].options.identifier == 1) {
        item.list[0].options.hidden = true
      }
    })
    const matchedObject = extractedColumns.reduce((result, item) => {
      if (
        props.selectCell.store.data.attrs.body.processFormData.hasOwnProperty(
          item.list[0].model
        )
      ) {
        result[
          item.list[0].model
        ] = props.selectCell.store.data.attrs.body.processFormData[
          item.list[0].model
          ]
      }
      return result
    }, {})
    processNumber.value = Object.keys(matchedObject).length
  } else {
    let obj = {}
    obj[value.model] = value.value
    props.selectCell.attr("body/processFormData", obj)
    processNumber.value = 1
  }
}

const storageChangeValueFn = async (value, key) => {
  if (props.selectCell.store.data.attrs.body?.storageFormData) {
    props.selectCell.store.data.attrs.body.storageFormData[value.model] =
      value.value
    const extractedColumns = retainedFormData.value.list
      .map(item => item.columns)
      .flat()
    extractedColumns.forEach(item => {
      if (item.list[0].options.identifier == 1) {
        item.list[0].options.hidden = true
      }
    })
    const matchedObject = extractedColumns.reduce((result, item) => {
      if (
        props.selectCell.store.data.attrs.body.storageFormData.hasOwnProperty(
          item.list[0].model
        )
      ) {
        result[
          item.list[0].model
        ] = props.selectCell.store.data.attrs.body.storageFormData[
          item.list[0].model
          ]
      }
      return result
    }, {})
    storageNumber.value = Object.keys(matchedObject).length
  } else {
    let obj = {}
    obj[value.model] = value.value
    props.selectCell.attr("body/storageFormData", obj)
    storageNumber.value = 1
  }
}

const retainedChangeValueFn = async (value, key) => {
  if (props.selectCell.store.data.attrs.body?.retainedFormData) {
    props.selectCell.store.data.attrs.body.retainedFormData[value.model] =
      value.value
    const extractedColumns = retainedFormData.value.list
      .map(item => item.columns)
      .flat()
    extractedColumns.forEach(item => {
      if (item.list[0].options.identifier == 1) {
        item.list[0].options.hidden = true
      }
    })
    const matchedObject = extractedColumns.reduce((result, item) => {
      if (
        props.selectCell.store.data.attrs.body.retainedFormData.hasOwnProperty(
          item.list[0].model
        )
      ) {
        result[
          item.list[0].model
        ] = props.selectCell.store.data.attrs.body.retainedFormData[
          item.list[0].model
          ]
      }
      return result
    }, {})
    retainedNumber.value = Object.keys(matchedObject).length
  } else {
    let obj = {}
    obj[value.model] = value.value
    props.selectCell.attr("body/retainedFormData", obj)
    retainedNumber.value = 1
  }
}

const handleClick = () => { }

const setMode = (data) => {
  activeMode.value = data
  if (data == 1) {
    props.graph.getEdges().forEach(edge => {
      edge.prop("router", { name: "manhattan" }) // 设置为正交布局
    })
  } else if (data == 2) {
    props.graph.getEdges().forEach(edge => {
      edge.prop("router", { name: "er", args: { direction: "H" } }) // 设置为正交布局
    })
  }
}

const getDynamic = async () => {
  // 这里需要API调用，暂时注释掉
  // const res = await getDynamicOption({})
  // if (res.code === "00000") {
  //   options.value = res.data
  // }
}

const onChange = (val) => {
  // 转为字符串存储
  props.selectCell.attr(
    "line/formData/globalDataElement",
    JSON.stringify(val)
  )
}
</script>

<style lang="scss" scoped>
.drawer_container {
  max-width: 300px;
  min-width: 300px;

  .drawer_title {
    border-bottom: 1px solid #e8eaec;
    box-sizing: border-box;
    padding: 5px 10px;
    color: rgba(0, 0, 0, 0.6);
    background-color: #f4f5fa;
    font-size: 12px;
    font-weight: 600;
  }

  .drawer_wrap {
    box-sizing: border-box;
    padding: 20px 10px 20px 20px;
  }

  .el-form-item {
    margin-bottom: 10px;
  }

  :deep(.el-form-item__label) {
    // height: 32px;
    font-size: 11px;
    font-weight: 500;
    color: rgba(0, 0, 0, 0.8);
  }

  :deep(.el-form-item__content) {
    // height: 32px;
    position: relative;
    font-size: 11px;
  }

  :deep(.el-radio__label) {
    font-size: 11px;
  }

  :deep(.el-input__label) {
    font-size: 11px;
  }

  :deep(.el-color-picker__trigger) {
    // height: 32px;
    width: 32px;
  }

  .navigator {
    display: table-cell;
    vertical-align: bottom;
    width: 300px;
    height: 200px;
    margin: 0px;
    border: solid 1px #e8eaec;

    // /deep/ .x6-widget-minimap {
    // width: 230px !important;
    // }

    :deep(.x6-graph) {
      width: 250px !important;
    }
  }
}

.row-title {
  width: 100%;
  display: flex;
  justify-content: space-between;
  align-items: center;

  .number-span {
    margin-right: 10px;
    display: inline-flex;
    justify-content: center;
    align-items: center;
    width: 16px;
    height: 16px;
    border-radius: 50%;
    border: 1px solid #ccc;
    color: var(--color-primary);
    background: #fff;
  }
}

.mode_line {
  margin-top: 8px;
  display: flex;
  justify-content: space-between;

  .mode_line_right {
    background-image: url("../assets/images/entity2.png");
    background-repeat: no-repeat;
    background-size: 100% 100%;
  }

  .mode_line_left {
    background-image: url("../assets/images/intelligence2.png");
    background-repeat: no-repeat;
    background-size: 100% 100%;
  }

  div {
    width: 110px;
    height: 88px;
    border-radius: 8px;
    border: 2px solid #f2f3f5;
    // background: #F2F3F5;
    cursor: pointer;
    display: flex;
    align-items: center;
    justify-content: center;
  }

  .activeStyle {
    border-color: #4c74ff;
  }
}

.mode_center {
  display: flex;
  justify-content: space-between;

  div {
    width: 110px;
    text-align: center;
    margin-top: 8px;
    padding-bottom: 24px;
  }
}

:deep(.el-tabs__header) {
  padding: 0px 10px 0px 20px;
}

:deep(.form) {
  .ant-form-item-label > label {
    font-size: 12px;
  }

  .ant-input {
    font-size: 12px !important;
  }
}

:deep(.el-collapse-item__wrap) {
  padding-left: 12px;
}
</style>
