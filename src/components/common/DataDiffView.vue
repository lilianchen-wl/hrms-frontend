<script setup lang="ts">
  import { computed } from 'vue'

  interface Props {
    beforeData: Record<string, any> | null
    afterData: Record<string, any>
    fieldLabels?: Record<string, string>
    valueFormatters?: Record<string, (val: any) => string>
    hiddenKeys?: string[]
  }

  const props = withDefaults(defineProps<Props>(), {
    fieldLabels: () => ({}),
    valueFormatters: () => ({}),
    hiddenKeys: () => [],
  })

  interface DiffRow {
    key: string
    label: string
    before: string
    after: string
    isNew: boolean // beforeData 中不存在（新增欄位）
  }

  // Java LocalDate 透過 Jackson 可能序列化為 [year, month, day]；
  // LocalDateTime 則為 [year, month, day, hour, min, sec, nanos]
  function tryFormatJavaDateArray(arr: any[]): string | null {
    if (!Array.isArray(arr)) return null
    if (arr.length < 3 || arr.length > 7) return null
    if (!arr.every((n) => typeof n === 'number' && Number.isFinite(n))) return null
    const [y, m, d, hh = 0, mm = 0, ss = 0] = arr
    const pad = (n: number) => String(n).padStart(2, '0')
    if (arr.length === 3) return `${y}-${pad(m)}-${pad(d)}`
    return `${y}-${pad(m)}-${pad(d)} ${pad(hh)}:${pad(mm)}:${pad(ss)}`
  }

  // 將值格式化為顯示字串；物件/陣列不回傳 "[object Object]"
  function formatValue(val: any): string {
    if (val === null || val === undefined) return ''
    if (typeof val === 'boolean') return val ? '是' : '否'
    if (Array.isArray(val)) {
      const asDate = tryFormatJavaDateArray(val)
      if (asDate) return asDate
    }
    if (typeof val === 'object') {
      try {
        return JSON.stringify(val)
      } catch {
        return ''
      }
    }
    return String(val)
  }

  function renderValue(key: string, val: any): string {
    if (val === null || val === undefined) return ''
    const formatter = props.valueFormatters[key]
    if (formatter) {
      try {
        return formatter(val)
      } catch {
        return formatValue(val)
      }
    }
    return formatValue(val)
  }

  const hiddenSet = computed(() => new Set(props.hiddenKeys))

  const diffRows = computed<DiffRow[]>(() => {
    const rows: DiffRow[] = []
    const beforeExtra = (props.beforeData?.extraData ?? null) as Record<string, any> | null
    const afterExtra = (props.afterData.extraData ?? null) as Record<string, any> | null

    for (const key of Object.keys(props.afterData)) {
      // extraData 展開為個別 row
      if (key === 'extraData' && afterExtra && typeof afterExtra === 'object') {
        for (const ek of Object.keys(afterExtra)) {
          if (hiddenSet.value.has(ek)) continue
          const beforeVal = beforeExtra?.[ek]
          const afterVal = afterExtra[ek]
          const baseIsNew =
            beforeExtra === null || !(ek in beforeExtra) || beforeVal == null
          const beforeStr = baseIsNew ? '' : renderValue(ek, beforeVal)
          const afterStr = renderValue(ek, afterVal)
          // 若格式化後前後值相同，視為實質無變更（含後端為 CREATE 仍填 beforeData 的情境）
          const isNew = baseIsNew || beforeStr === afterStr
          rows.push({
            key: ek,
            label: props.fieldLabels[ek] || ek,
            before: isNew ? '' : beforeStr,
            after: afterStr,
            isNew,
          })
        }
        continue
      }

      if (hiddenSet.value.has(key)) continue

      const beforeVal = props.beforeData?.[key]
      const afterVal = props.afterData[key]
      const baseIsNew =
        props.beforeData === null || !(key in props.beforeData) || beforeVal == null
      const beforeStr = baseIsNew ? '' : renderValue(key, beforeVal)
      const afterStr = renderValue(key, afterVal)
      const isNew = baseIsNew || beforeStr === afterStr
      rows.push({
        key,
        label: props.fieldLabels[key] || key,
        before: isNew ? '' : beforeStr,
        after: afterStr,
        isNew,
      })
    }
    return rows
  })
</script>

<template>
  <div v-if="diffRows.length === 0" class="text-gray-400 text-sm py-4 text-center">
    無變更欄位
  </div>
  <table
    v-else
    class="w-full text-sm border border-gray-200 border-collapse rounded overflow-hidden"
  >
    <thead>
      <tr class="bg-gray-50">
        <th class="text-left py-2 px-3 font-medium text-gray-600 w-1/4 border border-gray-200">欄位</th>
        <th class="text-left py-2 px-3 font-medium text-gray-600 w-[37.5%] border border-gray-200">原始值</th>
        <th class="text-left py-2 px-3 font-medium text-gray-600 w-[37.5%] border border-gray-200">修改後值</th>
      </tr>
    </thead>
    <tbody>
      <tr v-for="row in diffRows" :key="row.key">
        <td class="py-2 px-3 font-medium text-gray-700 bg-gray-50 border border-gray-200">
          {{ row.label }}
        </td>
        <td class="py-2 px-3 border border-gray-200">
          <span v-if="row.isNew" class="text-gray-400">—</span>
          <span v-else class="text-gray-500 line-through">{{ row.before }}</span>
        </td>
        <td
          class="py-2 px-3 font-medium border border-gray-200"
          :class="row.isNew ? 'text-green-800' : 'text-amber-900'"
        >
          {{ row.after }}
        </td>
      </tr>
    </tbody>
  </table>
</template>
