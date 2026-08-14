<script setup lang="ts">
import { onMounted, reactive, ref } from 'vue';
import SiteChrome from '@/shared/SiteChrome.vue';
import SiteFooter from '@/shared/SiteFooter.vue';
import {
  createCaptchaChallenge,
  fetchMonthlyVolumeOptions,
  fetchSiteConfig,
  submitCoopLead,
  verifyCaptchaChallenge,
  type SiteConfig,
} from '@/shared/api';

const MOBILE_PHONE_RE = /^1[3-9]\d{9}$/;

const site = ref<SiteConfig | null>(null);
const volumeOptions = ref<string[]>([]);
const submitting = ref(false);
const doneCode = ref('');
const error = ref('');
const captchaQuestion = ref('');
const captchaChallengeId = ref('');
const captchaAnswer = ref('');
const form = reactive({
  contactName: '',
  phone: '',
  city: '',
  monthlyVolume: '',
  industryNeed: '',
});

async function loadCaptcha() {
  try {
    const data = await createCaptchaChallenge();
    captchaChallengeId.value = data.challengeId;
    captchaQuestion.value = data.question;
    captchaAnswer.value = '';
  } catch (e: any) {
    captchaQuestion.value = '';
    captchaChallengeId.value = '';
    error.value = e?.message || '验证码加载失败';
  }
}

onMounted(async () => {
  try {
    site.value = await fetchSiteConfig();
  } catch {
    /* ignore */
  }
  try {
    const data = await fetchMonthlyVolumeOptions();
    volumeOptions.value = data.list?.length
      ? data.list
      : ['5-10包纸', '10-20包纸', '20-30包纸', '30包纸以上'];
  } catch {
    volumeOptions.value = ['5-10包纸', '10-20包纸', '20-30包纸', '30包纸以上'];
  }
  await loadCaptcha();
});

async function onSubmit() {
  error.value = '';
  doneCode.value = '';
  if (!form.contactName.trim() || !form.phone.trim() || !form.city.trim()) {
    error.value = '请填写称呼、手机号与城市';
    return;
  }
  if (!MOBILE_PHONE_RE.test(form.phone.trim())) {
    error.value = '请填写正确的11位手机号';
    return;
  }
  if (!form.monthlyVolume) {
    error.value = '请选择月打印量';
    return;
  }
  if (!captchaChallengeId.value || !captchaAnswer.value.trim()) {
    error.value = '请完成验证码';
    return;
  }
  submitting.value = true;
  try {
    const { captchaToken } = await verifyCaptchaChallenge({
      challengeId: captchaChallengeId.value,
      answer: captchaAnswer.value.trim(),
    });
    const res = await submitCoopLead({ ...form, captchaToken });
    doneCode.value = res.code;
    form.contactName = '';
    form.phone = '';
    form.city = '';
    form.monthlyVolume = '';
    form.industryNeed = '';
    await loadCaptcha();
  } catch (e: any) {
    error.value = e?.message || '提交失败';
    await loadCaptcha();
  } finally {
    submitting.value = false;
  }
}
</script>

<template>
  <div class="page-bg page-inner">
    <SiteChrome active="consult" />
    <section class="form-page ref-form-page">
      <div class="container form-layout">
        <div class="form-slogan">
          <span class="eyebrow">矮萝卜 · 专注企业租赁</span>
          <h1>获取专属<br /><em>IT 租赁方案</em></h1>
          <p>
            填写基本信息，专属顾问将在 1 个工作日内联系您。无论企业客户还是渠道伙伴，均可提交需求。
          </p>
          <div class="form-process">
            <div class="form-process-step is-active">
              <div class="form-process-num">01</div>
              <div class="form-process-title">提交申请</div>
              <div class="form-process-desc">填写基本信息</div>
            </div>
            <div class="form-process-step">
              <div class="form-process-num">02</div>
              <div class="form-process-title">租赁洽谈</div>
              <div class="form-process-desc">顾问一对一沟通</div>
            </div>
            <div class="form-process-step">
              <div class="form-process-num">03</div>
              <div class="form-process-title">合作共赢</div>
              <div class="form-process-desc">签约部署上线</div>
            </div>
          </div>
        </div>

        <div class="form-panel">
          <h2>合作伙伴 / 租赁咨询</h2>
          <p class="form-desc">请填写以下信息（仅面向企业客户）</p>

          <div v-if="doneCode" class="form-success">
            提交成功，意向编号 <strong>{{ doneCode }}</strong>
          </div>

          <form @submit.prevent="onSubmit">
            <div class="form-group">
              <label>如何称呼您 <span>*</span></label>
              <input
                v-model="form.contactName"
                required
                maxlength="64"
                placeholder="请输入您的称呼"
              />
            </div>
            <div class="form-group">
              <label>联系方式 <span>*</span></label>
              <input
                v-model="form.phone"
                required
                maxlength="11"
                inputmode="numeric"
                placeholder="请输入11位手机号"
                @input="form.phone = form.phone.replace(/\D/g, '').slice(0, 11)"
              />
            </div>
            <div class="form-group">
              <label>企业所在城市 <span>*</span></label>
              <input
                v-model="form.city"
                required
                maxlength="64"
                placeholder="请输入企业所在城市"
              />
            </div>
            <div class="form-group">
              <label>企业每个月打印量 <span>*</span></label>
              <div class="form-radio-group">
                <label v-for="opt in volumeOptions" :key="opt" class="form-radio">
                  <input v-model="form.monthlyVolume" type="radio" :value="opt" />
                  {{ opt }}
                </label>
              </div>
            </div>
            <div class="form-group">
              <label>企业所属行业及需求</label>
              <textarea
                v-model="form.industryNeed"
                maxlength="2000"
                placeholder="请简要描述所属行业、设备类型或租赁需求（选填）"
              />
            </div>
            <div class="form-group">
              <label>验证码 <span>*</span></label>
              <div class="form-captcha-row">
                <span class="form-captcha-q">{{ captchaQuestion || '加载中…' }}</span>
                <input
                  v-model="captchaAnswer"
                  required
                  inputmode="numeric"
                  placeholder="计算结果"
                  class="form-captcha-input"
                />
                <button type="button" class="btn btn-outline form-captcha-refresh" @click="loadCaptcha">
                  换一题
                </button>
              </div>
            </div>
            <p v-if="error" style="color: #b42318; margin-bottom: 12px">{{ error }}</p>
            <button
              type="submit"
              class="btn btn-primary btn-lg form-submit"
              :disabled="submitting"
            >
              {{ submitting ? '提交中…' : '提交申请' }}
            </button>
          </form>
          <div v-if="site?.bizHotline" class="form-phone">
            或直接拨打咨询热线
            <strong>{{ site.bizHotline }}</strong>
          </div>
        </div>
      </div>
    </section>
    <SiteFooter />
  </div>
</template>
