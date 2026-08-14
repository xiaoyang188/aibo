<script lang="ts" setup>
import type { VbenFormSchema } from '@vben/common-ui';
import type { Recordable } from '@vben/types';

import { computed, markRaw, ref } from 'vue';
import { useRouter } from 'vue-router';

import {
  AuthenticationForgetPassword,
  SliderCaptcha,
  z,
} from '@vben/common-ui';
import { LOGIN_PATH } from '@vben/constants';
import { $t } from '@vben/locales';

import { message } from 'ant-design-vue';

import { resetPasswordApi, sendLoginSmsApi } from '#/api';
import { isMobilePhone } from '#/utils/phone';

defineOptions({ name: 'ForgetPassword' });

const router = useRouter();
const loading = ref(false);
const CODE_LENGTH = 6;
const lastDebugCode = ref('');
const isDev = import.meta.env.DEV;
const formRef = ref<{ getFormApi: () => any } | null>(null);

const phoneRule = z
  .string()
  .min(1, { message: $t('authentication.mobileTip') })
  .refine((v) => isMobilePhone(v), {
    message: $t('authentication.mobileErrortip'),
  });

async function sendCode() {
  const formApi = formRef.value?.getFormApi?.();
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
  const res = await sendLoginSmsApi(phone, 'admin_reset_password');
  if (import.meta.env.DEV && res?.debugCode) {
    lastDebugCode.value = res.debugCode;
    message.success($t('authentication.debugCodeTip', [res.debugCode]));
    await formApi?.setFieldValue?.('code', res.debugCode);
  } else {
    message.success($t('authentication.sendCodeSuccess'));
  }
}

const formSchema = computed((): VbenFormSchema[] => [
  {
    component: 'VbenInput',
    componentProps: {
      maxlength: 11,
      placeholder: $t('authentication.mobilePlaceholder'),
    },
    fieldName: 'phone',
    label: $t('authentication.mobile'),
    rules: phoneRule,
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
      passwordStrength: true,
      placeholder: $t('authentication.newPasswordTip'),
    },
    fieldName: 'password',
    label: $t('authentication.newPassword'),
    rules: z
      .string()
      .min(6, { message: $t('authentication.passwordMinTip') }),
  },
  {
    component: 'VbenInputPassword',
    componentProps: {
      placeholder: $t('authentication.confirmPassword'),
    },
    dependencies: {
      rules(values) {
        const { password } = values;
        return z
          .string({ required_error: $t('authentication.passwordTip') })
          .min(1, { message: $t('authentication.passwordTip') })
          .refine((value) => value === password, {
            message: $t('authentication.confirmPasswordTip'),
          });
      },
      triggerFields: ['password'],
    },
    fieldName: 'confirmPassword',
    label: $t('authentication.confirmPassword'),
  },
]);

async function handleSubmit(values: Recordable<any>) {
  loading.value = true;
  try {
    await resetPasswordApi({
      phone: String(values.phone || '').trim(),
      code: String(values.code || '').trim(),
      password: String(values.password || ''),
    });
    message.success($t('authentication.resetPasswordSuccess'));
    await router.push(LOGIN_PATH);
  } finally {
    loading.value = false;
  }
}
</script>

<template>
  <div>
    <AuthenticationForgetPassword
      ref="formRef"
      :form-schema="formSchema"
      :loading="loading"
      :login-path="LOGIN_PATH"
      :sub-title="$t('authentication.forgetPasswordSubtitle')"
      :submit-button-text="$t('authentication.sendResetLink')"
      :title="$t('authentication.forgetPassword')"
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
