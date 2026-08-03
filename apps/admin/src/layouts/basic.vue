<script lang="ts" setup>
import type { NotificationItem } from '@vben/layouts';

import { computed, onMounted, onUnmounted, ref, watch } from 'vue';
import { useRouter } from 'vue-router';

import { AuthenticationLoginExpiredModal } from '@vben/common-ui';
import { useWatermark } from '@vben/hooks';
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
import { useAuthStore } from '#/store';
import LoginForm from '#/views/_core/authentication/code-login.vue';

type NoticeViewItem = NotificationItem & {
  id: string;
  refType?: string | null;
  refId?: string | null;
};

const router = useRouter();
const notices = ref<AdminNoticeItem[]>([]);
const notifications = computed<NoticeViewItem[]>(() =>
  notices.value.map((n) => ({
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

let pollTimer: ReturnType<typeof setInterval> | null = null;
let lastUnread = 0;
let toastReady = false;

async function loadNotices(opts?: { silent?: boolean }) {
  if (!accessStore.accessToken) return;
  try {
    const data = await fetchAdminNotices(20);
    const unread = data.unreadCount || 0;
    if (
      toastReady &&
      !opts?.silent &&
      unread > lastUnread &&
      data.list[0] &&
      !data.list[0].isRead
    ) {
      const latest = data.list[0];
      notification.info({
        message: latest.title,
        description: latest.message,
        duration: 4.5,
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
    lastUnread = unread;
    notices.value = data.list;
    toastReady = true;
  } catch {
    /* 未登录或接口失败时保持静默 */
  }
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
  lastUnread = 0;
}

async function handleMakeAll() {
  try {
    await markAllAdminNoticesRead();
  } catch {
    /* ignore */
  }
  notices.value = notices.value.map((n) => ({ ...n, isRead: true }));
  lastUnread = 0;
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
    notices.value = notices.value.map((n) =>
      n.id === notice.id ? { ...n, isRead: true } : n,
    );
    lastUnread = notices.value.filter((n) => !n.isRead).length;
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
      void loadNotices({ silent: true });
    } else {
      notices.value = [];
      lastUnread = 0;
      toastReady = false;
    }
  },
);

onMounted(() => {
  void loadNotices({ silent: true });
  pollTimer = setInterval(() => {
    void loadNotices();
  }, 30_000);
});

onUnmounted(() => {
  if (pollTimer) clearInterval(pollTimer);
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
