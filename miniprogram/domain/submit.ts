import type { ResourceForm } from './types';
import { ApiError } from '../services/errors';

/** 提交请求体：表单 + force 标记。force=true 用于疑似重复确认后的重提。 */
export interface SubmitPayload {
  form: ResourceForm;
  force: boolean;
}

export function buildSubmitPayload(form: ResourceForm, force: boolean): SubmitPayload {
  return { form, force };
}

/** 一次真实请求的调用记录，供单测断言（是否带 force=true）。 */
export interface SubmitCall {
  force: boolean;
  payload: SubmitPayload;
}

export type SubmitStatus = 'success' | 'contact_not_allowed' | 'duplicate_cancelled' | 'error';

export interface SubmitResult {
  status: SubmitStatus;
  resourceId: string;
  /** CONTACT_NOT_ALLOWED 命中字段键名。 */
  fields: string[];
  message: string;
  /** 依次发出的全部请求，最后一条即最终提交。 */
  calls: SubmitCall[];
}

export type SubmitTransport = (payload: SubmitPayload) => Promise<{ id: string }>;

export interface SubmitOptions {
  /** 收到 409 DUPLICATE_SUSPECTED 时询问用户是否继续；true 则带 force=true 重提。 */
  confirmDuplicate: () => boolean | Promise<boolean>;
}

/**
 * 提交流程：
 * 1) 先以 force=false 提交；
 * 2) CONTACT_NOT_ALLOWED => 返回命中字段，供页面标红提示；
 * 3) 409 DUPLICATE_SUSPECTED => 询问用户，确认后以 force=true 重提；
 * 4) 其它错误 => error。
 */
export async function submitResource(
  transport: SubmitTransport,
  form: ResourceForm,
  options: SubmitOptions,
): Promise<SubmitResult> {
  const calls: SubmitCall[] = [];
  const first = buildSubmitPayload(form, false);
  try {
    const res = await transport(first);
    calls.push({ force: false, payload: first });
    return { status: 'success', resourceId: res.id, fields: [], message: '', calls };
  } catch (err) {
    if (err instanceof ApiError && err.code === 'CONTACT_NOT_ALLOWED') {
      calls.push({ force: false, payload: first });
      return { status: 'contact_not_allowed', resourceId: '', fields: err.fields.slice(), message: err.message, calls };
    }
    if (err instanceof ApiError && err.code === 'DUPLICATE_SUSPECTED') {
      calls.push({ force: false, payload: first });
      const confirmed = await options.confirmDuplicate();
      if (!confirmed) {
        return { status: 'duplicate_cancelled', resourceId: '', fields: [], message: '已取消重复提交', calls };
      }
      const second = buildSubmitPayload(form, true);
      try {
        const res2 = await transport(second);
        calls.push({ force: true, payload: second });
        return { status: 'success', resourceId: res2.id, fields: [], message: '', calls };
      } catch (err2) {
        calls.push({ force: true, payload: second });
        const msg2 = err2 instanceof Error ? err2.message : '提交失败';
        return { status: 'error', resourceId: '', fields: [], message: msg2, calls };
      }
    }
    const msg = err instanceof Error ? err.message : '提交失败';
    return { status: 'error', resourceId: '', fields: [], message: msg, calls };
  }
}
