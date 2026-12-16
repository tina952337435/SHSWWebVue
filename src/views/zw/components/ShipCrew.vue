<template>
  <div class="cr">
    <!-- 条件栏 -->
    <div class="cr-cond">
      <span class="lb">公司名称：</span>
      <input v-model="q.company" class="ipt" type="text" placeholder="请输入" />
      <span class="lb">人员姓名：</span>
      <input v-model="q.name" class="ipt" type="text" placeholder="请输入" />
      <span class="lb">性别：</span>
      <select v-model="q.sex" class="sel">
        <option value="">请选择</option>
        <option value="男">男</option>
        <option value="女">女</option>
      </select>
      <button class="btn-q" type="button" @click="doQuery">查询</button>
      <div class="cr-ops">
        <button class="btn-add" type="button" @click="openNew">＋新增</button>
        <button class="btn-exp" type="button" @click="exportList">导出</button>
        <button class="btn-mode" type="button" @click="mode = mode === 'card' ? 'table' : 'card'">
          {{ mode === 'card' ? '图表切换' : '卡片切换' }}
        </button>
      </div>
    </div>

    <!-- 卡片列表 -->
    <div v-if="mode === 'card'" class="cr-list">
      <div v-for="c in rows" :key="c.id" class="cr-card">
        <div class="cr-photo">
          <svg viewBox="0 0 48 48" width="34" height="34" aria-hidden="true">
            <circle cx="24" cy="17" r="9" fill="#c9d4e0" />
            <path d="M8 42c0-9 7.2-14 16-14s16 5 16 14z" fill="#c9d4e0" />
          </svg>
        </div>
        <div class="cr-info">
          <div class="cr-hd">
            <span class="cr-name">{{ c.name }}--{{ c.post }}</span>
            <span class="cr-icons">
              <button type="button" title="查看" @click="openView(c)">
                <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M2 12s3.6-6.5 10-6.5S22 12 22 12s-3.6 6.5-10 6.5S2 12 2 12z"/><circle cx="12" cy="12" r="2.8"/></svg>
              </button>
              <button type="button" title="编辑" @click="openEdit(c)">
                <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M4 20h4L20 8l-4-4L4 16v4z"/><path d="M14 6l4 4"/></svg>
              </button>
              <button type="button" title="删除" @click="remove(c)">
                <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M4 7h16"/><path d="M9 7V4h6v3"/><path d="M6 7l1 13h10l1-13"/><path d="M10 11v6M14 11v6"/></svg>
              </button>
            </span>
          </div>
          <div class="cr-rows">
            <div class="r"><span class="k">性别：</span><span class="v">{{ c.sex }}</span></div>
            <div class="r"><span class="k">联系电话：</span><span class="v">{{ c.phone }}</span></div>
            <div class="r"><span class="k">身份证号码：</span><span class="v">{{ c.idno }}</span></div>
            <div class="r"><span class="k">所属公司：</span><span class="v">{{ c.company }}</span></div>
            <div class="r"><span class="k">居住地址：</span><span class="v">{{ c.address }}</span></div>
          </div>
        </div>
      </div>
      <div v-if="!rows.length" class="cr-empty">没有符合条件的船员</div>
    </div>

    <!-- 表格视图 -->
    <div v-else class="card cr-table">
      <div class="bd">
        <table class="dt cr-tb">
          <thead>
            <tr>
              <th rowspan="2" style="width: 70px">姓名</th>
              <th rowspan="2" style="width: 70px">职务</th>
              <th rowspan="2" style="width: 160px">身份证号</th>
              <th rowspan="2">居住地址</th>
              <th rowspan="2">户籍地址</th>
              <th rowspan="2" style="width: 110px">手机</th>
              <th rowspan="2" style="width: 90px">紧急联系人</th>
              <th rowspan="2" style="width: 120px">紧急联系人电话</th>
              <th colspan="3">证书</th>
            </tr>
            <tr>
              <th style="width: 110px">名称</th>
              <th style="width: 130px">有效期</th>
              <th style="width: 70px">照片</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="c in rows" :key="c.id">
              <td>{{ c.name }}</td>
              <td>{{ c.post }}</td>
              <td class="num">{{ c.idno }}</td>
              <td class="ellipsis" :title="c.address">{{ c.address }}</td>
              <td class="ellipsis" :title="c.home">{{ c.home }}</td>
              <td class="num">{{ c.phone }}</td>
              <td>{{ c.contact }}</td>
              <td class="num">{{ c.contactPhone }}</td>
              <td>{{ c.certName }}</td>
              <td class="ellipsis" :title="c.certValid">{{ c.certValid }}</td>
              <td><span class="cert-ph">加载失败</span></td>
            </tr>
            <tr v-if="!rows.length">
              <td colspan="11" class="empty">没有符合条件的船员</td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <!-- 新增 / 编辑弹窗 -->
    <el-dialog v-model="ed.open" :title="ed.id ? '编辑' : '新增'" width="640px" append-to-body align-center class="cr-dialog">
      <div class="nf">
        <div class="nf-row">
          <label><span class="req">*</span>人员姓名</label>
          <input v-model="ed.name" type="text" placeholder="请输入人员姓名" />
        </div>
        <div class="nf-row">
          <label><span class="req">*</span>岗位</label>
          <input v-model="ed.post" type="text" placeholder="请输入岗位" />
        </div>
        <div class="nf-row">
          <label><span class="req">*</span>性别</label>
          <select v-model="ed.sex">
            <option value="" disabled>请选择性别</option>
            <option value="男">男</option>
            <option value="女">女</option>
          </select>
        </div>
        <div class="nf-row">
          <label><span class="req">*</span>联系电话</label>
          <input v-model="ed.phone" type="text" placeholder="请输入联系电话" />
        </div>
        <div class="nf-row">
          <label><span class="req">*</span>身份证号码</label>
          <input v-model="ed.idno" type="text" placeholder="请输入身份证号码" />
        </div>
        <div class="nf-row">
          <label><span class="req">*</span>所属公司</label>
          <input v-model="ed.company" type="text" placeholder="请输入所属公司" />
        </div>
        <div class="nf-row full">
          <label><span class="req">*</span>居住地址</label>
          <input v-model="ed.address" type="text" placeholder="请输入居住地址" />
        </div>
      </div>
      <template #footer>
        <button class="btn-cancel" type="button" @click="ed.open = false">取消</button>
        <button class="btn-ok" type="button" @click="save">确认</button>
      </template>
    </el-dialog>

    <!-- 查看弹窗 -->
    <el-dialog v-model="vw.open" title="船员信息" width="560px" append-to-body align-center class="cr-dialog">
      <div v-if="vw.data" class="vw">
        <div class="n">{{ vw.data.name }}--{{ vw.data.post }}</div>
        <div class="r"><span class="k">性别：</span><span>{{ vw.data.sex }}</span></div>
        <div class="r"><span class="k">联系电话：</span><span>{{ vw.data.phone }}</span></div>
        <div class="r"><span class="k">身份证号码：</span><span>{{ vw.data.idno }}</span></div>
        <div class="r"><span class="k">所属公司：</span><span>{{ vw.data.company }}</span></div>
        <div class="r"><span class="k">居住地址：</span><span>{{ vw.data.address }}</span></div>
      </div>
      <template #footer>
        <button class="btn-cancel" type="button" @click="vw.open = false">关闭</button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, reactive, computed } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { downloadCsv } from '@/utils/csv'

