<template>
  <el-sub-menu v-if="hasChildren" :index="index">
    <template #title>
      <el-icon v-if="icon"><component :is="icon" /></el-icon>
      <span>{{ node.n }}</span>
    </template>
    <SideMenuItem
      v-for="c in node.children"
      :key="c.k"
      :node="c"
      :base="index"
      :root="root"
      :icons="icons"
    />
  </el-sub-menu>
  <el-menu-item v-else :index="index">
    <el-icon v-if="icon"><component :is="icon" /></el-icon>
    <span>{{ node.n }}</span>
  </el-menu-item>
</template>

<script setup>
import { computed } from 'vue'

const props = defineProps({
  node: { type: Object, required: true },
  base: { type: String, required: true },   // 父级路径（分组用，用于展开/高亮跟踪）
  root: { type: String, required: true },   // 模块根路径（叶子项的扁平路由前缀，如 /zp）
  icons: { type: Object, default: () => ({}) }
})

const hasChildren = computed(() => Array.isArray(props.node.children) && props.node.children.length > 0)
const icon = computed(() => props.icons[props.node.k])
// 分组：用父级路径嵌套；叶子：优先用节点显式 path，否则用扁平路由路径，与 router 配置一致
const index = computed(() => {
  if (props.node.path) return props.node.path
  return hasChildren.value ? `${props.base}/${props.node.k}` : `${props.root}/${props.node.k}`
})
</script>
