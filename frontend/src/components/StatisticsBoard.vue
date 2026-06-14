<template>
  <div class="w-full h-full bg-gray-950 text-gray-100 overflow-y-auto p-6">
    <div class="max-w-6xl mx-auto">
      <div class="flex items-center justify-between mb-6">
        <h2 class="text-2xl font-bold text-amber-400">字符统计看板</h2>
        <button @click="$emit('close')" class="px-4 py-2 bg-gray-800 rounded hover:bg-gray-700 text-sm">
          返回标注
        </button>
      </div>

      <div class="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
        <div class="bg-gray-900 rounded-lg p-4 border border-gray-800">
          <div class="text-gray-400 text-sm mb-1">总字符数</div>
          <div class="text-3xl font-bold text-white">{{ store.totalCharacters }}</div>
        </div>
        <div class="bg-gray-900 rounded-lg p-4 border border-gray-800">
          <div class="text-gray-400 text-sm mb-1">已修正</div>
          <div class="text-3xl font-bold text-green-400">{{ store.correctionCount }}</div>
          <div class="mt-2 w-full bg-gray-700 rounded-full h-1.5">
            <div class="bg-green-500 h-1.5 rounded-full transition-all"
              :style="{ width: `${store.correctionProgress}%` }"></div>
          </div>
          <div class="text-xs text-gray-500 mt-1">
            修正率: {{ correctionRate }}%
          </div>
        </div>
        <div class="bg-gray-900 rounded-lg p-4 border border-gray-800">
          <div class="text-gray-400 text-sm mb-1">异体字种类</div>
          <div class="text-3xl font-bold text-amber-400">{{ store.variantChars.length }}</div>
          <div class="text-xs text-gray-500 mt-1">
            共 {{ totalVariantOccurrences }} 次出现
          </div>
        </div>
        <div class="bg-gray-900 rounded-lg p-4 border border-gray-800">
          <div class="text-gray-400 text-sm mb-1">标注总数</div>
          <div class="text-3xl font-bold text-blue-400">{{ store.totalAnnotations }}</div>
          <div class="text-xs text-gray-500 mt-1">
            {{ store.annotationTypeStats.types.length }} 种类型
          </div>
        </div>
      </div>

      <div class="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div class="bg-gray-900 rounded-lg p-5 border border-gray-800">
          <h3 class="text-lg font-bold text-amber-300 mb-4 flex items-center gap-2">
            <span class="w-1 h-5 bg-amber-500 rounded"></span>
            常见异体字
          </h3>
          <div v-if="store.variantChars.length" class="space-y-2">
            <div v-for="vc in store.variantChars" :key="vc.ancient"
              class="flex items-center justify-between bg-gray-800 rounded p-3">
              <div class="flex items-center gap-4">
                <span class="text-2xl font-serif text-amber-200 w-10 text-center">{{ vc.ancient }}</span>
                <span class="text-gray-500">→</span>
                <span class="text-2xl font-serif text-white w-10 text-center">{{ vc.modern }}</span>
              </div>
              <div class="flex items-center gap-2">
                <div class="w-24 bg-gray-700 rounded-full h-2">
                  <div class="bg-amber-500 h-2 rounded-full transition-all"
                    :style="{ width: `${Math.min(100, (vc.frequency / maxVariantFreq) * 100)}%` }"></div>
                </div>
                <span class="text-sm text-gray-400 w-8 text-right">{{ vc.frequency }}</span>
              </div>
            </div>
          </div>
          <div v-else class="text-gray-500 text-center py-8">
            暂无异体字数据
          </div>
        </div>

        <div class="bg-gray-900 rounded-lg p-5 border border-gray-800">
          <h3 class="text-lg font-bold text-amber-300 mb-4 flex items-center gap-2">
            <span class="w-1 h-5 bg-green-500 rounded"></span>
            高频修正字符
          </h3>
          <div v-if="store.correctedCharStats.length" class="space-y-2">
            <div v-for="(c, idx) in store.correctedCharStats.slice(0, 8)" :key="`${c.original}-${c.corrected}`"
              class="flex items-center gap-3 bg-gray-800 rounded p-2">
              <span class="w-6 h-6 flex items-center justify-center bg-gray-700 rounded text-xs"
                :class="idx < 3 ? 'bg-green-900 text-green-300' : 'text-gray-400'">
                {{ idx + 1 }}
              </span>
              <div class="flex items-center gap-2 flex-1">
                <span class="text-xl font-serif text-red-300">{{ c.original }}</span>
                <span class="text-gray-500 text-sm">→</span>
                <span class="text-xl font-serif text-green-300">{{ c.corrected }}</span>
              </div>
              <span class="text-xs px-2 py-0.5 bg-gray-700 rounded text-gray-300">
                {{ c.count }} 次
              </span>
            </div>
          </div>
          <div v-else class="text-gray-500 text-center py-8">
            暂无修正数据
          </div>
        </div>

        <div class="bg-gray-900 rounded-lg p-5 border border-gray-800">
          <h3 class="text-lg font-bold text-amber-300 mb-4 flex items-center gap-2">
            <span class="w-1 h-5 bg-amber-500 rounded"></span>
            标注类型分布
          </h3>
          <div v-if="store.annotationTypeStats.types.length" class="space-y-3">
            <div v-for="t in store.annotationTypeStats.types" :key="t.type"
              class="flex items-center justify-between">
              <div class="flex items-center gap-3">
                <span class="px-2 py-1 text-xs rounded" :class="getTypeBadgeClass(t.type)">
                  {{ getTypeLabel(t.type) }}
                </span>
              </div>
              <div class="flex items-center gap-2">
                <div class="w-32 bg-gray-700 rounded-full h-2">
                  <div class="h-2 rounded-full transition-all"
                    :class="getTypeBarClass(t.type)"
                    :style="{ width: `${Math.min(100, (t.count / store.totalAnnotations) * 100)}%` }"></div>
                </div>
                <span class="text-sm text-gray-400 w-8 text-right">{{ t.count }}</span>
              </div>
            </div>
          </div>
          <div v-else class="text-gray-500 text-center py-8">
            暂无标注数据
          </div>
        </div>

        <div class="bg-gray-900 rounded-lg p-5 border border-gray-800">
          <h3 class="text-lg font-bold text-amber-300 mb-4 flex items-center gap-2">
            <span class="w-1 h-5 bg-amber-500 rounded"></span>
            高频标注标签
          </h3>
          <div v-if="store.annotationTypeStats.labels.length" class="space-y-2">
            <div v-for="(l, idx) in store.annotationTypeStats.labels.slice(0, 8)" :key="l.label"
              class="flex items-center gap-3 bg-gray-800 rounded p-2">
              <span class="w-6 h-6 flex items-center justify-center bg-gray-700 rounded text-xs"
                :class="idx < 3 ? 'bg-amber-900 text-amber-300' : 'text-gray-400'">
                {{ idx + 1 }}
              </span>
              <span class="flex-1 text-sm">{{ l.label }}</span>
              <span class="text-xs px-2 py-0.5 bg-gray-700 rounded text-gray-300">
                {{ l.count }} 次
              </span>
            </div>
          </div>
          <div v-else class="text-gray-500 text-center py-8">
            暂无标签数据
          </div>
        </div>

        <div class="bg-gray-900 rounded-lg p-5 border border-gray-800">
          <h3 class="text-lg font-bold text-amber-300 mb-4 flex items-center gap-2">
            <span class="w-1 h-5 bg-amber-500 rounded"></span>
            整理规划建议
          </h3>
          <div class="space-y-3">
            <div v-if="store.lowConfidenceCount > 0" class="flex items-start gap-3 bg-yellow-900/30 border border-yellow-800/50 rounded p-3">
              <span class="text-yellow-500">⚠</span>
              <div>
                <div class="text-sm font-medium text-yellow-300">优先校对低置信度识别</div>
                <div class="text-xs text-yellow-400/70 mt-1">
                  有 {{ store.lowConfidenceCount }} 处识别置信度低于 90%，建议优先人工核对
                </div>
              </div>
            </div>
            <div v-if="store.variantChars.length > 0" class="flex items-start gap-3 bg-blue-900/30 border border-blue-800/50 rounded p-3">
              <span class="text-blue-500">📝</span>
              <div>
                <div class="text-sm font-medium text-blue-300">异体字规范化</div>
                <div class="text-xs text-blue-400/70 mt-1">
                  发现 {{ store.variantChars.length }} 种异体字，可批量转换为简体规范字
                </div>
              </div>
            </div>
            <div v-if="store.correctionCount > 0" class="flex items-start gap-3 bg-green-900/30 border border-green-800/50 rounded p-3">
              <span class="text-green-500">✓</span>
              <div>
                <div class="text-sm font-medium text-green-300">修正进度</div>
                <div class="text-xs text-green-400/70 mt-1">
                  已完成 {{ store.correctionCount }} 处修正，继续保持
                </div>
              </div>
            </div>
            <div v-if="store.totalAnnotations === 0" class="flex items-start gap-3 bg-gray-800 rounded p-3">
              <span class="text-gray-500">💡</span>
              <div>
                <div class="text-sm font-medium text-gray-300">开始标注</div>
                <div class="text-xs text-gray-400 mt-1">
                  在图片上拖拽框选区域可添加标注，帮助整理文档结构
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div class="mt-6 bg-gray-900 rounded-lg p-5 border border-gray-800">
        <h3 class="text-lg font-bold text-amber-300 mb-4 flex items-center gap-2">
          <span class="w-1 h-5 bg-amber-500 rounded"></span>
          文档概览
        </h3>
        <div class="overflow-x-auto">
          <table class="w-full text-sm">
            <thead>
              <tr class="text-gray-400 border-b border-gray-800">
                <th class="text-left py-2 px-3">文档名称</th>
                <th class="text-center py-2 px-3">识别行数</th>
                <th class="text-center py-2 px-3">已修正</th>
                <th class="text-center py-2 px-3">标注数</th>
                <th class="text-center py-2 px-3">创建时间</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="doc in store.documents" :key="doc.id" class="border-b border-gray-800/50 hover:bg-gray-800/30">
                <td class="py-3 px-3 font-medium">{{ doc.name }}</td>
                <td class="text-center py-3 px-3 text-gray-300">{{ doc.results.length }}</td>
                <td class="text-center py-3 px-3">
                  <span class="text-green-400">{{ doc.results.filter(r => r.corrected && r.corrected !== r.text).length }}</span>
                </td>
                <td class="text-center py-3 px-3 text-blue-400">{{ doc.annotations.length }}</td>
                <td class="text-center py-3 px-3 text-gray-500 text-xs">{{ doc.createdAt }}</td>
              </tr>
              <tr v-if="!store.documents.length">
                <td colspan="5" class="text-center py-8 text-gray-500">暂无文档数据</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useOcrStore } from '../store/ocr'