const CREW = [
  { id: 1, name: '黄昊', post: '水手', sex: '男', phone: '18017209256', idno: '310105199201035076', company: '上海浦江游览集团有限公司', address: '上海市浦东新区川环南路76弄12号402', home: '上海市浦东新区川环南路76弄12号402', contact: '施洪琴', contactPhone: '18916626482', certName: '测试证书', certValid: '2023-09-01 — 2028-08-31' },
  { id: 2, name: '施祖德', post: '大副', sex: '男', phone: '17701606078', idno: '310230196402221498', company: '上海浦江游览集团有限公司', address: '上海市崇明区向化镇南江村闸909号', home: '上海市崇明区城桥镇兴贤街29号303室', contact: '王海娟', contactPhone: '15900966408', certName: '证书2', certValid: '2023-09-01 — 2028-08-31' },
  { id: 3, name: '徐张峰', post: '二副', sex: '男', phone: '13390987979', idno: '320623198702068770', company: '上海浦江游览集团有限公司', address: '江苏省南通市如东县环镇乡居民组', home: '江苏省如东县掘港镇雨润11-1-302', contact: '邱培培', contactPhone: '13712417165', certName: '测试证书', certValid: '2023-09-01 — 2028-08-31' },
  { id: 4, name: '毛华荣', post: '轮机长', sex: '男', phone: '13651909696', idno: '310228197912292811', company: '上海浦江游览集团有限公司', address: '上海市金山区朱泾镇塘园路238弄53号102室', home: '上海市金山区朱泾镇塘园路238弄53号102室', contact: '何喜林', contactPhone: '15821059050', certName: '测试证书', certValid: '2023-09-01 — 2028-08-31' },
  { id: 5, name: '沈慧', post: '大管轮', sex: '男', phone: '13681749905', idno: '310228197911240833', company: '上海浦江游览集团有限公司', address: '上海市金山区亭林镇亭西村5050号', home: '上海市金山区亭林镇亭西村5050号', contact: '盛琼', contactPhone: '15901854285', certName: '测试证书', certValid: '2023-09-01 — 2028-08-31' },
  { id: 6, name: '张建良', post: '二管轮', sex: '男', phone: '13661926478', idno: '310230197203085176', company: '上海浦江游览集团有限公司', address: '上海市崇明区陈家镇奚家港渔业村469号2室', home: '上海市崇明区陈家镇奚家港渔业村469号2室', contact: '陈玉勤', contactPhone: '13817318398', certName: '测试证书', certValid: '2023-09-01 — 2028-08-31' },
  { id: 7, name: '张卫卫', post: '三管轮', sex: '男', phone: '13818509357', idno: '310104197903094016', company: '上海浦江游览集团有限公司', address: '上海市金山区吕巷镇蔷薇村洲湾1组', home: '上海市金山区朱泾镇万祥金邸8号301室', contact: '黄梁菊', contactPhone: '13816430792', certName: '测试证书', certValid: '2023-09-01 — 2028-08-31' },
  { id: 8, name: '朱伟', post: '船长', sex: '男', phone: '13817138077', idno: '31010119731020361X', company: '上海浦江游览集团有限公司', address: '上海市崇明区横沙乡新北村13组', home: '上海市宝山区月浦五村46号甲302室', contact: '姜晓华', contactPhone: '13817198749', certName: '测试证书', certValid: '2023-09-01 — 2028-08-31' }
]

