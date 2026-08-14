<script setup lang="ts">
import type { CustomRenderType } from '../types';

import {
  FormLabel,
  VbenHelpTooltip,
  VbenRenderContent,
} from '@vben-core/shadcn-ui';
import { cn } from '@vben-core/shared/utils';

interface Props {
  class?: string;
  colon?: boolean;
  help?: CustomRenderType;
  label?: CustomRenderType;
  required?: boolean;
}

const props = defineProps<Props>();
</script>

<template>
  <div :class="cn('flex items-center', props.class)">
    <FormLabel class="flex items-center">
      <span v-if="required" class="text-destructive mr-[2px]">*</span>
      <slot></slot>
      <span v-if="colon && label" class="ml-[2px]">:</span>
    </FormLabel>
    <VbenHelpTooltip v-if="help" trigger-class="size-3.5 ml-1">
      <VbenRenderContent :content="help" />
    </VbenHelpTooltip>
  </div>
</template>
