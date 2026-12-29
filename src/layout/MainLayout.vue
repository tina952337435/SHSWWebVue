<template>
  <div class="layout">
    <header class="topbar">
      <div class="logo">
        <span class="mark">
          <img :src="logoUrl" alt="中国水文" />
        </span>
        <span class="tt">{{ SYS_TITLE }}</span>
      </div>

      <nav class="topnav">
        <div
          v-for="m in MODULES"
          :key="m.k"
          class="nav-item"
          @mouseenter="openDrop(m)"
          @mouseleave="closeDrop"
        >
          <a class="nav-link" :class="{ on: activeModule === m.k }" @click="goNav(m)">
            <NavIcon class="ni" :name="m.k" />
            <span>{{ m.n }}</span>
          </a>
          <transition name="drop">
            <div v-if="m.drop && dropKey === m.k" class="nav-drop">
              <div
                v-for="s in SUBMENUS[m.k]"
                :key="s.k"
                class="nd-item"
                :class="{ on: activeModule === m.k && dropActive === s.k }"
                @click="goDrop(m.k, s.k)"
              >
                <el-icon><component :is="SUB_ICONS[s.k] || Document" /></el-icon>
                <span>{{ s.n }}</span>
              </div>
            </div>
          </transition>
        </div>
      </nav>

      <div class="right">
        <!-- <span class="tm">{{ clock }}</span> -->
        <div class="user">
          <el-icon class="ui"><User /></el-icon>
          <span class="un">管理员</span>
          <el-icon class="cr"><ArrowDown /></el-icon>
        </div>
      </div>
    </header>

    <div class="shell">
      <!-- 左侧子菜单：结构与样式对齐参考项目 MixLayout（el-menu + 60px 折叠头） -->
      <aside
        v-if="sideMenu && sideMenu.length"
        class="side"
        :class="{ collapsed }"
      >
        <div class="side-hd">
          <el-icon class="fold" @click="collapsed = !collapsed">
            <Expand v-if="collapsed" />
            <Fold v-else />
          </el-icon>
        </div>

        <el-menu
          ref="menuRef"
          :key="menuKey"
          :default-active="activeSub"
          :default-openeds="openKeys"
          :collapse="collapsed"
          class="side-menu"
          @select="goSub"
        >
          <SideMenuItem
            v-for="it in sideMenu"
            :key="it.k"
            :node="it"
            :base="menuBase"
            :root="menuBase"
            :icons="SUB_ICONS"
          />
        </el-menu>
      </aside>

      <main class="main">
        <router-view />
      </main>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, watch, nextTick, onMounted, onBeforeUnmount } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import {
  Odometer, Cloudy, DataAnalysis, Histogram, Document,
  User, ArrowDown, Fold, Expand, Switch, Bell, TrendCharts, Cpu,
  Location, OfficeBuilding, Tickets, Ship, Collection, Setting, Connection
} from '@element-plus/icons-vue'
import { SYS_TITLE, MODULES, SUBMENUS } from '@/config/menu'
import SideMenuItem from '@/components/SideMenuItem.vue'
import NavIcon from '@/components/NavIcon.vue'

// public 下的静态资源：用 BASE_URL 拼接，兼容根路径 / 子路径部署
const logoUrl = `${import.meta.env.BASE_URL}images/logo.png`

const route = useRoute()
const router = useRouter()

const activeModule = computed(() => {
  if (route.name === 'home') return 'home'
  if (route.path.startsWith('/zp')) return 'zp'
  return route.params.mod || route.meta.mod || 'home'
})

const activeSub = computed(() => {
  // 水情预报的菜单 index 是完整路径
  if (activeModule.value === 'swyb') return route.path
  // 船舶管理：子菜单路径 /zw/cb/<tab> 直接高亮对应子项
  if (route.path.startsWith('/zw/cb/')) return route.path
  // 二级页面：高亮其所属菜单项
  if (route.path === '/zp/stlrb') return '/zp/stllreport'
  if (route.path === '/zp/qrsj') return '/zp/stllqc'
  if (route.path === '/swjc/brgen') return '/swjc/brmgr'
  // 水质自动监测月报：生成页由月报列表进入，菜单仍高亮该项
  if (route.path === '/szjg/szyybg') return '/szjg/szyyb'
  const s = route.params.sub || route.meta.sub || ''
  return s ? `/${activeModule.value}/${s}` : ''
})

// 下拉菜单当前项：二级模块（水情预报用 meta.sub）
const dropActive = computed(() => route.meta.sub || route.params.sub || '')

// 左侧子菜单：
// - 普通模块 = 该模块的二级菜单
// - 水情预报 = 当前二级模块自己的功能项；没有配置功能项的二级模块不显示左侧菜单
const sideMenu = computed(() => {
  if (activeModule.value !== 'swyb') return SUBMENUS[activeModule.value] || []
  const tops = SUBMENUS.swyb || []
  const top = tops.find((x) => x.k === dropActive.value)
  return top && top.children && top.children.length ? top.children : []
})

// 左侧菜单 index 的路径前缀：水情预报按当前二级模块的完整路径，其余模块按模块路径
const menuBase = computed(() =>
  activeModule.value === 'swyb' ? `/swyb/${dropActive.value}` : `/${activeModule.value}`
)

