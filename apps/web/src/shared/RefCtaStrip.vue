<script setup lang="ts">
import { onMounted, ref } from 'vue';
import { fetchSiteConfig } from '@/shared/api';

const hotline = ref('400-888-6688');

onMounted(async () => {
  try {
    const site = await fetchSiteConfig();
    if (site.bizHotline) hotline.value = site.bizHotline;
  } catch {
    /* ignore */
  }
});
</script>

<template>
  <section class="ref-cta">
    <div class="container ref-cta-inner">
      <div>
        <h3>专业客服在线咨询</h3>
        <p>
          提交需求，商务顾问 2 小时内回电 · 咨询热线
          <strong>{{ hotline }}</strong>
        </p>
      </div>
      <a href="/consult.html" class="ref-cta-btn">立即咨询</a>
    </div>
  </section>
</template>
