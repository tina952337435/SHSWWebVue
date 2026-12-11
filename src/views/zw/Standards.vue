<template>
  <div class="bz">
    <!-- 左侧：原文预览 -->
    <div class="bz-main">
      <div class="bz-main-hd">
        <span class="l"><span class="ico">▤</span>标准原文预览<template v-if="cur"> · {{ cur.name }}</template></span>
        <span class="r" v-if="cur">{{ cur.code }}</span>
      </div>

      <div class="bz-frame">
        <div v-if="cur" class="paper-scroll">
          <!-- 封面 -->
          <div class="paper cover">
            <div class="cover-code">{{ cur.code }}</div>
            <h1>{{ cur.name }}</h1>
            <div class="cover-line"></div>
            <div class="cover-type">{{ cur.type }}</div>
            <div class="cover-dept">{{ cur.dept }}</div>
            <div class="cover-date">发布 {{ cur.publish }}　实施 {{ cur.effective }}</div>
          </div>

          <!-- 目次 -->
          <div class="paper">
            <div class="pg-hd">{{ cur.name }}</div>
            <div class="pg-sec">目　次</div>
            <div class="toc">
              <div v-for="(c, i) in TOC" :key="c" class="toc-row">
                <span>{{ i + 1 }}　{{ c }}</span>
                <i>{{ i + 1 }}</i>
              </div>
            </div>
            <div class="pg-ft">{{ cur.code }} · 2</div>
          </div>

          <!-- 正文 -->
          <div class="paper">
            <div class="pg-hd">{{ cur.name }}</div>
            <div class="pg-sec">1　总　则</div>
            <p v-for="(p, i) in bodyParas" :key="i">{{ p }}</p>
            <div class="pg-sec">2　适用范围</div>
            <p>{{ cur.scope }}。</p>
            <p>2.0.2　本标准适用于本市水文测站的规划、建设、运行维护与资料管理，其他相关业务可参照执行。</p>
            <p>2.0.3　测站建设除应符合本标准外，尚应符合国家现行有关标准的规定。</p>
            <div class="pg-ft">{{ cur.code }} · 3</div>
          </div>
        </div>
        <div v-else class="pv-empty">请从右侧选择一项标准规范规程</div>
      </div>
    </div>

    <!-- 右侧：标准列表 -->
    <div class="bz-side">
      <div class="bz-side-hd">
        <input v-model="q.kw" class="side-search" type="text" placeholder="标准名称 / 编号 / 发布单位" />
      </div>

      <div class="bz-filter">
        <div class="chips">
          <span class="chip" :class="{ on: !q.type }" @click="q.type = ''">全部</span>
          <span
            v-for="t in STD_TYPES"
            :key="t"
            class="chip"
            :class="{ on: q.type === t }"
            @click="q.type = t"
          >{{ t }}</span>
        </div>
      </div>

      <div class="bz-list">
        <div
          v-for="s in rows"
          :key="s.id"
          class="bz-item"
          :class="{ on: cur && cur.id === s.id }"
          @click="cur = s"
        >
          <div class="nm">{{ s.name }}</div>
          <div class="sub">{{ s.code }} · {{ s.type }}</div>
          <div class="sub">
            {{ s.publish }} 发布 · {{ s.effective }} 实施
            <span class="st" :class="stKey(s.status)">{{ s.status }}</span>
          </div>
        </div>
        <div v-if="!rows.length" class="empty">没有符合条件的标准规范</div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive, computed } from 'vue'
import { STANDARDS, STD_TYPES } from '@/data/standards'

const q = reactive({ kw: '', type: '' })

const rows = computed(() => STANDARDS.filter((s) => {
  if (q.type && s.type !== q.type) return false
  if (q.kw) {
    const k = q.kw.trim()
    if (!(s.name.includes(k) || s.code.includes(k) || s.dept.includes(k))) return false
  }
  return true
}))

const cur = ref(STANDARDS[0])

const TOC = ['总则', '术语与符号', '站网布设', '观测与测验', '数据采集与传输', '资料整编', '质量控制与验收']

const bodyParas = computed(() => {
  const s = cur.value
  if (!s) return []
  return [
    `1.0.1　为规范${s.name.replace(/规范|标准|导则|规程/g, '')}工作，保证水文监测成果质量，制定本标准。`,
    `1.0.2　本标准适用于${s.scope}。`,
    '1.0.3　水文测验应采用经检定合格的仪器设备，并按规定的观测频次和精度要求开展观测。',
    '1.0.4　测站建设应满足防汛抗旱、水资源管理、水生态保护等业务对水文信息的需求。'
  ]
})

const stKey = (s) => ({ 现行: 'cur', 修订中: 'rev', 即将实施: 'soon' }[s] || '')
</script>

