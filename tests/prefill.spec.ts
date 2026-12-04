import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { prefillWithTimeout, PREFILL_TIMEOUT_MS } from '../miniprogram/domain/prefill';
import type { PrefillResult } from '../miniprogram/domain/types';

const ok: PrefillResult = { fields: { title: 'AI 标题' }, missingFields: ['images'], degraded: false };

describe('AI 预填最长等待 10 秒', () => {
  beforeEach(() => { vi.useFakeTimers(); });
  afterEach(() => { vi.useRealTimers(); });

  it('超时常量为 10000 毫秒', () => {
    expect(PREFILL_TIMEOUT_MS).toBe(10000);
  });

  it('正常返回时使用真实结果、非降级', async () => {
    const p = prefillWithTimeout(() => Promise.resolve(ok), '一句话描述至少十个字');
    await vi.advanceTimersByTimeAsync(0);
    const outcome = await p;
    expect(outcome.timedOut).toBe(false);
    expect(outcome.degraded).toBe(false);
    expect(outcome.result!.fields.title).toBe('AI 标题');
  });

  it('超过 10 秒未返回判定超时并降级', async () => {
    const p = prefillWithTimeout(() => new Promise<PrefillResult>(() => {}), '一句话描述至少十个字');
    await vi.advanceTimersByTimeAsync(10000);
    const outcome = await p;
    expect(outcome.timedOut).toBe(true);
    expect(outcome.degraded).toBe(true);
    expect(outcome.result).toBeNull();
  });

  it('后端返回 degraded=true 时按降级处理', async () => {
    const p = prefillWithTimeout(() => Promise.resolve({ fields: {}, missingFields: ['type'], degraded: true }), '一句话描述至少十个字');
    await vi.advanceTimersByTimeAsync(0);
    const outcome = await p;
    expect(outcome.degraded).toBe(true);
    expect(outcome.message).toBe('AI 暂时不可用，请手动完善');
  });

  it('请求异常按降级处理', async () => {
    const p = prefillWithTimeout(() => Promise.reject(new Error('网络错误')), '一句话描述至少十个字');
    await vi.advanceTimersByTimeAsync(0);
    const outcome = await p;
    expect(outcome.degraded).toBe(true);
  });
});
