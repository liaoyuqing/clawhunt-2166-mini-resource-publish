import type { DraftSnapshot } from './types';

/** 自动保存间隔：每 10 秒写一次本地缓存。 */
export const AUTOSAVE_INTERVAL_MS = 10000;

export const DRAFT_KEY_PREFIX = 'resource_publish_draft:';

export interface DraftStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

export interface TimerApi {
  setInterval(fn: () => void, ms: number): number;
  clearInterval(id: number): void;
}

export function defaultTimers(): TimerApi {
  const g = globalThis as unknown as {
    setInterval: (fn: () => void, ms: number) => number;
    clearInterval: (id: number) => void;
  };
  return {
    setInterval: (fn, ms) => g.setInterval(fn, ms),
    clearInterval: (id) => g.clearInterval(id),
  };
}

/** 每个资源各自一份草稿；新建时用固定占位标识。 */
export function draftKey(resourceId: string): string {
  return DRAFT_KEY_PREFIX + (resourceId || 'new');
}

export function serializeDraft(snapshot: DraftSnapshot): string {
  return JSON.stringify({
    v: 1,
    step: snapshot.step,
    oneLiner: snapshot.oneLiner,
    form: snapshot.form,
    aiMarked: snapshot.aiMarked,
    missing: snapshot.missing,
    savedAt: snapshot.savedAt,
  });
}

/** 反序列化草稿；任何异常或版本不符都返回 null，不抛错。 */
export function deserializeDraft(raw: string | null): DraftSnapshot | null {
  if (!raw) {
    return null;
  }
  try {
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    if (!parsed || parsed.v !== 1 || !parsed.form) {
      return null;
    }
    const form = parsed.form as DraftSnapshot['form'];
    return {
      step: parsed.step === 2 ? 2 : 1,
      oneLiner: typeof parsed.oneLiner === 'string' ? parsed.oneLiner : '',
      form,
      aiMarked: Array.isArray(parsed.aiMarked) ? (parsed.aiMarked as DraftSnapshot['aiMarked']) : [],
      missing: Array.isArray(parsed.missing) ? (parsed.missing as DraftSnapshot['missing']) : [],
      savedAt: typeof parsed.savedAt === 'number' ? parsed.savedAt : 0,
    };
  } catch {
    return null;
  }
}

export function saveDraft(storage: DraftStorage, key: string, snapshot: DraftSnapshot): void {
  storage.setItem(key, serializeDraft(snapshot));
}

export function restoreDraft(storage: DraftStorage, key: string): DraftSnapshot | null {
  return deserializeDraft(storage.getItem(key));
}

export function clearDraft(storage: DraftStorage, key: string): void {
  storage.removeItem(key);
}

/**
 * 自动保存控制器：start 后每 intervalMs（默认 10000ms）取一次快照写入本地缓存。
 * 采用可注入的定时器，便于在 node 单测里断言写入时机与内容。
 */
export class AutosaveController {
  private timerId: number | null = null;
  private readonly storage: DraftStorage;
  private readonly key: string;
  private readonly intervalMs: number;
  private readonly timers: TimerApi;

  constructor(storage: DraftStorage, key: string, intervalMs: number = AUTOSAVE_INTERVAL_MS, timers: TimerApi = defaultTimers()) {
    this.storage = storage;
    this.key = key;
    this.intervalMs = intervalMs;
    this.timers = timers;
  }

  get running(): boolean {
    return this.timerId !== null;
  }

  get interval(): number {
    return this.intervalMs;
  }

  /** 开始周期性自动保存；重复调用幂等。 */
  start(getSnapshot: () => DraftSnapshot): void {
    if (this.timerId !== null) {
      return;
    }
    this.timerId = this.timers.setInterval(() => {
      this.persist(getSnapshot());
    }, this.intervalMs);
  }

  /** 立即落盘一次（如用户点「存草稿」或离开页面时）。 */
  flush(getSnapshot: () => DraftSnapshot): void {
    this.persist(getSnapshot());
  }

  /** 停止自动保存。 */
  stop(): void {
    if (this.timerId !== null) {
      this.timers.clearInterval(this.timerId);
      this.timerId = null;
    }
  }

  private persist(snapshot: DraftSnapshot): void {
    saveDraft(this.storage, this.key, { ...snapshot, savedAt: Date.now() });
  }
}
