/** 页面入口参数解析（演示/取证用），只影响数据来源，不绕过页面校验。 */
export interface PageEntry {
  /** 编辑模式：从我的发布进入，resourceId 用于回显。 */
  resourceId: string;
  /** AI 预填场景：normal / degraded / slow。 */
  prefill: 'normal' | 'degraded' | 'slow';
  /** 提交场景：ok / contact / duplicate。 */
  submit: 'ok' | 'contact' | 'duplicate';
  /** 模拟延迟（毫秒），默认 0。 */
  latency: number;
}

export function parseEntry(query: Record<string, unknown> | undefined): PageEntry {
  const q = query ?? {};
  const pick = (v: unknown, allowed: string[], fallback: string): string => {
    return typeof v === 'string' && allowed.indexOf(v) >= 0 ? v : fallback;
  };
  const latencyRaw = typeof q.latency === 'string' ? Number(q.latency) : NaN;
  return {
    resourceId: typeof q.resourceId === 'string' ? q.resourceId : '',
    prefill: pick(q.prefill, ['normal', 'degraded', 'slow'], 'normal') as PageEntry['prefill'],
    submit: pick(q.submit, ['ok', 'contact', 'duplicate'], 'ok') as PageEntry['submit'],
    latency: Number.isFinite(latencyRaw) && latencyRaw >= 0 ? latencyRaw : 0,
  };
}
