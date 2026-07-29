<script setup lang="ts">
import { ConfigProvider } from 'ant-design-vue';
import zhCN from 'ant-design-vue/es/locale/zh_CN';

const theme = {
  token: {
    colorPrimary: '#C94C1A',
    borderRadius: 6,
    fontFamily: "var(--aibo-font-cn), -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif",
  },
};
</script>

<template>
  <ConfigProvider :locale="zhCN" :theme="theme">
    <RouterView />
  </ConfigProvider>
</template>
