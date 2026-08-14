<script lang="ts" setup>
import type { VbenFormSchema } from '@vben/common-ui';
import type { Recordable } from '@vben/types';

import { computed, markRaw, ref } from 'vue';

import { AuthenticationLogin, SliderCaptcha, z } from '@vben/common-ui';
import { $t } from '@vben/locales';

import { message } from 'ant-design-vue';

import { sendLoginSmsApi } from '#/api';
import { isMobilePhone } from '#/utils/phone';
import { useAuthStore } from '#/store';

defineOptions({ name: 'Login' });

type LoginMode = 'password' | 'code';

/** 后台默认演示账号（仅开发预填，正式环境不强制） */
const DEFAULT_PHONE = '13631288921';
const DEFAULT_PASSWORD = 'admin123';

const authStore = useAuthStore();
const loginMode = ref<LoginMode>('password');
const loginRef = ref<{ getFormApi: () => any } | null>(null);
const CODE_LENGTH = 6;
const lastDebugCode = ref('');
const isDev = import.meta.env.DEV;

const phoneRule = z
  .string()
  .min(1, { message: $t('authentication.mobileTip') })
  .refine((v) => isMobilePhone(v), {
    message: $t('authentication.mobileErrortip'),
  });

const captchaSchema: VbenFormSchema = {
  component: markRaw(SliderCaptcha),
  fieldName: 'captcha',
  rules: z.boolean().refine((value) => value, {
    message: $t('authentication.verifyRequiredTip'),
  }),
};

async function sendCode() {
  const formApi = loginRef.value?.getFormApi?.();
  const values = (await formApi?.getValues?.()) || {};
  if (!values.captcha) {
    message.warning($t('authentication.verifyRequiredTip'));
    throw new Error('captcha required');
  }
  const phone = String(values.phone || '').trim();
  if (!isMobilePhone(phone)) {
    message.warning($t('authentication.mobileTip'));
    throw new Error('invalid phone');
  }
  const res = await sendLoginSmsApi(phone);
  if (import.meta.env.DEV && res?.debugCode) {
    lastDebugCode.value = res.debugCode;
    message.success($t('authentication.debugCodeTip', [res.debugCode]));
    await formApi?.setFieldValue?.('code', res.debugCode);
  } else {
    message.success($t('authentication.sendCodeSuccess'));
  }
}

const formSchema = computed((): VbenFormSchema[] => {
  const phoneField: VbenFormSchema = {
    component: 'VbenInput',
      componentProps: {
        placeholder: $t('authentication.mobilePlaceholder'),
        maxlength: 11,
      },
    defaultValue: DEFAULT_PHONE,
    fieldName: 'phone',
    label: $t('authentication.mobile'),
    rules: phoneRule,
  };

  if (loginMode.value === 'password') {
    return [
      phoneField,
      {
        component: 'VbenInputPassword',
        componentProps: {
          placeholder: $t('authentication.passwordTip'),
        },
        defaultValue: DEFAULT_PASSWORD,
        fieldName: 'password',
        label: $t('authentication.password'),
        rules: z
          .string()
          .min(1, { message: $t('authentication.passwordTip') }),
      },
      captchaSchema,
    ];
  }

  return [
    phoneField,
    captchaSchema,
    {
      component: 'VbenPinInput',
      componentProps: {
        codeLength: CODE_LENGTH,
        createText: (countdown: number) => {
          return countdown > 0
            ? $t('authentication.sendText', [countdown])
            : $t('authentication.sendCode');
        },
        handleSendCode: sendCode,
        placeholder: $t('authentication.code'),
      },
      fieldName: 'code',
      label: $t('authentication.code'),
      rules: z.string().length(CODE_LENGTH, {
        message: $t('authentication.codeTip', [CODE_LENGTH]),
      }),
    },
  ];
});

const subTitle = computed(() =>
  loginMode.value === 'password'
    ? $t('authentication.passwordLoginSubtitle')
    : $t('authentication.codeSubtitle'),
);

function switchMode(mode: LoginMode) {
  if (loginMode.value === mode) return;
  loginMode.value = mode;
  lastDebugCode.value = '';
}

async function handleLogin(values: Recordable<any>) {
  const phone = String(values.phone || '').trim();
  if (loginMode.value === 'code') {
    await authStore.authLogin({
      phone,
      code: values.code,
    });
    return;
  }

  await authStore.authLogin({
    phone,
    password: values.password,
  });
}
</script>

<template>
  <div class="auth-login">
    <AuthenticationLogin
      :key="loginMode"
      ref="loginRef"
      :form-schema="formSchema"
      :loading="authStore.loginLoading"
      :show-code-login="false"
      :show-forget-password="true"
      :show-qrcode-login="false"
      :show-register="false"
      :show-remember-me="true"
      :show-third-party-login="false"
      :sub-title="subTitle"
      @submit="handleLogin"
    >
      <template #title>
        <div class="mb-8 sm:mx-auto sm:w-full sm:max-w-md">
          <h2
            class="text-foreground mb-2 text-3xl font-bold leading-9 tracking-tight lg:text-4xl"
          >
            {{ $t('authentication.welcomeBack') }}
          </h2>
          <p class="text-muted-foreground mb-6 text-sm leading-6 lg:text-base">
            {{ subTitle }}
          </p>
          <div
            class="bg-muted/40 grid grid-cols-2 gap-1 rounded-lg border border-border p-1"
          >
            <button
              type="button"
              class="rounded-md px-3 py-2.5 text-sm font-medium transition-colors"
              :class="
                loginMode === 'password'
                  ? 'bg-primary text-primary-foreground shadow-sm'
                  : 'text-muted-foreground hover:text-foreground'
              "
              @click="switchMode('password')"
            >
              {{ $t('authentication.passwordLogin') }}
            </button>
            <button
              type="button"
              class="rounded-md px-3 py-2.5 text-sm font-medium transition-colors"
              :class="
                loginMode === 'code'
                  ? 'bg-primary text-primary-foreground shadow-sm'
                  : 'text-muted-foreground hover:text-foreground'
              "
              @click="switchMode('code')"
            >
              {{ $t('authentication.codeLogin') }}
            </button>
          </div>
        </div>
      </template>
    </AuthenticationLogin>
    <p
      v-if="isDev && lastDebugCode"
      class="text-muted-foreground mt-4 text-center text-xs"
    >
      {{ $t('authentication.debugCodeTip', [lastDebugCode]) }}
    </p>
  </div>
</template>