const list = ref(CREW.map((c) => ({ ...c })))
const q = reactive({ company: '', name: '', sex: '' })
const applied = reactive({ company: '', name: '', sex: '' })
const mode = ref('card')

function doQuery() {
  applied.company = q.company.trim()
  applied.name = q.name.trim()
  applied.sex = q.sex
}

const rows = computed(() => list.value.filter((c) => {
  if (applied.company && !c.company.includes(applied.company)) return false
  if (applied.name && !c.name.includes(applied.name)) return false
  if (applied.sex && c.sex !== applied.sex) return false
  return true
}))

/* 新增 / 编辑 */
const blank = () => ({ open: false, id: null, name: '', post: '', sex: '', phone: '', idno: '', company: '', address: '', home: '', contact: '', contactPhone: '', certName: '', certValid: '' })
const ed = reactive(blank())

function openNew() {
  Object.assign(ed, blank(), { open: true })
}
function openEdit(c) {
  Object.assign(ed, blank(), { ...c, open: true })
}
function save() {
  if (!ed.name) { ElMessage.warning('请输入人员姓名'); return }
  if (!ed.post) { ElMessage.warning('请输入岗位'); return }
  if (!ed.sex) { ElMessage.warning('请选择性别'); return }
  if (!ed.phone) { ElMessage.warning('请输入联系电话'); return }
  if (!ed.idno) { ElMessage.warning('请输入身份证号码'); return }
  if (!ed.company) { ElMessage.warning('请输入所属公司'); return }
  if (!ed.address) { ElMessage.warning('请输入居住地址'); return }
  const data = {
    name: ed.name, post: ed.post, sex: ed.sex, phone: ed.phone,
    idno: ed.idno, company: ed.company, address: ed.address,
    home: ed.home, contact: ed.contact, contactPhone: ed.contactPhone,
    certName: ed.certName, certValid: ed.certValid
  }
  if (ed.id) {
    const o = list.value.find((c) => c.id === ed.id)
    if (o) Object.assign(o, data)
    ElMessage.success('已保存')
  } else {
    list.value.unshift({ id: Date.now(), ...data })
    ElMessage.success('新增成功')
  }
  ed.open = false
}

