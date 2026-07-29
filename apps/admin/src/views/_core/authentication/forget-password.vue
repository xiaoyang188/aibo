<script lang="ts" setup>
import type { VbenFormSchema } from '@vben/common-ui';
import type { Recordable } from '@vben/types';

import { computed, markRaw, ref } from 'vue';

import { AuthenticationForgetPassword, SliderCaptcha, z } from '@vben/common-ui';
import { $t } from '@vben/locales';

import { message } from 'ant-design-vue';

import { sendLoginSmsApi } from '#/api';

defineOptions({ name: 'ForgetPassword' });

const loading = ref(false);
const CODE_LENGTH = 6;
const forgetRef = ref<{ getFormApi: () => any } | null>(null);
const lastDebugCode = ref('');
const isDev = import.meta.env.DEV;

async function sendCode() {
  const formApi = forgetRef.value?.getFormApi?.();
  const values = (await formApi?.getValues?.()) || {};
  if (!values.captcha) {
    message.warning($t('authentication.verifyRequiredTip'));
    throw new Error('captcha required');
  }
  const phone = String(values.phone || '').trim();
  if (!/^1\d{10}$/.test(phone)) {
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
  return [
    {
      component: 'VbenInput',
      componentProps: {
        placeholder: $t('authentication.mobilePlaceholder'),
      },
      fieldName: 'phone',
      label: $t('authentication.mobile'),
      rules: z
        .string()
        .min(1, { message: $t('authentication.mobileTip') })
        .refine((v) => /^1\d{10}$/.test(v), {
          message: $t('authentication.mobileErrortip'),
        }),
    },
    {
      component: markRaw(SliderCaptcha),
      fieldName: 'captcha',
      rules: z.boolean().refine((value) => value, {
        message: $t('authentication.verifyRequiredTip'),
      }),
    },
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
    {
      component: 'VbenInputPassword',
      componentProps: {
        placeholder: $t('authentication.newPasswordTip'),
      },
      fieldName: 'password',
      label: $t('authentication.newPassword'),
      rules: z
        .string()
        .min(1, { message: $t('authentication.newPasswordTip') }),
    },
  ];
});

function handleSubmit(_value: Recordable<any>) {
  loading.value = true;
  try {
    message.warning($t('authentication.resetPasswordUnavailable'));
  } finally {
    loading.value = false;
  }
}
</script>

<template>
  <div>
    <AuthenticationForgetPassword
      ref="forgetRef"
      :form-schema="formSchema"
      :loading="loading"
      :sub-title="$t('authentication.forgetPasswordSubtitle')"
      @submit="handleSubmit"
    />
    <p
      v-if="isDev && lastDebugCode"
      class="text-muted-foreground mt-4 text-center text-xs"
    >
      {{ $t('authentication.debugCodeTip', [lastDebugCode]) }}
    </p>
  </div>
</template>
