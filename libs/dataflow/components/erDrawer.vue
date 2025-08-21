<template>
  <div ref="drawerBody" class="animated  drawer-body">
    <div class="header">
      <div class="title">
        <i class="el-icon-menu" style="vertical-align: middle;"></i>
        <el-tooltip
          class="item"
          effect="dark"
          :content="objDetails.datasetName"
          placement="top-start"
        >
          <span class="sql-text" style="">
            {{ objDetails.datasetName }}
          </span>
        </el-tooltip>
      </div>
      <div class="close" @click="handleClose2">
        <i class="el-icon-close"></i>
      </div>
    </div>
    <el-divider></el-divider>
    <el-skeleton animated :loading="loading" />
    <div class="content" v-if="objDetails && !loading">
      <div class="content-item">
        <span class="sql-title"> {{ $t("Datasourcename") }}: </span>
        <el-tooltip
          class="item"
          effect="dark"
          :content="objDetails.dataSourceName"
          placement="top-start"
        >
          <span class="sql-text">
            {{ objDetails.dataSourceName }}
          </span>
        </el-tooltip>
      </div>
      <div class="content-item">
        <span class="sql-title"> {{ $t("dsDataSourceType") }}: </span>
        <el-tooltip
          class="item"
          effect="dark"
          :content="objDetails.datasetName"
          placement="top-start"
        >
          <span class="sql-text">
            {{ objDetails.sourceType }}
          </span>
        </el-tooltip>
      </div>
      <div class="content-item">
        <span class="sql-title"> {{ $t("objecttype") }}: </span>
        <span class="sql-text">
          {{ objDetails.metaDataContentType }}
        </span>
      </div>
      <div class="content-item">
        <span class="sql-title"> {{ $t("Datasourcelocation") }}: </span>
        <span class="sql-text">
          {{ objDetails.dataLocatioDTO.country }}-{{
            objDetails.dataLocatioDTO.oblast
          }}-{{ objDetails.dataLocatioDTO.city }}
        </span>
      </div>

      <el-divider></el-divider>
      <!--      一行标签:dataTagsList -->
      <div class="content-tags">
        <div class="content-title">
          {{ $t("daLabel") }}
        </div>
        <el-tag
          size="small"
          v-for="item in objDetails.dataTagsList"
          :key="item"
          effect="plain"
          >{{ item.tagsLibraryName + "." + item.tagName }}
        </el-tag>
      </div>
      <el-divider></el-divider>
      <!--      一行标签 :ownerList -->
      <div class="content-tags">
        <div class="content-title">
          {{ $t("globalOwner") }}
        </div>
        <el-tag
          size="small"
          v-for="item in objDetails.ownerList"
          :key="item.id"
          effect="plain"
          >{{ item.name }}
        </el-tag>
      </div>
    </div>
    <div v-else-if="objDetails === null && !loading">
      <el-empty :description="$t('globalNoData')"></el-empty>
    </div>
  </div>
</template>

<script>
import "../assets/styles/animate.scss";
import { getDetails } from "@api/dataMange/dataCatalog";

export default {
  name: "erDrawer",
  data() {
    return {
      direction: "rtl",
      loading: false,
      objDetails: {}
    };
  },
  components: {},
  props: {
    type: {
      type: Number,
      default: ""
    },
    id: {}
  },
  //监听id的改变
  watch: {
    id: {
      deep: true, // 深度监听
      handler: function(val, oldVal) {
        console.log("id改变", val, oldVal);
        this.getObjDetails();
      }
      // immediate: true
    }
  },
  created() {
    this.getObjDetails();
  },
  methods: {
    handleClose(done) {
      console.log("关闭close", done);
      // this.$emit("input", done);
    },
    handleClose2() {
      // console.log("关闭close2");
      // 给drawerBody添加动画
      this.$emit("close");
    },
    async getObjDetails() {
      this.loading = true;
      let obj = {
        // datasetId: 696335,
        datasetId: parseInt(this.id),
        type: this.type
      };
      try {
        const { code, data } = await getDetails(obj);
        if (code == "00000") {
          //  dataTagsList : 标签  tagsLibraryName.tagName
          //  ownerList : 所有者  ownerLibraryName.name
          this.objDetails = data;
          this.loading = false;
        }
      } catch (e) {
        console.log(e);
        this.loading = false;
      }
    }
  }
};
</script>

<style lang="scss" scoped>
.drawer-body {
  // 添加显示与隐藏的动画
  transition: all 0.3s;
  position: absolute;
  top: 8%;
  right: 2%;
  display: flex;
  flex-flow: column;
  padding: 10px;
  min-width: 20%;
  max-width: 30%;
  z-index: 2;
  //height: 100%;
  max-height: calc(100% - 40px);
  box-sizing: border-box;
  //border-left: 1px solid #4b83cf;
  background: #fff;
  //animate-duration: 2s; //动画持续时间
  //animate-delay: 1s; //动画延迟时间
  //animate-iteration-count: 2; //动画执行次数
  border-radius: 8px;
  box-shadow: 0 0 10px 0 rgba(0, 0, 0, 0.1);

  .header {
    width: 100%;
    height: 30px;
    display: flex;
    justify-content: space-between;
    align-items: center;

    .title {
      //margin-left: 25px;
      font-size: 16px;
      font-weight: 500;
      width: 90%;
      line-height: 35px;
      overflow: hidden; //超出的文本隐藏
      text-overflow: ellipsis; //溢出用省略号显示
      white-space: nowrap; //溢出不换行
      //height: 50%;
      //display: flex;
      //flex-flow: column;
      .sql-title {
        font-weight: 500;
        font-size: 15px;
      }

      .sql-text {
        margin-left: 5px;
        font-size: 15px;
      }
    }

    .close {
      //margin-right: 25px;
      font-size: 16px;
      cursor: pointer;
    }
  }

  .content {
    flex: 1;
    max-height: 500px;
    overflow-y: auto;
    // 隐藏滚动条
    &::-webkit-scrollbar {
      display: none;
    }

    .content-item {
      width: 100%;
      line-height: 35px;
      overflow: hidden; //超出的文本隐藏
      text-overflow: ellipsis; //溢出用省略号显示
      white-space: nowrap; //溢出不换行
      //height: 50%;
      //display: flex;
      //flex-flow: column;
      .sql-title {
        font-weight: 500;
        font-size: 15px;
      }

      .sql-text {
        margin-left: 10px;
        font-size: 15px;
      }
    }
  }
}

.content-title {
  color: #898e95;
  font-size: 15px;
  margin: 5px 0;
}

.el-divider--horizontal {
  margin: 10px 0;
}

.el-divider {
  background-color: #4b83cf;
}

:deep(.el-tag) {
  margin-left: 5px;
  margin-bottom: 5px;
  white-space: pre-wrap;
  height: auto;
  max-width: 100%;
}
</style>
