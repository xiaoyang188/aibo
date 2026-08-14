<script lang="ts" setup>
import type { NotificationItem } from '@vben/layouts';

import { computed, onMounted, onUnmounted, ref, watch } from 'vue';
import { useRouter } from 'vue-router';

import { AuthenticationLoginExpiredModal } from '@vben/common-ui';
import { useAppConfig, useWatermark } from '@vben/hooks';
import { BookOpenText } from '@vben/icons';
import {
  BasicLayout,
  LockScreen,
  Notification,
  UserDropdown,
} from '@vben/layouts';
import { preferences } from '@vben/preferences';
import { useAccessStore, useUserStore } from '@vben/stores';
import { openWindow } from '@vben/utils';

import { notification } from 'ant-design-vue';

import {
  clearAdminNotices,
  fetchAdminNotices,
  markAdminNoticeRead,
  markAllAdminNoticesRead,
  type AdminNoticeItem,
} from '#/api/core/notice';
import { connectAdminNoticeStream } from '#/api/core/notice-stream';
import { useAuthStore } from '#/store';
import LoginForm from '#/views/_core/authentication/login.vue';

type NoticeViewItem = NotificationItem & {
  id: string;
  refType?: string | null;
  refId?: string | null;
};

const { apiURL } = useAppConfig(import.meta.env, import.meta.env.PROD);

const router = useRouter();
const notices = ref<AdminNoticeItem[]>([]);
const notifications = computed<NoticeViewItem[]>(() =>
  (notices.value ?? []).map((n) => ({
    avatar: '',
    date: n.date,
    id: n.id,
    isRead: n.isRead,
    message: n.message,
    refId: n.refId,
    refType: n.refType,
    title: n.title,
  })),
);

const userStore = useUserStore();
const authStore = useAuthStore();
const accessStore = useAccessStore();
const { destroyWatermark, updateWatermark } = useWatermark();
const showDot = computed(() =>
  notifications.value.some((item) => !item.isRead),
);

const menus = computed(() => [
  {
    handler: () => {
      openWindow('https://xiaoyang188.github.io/aibo/', {
        target: '_blank',
      });
    },
    icon: BookOpenText,
    text: '查看原型',
  },
]);

const avatar = computed(() => {
  return userStore.userInfo?.avatar ?? preferences.app.defaultAvatar;
});

const userDesc = computed(
  () => userStore.userInfo?.username || '运营管理员',
);

/** 每次 connect 独立 AbortController，disconnect 时必须 abort 以释放长连接 */
let streamAbort: AbortController | null = null;
let stopNoticeStream: (() => void) | null = null;
const toastedNoticeIds = new Set<string>();

function showNoticeToast(latest: AdminNoticeItem) {
  if (toastedNoticeIds.has(latest.id)) return;
  toastedNoticeIds.add(latest.id);
  notification.info({
    message: latest.title,
    description: latest.message,
    duration: 4.5,
    placement: 'topRight',
    onClick: () => {
      void handleNoticeRead({
        avatar: '',
        date: latest.date,
        id: latest.id,
        isRead: latest.isRead,
        message: latest.message,
        refId: latest.refId,
        refType: latest.refType,
        title: latest.title,
      } as NoticeViewItem);
    },
  });
}

function prependNotice(item: AdminNoticeItem) {
  if (!item?.id) return;
  const current = notices.value ?? [];
  if (current.some((n) => n.id === item.id)) return;
  notices.value = [item, ...current].slice(0, 20);
  if (!item.isRead) {
    showNoticeToast(item);
  }
}

async function loadNotices() {
  if (!accessStore.accessToken) return;
  try {
    const data = await fetchAdminNotices(20);
    notices.value = data?.list ?? [];
    for (const n of notices.value) {
      if (n.isRead) toastedNoticeIds.add(n.id);
    }
  } catch {
    /* 未登录或接口失败时保持静默 */
  }
}

function connectStream() {
  disconnectStream();
  if (!accessStore.accessToken) return;

  streamAbort = new AbortController();
  stopNoticeStream = connectAdminNoticeStream({
    apiBase: apiURL,
    token: accessStore.accessToken,
    signal: streamAbort.signal,
    onNotice: prependNotice,
  });
}

function disconnectStream() {
  stopNoticeStream?.();
  stopNoticeStream = null;
  streamAbort?.abort();
  streamAbort = null;
}

async function handleLogout() {
  await authStore.logout(false);
}

async function handleNoticeClear() {
  try {
    await clearAdminNotices();
  } catch {
    /* ignore */
  }
  notices.value = [];
  toastedNoticeIds.clear();
}

async function handleMakeAll() {
  try {
    await markAllAdminNoticesRead();
  } catch {
    /* ignore */
  }
  notices.value = (notices.value ?? []).map((n) => ({ ...n, isRead: true }));
}

async function handleNoticeRead(item: NotificationItem) {
  const notice = item as NoticeViewItem;
  if (!notice.id) return;
  if (!notice.isRead) {
    try {
      await markAdminNoticeRead(notice.id);
    } catch {
      /* ignore */
    }
    notices.value = (notices.value ?? []).map((n) =>
      n.id === notice.id ? { ...n, isRead: true } : n,
    );
  }
  if (notice.refType === 'lead') {
    router.push('/lease/leads');
  }
}

function handleViewAll() {
  router.push('/lease/leads');
}

watch(
  () => preferences.app.watermark,
  async (enable) => {
    if (enable) {
      await updateWatermark({
        content: `${userStore.userInfo?.username} - ${userStore.userInfo?.realName}`,
      });
    } else {
      destroyWatermark();
    }
  },
  {
    immediate: true,
  },
);

watch(
  () => accessStore.accessToken,
  (token) => {
    if (token) {
      void loadNotices();
      connectStream();
    } else {
      disconnectStream();
      notices.value = [];
      toastedNoticeIds.clear();
    }
  },
);

function onVisibilityChange() {
  if (document.visibilityState === 'visible' && accessStore.accessToken) {
    connectStream();
    return;
  }
  if (document.visibilityState === 'hidden') {
    disconnectStream();
  }
}

onMounted(() => {
  if (accessStore.accessToken) {
    void loadNotices();
    connectStream();
  }
  document.addEventListener('visibilitychange', onVisibilityChange);
});

onUnmounted(() => {
  disconnectStream();
  document.removeEventListener('visibilitychange', onVisibilityChange);
});
</script>

<template>
  <BasicLayout @clear-preferences-and-logout="handleLogout">
    <template #user-dropdown>
      <UserDropdown
        :avatar
        :menus
        :text="userStore.userInfo?.realName"
        :description="userDesc"
        tag-text="运营"
        @logout="handleLogout"
      />
    </template>
    <template #notification>
      <Notification
        :dot="showDot"
        :notifications="notifications"
        @clear="handleNoticeClear"
        @make-all="handleMakeAll"
        @read="handleNoticeRead"
        @view-all="handleViewAll"
      />
    </template>
    <template #extra>
      <AuthenticationLoginExpiredModal
        v-model:open="accessStore.loginExpired"
        :avatar
      >
        <LoginForm />
      </AuthenticationLoginExpiredModal>
    </template>
    <template #lock-screen>
      <LockScreen :avatar @to-login="handleLogout" />
    </template>
  </BasicLayout>
</template>