defineEmits<{
  (e: 'close'): void
}>()

const store = useOcrStore()

const maxVariantFreq = computed(() => {
  if (!store.variantChars.length) return 1
  return Math.max(...store.variantChars.map(v => v.frequency))
})

const totalVariantOccurrences = computed(() => {
  return store.variantChars.reduce((sum, v) => sum + v.frequency, 0)
})

const correctionRate = computed(() => {
  const total = store.totalCharacters
  if (total === 0) return '0.0'
  return ((store.correctionCount / total) * 100).toFixed(1)
})

function getTypeLabel(type: string): string {
  const labels: Record<string, string> = {
    character: '字符',
    region: '区域',
    note: '注释'
  }
  return labels[type] || type
}

function getTypeBadgeClass(type: string): string {
  const classes: Record<string, string> = {
    character: 'bg-amber-900/50 text-amber-300',
    region: 'bg-blue-900/50 text-blue-300',
    note: 'bg-purple-900/50 text-purple-300'
  }
  return classes[type] || 'bg-gray-700 text-gray-300'
}

function getTypeBarClass(type: string): string {
  const classes: Record<string, string> = {
    character: 'bg-amber-500',
    region: 'bg-blue-500',
    note: 'bg-purple-500'
  }
  return classes[type] || 'bg-gray-500'
}
</script>
