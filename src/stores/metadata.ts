import { defineStore } from 'pinia'
import { ref } from 'vue'
import metadataApi, { type EnumOption } from '@/api/metadata'

export const useMetadataStore = defineStore('metadata', () => {
  const cache = ref<Record<string, EnumOption[]>>({})

  async function fetchOptions(enumName: string): Promise<void> {
    if (cache.value[enumName]) return
    const data = await metadataApi.getEnumOptions(enumName)
    cache.value[enumName] = data
  }

  function getOptions(enumName: string): EnumOption[] {
    return cache.value[enumName] ?? []
  }

  return { fetchOptions, getOptions }
})
