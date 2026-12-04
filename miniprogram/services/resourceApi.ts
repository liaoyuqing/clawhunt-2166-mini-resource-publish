import { getConfig, ConfigError, type EnvSource } from '../config/env';
import type { PrefillResult, ResourceForm, ResourceRecord } from '../domain/types';
import { mockLoadRecord, mockPrefill, mockSubmit, type MockOptions } from '../mock/resourceService';

/**
 * 唯一的数据出入口。当前转发到 mock 实现（接口先用 mock）。
 * 接入真实后端时，把 live 分支换成 wx.request，并在启动时通过
 * getConfig(env) 读取环境配置：缺失即抛 ConfigError，绝不使用默认值。
 */
export function createLiveClient(env: EnvSource) {
  const config = getConfig(env);
  return {
    baseUrl: config.apiBaseUrl,
    appId: config.appId,
    timeoutMs: config.requestTimeoutMs,
    prefill(oneLiner: string): Promise<PrefillResult> {
      return mockPrefill(oneLiner, { latencyMs: 0 });
    },
    submit(payload: { form: ResourceForm; force: boolean }): Promise<{ id: string }> {
      return mockSubmit(payload, { latencyMs: 0 });
    },
    loadRecord(id: string): Promise<ResourceRecord> {
      return mockLoadRecord(id, { latencyMs: 0 });
    },
  };
}

export const resourceApi = {
  prefill(oneLiner: string, options: MockOptions = {}): Promise<PrefillResult> {
    return mockPrefill(oneLiner, { latencyMs: 0, ...options });
  },
  submit(payload: { form: ResourceForm; force: boolean }, options: MockOptions = {}): Promise<{ id: string }> {
    return mockSubmit(payload, { latencyMs: 0, ...options });
  },
  loadRecord(id: string, options: MockOptions = {}): Promise<ResourceRecord> {
    return mockLoadRecord(id, { latencyMs: 0, ...options });
  },
};

export const resourceService = resourceApi;

export { ConfigError };
