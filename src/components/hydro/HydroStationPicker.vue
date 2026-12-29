<!-- 水文测站选择器：搜索 + 常用/最近 + 系统配置树（上海市水文总站 / 区水文机构），要素统一放在查询条件区 -->
<template>
  <div class="sp">
    <div class="sp-hd">
      <span class="ttl">测站列表</span>
      <span class="cnt">共 {{ total }} 个</span>
    </div>

    <div class="sp-search">
      <span class="ico">🔍</span>
      <input v-model.trim="kw" type="text" placeholder="搜索站名 / 站码" />
      <span v-if="kw" class="clr" @click="kw = ''">×</span>
    </div>

    <div class="sp-body">
      <!-- 搜索：跨机构扁平结果 -->
      <template v-if="kw">
        <div class="sec-title">搜索结果（{{ matched.length }}）</div>
        <div v-if="!matched.length" class="empty">没有匹配的测站</div>
        <div
          v-for="st in matched.slice(0, 120)"
          :key="st.code"
          class="st-item"
          :class="{ on: st.code === modelValue }"
          @click="pick(st.code)"
        >
          <span class="nm">{{ st.nm }}</span>
        </div>
        <div v-if="matched.length > 120" class="more">仅显示前 120 个，请继续输入缩小范围</div>
      </template>

      <template v-else>
        <div v-if="favorites.length" class="sec">
          <div class="sec-title">常用站点</div>
          <div class="chips">
            <span
              v-for="st in favorites"
              :key="st.code"
              class="chip"
              :class="{ on: st.code === modelValue }"
              @click="pick(st.code)"
            >{{ st.nm }}</span>
          </div>
        </div>

        <div v-if="recent.length" class="sec">
          <div class="sec-title">最近查看</div>
          <div class="chips">
            <span
              v-for="st in recent"
              :key="st.code"
              class="chip"
              :class="{ on: st.code === modelValue }"
              @click="pick(st.code)"
            >{{ st.nm }}</span>
          </div>
        </div>

        <div class="sec">
          <div class="sec-title">系统配置</div>
          <div v-for="o in ORG_TREE" :key="o.org" class="org">
            <div class="org-hd" @click="openedOrg[o.org] = !openedOrg[o.org]">
              <span class="ar">{{ openedOrg[o.org] ? '▾' : '▸' }}</span>
              <span class="on">{{ o.org }}</span>
              <span class="tc">{{ countOf(o) }}</span>
            </div>
            <div v-show="openedOrg[o.org]" class="org-bd">
              <div v-for="g in o.groups" :key="g.name" class="team">
                <div class="team-hd" @click="openedGroup[g.name] = !openedGroup[g.name]">
                  <span class="ar">{{ openedGroup[g.name] ? '▾' : '▸' }}</span>
                  <span class="tn">{{ g.name }}</span>
                  <span class="tc">{{ g.stations.length }}</span>
                </div>
                <div v-show="openedGroup[g.name]" class="team-bd">
                  <div
                    v-for="st in g.stations"
                    :key="st.code"
                    class="st-item"
                    :class="{ on: st.code === modelValue }"
                    @click="pick(st.code)"
                  >
                    <span class="nm">{{ st.nm }}</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </template>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, reactive } from 'vue'
import { ORG_TREE, STATIONS, STATION_MAP, FAVORITE_CODES } from '@/data/hydroQuery'

const props = defineProps({
  modelValue: { type: String, default: '' },
  recentCodes: { type: Array, default: () => [] }
})
const emit = defineEmits(['update:modelValue'])

const kw = ref('')
const total = STATIONS.length

const favorites = computed(() => FAVORITE_CODES.map((c) => STATION_MAP.get(c)).filter(Boolean))
const recent = computed(() => props.recentCodes.map((c) => STATION_MAP.get(c)).filter(Boolean))

const matched = computed(() => {
  const q = kw.value.toLowerCase()
  const out = []
  for (const st of STATIONS) {
    if (st.nm.toLowerCase().includes(q) || String(st.code).includes(q)) out.push(st)
    if (out.length >= 200) break
  }
  return out
})

