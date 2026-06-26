<script setup lang="ts">
  import { inject } from 'vue'
  import {
    NConfigProvider,
    NMessageProvider,
    NDialogProvider,
    NNotificationProvider,
    zhTW,
    dateZhTW,
    type GlobalThemeOverrides,
  } from 'naive-ui'

  const themeOverrides = inject<GlobalThemeOverrides>('themeOverrides', {
    common: {
      primaryColor: '#18A0A0',
    },
  })
</script>

<template>
  <NConfigProvider :theme-overrides="themeOverrides" :locale="zhTW" :date-locale="dateZhTW">
    <NMessageProvider>
      <NDialogProvider>
        <NNotificationProvider>
          <router-view />
        </NNotificationProvider>
      </NDialogProvider>
    </NMessageProvider>
  </NConfigProvider>
</template>

<style>
  html, body, #app {
    height: 100%;
    margin: 0;
    padding: 0;
  }
</style>
