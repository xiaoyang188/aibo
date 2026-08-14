/** 与库表 VARCHAR 对齐的应用层上限 */
export const FieldLimit = {
  name: 64,
  companyName: 128,
  city: 64,
  monthlyVolume: 64,
  industryNeed: 2000,
  phone: 11,
  feedbackContent: 500,
  contact: 64,
  nickname: 32,
  title: 128,
  summary: 512,
  path: 128,
  url: 512,
  note: 2000,
  richText: 200000,
} as const;

export const MOBILE_PHONE_PATTERN = /^1[3-9]\d{9}$/;
