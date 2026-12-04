import type { PrefillResult } from './types';

/** AI 预填最长等待时间：10 秒。 */
export const PREFILL_TIMEOUT_MS = 10000;

export interface TimeoutApi {
  setTimeout(fn: () => void, ms: number): number;
  clearTimeout(id: number): void;
}

export function defaultTimeouts(): TimeoutApi {
  const g = globalThis as unknown as {
    setTimeout: (fn: () => void, ms: number) => number;
    clearTimeout: (id: number) => void;
  };
  return {
    setTimeout: (fn, ms) => g.setTimeout(fn, ms),
    clearTimeout: (id) => g.clearTimeout(id),
  };
}

export type PrefillTransport = (oneLiner: string) => Promise<PrefillResult>;

export interface PrefillOutcome {
  /** 是否超时（超过 timeoutMs）。 */
  timedOut: boolean;
  /** 是否降级（超时或后端返回 degraded=true）。 */
  degraded: boolean;
  /** 成功时的预填结果；超时或失败为 null。 */
  result: PrefillResult | null;
  message: string;
}

/**
 * 调用 AI 预填并施加超时：超过 timeoutMs 即判定超时，回退到手动填写（degraded）。
 * 超时与真实结果用可注入的定时器竞速，便于单测在无真实 10s 等待下断言。
 */
export function prefillWithTimeout(
  transport: PrefillTransport,
  oneLiner: string,
  timeoutMs: number = PREFILL_TIMEOUT_MS,
  api: TimeoutApi = defaultTimeouts(),
): Promise<PrefillOutcome> {
  return new Promise<PrefillOutcome>((resolve) => {
    let settled = false;
    const timerId = api.setTimeout(() => {
      if (settled) {
        return;
      }
      settled = true;
      resolve({ timedOut: true, degraded: true, result: null, message: 'AI 整理超时，请手动完善' });
    }, timeoutMs);

    transport(oneLiner)
      .then((result) => {
        if (settled) {
          return;
        }
        settled = true;
        api.clearTimeout(timerId);
        resolve({
          timedOut: false,
          degraded: Boolean(result.degraded),
          result,
          message: result.degraded ? 'AI 暂时不可用，请手动完善' : '',
        });
      })
      .catch((err: unknown) => {
        if (settled) {
          return;
        }
        settled = true;
        api.clearTimeout(timerId);
        const msg = err instanceof Error ? err.message : 'AI 整理失败';
        resolve({ timedOut: false, degraded: true, result: null, message: msg });
      });
  });
}
