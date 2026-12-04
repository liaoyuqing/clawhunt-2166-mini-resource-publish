import type { FormFieldKey, ResourceForm } from './types';

/** 手机号、邮箱、微信号等联系方式的保守识别，用于本地预览/前置提示。 */
const PHONE = /1[3-9]\d{9}/;
const PHONE_SEP = /1[3-9]\d[\s-]?\d{4}[\s-]?\d{4}/;
const EMAIL = /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/;
const WECHAT = /(微信|wechat|weixin|vx|wx)\s*[:：]?\s*[A-Za-z0-9_-]{5,}/i;
const QQ = /qq\s*[:：]?\s*\d{5,12}/i;

export function textHasContact(text: string): boolean {
  if (!text) {
    return false;
  }
  return PHONE.test(text) || PHONE_SEP.test(text) || EMAIL.test(text) || WECHAT.test(text) || QQ.test(text);
}

/** 扫描表单中命中联系方式的字段（标题、描述为主），返回字段键名列表。 */
export function scanContactFields(form: ResourceForm): FormFieldKey[] {
  const hits: FormFieldKey[] = [];
  if (textHasContact(form.title)) {
    hits.push('title');
  }
  if (textHasContact(form.description)) {
    hits.push('description');
  }
  for (const tag of form.industryTags) {
    if (textHasContact(tag)) {
      hits.push('industryTags');
      break;
    }
  }
  return hits;
}
