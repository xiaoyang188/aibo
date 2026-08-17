<script setup lang="ts">
export interface BreadcrumbItem {
  label: string;
  href?: string;
}

defineProps<{
  items: BreadcrumbItem[];
}>();
</script>

<template>
  <nav class="breadcrumb" aria-label="面包屑">
    <ol class="breadcrumb-list">
      <li
        v-for="(item, index) in items"
        :key="`${index}-${item.label}`"
        class="breadcrumb-item"
      >
        <a v-if="item.href" class="breadcrumb-link" :href="item.href">
          <svg
            v-if="index === 0"
            class="breadcrumb-home-icon"
            width="14"
            height="14"
            viewBox="0 0 24 24"
            fill="none"
            aria-hidden="true"
          >
            <path
              d="M4 10.5 12 4l8 6.5V20a1 1 0 0 1-1 1h-5v-6H10v6H5a1 1 0 0 1-1-1v-9.5Z"
              stroke="currentColor"
              stroke-width="1.6"
              stroke-linejoin="round"
            />
          </svg>
          <span>{{ item.label }}</span>
        </a>
        <span v-else class="breadcrumb-current" aria-current="page" :title="item.label">
          {{ item.label }}
        </span>
        <span v-if="index < items.length - 1" class="breadcrumb-sep" aria-hidden="true">
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none">
            <path
              d="M9 6l6 6-6 6"
              stroke="currentColor"
              stroke-width="2"
              stroke-linecap="round"
              stroke-linejoin="round"
            />
          </svg>
        </span>
      </li>
    </ol>
  </nav>
</template>
