import { describe, it, expect, vi } from 'vitest';
import { submitResource, buildSubmitPayload } from '../miniprogram/domain/submit';
import { ApiError } from '../miniprogram/services/errors';
import type { ResourceForm } from '../miniprogram/domain/types';

const form: ResourceForm = { type: 'supply', category: '办公空间', title: '共享会议室档期', description: '工作日 9 点到 18 点空档较多，可按小时预约的会议室。', industryTags: ['企业服务'], images: [], validityDays: 60 };

describe('AC4 409 疑似重复确认后请求参数带 force=true', () => {
  it('首次请求 force=false', () => {
    expect(buildSubmitPayload(form, false).force).toBe(false);
  });

  it('收到 409 且用户确认后，以 force=true 重提，最终请求带 force', async () => {
    const transport = vi.fn();
    transport.mockResolvedValueOnce(Promise.reject(new ApiError({ code: 'DUPLICATE_SUSPECTED', status: 409, message: '疑似重复', fields: [] })));
    transport.mockResolvedValueOnce({ id: 'RS-1' });
    const confirmDuplicate = vi.fn().mockResolvedValue(true);
    const result = await submitResource(transport, form, { confirmDuplicate });
    expect(result.status).toBe('success');
    expect(transport).toHaveBeenCalledTimes(2);
    expect((transport.mock.calls[0][0] as { force: boolean }).force).toBe(false);
    expect((transport.mock.calls[1][0] as { force: boolean }).force).toBe(true);
    expect(result.calls[result.calls.length - 1].force).toBe(true);
  });

  it('收到 409 但用户取消时不重提，只有一次请求', async () => {
    const transport = vi.fn();
    transport.mockRejectedValue(new ApiError({ code: 'DUPLICATE_SUSPECTED', status: 409, message: '疑似重复', fields: [] }));
    const confirmDuplicate = vi.fn().mockResolvedValue(false);
    const result = await submitResource(transport, form, { confirmDuplicate });
    expect(result.status).toBe('duplicate_cancelled');
    expect(transport).toHaveBeenCalledTimes(1);
  });

  it('用户确认后重提仍失败，返回 error', async () => {
    const transport = vi.fn();
    transport.mockRejectedValueOnce(new ApiError({ code: 'DUPLICATE_SUSPECTED', status: 409, message: '疑似重复', fields: [] }));
    transport.mockRejectedValueOnce(new ApiError({ code: 'SERVER', status: 500, message: '服务异常', fields: [] }));
    const result = await submitResource(transport, form, { confirmDuplicate: () => true });
    expect(result.status).toBe('error');
    expect(result.calls.length).toBe(2);
  });
});

describe('CONTACT_NOT_ALLOWED 命中字段', () => {
  it('返回命中字段供页面标红', async () => {
    const transport = vi.fn().mockRejectedValue(new ApiError({ code: 'CONTACT_NOT_ALLOWED', status: 422, message: '请勿填写联系方式，对接由平台工作人员协助', fields: ['description'] }));
    const result = await submitResource(transport, form, { confirmDuplicate: () => true });
    expect(result.status).toBe('contact_not_allowed');
    expect(result.fields).toEqual(['description']);
    expect(transport).toHaveBeenCalledTimes(1);
  });
});

describe('正常提交', () => {
  it('一次成功返回 resourceId', async () => {
    const transport = vi.fn().mockResolvedValue({ id: 'RS-9' });
    const result = await submitResource(transport, form, { confirmDuplicate: () => true });
    expect(result.status).toBe('success');
    expect(result.resourceId).toBe('RS-9');
  });
});
