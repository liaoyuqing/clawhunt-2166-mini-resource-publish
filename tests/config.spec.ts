import { describe, it, expect } from 'vitest';
import { loadConfig, ConfigError, getConfig, resetConfigCache } from '../miniprogram/config/env';

const valid = { RESOURCE_API_BASE_URL: 'https://api.example.test', RESOURCE_APP_ID: 'wx-demo', RESOURCE_REQUEST_TIMEOUT_MS: '10000' };

describe('配置只从环境变量读取，缺失即 ConfigError', () => {
  it('三项齐全时正常返回配置', () => {
    const cfg = loadConfig(valid);
    expect(cfg.apiBaseUrl).toBe('https://api.example.test');
    expect(cfg.appId).toBe('wx-demo');
    expect(cfg.requestTimeoutMs).toBe(10000);
  });

  it('缺 RESOURCE_API_BASE_URL 抛 ConfigError', () => {
    expect(() => loadConfig({ RESOURCE_APP_ID: 'wx', RESOURCE_REQUEST_TIMEOUT_MS: '10000' })).toThrow(ConfigError);
  });

  it('缺 RESOURCE_APP_ID 抛 ConfigError', () => {
    try {
      loadConfig({ RESOURCE_API_BASE_URL: 'https://api.example.test', RESOURCE_REQUEST_TIMEOUT_MS: '10000' });
    } catch (e) {
      expect(e).toBeInstanceOf(ConfigError);
      expect((e as ConfigError).key).toBe('RESOURCE_APP_ID');
    }
  });

  it('空字符串等于缺失，抛 ConfigError', () => {
    expect(() => loadConfig({ ...valid, RESOURCE_APP_ID: '   ' })).toThrow(ConfigError);
  });

  it('超时非数字抛 ConfigError', () => {
    expect(() => loadConfig({ ...valid, RESOURCE_REQUEST_TIMEOUT_MS: 'abc' })).toThrow(ConfigError);
  });

  it('绝不使用默认值：空环境直接抛错', () => {
    expect(() => loadConfig({})).toThrow(ConfigError);
  });

  it('getConfig 带缓存，reset 后可重取', () => {
    resetConfigCache();
    const a = getConfig(valid);
    const b = getConfig({ ...valid, RESOURCE_APP_ID: 'wx-other' });
    expect(a).toBe(b);
    resetConfigCache();
    const c = getConfig({ ...valid, RESOURCE_APP_ID: 'wx-other' });
    expect(c.appId).toBe('wx-other');
  });
});
