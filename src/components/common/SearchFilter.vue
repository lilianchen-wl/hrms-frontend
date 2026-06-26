<script setup lang="ts">
  import { ref, watch } from 'vue'
  import { NInput, NSelect, NButton, NSpace, NIcon, NGrid, NGi } from 'naive-ui'
  import { SearchOutline, RefreshOutline } from '@vicons/ionicons5'
  import type { SelectOption } from 'naive-ui'

  interface FilterConfig {
    key: string
    label: string
    type: 'select' | 'multiSelect'
    options: SelectOption[]
    placeholder?: string
  }

  interface Props {
    keyword?: string
    keywordPlaceholder?: string
    filters?: FilterConfig[]
    filterValues?: Record<string, any>
    loading?: boolean
  }

  const props = withDefaults(defineProps<Props>(), {
    keyword: '',
    keywordPlaceholder: '搜尋關鍵字...',
    filters: () => [],
    filterValues: () => ({}),
    loading: false,
  })

  const emit = defineEmits<{
    'update:keyword': [value: string]
    'update:filterValues': [values: Record<string, any>]
    search: []
    reset: []
  }>()

  const localKeyword = ref(props.keyword)
  const localFilters = ref<Record<string, any>>({ ...props.filterValues })

  watch(() => props.keyword, (newVal) => {
    localKeyword.value = newVal
  })

  watch(() => props.filterValues, (newVal) => {
    localFilters.value = { ...newVal }
  }, { deep: true })

  function handleSearch() {
    emit('update:keyword', localKeyword.value)
    emit('update:filterValues', { ...localFilters.value })
    emit('search')
  }

  function handleReset() {
    localKeyword.value = ''
    localFilters.value = {}
    emit('update:keyword', '')
    emit('update:filterValues', {})
    emit('reset')
  }

  function handleFilterChange(key: string, value: any) {
    localFilters.value[key] = value
  }

  function handleKeywordEnter() {
    handleSearch()
  }
</script>

<template>
  <div class="search-filter bg-white p-4 rounded-lg border border-gray-200">
    <NGrid :x-gap="16" :y-gap="16" :cols="24">
      <!-- Keyword Search -->
      <NGi :span="8">
        <NInput
          v-model:value="localKeyword"
          :placeholder="keywordPlaceholder"
          clearable
          @keyup.enter="handleKeywordEnter"
        >
          <template #prefix>
            <NIcon :component="SearchOutline" />
          </template>
        </NInput>
      </NGi>

      <!-- Filters -->
      <NGi v-for="filter in filters" :key="filter.key" :span="6">
        <NSelect
          v-if="filter.type === 'select'"
          :value="localFilters[filter.key]"
          :options="filter.options"
          :placeholder="filter.placeholder || filter.label"
          clearable
          @update:value="(val: any) => handleFilterChange(filter.key, val)"
        />
        <NSelect
          v-else-if="filter.type === 'multiSelect'"
          :value="localFilters[filter.key]"
          :options="filter.options"
          :placeholder="filter.placeholder || filter.label"
          multiple
          clearable
          @update:value="(val: any) => handleFilterChange(filter.key, val)"
        />
      </NGi>

      <!-- Actions -->
      <NGi :span="filters.length > 0 ? 24 - 8 - filters.length * 6 : 16">
        <NSpace justify="end">
          <NButton secondary @click="handleReset" :loading="loading">
            <template #icon>
              <NIcon :component="RefreshOutline" />
            </template>
            重設
          </NButton>
          <NButton type="primary" @click="handleSearch" :loading="loading">
            <template #icon>
              <NIcon :component="SearchOutline" />
            </template>
            搜尋
          </NButton>
        </NSpace>
      </NGi>
    </NGrid>
  </div>
</template>
