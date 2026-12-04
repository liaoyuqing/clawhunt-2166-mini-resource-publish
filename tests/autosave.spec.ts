import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { AutosaveController, AUTOSAVE_INTERVAL_MS, draftKey, restoreDraft, saveDraft, clearDraft, type DraftStorage } from '../miniprogram/domain/autosave';
import { emptyForm } from '../miniprogram/domain/form';
import type { DraftSnapshot } from '../miniprogram/domain/types';

function memoryStorage(): DraftStorage & { dump: () => Record<string, string> } {
  const map: Record<string, string> = {};
  return {
    getItem: (k) => (k in map ? map[k] : null),
    setItem: (k, v) => { map[k] = v; },
    removeItem: (k) => { delete map[k]; },
    dump: () => ({ ...map }),
  };
}

function snapshot(overrides: Partial<DraftSnapshot> = {}): DraftSnapshot {
  return { step: 2, oneLiner: '园区共享会议室想对接创业团队', form: { ...emptyForm(), title: '共享会议室档期', category: '办公空间', type: 'supply', validityDays: 60 }, aiMarked: ['title'], missing: ['images'], savedAt: 0, ...overrides };
}

describe('AC3 表单每 10 秒写入本地缓存，重新进入可恢复', () => {
  beforeEach(() => { vi.useFakeTimers(); });
  afterEach(() => { vi.useRealTimers(); });

  it('自动保存间隔为 10000 毫秒', () => {
    expect(AUTOSAVE_INTERVAL_MS).toBe(10000);
    const storage = memoryStorage();
    const controller = new AutosaveController(storage, draftKey(''));
    expect(controller.interval).toBe(10000);
  });

  it('未到 10 秒不写入，满 10 秒后写入一次', () => {
    const storage = memoryStorage();
    const controller = new AutosaveController(storage, draftKey(''));
    const snap = snapshot();
    controller.start(() => snap);
    vi.advanceTimersByTime(9999);
    expect(storage.getItem(draftKey(''))).toBeNull();
    vi.advanceTimersByTime(1);
    expect(storage.getItem(draftKey(''))).not.toBeNull();
    controller.stop();
  });

  it('每 10 秒重复写入，30 秒内共 3 次', () => {
    const storage = memoryStorage();
    const setSpy = vi.spyOn(storage, 'setItem');
    const controller = new AutosaveController(storage, draftKey(''));
    controller.start(() => snapshot());
    vi.advanceTimersByTime(30000);
    expect(setSpy).toHaveBeenCalledTimes(3);
    controller.stop();
  });

  it('异常退出后重新进入可恢复同样的表单与步骤', () => {
    const storage = memoryStorage();
    const key = draftKey('');
    saveDraft(storage, key, snapshot({ step: 2, oneLiner: '一句足够长的一句话描述文本' }));
    const restored = restoreDraft(storage, key);
    expect(restored).not.toBeNull();
    expect(restored!.step).toBe(2);
    expect(restored!.form.title).toBe('共享会议室档期');
    expect(restored!.aiMarked).toEqual(['title']);
    expect(restored!.oneLiner).toBe('一句足够长的一句话描述文本');
  });

  it('损坏的缓存不抛错，返回 null', () => {
    const storage = memoryStorage();
    storage.setItem(draftKey(''), '{not-json');
    expect(restoreDraft(storage, draftKey(''))).toBeNull();
  });

  it('clearDraft 清空后无法恢复', () => {
    const storage = memoryStorage();
    saveDraft(storage, draftKey(''), snapshot());
    clearDraft(storage, draftKey(''));
    expect(restoreDraft(storage, draftKey(''))).toBeNull();
  });

  it('stop 之后不再写入', () => {
    const storage = memoryStorage();
    const setSpy = vi.spyOn(storage, 'setItem');
    const controller = new AutosaveController(storage, draftKey(''));
    controller.start(() => snapshot());
    controller.stop();
    vi.advanceTimersByTime(30000);
    expect(setSpy).not.toHaveBeenCalled();
  });
});
