<script setup lang="ts">
  import { ref, computed } from 'vue'
  import { NLayout, NLayoutSider, NLayoutHeader, NLayoutContent } from 'naive-ui'
  import Sidebar from './Sidebar.vue'
  import Header from './Header.vue'

  const collapsed = ref(false)

  const siderWidth = computed(() => (collapsed.value ? 64 : 240))

  function toggleCollapse() {
    collapsed.value = !collapsed.value
  }
</script>

<template>
  <NLayout has-sider class="h-screen">
    <NLayoutSider
      bordered
      collapse-mode="width"
      :collapsed-width="64"
      :width="240"
      :collapsed="collapsed"
      show-trigger
      @collapse="collapsed = true"
      @expand="collapsed = false"
      class="bg-white"
    >
      <Sidebar :collapsed="collapsed" />
    </NLayoutSider>

    <NLayout>
      <NLayoutHeader bordered class="h-16 px-6 flex items-center bg-white">
        <Header :collapsed="collapsed" @toggle-collapse="toggleCollapse" />
      </NLayoutHeader>

      <NLayoutContent
        class="p-6 bg-bg overflow-auto"
        :style="{ minHeight: 'calc(100vh - 64px)' }"
      >
        <router-view />
      </NLayoutContent>
    </NLayout>
  </NLayout>
</template>

<style scoped>
  .bg-bg {
    background-color: #f5f7fa;
  }
</style>
