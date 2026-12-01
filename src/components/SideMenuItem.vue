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
  base: { type: String, required: true },
  icons: { type: Object, default: () => ({}) }
})

const index = computed(() => `${props.base}/${props.node.k}`)
const hasChildren = computed(() => Array.isArray(props.node.children) && props.node.children.length > 0)
const icon = computed(() => props.icons[props.node.k])
</script>
