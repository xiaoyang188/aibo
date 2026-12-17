import { requestClient } from '#/api/request';

export interface AboutStat {
  value: string;
  label: string;
}

export type FooterLinkType = 'article' | 'solution' | 'url';

export interface FooterLink {
  label: string;
  /** article=文章详情 / solution=方案详情 / url=自定义链接 */
  type: FooterLinkType;
  /** 文章 id、方案 id，或自定义 URL */
  value: string;
  /** 公开接口解析后的最终链接（仅前端只读） */
  href?: string;
}

export interface FooterColumn {
  title: string;
  links: FooterLink[];
  /** 列末展示工作时间（通常用于「服务中心」） */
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
  qrcodeKey?: string;
  qrcodeHint?: string;
  /** 关于页四宫格数据 */
  aboutStats?: AboutStat[];
  /** 官网页脚三列导航 */
  footerColumns?: FooterColumn[];
}

export interface HomeAdvantage {
  title: string;
  desc: string;
}

export interface HomeConfig {
  deviceIds?: string[];
  advantages?: HomeAdvantage[];
}

export async function fetchSiteConfig() {
  return requestClient.get<SiteConfig>('/v1/admin/settings/site');
}

export async function saveSiteConfig(payload: SiteConfig) {
  return requestClient.put<SiteConfig>('/v1/admin/settings/site', payload);
}

export async function fetchHomeConfig() {
  return requestClient.get<HomeConfig>('/v1/admin/settings/home');
}

export async function saveHomeConfig(payload: HomeConfig) {
  return requestClient.put<HomeConfig>('/v1/admin/settings/home', payload);
}

export type AdChannel = 'web' | 'mp';

export interface AdSlotItem {
  label: string;
  value: string;
  channel: AdChannel;
  builtin?: boolean;
}

export async function fetchAdSlots() {
  return requestClient.get<{ slots: AdSlotItem[] }>(
    '/v1/admin/settings/ad-slots',
  );
}

export async function saveAdSlots(payload: { slots: AdSlotItem[] }) {
  return requestClient.put<{ slots: AdSlotItem[] }>(
    '/v1/admin/settings/ad-slots',
    payload,
  );
}

export interface ArticleCategoryItem {
  label: string;
  value: string;
  builtin?: boolean;
}

export async function fetchArticleCategories() {
  return requestClient.get<{ categories: ArticleCategoryItem[] }>(
    '/v1/admin/settings/article-categories',
  );
}

export async function saveArticleCategories(payload: {
  categories: ArticleCategoryItem[];
}) {
  return requestClient.put<{ categories: ArticleCategoryItem[] }>(
    '/v1/admin/settings/article-categories',
    payload,
  );
}

export interface MonthlyVolumeOption {
  label: string;
  enabled?: boolean;
  sort?: number;
}

export async function fetchMonthlyVolumeOptions() {
  return requestClient.get<{ options: MonthlyVolumeOption[] }>(
    '/v1/admin/settings/monthly-volume-options',
  );
}

export async function saveMonthlyVolumeOptions(payload: {
  options: MonthlyVolumeOption[];
}) {
  return requestClient.put<{ options: MonthlyVolumeOption[] }>(
    '/v1/admin/settings/monthly-volume-options',
    payload,
  );
}

async function listResource<T>(path: string, params?: Record<string, any>) {
  return requestClient.get<{ list: T[]; total: number }>(path, { params });
}

export async function fetchSolutionCategories() {
  const data = await requestClient.get<{ list: any[] }>(
    '/v1/admin/cms/solution-categories',
  );
  return data.list || [];
}

export async function fetchSolutionCategory(id: string) {
  return requestClient.get(`/v1/admin/cms/solution-categories/${id}`);
}

export async function saveSolutionCategory(
  id: string | null,
  payload: { name: string; sort?: number; status?: number },
) {
  return id
    ? requestClient.put(`/v1/admin/cms/solution-categories/${id}`, payload)
    : requestClient.post('/v1/admin/cms/solution-categories', payload);
}

export async function setSolutionCategoryStatus(id: string, status: number) {
  return requestClient.post(`/v1/admin/cms/solution-categories/${id}/status`, {
    status,
  });
}

export async function setSolutionCategorySort(id: string, sort: number) {
  return requestClient.post(`/v1/admin/cms/solution-categories/${id}/sort`, {
    sort,
  });
}

