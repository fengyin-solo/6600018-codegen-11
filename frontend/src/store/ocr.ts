import { ref, computed } from 'vue'
import { defineStore } from 'pinia'
import type { Document, OCRResult, Annotation, VariantChar } from '../types'

export const useOcrStore = defineStore('ocr', () => {
  const documents = ref<Document[]>([])
  const currentDoc = ref<Document | null>(null)
  const isLoading = ref(false)
  const searchQuery = ref('')
  const searchResults = ref<OCRResult[]>([])

  // Mock data
  const MOCK_DOC: Document = {
    id: '1',
    name: '论语·学而篇',
    imageUrl: '',
    results: [
      { id: 'r1', text: '子曰', bbox: [50, 30, 80, 40], confidence: 0.95, corrected: '子曰' },
      { id: 'r2', text: '學而', bbox: [50, 80, 80, 40], confidence: 0.88, corrected: '学而' },
      { id: 'r3', text: '時習之', bbox: [50, 130, 120, 40], confidence: 0.91, corrected: '时习之' },
      { id: 'r4', text: '不亦説乎', bbox: [50, 180, 160, 40], confidence: 0.87, corrected: '不亦说乎' },
      { id: 'r5', text: '有朋', bbox: [200, 30, 80, 40], confidence: 0.93 },
      { id: 'r6', text: '自遠方來', bbox: [200, 80, 160, 40], confidence: 0.85, corrected: '自远方来' },
      { id: 'r7', text: '不亦樂乎', bbox: [200, 130, 160, 40], confidence: 0.92, corrected: '不亦乐乎' },
      { id: 'r8', text: '人不知', bbox: [350, 30, 120, 40], confidence: 0.90 },
      { id: 'r9', text: '而不慍', bbox: [350, 80, 120, 40], confidence: 0.86, corrected: '而不愠' },
      { id: 'r10', text: '不亦君子乎', bbox: [350, 130, 200, 40], confidence: 0.89 },
    ],
    annotations: [
      { id: 'a1', type: 'character', bbox: [50, 80, 40, 40], label: '异体字', content: '學 → 学' },
      { id: 'a2', type: 'character', bbox: [90, 80, 40, 40], label: '异体字', content: '而 → 而' },
      { id: 'a3', type: 'region', bbox: [50, 30, 160, 190], label: '章节', content: '学而篇第一章' },
      { id: 'a4', type: 'note', bbox: [50, 180, 160, 40], label: '注释', content: '说通悦，高兴' },
      { id: 'a5', type: 'character', bbox: [200, 80, 40, 40], label: '异体字', content: '遠 → 远' },
      { id: 'a6', type: 'character', bbox: [350, 80, 40, 40], label: '异体字', content: '慍 → 愠' },
      { id: 'a7', type: 'note', bbox: [350, 130, 200, 40], label: '注释', content: '愠：恼怒' },
      { id: 'a8', type: 'region', bbox: [200, 30, 160, 140], label: '章节', content: '学而篇第二章' },
    ],
    createdAt: '2025-01-15'
  }

  const VARIANT_DICT: Record<string, string> = {
    '説': '说', '學': '学', '習': '习', '遠': '远', '樂': '乐', '書': '书',
    '國': '国', '東': '东', '長': '长', '門': '门', '馬': '马', '鳥': '鸟',
    '風': '风', '雲': '云', '龍': '龙', '車': '车', '萬': '万', '見': '见',
  }

  function loadMockDocument() {
    documents.value = [MOCK_DOC]
    currentDoc.value = MOCK_DOC
  }

  async function uploadAndOCR(file: File) {
    isLoading.value = true
    try {
      const formData = new FormData()
      formData.append('file', file)
      const resp = await fetch('/api/ocr', { method: 'POST', body: formData })
      if (resp.ok) {
        const data = await resp.json()
        const doc: Document = {
          id: Date.now().toString(),
          name: file.name,
          imageUrl: URL.createObjectURL(file),
          results: data.results || [],
          annotations: [],
          createdAt: new Date().toISOString()
        }
        documents.value.push(doc)
        currentDoc.value = doc
      }
    } catch {
      // Use mock data as fallback
      loadMockDocument()
    } finally {
      isLoading.value = false
    }
  }

  function addAnnotation(type: Annotation['type'], bbox: [number, number, number, number], label: string, content: string) {
    if (!currentDoc.value) return
    currentDoc.value.annotations.push({
      id: Date.now().toString(),
      type, bbox, label, content
    })
  }

  function removeAnnotation(id: string) {
    if (!currentDoc.value) return
    currentDoc.value.annotations = currentDoc.value.annotations.filter(a => a.id !== id)
  }

  function convertVariant(text: string): string {
    return text.split('').map(c => VARIANT_DICT[c] || c).join('')
  }

  function searchInDocuments(query: string) {
    const q = query.toLowerCase()
    searchResults.value = documents.value.flatMap(d =>
      d.results.filter(r => r.text.includes(q) || (r.corrected || '').includes(q))
    )
  }

  function exportTEI(): string {
    if (!currentDoc.value) return ''
    let tei = '<?xml version="1.0" encoding="UTF-8"?>\n'
    tei += '<TEI xmlns="http://www.tei-c.org/ns/1.0">\n'
    tei += `  <teiHeader><fileDesc><titleStmt><title>${currentDoc.value.name}</title></titleStmt></fileDesc></teiHeader>\n`
    tei += '  <text><body>\n'
    for (const r of currentDoc.value.results) {
      tei += `    <seg type="line" xml:id="${r.id}" cert="${r.confidence}">${r.corrected || r.text}</seg>\n`
    }
    tei += '  </body></text>\n</TEI>'
    return tei
  }

  const totalCharacters = computed(() => {
    return documents.value.flatMap(d => d.results).reduce((sum, r) => sum + r.text.length, 0)
  })

  const correctionCount = computed(() => {
    return documents.value.flatMap(d => d.results).filter(r => r.corrected && r.corrected !== r.text).length
  })

  const variantChars = computed((): VariantChar[] => {
    const charMap = new Map<string, number>()
    for (const doc of documents.value) {
      for (const result of doc.results) {
        for (const ch of result.text) {
          if (VARIANT_DICT[ch]) {
            charMap.set(ch, (charMap.get(ch) || 0) + 1)
          }
        }
      }
    }
    return Array.from(charMap.entries())
      .map(([ancient, frequency]) => ({ ancient, modern: VARIANT_DICT[ancient], frequency }))
      .sort((a, b) => b.frequency - a.frequency)
  })

  const annotationTypeStats = computed(() => {
    const typeMap = new Map<string, number>()
    const labelMap = new Map<string, number>()
    for (const doc of documents.value) {
      for (const ann of doc.annotations) {
        typeMap.set(ann.type, (typeMap.get(ann.type) || 0) + 1)
        labelMap.set(ann.label, (labelMap.get(ann.label) || 0) + 1)
      }
    }
    const types = Array.from(typeMap.entries())
      .map(([type, count]) => ({ type, count }))
      .sort((a, b) => b.count - a.count)
    const labels = Array.from(labelMap.entries())
      .map(([label, count]) => ({ label, count }))
      .sort((a, b) => b.count - a.count)
    return { types, labels }
  })

  const totalAnnotations = computed(() => {
    return documents.value.flatMap(d => d.annotations).length
  })

  const lowConfidenceCount = computed(() => {
    return documents.value.flatMap(d => d.results).filter(r => r.confidence < 0.9).length
  })

  const correctedCharStats = computed(() => {
    const charMap = new Map<string, { original: string, corrected: string, count: number }>()
    for (const doc of documents.value) {
      for (const result of doc.results) {
        if (result.corrected && result.corrected !== result.text) {
          const origChars = result.text.split('')
          const corrChars = result.corrected.split('')
          const maxLen = Math.max(origChars.length, corrChars.length)
          for (let i = 0; i < maxLen; i++) {
            const o = origChars[i] || ''
            const c = corrChars[i] || ''
            if (o !== c && o) {
              const key = `${o}→${c}`
              const existing = charMap.get(key)
              if (existing) {
                existing.count++
              } else {
                charMap.set(key, { original: o, corrected: c, count: 1 })
              }
            }
          }
        }
      }
    }
    return Array.from(charMap.values()).sort((a, b) => b.count - a.count)
  })

  const correctionProgress = computed(() => {
    const total = totalCharacters.value
    if (total === 0) return 0
    return Math.round((correctionCount.value / total) * 100)
  })

  return {
    documents, currentDoc, isLoading, searchQuery, searchResults,
    totalCharacters, correctionCount, variantChars, annotationTypeStats,
    totalAnnotations, lowConfidenceCount, correctedCharStats, correctionProgress,
    loadMockDocument, uploadAndOCR, addAnnotation, removeAnnotation,
    convertVariant, searchInDocuments, exportTEI
  }
})
