import { describe, it, expect } from 'vitest';
import { parseEntry } from '../miniprogram/services/entry';

describe('页面入口参数解析', () => {
  it('默认值', () => {
    expect(parseEntry(undefined)).toEqual({ resourceId: '', prefill: 'normal', submit: 'ok', latency: 0 });
  });
  it('编辑模式 resourceId', () => {
    expect(parseEntry({ resourceId: 'RS-1' }).resourceId).toBe('RS-1');
  });
  it('非法 prefill 回退 normal', () => {
    expect(parseEntry({ prefill: 'bogus' }).prefill).toBe('normal');
  });
  it('合法 prefill degraded 生效', () => {
    expect(parseEntry({ prefill: 'degraded' }).prefill).toBe('degraded');
  });
  it('提交场景 duplicate 生效', () => {
    expect(parseEntry({ submit: 'duplicate' }).submit).toBe('duplicate');
  });
  it('负延迟回退 0', () => {
    expect(parseEntry({ latency: '-5' }).latency).toBe(0);
  });
});