export async function deleteSolutionCategory(id: string) {
  return requestClient.delete(`/v1/admin/cms/solution-categories/${id}`);
}

export async function fetchSolutions(params: Record<string, any> = {}) {
  return listResource('/v1/admin/cms/solutions', params);
}

export async function fetchSolution(id: string) {
  return requestClient.get(`/v1/admin/cms/solutions/${id}`);
}

export async function saveSolution(id: string | null, payload: any) {
  return id
    ? requestClient.put(`/v1/admin/cms/solutions/${id}`, payload)
    : requestClient.post('/v1/admin/cms/solutions', payload);
}

export async function setSolutionStatus(id: string, status: number) {
  return requestClient.post(`/v1/admin/cms/solutions/${id}/status`, { status });
}

export async function deleteSolution(id: string) {
  return requestClient.delete(`/v1/admin/cms/solutions/${id}`);
}

export async function fetchAds(params: Record<string, any> = {}) {
  return listResource('/v1/admin/cms/ads', params);
}

export async function fetchAd(id: string) {
  return requestClient.get(`/v1/admin/cms/ads/${id}`);
}

export async function saveAd(id: string | null, payload: any) {
  return id
    ? requestClient.put(`/v1/admin/cms/ads/${id}`, payload)
    : requestClient.post('/v1/admin/cms/ads', payload);
}

export async function setAdStatus(id: string, status: number) {
  return requestClient.post(`/v1/admin/cms/ads/${id}/status`, { status });
}

export async function setAdSort(id: string, sort: number) {
  return requestClient.post(`/v1/admin/cms/ads/${id}/sort`, { sort });
}

export async function deleteAd(id: string) {
  return requestClient.delete(`/v1/admin/cms/ads/${id}`);
}

export async function fetchArticles(params: Record<string, any> = {}) {
  return listResource('/v1/admin/cms/articles', params);
}

export async function fetchArticle(id: string) {
  return requestClient.get(`/v1/admin/cms/articles/${id}`);
}

export async function saveArticle(id: string | null, payload: any) {
  return id
    ? requestClient.put(`/v1/admin/cms/articles/${id}`, payload)
    : requestClient.post('/v1/admin/cms/articles', payload);
}

export async function setArticleStatus(id: string, status: number) {
  return requestClient.post(`/v1/admin/cms/articles/${id}/status`, { status });
}

export async function deleteArticle(id: string) {
  return requestClient.delete(`/v1/admin/cms/articles/${id}`);
}

export async function fetchCmsPages(params: Record<string, any> = {}) {
  return listResource('/v1/admin/cms/pages', params);
}

export async function fetchCmsPage(id: string) {
  return requestClient.get(`/v1/admin/cms/pages/${id}`);
}

export async function saveCmsPage(id: string | null, payload: any) {
  return id
    ? requestClient.put(`/v1/admin/cms/pages/${id}`, payload)
    : requestClient.post('/v1/admin/cms/pages', payload);
}

export async function setCmsPageStatus(id: string, status: number) {
  return requestClient.post(`/v1/admin/cms/pages/${id}/status`, { status });
}

export async function deleteCmsPage(id: string) {
  return requestClient.delete(`/v1/admin/cms/pages/${id}`);
}

export async function fetchMessages(params: Record<string, any> = {}) {
  return listResource('/v1/admin/cms/messages', params);
}

export async function fetchMessage(id: string) {
  return requestClient.get(`/v1/admin/cms/messages/${id}`);
}

export async function saveMessage(id: string | null, payload: any) {
  return id
    ? requestClient.put(`/v1/admin/cms/messages/${id}`, payload)
    : requestClient.post('/v1/admin/cms/messages', payload);
}

export async function sendMessage(id: string) {
  return requestClient.post(`/v1/admin/cms/messages/${id}/send`);
}

export async function deleteMessage(id: string) {
  return requestClient.delete(`/v1/admin/cms/messages/${id}`);
}

export async function fetchFeedback(params: Record<string, any> = {}) {
  return listResource('/v1/admin/cms/feedback', params);
}

export async function handleFeedback(
  id: string,
  payload: { status: string; replyNote?: string },
) {
  return requestClient.put(`/v1/admin/cms/feedback/${id}`, payload);
}
