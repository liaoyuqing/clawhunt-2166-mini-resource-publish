/**
 * 配置只从环境变量读取，缺失即抛 ConfigError，不提供任何默认值。
 * 小程序运行时不存在 process，因此这里用鸭子类型探测 process.env，
 * 由启动时注入；测试可显式传入 env 源对象。
 */

export class ConfigError extends Error {
  readonly key: string;
  constructor(key: string) {
    super('缺少必要的环境配置 ' + key + '（必须通过环境变量注入，不设默认值）');
    this.name = 'ConfigError';
    this.key = key;
  }
}

export interface EnvSource {
  [key: string]: string | undefined;
}

export interface AppConfig {
  /** 后端 API 基地址，运行时按环境注入。 */
  apiBaseUrl: string;
  /** 小程序应用标识。 */
  appId: string;
  /** 请求超时（毫秒），AI 预填等待上限 10 秒。 */
  requestTimeoutMs: number;
}

function readEnv(source: EnvSource, key: string): string {
  const value = source[key];
  if (value === undefined || value === null || String(value).trim() === '') {
    throw new ConfigError(key);
  }
  return String(value).trim();
}

/** 从注入的环境变量源构建配置；任何必需项缺失或非法即抛 ConfigError。 */
export function loadConfig(source: EnvSource): AppConfig {
  const apiBaseUrl = readEnv(source, 'RESOURCE_API_BASE_URL');
  const appId = readEnv(source, 'RESOURCE_APP_ID');
  const timeoutRaw = readEnv(source, 'RESOURCE_REQUEST_TIMEOUT_MS');
  const requestTimeoutMs = Number(timeoutRaw);
  if (!Number.isFinite(requestTimeoutMs) || requestTimeoutMs <= 0) {
    throw new ConfigError('RESOURCE_REQUEST_TIMEOUT_MS');
  }
  return { apiBaseUrl, appId, requestTimeoutMs };
}

export function defaultEnvSource(): EnvSource {
  const g = globalThis as unknown as { process?: { env?: EnvSource } };
  if (g.process && g.process.env) {
    return g.process.env;
  }
  return {};
}

let cached: AppConfig | null = null;

/** 取运行配置（带缓存）；缺失即抛 ConfigError。 */
export function getConfig(source?: EnvSource): AppConfig {
  if (cached) {
    return cached;
  }
  cached = loadConfig(source ?? defaultEnvSource());
  return cached;
}

/** 供测试清理配置缓存。 */
export function resetConfigCache(): void {
  cached = null;
}