// 切换二级模块时重建左侧菜单（让 default-openeds 生效）
const menuKey = computed(() =>
  activeModule.value === 'swyb' ? `swyb-${dropActive.value}` : activeModule.value
)
// 左侧有子项的分组默认全部收起；只有当前所在分组自动展开
const openKeys = computed(() => {
  const groups = sideMenu.value.filter((n) => n.children && n.children.length)
  return groups
    .filter((n) => n.children.some((c) =>
      `${menuBase.value}/${c.k}` === activeSub.value ||
      (c.children && c.children.length && route.path.startsWith(`${menuBase.value}/${c.k}`))
    ))
    .map((n) => `${menuBase.value}/${n.k}`)
})

// 路由切换后（如月报生成页等隐藏子页）自动展开当前子项所在分组
const menuRef = ref(null)
watch(() => [activeSub.value, menuKey.value], () => {
  nextTick(() => {
    openKeys.value.forEach((k) => { if (menuRef.value && menuRef.value.open) menuRef.value.open(k) })
  })
})

function goModule(k) {
  if (k === 'home') { router.push('/home'); return }
  const subs = SUBMENUS[k] || []
  const first = subs[0]
  if (!first) { router.push(`/${k}`); return }
  // 一级项若带 children，进入它的第一个子项
  const sub = first.children && first.children.length ? first.children[0].k : first.k
  router.push(`/${k}/${sub}`)
}

// 顶栏悬浮下拉（仅 MODULES 里 drop: true 的项，目前是「水情预报」）
const dropKey = ref('')
let dropTimer = null
function openDrop(m) {
  if (!m.drop) return
  clearTimeout(dropTimer)
  dropKey.value = m.k
}
function closeDrop() {
  clearTimeout(dropTimer)
  dropTimer = setTimeout(() => { dropKey.value = '' }, 120)
}
function goDrop(mk, sk) {
  dropKey.value = ''
  router.push(`/${mk}/${sk}`)
}

// 顶栏导航：带 href 的项（如驾驶舱）走外链，其余走内部路由
function goNav(m) {
  dropKey.value = ''
  if (m.href) { window.open(m.href, '_blank', 'noopener,noreferrer'); return }
  goModule(m.k)
}

// 按菜单路径找到对应菜单节点（支持带 href 的外部链接项）
function findMenuNode(list, prefix, target) {
  for (const n of list || []) {
    if (Array.isArray(n.children) && n.children.length) {
      const r = findMenuNode(n.children, `${prefix}/${n.k}`, target)
      if (r) return r
    } else if (`${prefix}/${n.k}` === target) {
      return n
    }
  }
  return null
}
function goSub(k) {
  let node = null
  for (const mod of Object.keys(SUBMENUS)) {
    node = findMenuNode(SUBMENUS[mod], `/${mod}`, k)
    if (node) break
  }
  if (node && node.href) {
    window.open(node.href, '_blank', 'noopener,noreferrer')
    return
  }
  router.push(k)
}

// 二级菜单图标（与参考项目一致：一级菜单项带图标）
const SUB_ICONS = {
  gis: Location,
  stations: OfficeBuilding,
  stat: DataAnalysis,
  sb: Cpu,
  jz: TrendCharts,
  bz: Collection,
  group: Collection,
  tjdc: Document,
  gd: Tickets,
  cb: Ship,
  sp: DataAnalysis,
  szgis: Location,
  sjsh: Document,
  sjhb: Document,
  sjrz: Tickets,
  sjjz: Setting,
  jcjg: Collection,
  gghh: Document,
  zdtu: Histogram,
  cszbsh: Document,
  cszbgl: Setting,
  cszbtj: Histogram,
  szcx: DataAnalysis,
  szpj: Histogram,
  szyyb: Collection,
  cszb: Cpu,
  /* 水资源评价 → 水资源评价管理 */
  zpgl: DataAnalysis,
  wmap: Location,
  sanc: Histogram,
  gongbao: Document,
  water: TrendCharts,
  rainiso: Cloudy,
  model: Cpu,
  annual: Collection,
  /* 水资源评价 → 生态流量(水位)管理 */
  stll: Bell,
  stllov: Odometer,
  stllmulti: Histogram,
  stllstat: TrendCharts,
  slldispatch: Tickets,
  stllflow: Connection,
  stllreport: Document,
  stllqc: Switch,
  /* 水文监测 */
  dq: DataAnalysis,
  ycx: TrendCharts,
  sqfx: TrendCharts,
  yqfx: Cloudy,
  llfx: Histogram,
  yt: Location,
  rt: Odometer,
  brmgr: Document,
  swannual: Document,
  zh: Odometer,
  zhxx: Odometer,
  sqyc: TrendCharts,
  sqtj: Histogram,
  sqtb: Document,
  tfb: Cloudy,
  xtgl: Setting,
  hsyb: TrendCharts,
  tfjc: Cloudy,
  tffx: DataAnalysis,
  lstf: DataAnalysis,
  bysh: Cloudy,
  shyb: TrendCharts,
  yjfb: Bell
}

// 侧边栏折叠
const collapsed = ref(false)

// 时钟
const clock = ref('')
let timer = null
function tick() {
  const d = new Date()
  const p = (n) => String(n).padStart(2, '0')
  clock.value = `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}`
}
onMounted(() => { tick(); timer = setInterval(tick, 1000) })
onBeforeUnmount(() => { clearInterval(timer) })
</script>
