import type { PrefillResult, ResourceForm, ResourceRecord } from '../domain/types';
import { ApiError } from '../services/errors';
import { PREFILL_SAMPLE, PREFILL_DEGRADED, EDIT_RECORD, cloneForm } from './data';

export type PrefillScenario = 'normal' | 'degraded' | 'slow';
export type SubmitScenario = 'ok' | 'contact' | 'duplicate';

export interface MockOptions {
  prefill?: PrefillScenario;
  submit?: SubmitScenario;
  /** 模拟延迟（毫秒）；页面演示用很小的值，测试传入 0。 */
  latencyMs?: number;
}

function delay(ms: number): Promise<void> {
  if (!ms || ms <= 0) {
    return Promise.resolve();
  }
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/** 接口桩：POST /api/mini/resources/prefill。 */
export async function mockPrefill(oneLiner: string, options: MockOptions = {}): Promise<PrefillResult> {
  await delay(options.latencyMs ?? 0);
  const scenario = options.prefill ?? 'normal';
  if (scenario === 'slow') {
    // 故意拖过 10 秒上限，触发前端超时降级（演示用）。
    await delay(12000);
    return cloneForm(PREFILL_SAMPLE);
  }
  if (scenario === 'degraded') {
    return { fields: {}, missingFields: PREFILL_DEGRADED.missingFields.slice(), degraded: true };
  }
  // 用一句话描述影响标题首段，模拟 AI 依据输入生成。
  const prefix = oneLiner.trim().slice(0, 12);
  const sample = cloneForm(PREFILL_SAMPLE);
  if (prefix) {
    sample.fields.title = prefix + ' · 资源对接';
  }
  return sample;
}

/** 接口桩：POST /api/mini/resources。 */
export async function mockSubmit(
  payload: { form: ResourceForm; force: boolean },
  options: MockOptions = {},
): Promise<{ id: string }> {
  await delay(options.latencyMs ?? 0);
  const scenario = options.submit ?? 'ok';
  if (scenario === 'contact') {
    throw new ApiError({
      code: 'CONTACT_NOT_ALLOWED',
      status: 422,
      message: '请勿填写联系方式，对接由平台工作人员协助',
      fields: ['description'],
    });
  }
  if (scenario === 'duplicate' && !payload.force) {
    throw new ApiError({
      code: 'DUPLICATE_SUSPECTED',
      status: 409,
      message: '疑似重复发布，请确认是否继续',
      fields: [],
    });
  }
  return { id: 'RS-' + Date.now().toString().slice(-8) };
}

/** 接口桩：GET /api/mini/resources/{id}（我的发布 -> 编辑回显）。 */
export async function mockLoadRecord(id: string, options: MockOptions = {}): Promise<ResourceRecord> {
  await delay(options.latencyMs ?? 0);
  const record = cloneForm(EDIT_RECORD);
  if (id) {
    record.id = id;
  }
  return record;
}
