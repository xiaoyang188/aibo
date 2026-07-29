<script setup lang="ts">
import { onMounted, ref } from 'vue';
import { CheckCircleOutlined, CloseCircleOutlined, LoadingOutlined } from '@ant-design/icons-vue';
import { fetchHealth } from '@/api/auth';
import { ApiError } from '@/api/http';
import { useAuthStore } from '@/stores/auth';

const { user } = useAuthStore();

const healthLoading = ref(true);
const healthOk = ref(false);
const healthDetail = ref<string>('');

async function loadHealth() {
  healthLoading.value = true;
  try {
    const data = await fetchHealth();
    healthOk.value = true;
    healthDetail.value = typeof data === 'object' ? JSON.stringify(data) : String(data);
  } catch (error) {
    healthOk.value = false;
    healthDetail.value = error instanceof ApiError ? error.message : '无法连接 API';
  } finally {
    healthLoading.value = false;
  }
}

onMounted(loadHealth);
</script>

<template>
  <div class="dashboard">
    <div class="welcome">
      <h2>欢迎回来</h2>
      <p>
        {{ user?.phoneMask ?? '管理员' }}，欢迎使用矮萝卜运营后台。
        当前为奠基期精简壳，后续可替换为完整 Vben5 方案。
      </p>
    </div>

    <a-card title="API 健康检查" class="health-card">
      <div class="health-row">
        <LoadingOutlined v-if="healthLoading" spin class="health-icon loading" />
        <CheckCircleOutlined v-else-if="healthOk" class="health-icon ok" />
        <CloseCircleOutlined v-else class="health-icon fail" />

        <div>
          <div class="health-status">
            {{ healthLoading ? '检测中…' : healthOk ? '服务正常' : '服务异常' }}
          </div>
          <div class="health-detail">{{ healthDetail }}</div>
        </div>

        <a-button v-if="!healthLoading" size="small" @click="loadHealth">重新检测</a-button>
      </div>
    </a-card>
  </div>
</template>

<style scoped>
.dashboard {
  display: flex;
  flex-direction: column;
  gap: 20px;
}

.welcome h2 {
  margin: 0 0 8px;
  font-size: 24px;
  color: var(--aibo-brand);
}

.welcome p {
  margin: 0;
  color: var(--aibo-ink-2);
  line-height: 1.6;
}

.health-card {
  max-width: 640px;
}

.health-row {
  display: flex;
  align-items: flex-start;
  gap: 16px;
}

.health-icon {
  font-size: 24px;
  margin-top: 2px;
}

.health-icon.ok {
  color: #389e0d;
}

.health-icon.fail {
  color: #cf1322;
}

.health-icon.loading {
  color: var(--aibo-accent);
}

.health-status {
  font-weight: 600;
  margin-bottom: 4px;
}

.health-detail {
  color: var(--aibo-ink-2);
  font-size: 13px;
  word-break: break-all;
}
</style>
