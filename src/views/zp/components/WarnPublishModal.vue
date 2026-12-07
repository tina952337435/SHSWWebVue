<template>
  <div v-if="modelValue" class="pd-mask" @click.self="close">
    <div class="pd-pop" @click.stop>
      <div class="pd-hd">
        <div>
          <div class="pd-title">预降说明</div>
          <div class="pd-sub">对预降或低于目标水位的断面填写情况说明</div>
        </div>
        <button class="pd-x" type="button" @click="close">×</button>
      </div>
      <div class="pd-bd">
        <div class="pd-field">
          <label>断面</label>
          <select v-model="form.section">
            <option value="" disabled>请选择断面</option>
            <optgroup label="上海市重点河道">
              <option v-for="s in WL_SECTIONS" :key="s.name" :value="s.name">{{ s.name }}（{{ s.district }}）</option>
            </optgroup>
            <optgroup label="国家重点河湖">
              <option v-for="s in WL_AUX" :key="s.name" :value="s.name">{{ s.name }}</option>
            </optgroup>
          </select>
        </div>
        <div class="pd-field">
          <label>预降水位</label>
          <input v-model="form.level" type="number" step="0.01" min="0" placeholder="0.00" />
          <span class="pd-unit">m</span>
        </div>
        <div class="pd-field">
          <label>情况说明</label>
          <textarea v-model="form.desc" rows="3" placeholder="请说明预降原因"></textarea>
        </div>
        <div class="pd-tpl">
          <span class="lbl">选择模板</span>
          <span
            v-for="t in TEMPLATES"
            :key="t.n"
            class="tpl"
            :class="{ on: form.desc === t.text }"
            @click="form.desc = t.text"
          >{{ t.n }}</span>
        </div>
      </div>
      <div class="pd-ft">
        <button class="pd-btn" type="button" @click="close">取消</button>
        <button class="pd-btn primary" type="button" :disabled="!form.section" @click="submit">提交</button>
      </div>
    </div>
  </div>
</template>

<script setup>
import { reactive, watch } from 'vue'
import { ElMessage } from 'element-plus'
import { WL_SECTIONS, WL_AUX } from '@/data/waterLevel'
import { publish } from '@/store/ecoWarnRecords'

const props = defineProps({
  modelValue: { type: Boolean, default: false },
  defaultSection: { type: String, default: '' }
})
const emit = defineEmits(['update:modelValue', 'saved'])

const TEMPLATES = [
  { n: '防汛预降', text: '因防汛预降，闸门预泄，水位低于生态目标。' },
  { n: '工程调度', text: '因水利工程挡水调度，临时降低水位。' },
  { n: '突发水污染', text: '因突发水污染应急处置，降低水位配合采样。' },
  { n: '其他', text: '其他原因（请补充说明）：' }
]

const form = reactive({ section: '', level: '', desc: '' })
watch(() => props.modelValue, (v) => {
  if (v) {
    form.section = props.defaultSection || ''
    form.level = ''
    form.desc = ''
  }
})

function close() { emit('update:modelValue', false) }
function submit() {
  if (!form.section) return
  const rec = publish({ section: form.section, level: form.level, desc: form.desc })
  emit('saved', rec)
  close()
  ElMessage.success({ message: `已提交：${form.section}`, offset: 78 })
}
</script>

<style scoped>
.pd-mask {
  position: fixed; inset: 0; z-index: 2000; display: flex; align-items: center; justify-content: center;
  padding: 22px; background: rgba(13, 35, 58, .4);
}
.pd-pop {
  width: min(560px, 96%); overflow: hidden; background: #fff;
  border-radius: 10px; box-shadow: 0 24px 60px rgba(10, 35, 60, .4);
}
.pd-hd {
  display: flex; align-items: flex-start; justify-content: space-between; gap: 12px;
  padding: 20px 24px 16px;
  background: linear-gradient(135deg, #2f9bf0, #017de4);
  color: #fff;
}
.pd-title { font-size: 18px; font-weight: 700; letter-spacing: .5px; }
.pd-sub { font-size: 12px; opacity: .85; margin-top: 5px; line-height: 1.5; }
.pd-x {
  width: 28px; height: 28px; padding: 0; flex: none;
  border: 1px solid rgba(255, 255, 255, .5); border-radius: 50%;
  background: rgba(255, 255, 255, .12); color: #fff; font-size: 18px; line-height: 1; cursor: pointer;
}
.pd-x:hover { background: rgba(255, 255, 255, .28); }
.pd-bd { padding: 24px 24px 6px; display: flex; flex-direction: column; gap: 18px; }
.pd-field { display: flex; align-items: flex-start; gap: 14px; }
.pd-field label { flex: none; width: 72px; padding-top: 8px; font-size: 14px; color: #3a4a5a; font-weight: 500; }
.pd-field select, .pd-field input, .pd-field textarea {
  flex: 1; border: 1px solid #dcdfe6; border-radius: 6px; padding: 8px 12px;
  font-size: 14px; font-family: inherit; color: #303133; outline: none; background: #fff;
  transition: border-color .15s ease, box-shadow .15s ease;
}
.pd-field select, .pd-field input { height: 40px; }
.pd-field textarea { resize: vertical; line-height: 1.6; min-height: 76px; }
.pd-field select:focus, .pd-field input:focus, .pd-field textarea:focus {
  border-color: #017de4; box-shadow: 0 0 0 3px rgba(1, 125, 228, .12);
}
.pd-unit { align-self: center; color: #8296a8; font-size: 14px; }
.pd-tpl { display: flex; align-items: center; flex-wrap: wrap; gap: 8px; padding-left: 86px; }
.pd-tpl .lbl { font-size: 13px; color: #5b6b7b; }
.pd-tpl .tpl {
  padding: 3px 11px; border: 1px solid #dbe2ea; border-radius: 13px;
  font-size: 12.5px; color: #5b6b7b; cursor: pointer; user-select: none;
  transition: border-color .15s, color .15s, background .15s;
}
.pd-tpl .tpl:hover { border-color: #017de4; color: #017de4; }
.pd-tpl .tpl.on { border-color: #017de4; color: #017de4; background: #eaf4fe; }
.pd-ft { display: flex; justify-content: flex-end; gap: 12px; padding: 18px 24px 24px; }
.pd-btn {
  height: 40px; padding: 0 30px; border: 1px solid #dcdfe6; border-radius: 6px;
  background: #fff; color: #5b6b7b; font-size: 14px; cursor: pointer;
}
.pd-btn.primary {
  border-color: #017de4; background: linear-gradient(180deg, #1c86e8, #017de4);
  color: #fff; font-weight: 600; box-shadow: 0 4px 14px rgba(1, 125, 228, .28);
}
.pd-btn.primary:disabled { opacity: .5; cursor: not-allowed; box-shadow: none; }
</style>
