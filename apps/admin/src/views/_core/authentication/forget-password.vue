<script lang="ts" setup>
import { useRouter } from 'vue-router';

import { LOGIN_PATH } from '@vben/constants';
import { $t } from '@vben/locales';

import { Button } from 'ant-design-vue';

defineOptions({ name: 'ForgetPassword' });

const router = useRouter();

function goLogin() {
  router.push(LOGIN_PATH);
}
</script>

<template>
  <div class="w-full sm:mx-auto sm:max-w-md">
    <div class="mb-8">
      <h2
        class="text-foreground mb-3 text-3xl font-bold leading-9 tracking-tight lg:text-4xl"
      >
        {{ $t('authentication.forgetPassword') }}
      </h2>
      <p class="text-muted-foreground text-sm leading-6 lg:text-base">
        {{ $t('authentication.forgetPasswordSubtitle') }}
      </p>
      <p class="text-muted-foreground mt-3 text-sm leading-6 lg:text-base">
        {{ $t('authentication.resetPasswordUnavailable') }}
      </p>
    </div>
    <Button type="primary" class="w-full" size="large" @click="goLogin">
      {{ $t('authentication.goToLogin') }}
    </Button>
  </div>
</template>
