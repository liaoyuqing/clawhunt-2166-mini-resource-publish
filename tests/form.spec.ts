import { describe, it, expect } from 'vitest';
import { countChars, validateOneLiner, validateForm, emptyForm, clearAiMark, hasAiMark, contactFields, MAX_ONELINER } from '../miniprogram/domain/form';
import { scanContactFields, textHasContact } from '../miniprogram/domain/contact';

describe('一句话描述校验', () => {
  it('实时字数按输入字符计数', () => {
    expect(countChars('')).toBe(0);
    expect(countChars('园区共享会议室')).toBe(7);
  });
  it('9 字判为过短，10 字通过', () => {
    expect(validateOneLiner('一二三四五六七八九').ok).toBe(false);
    const ten = validateOneLiner('一二三四五六七八九十');
    expect(ten.ok).toBe(true);
    expect(ten.count).toBe(10);
  });
  it('201 字判为超长', () => {
    const r = validateOneLiner('字'.repeat(MAX_ONELINER + 1));
    expect(r.ok).toBe(false);
    expect(r.count).toBe(201);
  });
  it('全空白视为未填写', () => {
    expect(validateOneLiner('        ').ok).toBe(false);
  });
});

describe('第 2 步表单校验', () => {
  it('空表单必填项全部报错', () => {
    const r = validateForm(emptyForm());
    expect(r.ok).toBe(false);
    expect(r.errors.type).toBeTruthy();
    expect(r.errors.category).toBeTruthy();
    expect(r.errors.title).toBeTruthy();
    expect(r.errors.description).toBeTruthy();
    expect(r.errors.validityDays).toBeTruthy();
  });
  it('合法表单通过', () => {
    const r = validateForm({ type: 'supply', category: '办公空间', title: '共享会议室档期', description: '工作日 9 点到 18 点有空档，可按小时预约使用。', industryTags: [], images: [], validityDays: 30 });
    expect(r.ok).toBe(true);
  });
  it('图片超过 6 张报错', () => {
    const r = validateForm({ type: 'supply', category: '办公空间', title: '共享会议室档期', description: '工作日有空档可按小时预约使用的会议室资源。', industryTags: [], images: ['a','b','c','d','e','f','g'], validityDays: 30 });
    expect(r.errors.images).toBeTruthy();
  });
});

describe('AI 标记基础操作', () => {
  it('clearAiMark 移除指定字段且不动其他', () => {
    expect(clearAiMark(['title', 'description'], 'title')).toEqual(['description']);
  });
  it('hasAiMark 判定', () => {
    expect(hasAiMark(['title'], 'title')).toBe(true);
    expect(hasAiMark(['title'], 'category')).toBe(false);
  });
});

describe('联系方式识别', () => {
  it('手机号/邮箱/微信命中', () => {
    expect(textHasContact('电话 13800001234')).toBe(true);
    expect(textHasContact('邮箱 a@b.com')).toBe(true);
    expect(textHasContact('微信：abcde12345')).toBe(true);
    expect(textHasContact('欢迎对接，工作日开放')).toBe(false);
  });
  it('scanContactFields 定位到描述字段', () => {
    const form = { ...emptyForm(), title: '共享会议室', description: '有意者联系 13800001234' };
    expect(scanContactFields(form)).toContain('description');
  });
  it('contactFields 过滤非法键并去重', () => {
    expect(contactFields(['description', 'description', 'bogus'])).toEqual(['description']);
  });
});
