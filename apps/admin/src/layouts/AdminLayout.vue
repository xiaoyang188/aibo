<script setup lang="ts">
import { computed, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import {
  DashboardOutlined,
  LogoutOutlined,
  MenuFoldOutlined,
  MenuUnfoldOutlined,
  SettingOutlined,
  TeamOutlined,
} from '@ant-design/icons-vue';
import { message } from 'ant-design-vue';
import { logout as logoutApi } from '@/api/auth';
import { clearAuthStorage, useAuthStore } from '@/stores/auth';

const router = useRouter();
const route = useRoute();
const { user } = useAuthStore();

const collapsed = ref(false);
const loggingOut = ref(false);

const selectedKeys = computed(() => {
  if (route.path.startsWith('/leads')) return ['leads'];
  if (route.path.startsWith('/system')) return ['system'];
  return ['dashboard'];
});

const menuItems = [
  { key: 'dashboard', icon: DashboardOutlined, label: '首页 / 仪表盘', path: '/dashboard' },
  { key: 'leads', icon: TeamOutlined, label: '线索（占位）', path: '/leads' },
  { key: 'system', icon: SettingOutlined, label: '系统（占位）', path: '/system' },
];

function navigate(path: string) {
  router.push(path);
}

async function handleLogout() {
  loggingOut.value = true;
  try {
    const refreshToken = localStorage.getItem('aibo_admin_refresh_token');
    await logoutApi(refreshToken);
  } catch {
    // 本地仍清除会话，避免登出被网络错误阻塞
  } finally {
    clearAuthStorage();
    loggingOut.value = false;
    message.success('已退出登录');
    router.push('/login');
  }
}
</script>

<template>
  <a-layout class="admin-layout">
    <a-layout-sider
      v-model:collapsed="collapsed"
      :trigger="null"
      collapsible
      theme="light"
      class="admin-sider"
      :width="220"
    >
      <div class="brand-block">
        <span class="brand-mark">🥕</span>
        <span v-if="!collapsed" class="brand-text">矮萝卜</span>
      </div>
      <a-menu
        mode="inline"
        :selected-keys="selectedKeys"
        class="admin-menu"
      >
        <a-menu-item
          v-for="item in menuItems"
          :key="item.key"
          @click="navigate(item.path)"
        >
          <component :is="item.icon" />
          <span>{{ item.label }}</span>
        </a-menu-item>
      </a-menu>
    </a-layout-sider>

    <a-layout>
      <a-layout-header class="admin-header">
        <div class="header-left">
          <a-button type="text" class="collapse-btn" @click="collapsed = !collapsed">
            <MenuUnfoldOutlined v-if="collapsed" />
            <MenuFoldOutlined v-else />
          </a-button>
          <span class="header-title">矮萝卜运营后台</span>
        </div>
        <div class="header-right">
          <span class="user-phone">{{ user?.phoneMask ?? '管理员' }}</span>
          <a-button type="text" :loading="loggingOut" @click="handleLogout">
            <LogoutOutlined />
            退出
          </a-button>
        </div>
      </a-layout-header>

      <a-layout-content class="admin-content">
        <RouterView />
      </a-layout-content>
    </a-layout>
  </a-layout>
</template>

<style scoped>
.admin-layout {
  min-height: 100vh;
}

.admin-sider {
  border-right: 1px solid var(--aibo-paper-2);
  background: var(--aibo-surface) !important;
}

.brand-block {
  display: flex;
  align-items: center;
  gap: 10px;
  height: 64px;
  padding: 0 20px;
  border-bottom: 1px solid var(--aibo-paper-2);
}

.brand-mark {
  font-size: 22px;
  line-height: 1;
}

.brand-text {
  font-size: 18px;
  font-weight: 600;
  color: var(--aibo-brand);
}

.admin-menu {
  border-inline-end: none !important;
  padding-top: 8px;
}

.admin-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 20px;
  background: var(--aibo-surface);
  border-bottom: 1px solid var(--aibo-paper-2);
  line-height: 64px;
  height: 64px;
}

.header-left,
.header-right {
  display: flex;
  align-items: center;
  gap: 12px;
}

.collapse-btn {
  font-size: 16px;
}

.header-title {
  font-size: 16px;
  font-weight: 600;
  color: var(--aibo-ink);
}

.user-phone {
  color: var(--aibo-ink-2);
  font-size: 14px;
}

.admin-content {
  margin: 20px;
  padding: 24px;
  min-height: calc(100vh - 104px);
  background: var(--aibo-surface);
  border: 1px solid var(--aibo-paper-2);
  border-radius: 8px;
}
</style>