const openedOrg = reactive({ 上海市水文总站: true, 区水文机构: true })
const openedGroup = reactive({})

function countOf(o) {
  return o.groups.reduce((n, g) => n + g.stations.length, 0)
}

function pick(code) {
  emit('update:modelValue', code)
}
</script>

<style scoped>
.sp {
  width: 268px;
  flex: none;
  background: #fff;
  border: 1px solid #e4e7ed;
  border-radius: 8px;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}
.sp-hd {
  padding: 12px 14px 6px;
  display: flex;
  align-items: center;
  justify-content: space-between;
}
.sp-hd .ttl { font-size: 15px; font-weight: 600; color: #303133; }
.sp-hd .cnt { font-size: 12px; color: #909399; }

.sp-search {
  position: relative;
  margin: 4px 12px 8px;
  display: flex;
  align-items: center;
  background: #f5f7fa;
  border: 1px solid transparent;
  border-radius: 6px;
  padding: 0 8px;
}
.sp-search:focus-within { border-color: #017de4; background: #fff; }
.sp-search .ico { font-size: 12px; opacity: .55; }
.sp-search input {
  flex: 1;
  border: none;
  outline: none;
  background: transparent;
  height: 32px;
  padding: 0 6px;
  font-size: 13px;
  color: #303133;
}
.sp-search .clr { cursor: pointer; color: #909399; font-size: 16px; padding: 0 2px; }
.sp-search .clr:hover { color: #606266; }

.sp-body { flex: 1; overflow-y: auto; padding: 0 8px 10px; }
.sec { margin-top: 6px; }
.sec-title {
  font-size: 12px;
  color: #909399;
  padding: 6px 6px 4px;
}
.chips { display: flex; flex-wrap: wrap; gap: 6px; padding: 0 4px 4px; }
.chip {
  font-size: 12.5px;
  padding: 3px 9px;
  border-radius: 12px;
  background: #f0f5fb;
  color: #35506a;
  cursor: pointer;
  white-space: nowrap;
}
.chip:hover { background: #e1eefc; }
.chip.on { background: #017de4; color: #fff; }

.org { margin-bottom: 4px; }
.org-hd {
  display: flex;
  align-items: center;
  gap: 5px;
  padding: 7px 6px;
  cursor: pointer;
  user-select: none;
  border-radius: 5px;
  background: #f5f8fc;
  font-size: 13.5px;
  color: #303133;
  margin-bottom: 2px;
}
.org-hd:hover { background: #ecf5ff; }
.org-hd .ar { width: 12px; color: #909399; font-size: 11px; }
.org-hd .on { font-weight: 600; flex: 1; }
.org-hd .tc { font-size: 12px; color: #909399; }
.org-bd { padding-left: 10px; }

.team { margin-bottom: 2px; }
.team-hd {
  display: flex;
  align-items: center;
  gap: 5px;
  padding: 6px 6px;
  cursor: pointer;
  user-select: none;
  border-radius: 5px;
  font-size: 13px;
  color: #303133;
}
.team-hd:hover { background: #f5f7fa; }
.team-hd .ar { width: 12px; color: #909399; font-size: 11px; }
.team-hd .tn { font-weight: 500; flex: 1; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.team-hd .tc { font-size: 12px; color: #909399; }
.team-bd { padding-left: 10px; }

.st-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 6px 8px 6px 10px;
  border-radius: 5px;
  cursor: pointer;
  font-size: 13px;
  color: #4a5568;
  border-left: 2px solid transparent;
}
.st-item:hover { background: #f0f6fd; }
.st-item.on {
  background: #ecf5ff;
  color: #017de4;
  border-left-color: #017de4;
  font-weight: 600;
}
.st-item .nm { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.st-item .cd { font-size: 11.5px; color: #a0a8b3; flex: none; font-variant-numeric: tabular-nums; }
.st-item.on .cd { color: #6ba9e0; }

.empty, .more { font-size: 12.5px; color: #909399; padding: 12px 8px; text-align: center; }
.more { padding: 6px; }
</style>
