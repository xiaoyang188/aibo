<script setup lang="ts">
import type { Recordable } from '@vben/types';

import type { VbenFormSchema } from '@vben-core/form-ui';

import type { AuthenticationProps } from './types';

import { computed, onMounted, reactive, ref } from 'vue';
import { useRouter } from 'vue-router';

import { $t } from '@vben/locales';

import { useVbenForm } from '@vben-core/form-ui';
import { VbenButton, VbenCheckbox } from '@vben-core/shadcn-ui';

import Title from './auth-title.vue';
import ThirdPartyLogin from './third-party-login.vue';

interface Props extends AuthenticationProps {
  formSchema?: VbenFormSchema[];
}

defineOptions({
  name: 'AuthenticationLogin',
});

const props = withDefaults(defineProps<Props>(), {
  codeLoginPath: '/auth/code-login',
  forgetPasswordPath: '/auth/forget-password',
  formSchema: () => [],
  loading: false,
  qrCodeLoginPath: '/auth/qrcode-login',
  registerPath: '/auth/register',
  showCodeLogin: true,
  showForgetPassword: true,
  showQrcodeLogin: true,
  showRegister: true,
  showRememberMe: true,
  showThirdPartyLogin: true,
  submitButtonText: '',
  subTitle: '',
  title: '',
});

const emit = defineEmits<{
  submit: [Recordable<any>];
}>();

const [Form, formApi] = useVbenForm(
  reactive({
    commonConfig: {
      hideLabel: true,
      hideRequiredMark: true,
      formItemClass: 'pb-1',
    },
    schema: computed(() => props.formSchema),
    showDefaultActions: false,
    wrapperClass: 'grid-cols-1 gap-y-4',
  }),
);
const router = useRouter();

const REMEMBER_ME_KEY = `REMEMBER_ME_PHONE_${location.hostname}`;
const LEGACY_REMEMBER_ME_KEY = `REMEMBER_ME_USERNAME_${location.hostname}`;

function resolveRememberedPhone() {
  const candidates = [
    localStorage.getItem(REMEMBER_ME_KEY),
    localStorage.getItem(LEGACY_REMEMBER_ME_KEY),
  ];
  for (const value of candidates) {
    const phone = String(value || '').trim();
    if (/^1[3-9]\d{9}$/.test(phone)) {
      return phone;
    }
  }
  // 清掉历史用户名等无效缓存，避免再次回填 admin 等账号
  localStorage.removeItem(LEGACY_REMEMBER_ME_KEY);
  return '';
}

const localPhone = resolveRememberedPhone();

const rememberMe = ref(!!localPhone);

async function handleSubmit() {
  const { valid } = await formApi.validate();
  const values = await formApi.getValues();
  if (valid) {
    const account = String(values?.phone || values?.username || '').trim();
    if (rememberMe.value && /^1[3-9]\d{9}$/.test(account)) {
      localStorage.setItem(REMEMBER_ME_KEY, account);
    } else {
      localStorage.removeItem(REMEMBER_ME_KEY);
    }
    localStorage.removeItem(LEGACY_REMEMBER_ME_KEY);
    emit('submit', values);
  }
}

function handleGo(path: string) {
  router.push(path);
}

onMounted(() => {
  if (localPhone) {
    if (props.formSchema.some((item) => item.fieldName === 'phone')) {
      formApi.setFieldValue('phone', localPhone);
    } else {
      formApi.setFieldValue('username', localPhone);
    }
  }
});

defineExpose({
  getFormApi: () => formApi,
});
</script>

<template>
  <div @keydown.enter.prevent="handleSubmit">
    <slot name="title">
      <Title>
        <slot name="title">
          {{ title || $t('authentication.welcomeBack') }}
        </slot>
        <template #desc>
          <span class="text-muted-foreground">
            <slot name="subTitle">
              {{ subTitle || $t('authentication.loginSubtitle') }}
            </slot>
          </span>
        </template>
      </Title>
    </slot>

    <Form />

    <div
      v-if="showRememberMe || showForgetPassword"
      class="mb-5 mt-1 flex items-center justify-between"
    >
      <div class="flex-center">
        <VbenCheckbox
          v-if="showRememberMe"
          v-model:checked="rememberMe"
          name="rememberMe"
        >
          {{ $t('authentication.rememberMe') }}
        </VbenCheckbox>
      </div>

      <span
        v-if="showForgetPassword"
        class="vben-link text-sm font-normal"
        @click="handleGo(forgetPasswordPath)"
      >
        {{ $t('authentication.forgetPassword') }}
      </span>
    </div>
    <VbenButton
      :class="{
        'cursor-wait': loading,
      }"
      :loading="loading"
      aria-label="login"
      class="w-full"
      @click="handleSubmit"
    >
      {{ submitButtonText || $t('common.login') }}
    </VbenButton>

    <div
      v-if="showCodeLogin || showQrcodeLogin"
      class="mb-2 mt-4 flex items-center justify-between gap-4"
    >
      <VbenButton
        v-if="showCodeLogin"
        :class="showQrcodeLogin ? 'w-1/2' : 'w-full'"
        variant="outline"
        @click="handleGo(codeLoginPath)"
      >
        {{ $t('authentication.codeLogin') }}
      </VbenButton>
      <VbenButton
        v-if="showQrcodeLogin"
        :class="showCodeLogin ? 'w-1/2' : 'w-full'"
        variant="outline"
        @click="handleGo(qrCodeLoginPath)"
      >
        {{ $t('authentication.qrcodeLogin') }}
      </VbenButton>
    </div>

    <!-- 第三方登录 -->
    <slot name="third-party-login">
      <ThirdPartyLogin v-if="showThirdPartyLogin" />
    </slot>

    <slot name="to-register">
      <div v-if="showRegister" class="mt-3 text-center text-sm">
        {{ $t('authentication.accountTip') }}
        <span
          class="vben-link text-sm font-normal"
          @click="handleGo(registerPath)"
        >
          {{ $t('authentication.createAccount') }}
        </span>
      </div>
    </slot>
  </div>
</template>
