import type { ApiResponse } from '@aibo/shared-types';

const API_BASE = '/api';

async function getJson<T>(path: string): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`);
  const json = (await res.json()) as ApiResponse<T>;
  if (json.code !== 0) {
    throw new Error(json.msg || '请求失败');
  }
  return json.data as T;
}

async function postJson<T>(path: string, body: unknown): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  const json = (await res.json()) as ApiResponse<T>;
  if (json.code !== 0) {
    throw new Error(json.msg || '请求失败');
  }
  return json.data as T;
}

export interface AboutStat {
  value: string;
  label: string;
}

export type FooterLinkType = 'article' | 'solution' | 'url';

export interface FooterLink {
  label: string;
  type: FooterLinkType;
  value: string;
  href?: string;
}

export interface FooterColumn {
  title: string;
  links: FooterLink[];
  showServiceHours?: boolean;
}

export interface SiteConfig {
  bizHotline?: string;
  supportHotline?: string;
  serviceHours?: string;
  welcomeText?: string;
  /** 官网页脚品牌区说明文案 */
  footerIntro?: string;
  qrcodeUrl?: string;
  qrcodeHint?: string;
  aboutStats?: AboutStat[];
  footerColumns?: FooterColumn[];
}

export interface HomeAdvantage {
  title: string;
  desc: string;
}

export interface HomeConfig {
  advantages?: HomeAdvantage[];
}

export interface AdItem {
  id: string;
  title: string;
  slot: string;
  imageUrl?: string | null;
  linkUrl?: string | null;
  videoUrl?: string | null;
}

export interface SolutionItem {
  id: string;
  title: string;
  categoryId: string;
  categoryName: string;
  summary?: string | null;
  content?: string | null;
  coverUrl?: string | null;
}

export interface CmsPage {
  id: string;
  title: string;
  path: string;
  content?: string | null;
}

export function fetchSiteConfig() {
  return getJson<SiteConfig>('/v1/web/site-config');
}

export function fetchMonthlyVolumeOptions() {
  return getJson<{ list: string[] }>('/v1/web/monthly-volume-options');
}

export function fetchHomeConfig() {
  return getJson<HomeConfig>('/v1/web/home');
}

export async function fetchAds(slot?: string) {
  const q = slot ? `?slot=${encodeURIComponent(slot)}` : '';
  const data = await getJson<{ list: AdItem[] }>(`/v1/web/ads${q}`);
  return data.list || [];
}

export async function fetchSolutionCategories() {
  const data = await getJson<{ list: { id: string; name: string }[] }>(
    '/v1/web/solution-categories',
  );
  return data.list || [];
}

export async function fetchSolutions(params?: {
  categoryId?: string;
  keyword?: string;
  page?: number;
  pageSize?: number;
}) {
  const qs = new URLSearchParams();
  if (params?.categoryId) qs.set('categoryId', params.categoryId);
  if (params?.keyword) qs.set('keyword', params.keyword);
  if (params?.page) qs.set('page', String(params.page));
  if (params?.pageSize) qs.set('pageSize', String(params.pageSize));
  const q = qs.toString() ? `?${qs}` : '';
  return getJson<{
    list: SolutionItem[];
    total: number;
    page: number;
    pageSize: number;
  }>(`/v1/web/solutions${q}`);
}

export function fetchSolution(id: string) {
  return getJson<SolutionItem>(`/v1/web/solutions/${id}`);
}

export async function fetchArticles(params?: {
  category?: string;
  pageSize?: number;
}) {
  const qs = new URLSearchParams();
  if (params?.category) qs.set('category', params.category);
  if (params?.pageSize) qs.set('pageSize', String(params.pageSize));
  const q = qs.toString() ? `?${qs}` : '';
  return getJson<{ list: ArticleItem[]; total: number }>(
    `/v1/web/articles${q}`,
  );
}

export function fetchArticle(id: string) {
  return getJson<ArticleItem>(`/v1/web/articles/${id}`);
}

export interface ArticleItem {
  id: string;
  title: string;
  category: string;
  content?: string | null;
}

export function fetchCmsPage(path: string) {
  return getJson<CmsPage>(
    `/v1/web/pages?path=${encodeURIComponent(path)}`,
  );
}

export function createCaptchaChallenge() {
  return postJson<{
    challengeId: string;
    question: string;
    expiresIn: number;
  }>('/v1/web/captcha/challenge', {});
}

export function verifyCaptchaChallenge(payload: {
  challengeId: string;
  answer: string;
}) {
  return postJson<{ captchaToken: string }>(
    '/v1/web/captcha/verify',
    payload,
  );
}

export function submitCoopLead(payload: {
  contactName: string;
  phone: string;
  city: string;
  monthlyVolume: string;
  industryNeed?: string;
  captchaToken: string;
}) {
  return postJson<{ id: string; code: string }>('/v1/web/coop-leads', payload);
}