/* 查看 */
const vw = reactive({ open: false, data: null })
function openView(c) {
  vw.data = c
  vw.open = true
}

/* 删除 */
function remove(c) {
  ElMessageBox.confirm(`确认删除船员「${c.name}」吗？`, '提示', { type: 'warning' })
    .then(() => {
      list.value = list.value.filter((x) => x.id !== c.id)
      ElMessage.success('已删除')
    })
    .catch(() => {})
}

/* 导出 */
function exportList() {
  const head = ['姓名', '职务', '身份证号', '居住地址', '户籍地址', '手机', '紧急联系人', '紧急联系人电话', '证书名称', '有效期']
  const lines = rows.value.map((c) => [c.name, c.post, c.idno, c.address, c.home, c.phone, c.contact, c.contactPhone, c.certName, c.certValid])
  downloadCsv('船员信息.csv', head, lines)
}
</script>

<style scoped>
.cr { display: flex; flex-direction: column; gap: 10px; height: 100%; }

.cr-cond {
  flex: none;
  background: #fff;
  border: 1px solid var(--bnd);
  border-radius: 4px;
  padding: 10px 14px;
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}
.cr-cond .lb { font-size: 14px; color: #5b6b7b; white-space: nowrap; }
.cr-cond .ipt {
  height: 32px;
  width: 150px;
  border: 1px solid #d6dfe9;
  border-radius: 3px;
  padding: 0 10px;
  font-size: 14px;
  outline: none;
}
.cr-cond .sel {
  height: 32px;
  width: 140px;
  border: 1px solid #d6dfe9;
  border-radius: 3px;
  padding: 0 8px;
  font-size: 14px;
  outline: none;
  background: #fff;
}
.cr-cond .ipt:focus,
.cr-cond .sel:focus { border-color: #017de4; }
.btn-q {
  height: 32px;
  padding: 0 22px;
  border: none;
  border-radius: 3px;
  background: #017de4;
  color: #fff;
  font-size: 14px;
  cursor: pointer;
  margin-left: 6px;
}
.btn-q:hover { background: #0168c4; }
.cr-ops { margin-left: auto; display: flex; align-items: center; gap: 10px; }
.btn-add {
  height: 32px;
  padding: 0 18px;
  border: none;
  border-radius: 3px;
  background: #17a673;
  color: #fff;
  font-size: 14px;
  cursor: pointer;
}
.btn-add:hover { background: #138a60; }
.btn-exp {
  height: 32px;
  padding: 0 16px;
  border: 1px solid #d6dfe9;
  border-radius: 3px;
  background: #fff;
  color: #35506a;
  font-size: 14px;
  cursor: pointer;
}
.btn-exp:hover { border-color: #017de4; color: #017de4; }
.btn-mode {
  height: 32px;
  padding: 0 8px;
  border: none;
  background: transparent;
  color: #17324a;
  font-size: 14px;
  cursor: pointer;
}
.btn-mode::before { content: '⇄ '; color: #5b6b7b; }
.btn-mode:hover { color: #017de4; }

.cr-list {
  flex: 1;
  min-height: 0;
  overflow: auto;
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 14px;
  align-content: start;
}
.cr-card {
  display: flex;
  gap: 14px;
  background: #fff;
  border: 1px solid var(--bnd);
  border-radius: 4px;
  padding: 14px;
  min-width: 0;
}
.cr-photo {
  flex: none;
  width: 56px;
  height: 164px;
  background: #f3f5f8;
  border-radius: 3px;
  display: flex;
  align-items: center;
  justify-content: center;
}
.cr-info { flex: 1; min-width: 0; }
.cr-hd { display: flex; align-items: center; justify-content: space-between; gap: 8px; margin-bottom: 6px; }
.cr-name { font-size: 14px; font-weight: 700; color: #17324a; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.cr-icons { flex: none; display: flex; align-items: center; gap: 2px; }
.cr-icons button {
  border: none;
  background: transparent;
  color: #9fb0c1;
  font-size: 13px;
  cursor: pointer;
  padding: 2px 5px;
  line-height: 1;
  display: inline-flex;
  align-items: center;
}
.cr-icons button:hover { color: #017de4; }
.cr-rows { display: flex; flex-direction: column; gap: 7px; }
.cr-rows .r { display: flex; font-size: 13px; line-height: 18px; }
.cr-rows .k { flex: none; width: 82px; color: #7a8fa5; }
.cr-rows .v { flex: 1; min-width: 0; color: #17324a; word-break: break-all; }
.cr-empty { grid-column: 1 / -1; text-align: center; color: #93a4b5; padding: 40px 0; }

.cr-table { flex: 1; min-height: 0; display: flex; flex-direction: column; }
.cr-table .bd { flex: 1; min-height: 0; overflow: auto; padding: 0; }
.cr-tb { table-layout: fixed; width: 100%; }
.cr-tb th { background: #dbeafb; color: #35506a; font-weight: 500; padding: 12px 6px; }
.cr-tb td { padding: 12px 6px; }
.cr-tb td.ellipsis { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.cr-tb .empty { color: #93a4b5; padding: 30px 0 !important; }
.cert-ph { font-size: 12px; color: #9fb0c1; }

/* 弹窗表单 */
.nf { display: grid; grid-template-columns: 1fr 1fr; gap: 14px 20px; padding: 4px 4px 6px; }
.nf-row { display: flex; align-items: center; gap: 10px; }
.nf-row.full { grid-column: 1 / -1; }
.nf-row > label { width: 82px; flex: none; text-align: right; font-size: 14px; color: #5b6b7b; white-space: nowrap; }
.nf-row .req { color: #f56c6c; margin-right: 3px; }
.nf-row input,
.nf-row select {
  flex: 1;
  min-width: 0;
  height: 34px;
  border: 1px solid #d6dfe9;
  border-radius: 3px;
  padding: 0 9px;
  font-size: 14px;
  font-family: inherit;
  outline: none;
  box-sizing: border-box;
  background: #fff;
}
.nf-row input:focus,
.nf-row select:focus { border-color: #017de4; }

.vw .n { font-size: 15px; font-weight: 700; color: #17324a; margin-bottom: 10px; }
.vw .r { display: flex; font-size: 14px; line-height: 30px; }
.vw .r .k { flex: none; width: 96px; color: #7a8fa5; }
.vw .r span:last-child { color: #17324a; word-break: break-all; }

.btn-cancel,
.btn-ok { height: 32px; padding: 0 20px; border-radius: 3px; font-size: 14px; cursor: pointer; }
.btn-cancel { border: 1px solid #d6dfe9; background: #fff; color: #5b6b7b; margin-right: 8px; }
.btn-cancel:hover { border-color: #017de4; color: #017de4; }
.btn-ok { border: none; background: #017de4; color: #fff; }
.btn-ok:hover { background: #0168c4; }

@media (max-width: 1400px) {
  .cr-list { grid-template-columns: repeat(2, minmax(0, 1fr)); }
}
</style>