<style scoped>
.bz { display: flex; height: 100%; background: #f2f4f7; }

/* 左侧预览 */
.bz-main { flex: 1; min-width: 0; display: flex; flex-direction: column; padding: 12px; gap: 10px; }
.bz-main-hd {
  flex: none;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  height: 42px;
  padding: 0 14px;
  background: #fff;
  border: 1px solid var(--bnd);
  border-radius: 4px;
}
.bz-main-hd .l {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
  font-size: 14px;
  font-weight: 700;
  color: #1f2d3d;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.bz-main-hd .ico { color: #017de4; }
.bz-main-hd .r { flex: none; font-size: 12.5px; color: #8a9aab; }

.bz-frame {
  flex: 1;
  min-height: 0;
  background: #eef2f6;
  border: 1px solid var(--bnd);
  border-radius: 4px;
  overflow: hidden;
}
.paper-scroll { height: 100%; overflow: auto; padding: 22px 0 30px; display: flex; flex-direction: column; align-items: center; gap: 22px; }

/* A4 纸面 */
.paper {
  width: 620px;
  max-width: 92%;
  min-height: 780px;
  background: #fff;
  box-shadow: 0 4px 18px rgba(20, 40, 70, .14);
  padding: 52px 54px 44px;
  box-sizing: border-box;
  color: #24303c;
  font-family: "FangSong", "仿宋", "Songti SC", serif;
  position: relative;
}
.paper.cover { min-height: 780px; text-align: center; padding-top: 120px; }
.cover-code { font-size: 15px; letter-spacing: 1px; color: #55606c; }
.cover h1 { font-size: 30px; color: #10202f; margin: 42px 0 24px; letter-spacing: 3px; font-weight: 700; }
.cover-line { width: 120px; height: 3px; background: #1c2b3a; margin: 0 auto 24px; }
.cover-type { font-size: 16px; color: #33414f; margin-bottom: 8px; }
.cover-dept { font-size: 15px; color: #33414f; }
.cover-date { margin-top: 200px; font-size: 14px; color: #55606c; }

.pg-hd { text-align: center; font-size: 15px; color: #55606c; padding-bottom: 14px; border-bottom: 1px solid #d8dde4; margin-bottom: 30px; }
.pg-sec { font-size: 17px; font-weight: 700; color: #10202f; margin: 24px 0 12px; font-family: "SimHei", "黑体", sans-serif; }
.paper p { font-size: 14px; line-height: 2.1; text-indent: 2em; margin: 0 0 8px; }
.pg-ft { position: absolute; left: 0; right: 0; bottom: 20px; text-align: center; font-size: 11px; color: #9aa5b1; }

.toc { padding: 0 18px; }
.toc-row { display: flex; align-items: baseline; justify-content: space-between; font-size: 14px; line-height: 2.4; border-bottom: 1px dotted #cfd6df; }
.toc-row i { font-style: normal; color: #55606c; }
.pv-empty { height: 100%; display: flex; align-items: center; justify-content: center; color: #8a94a3; font-size: 13px; }

/* 右侧列表 */
.bz-side {
  width: 360px;
  flex: none;
  display: flex;
  flex-direction: column;
  background: #fff;
  border-left: 1px solid var(--bnd);
}
.bz-side-hd {
  flex: none;
  display: flex;
  align-items: center;
  padding: 10px 12px;
  border-bottom: 1px solid #ebeef5;
}
.side-search {
  flex: 1;
  min-width: 0;
  height: 30px;
  padding: 0 9px;
  border: 1px solid #dcdfe6;
  border-radius: 3px;
  font-size: 13px;
  outline: none;
}
.side-search:focus { border-color: #017de4; }

.bz-filter { flex: none; padding: 8px 10px; border-bottom: 1px solid #ebeef5; }
.chips { display: flex; flex-wrap: nowrap; gap: 4px; }
.chip {
  flex: 1 1 auto;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  height: 26px;
  padding: 0 4px;
  border: 1px solid #dcdfe6;
  border-radius: 3px;
  background: #fff;
  color: #303133;
  font-size: 12px;
  line-height: 1;
  cursor: pointer;
  white-space: nowrap;
}
.chip:hover { border-color: #017de4; color: #017de4; }
.chip.on { border-color: #017de4; background: #017de4; color: #fff; font-weight: 600; }

.bz-list { flex: 1; min-height: 0; overflow: auto; padding: 8px; }
.bz-item {
  padding: 10px 12px;
  border: 1px solid #e6ebf2;
  border-radius: 5px;
  margin-bottom: 8px;
  cursor: pointer;
  transition: border-color .15s, background .15s;
}
.bz-item:hover { border-color: #b9cde3; }
.bz-item.on { border-color: #017de4; background: #eef6ff; }
.bz-item .nm { font-size: 13.5px; font-weight: 700; color: #1f2d3d; }
.bz-item .sub { margin-top: 3px; font-size: 12px; color: #8296a8; }
.bz-item .sub:last-child { display: flex; align-items: center; gap: 6px; }
.st { font-size: 11px; padding: 0 6px; border-radius: 8px; }
.st.cur { color: #26a869; background: #eef8f2; }
.st.rev { color: #017de4; background: #eef6fe; }
.st.soon { color: #7b8cff; background: #eef1ff; }
.empty { padding: 26px 0; text-align: center; color: #909399; font-size: 13px; }
</style>
