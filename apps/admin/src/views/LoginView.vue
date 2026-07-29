<script setup lang="ts">
import { h, onUnmounted, reactive, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { MobileOutlined, SafetyCertificateOutlined } from '@ant-design/icons-vue';
import { message } from 'ant-design-vue';
import { sendLoginSms, smsLogin } from '@/api/auth';
import { ApiError } from '@/api/http';
import { setAuthSession } from '@/stores/auth';

const router = useRouter();
const route = useRoute();

const form = reactive({
  phone: '',
  code: '',
});

const sending = ref(false);
const submitting = ref(false);
const countdown = ref(0);
const debugCode = ref<string | null>(null);

let timer: ReturnType<typeof setInterval> | null = null;

function startCountdown(seconds = 60) {
  countdown.value = seconds;
  if (timer) clearInterval(timer);
  timer = setInterval(() => {
    countdown.value -= 1;
    if (countdown.value <= 0 && timer) {
      clearInterval(timer);
      timer = null;
    }
  }, 1000);
}

async function handleSendCode() {
  if (!/^1\d{10}$/.test(form.phone)) {
    message.warning('请输入正确的 11 位手机号');
    return;
  }

  sending.value = true;
  debugCode.value = null;
  try {
    const data = await sendLoginSms(form.phone);
    if (data.debugCode) {
      debugCode.value = data.debugCode;
      message.info(`测试环境验证码：${data.debugCode}`);
    } else {
      message.success('验证码已发送');
    }
    startCountdown();
  } catch (error) {
    message.error(error instanceof ApiError ? error.message : '发送验证码失败');
  } finally {
    sending.value = false;
  }
}

async function handleSubmit() {
  if (!/^1\d{10}$/.test(form.phone)) {
    message.warning('请输入正确的 11 位手机号');
    return;
  }
  if (!/^\d{4,6}$/.test(form.code)) {
    message.warning('请输入短信验证码');
    return;
  }

  submitting.value = true;
  try {
    const data = await smsLogin(form.phone, form.code);
    setAuthSession(data);
    message.success('登录成功');
    const redirect = typeof route.query.redirect === 'string' ? route.query.redirect : '/dashboard';
    router.replace(redirect);
  } catch (error) {
    message.error(error instanceof ApiError ? error.message : '登录失败');
  } finally {
    submitting.value = false;
  }
}

onUnmounted(() => {
  if (timer) clearInterval(timer);
});
</script>

<template>
  <div class="login-page">
    <div class="login-panel">
      <div class="login-brand">
        <span class="login-mark">🥕</span>
        <div>
          <h1>矮萝卜运营后台</h1>
          <p>短信验证码登录</p>
        </div>
      </div>

      <a-form layout="vertical" @finish="handleSubmit">
        <a-form-item label="手机号" required>
          <a-input
            v-model:value="form.phone"
            size="large"
            maxlength="11"
            placeholder="请输入手机号"
            :prefix="h(MobileOutlined)"
          />
        </a-form-item>

        <a-form-item label="短信验证码" required>
          <div class="code-row">
            <a-input
              v-model:value="form.code"
              size="large"
              maxlength="6"
              placeholder="请输入验证码"
              :prefix="h(SafetyCertificateOutlined)"
            />
            <a-button
              size="large"
              :loading="sending"
              :disabled="countdown > 0"
              @click="handleSendCode"
            >
              {{ countdown > 0 ? `${countdown}s 后重发` : '获取验证码' }}
            </a-button>
          </div>
        </a-form-item>

        <a-alert
          v-if="debugCode"
          type="info"
          show-icon
          class="debug-hint"
          :message="`测试模式验证码：${debugCode}`"
          description="本地开发环境可直接使用该验证码登录。"
        />

        <a-button
          type="primary"
          html-type="submit"
          size="large"
          block
          :loading="submitting"
        >
          登录
        </a-button>
      </a-form>
    </div>
  </div>
</template>

<style scoped>
.login-page {
  min-height: 100vh;
  display: grid;
  place-items: center;
  padding: 24px;
  background:
    radial-gradient(circle at top right, rgba(201, 76, 26, 0.08), transparent 40%),
    var(--aibo-paper);
}

.login-panel {
  width: min(420px, 100%);
  padding: 32px;
  background: var(--aibo-surface);
  border: 1px solid var(--aibo-paper-2);
  border-radius: 12px;
  box-shadow: 0 8px 24px rgba(18, 20, 26, 0.06);
}

.login-brand {
  display: flex;
  align-items: center;
  gap: 14px;
  margin-bottom: 28px;
}

.login-mark {
  font-size: 36px;
  line-height: 1;
}

.login-brand h1 {
  margin: 0;
  font-size: 22px;
  color: var(--aibo-brand);
}

.login-brand p {
  margin: 4px 0 0;
  color: var(--aibo-ink-2);
  font-size: 14px;
}

.code-row {
  display: flex;
  gap: 12px;
}

.code-row :deep(.ant-input-affix-wrapper) {
  flex: 1;
}

.debug-hint {
  margin-bottom: 16px;
}
</style>
