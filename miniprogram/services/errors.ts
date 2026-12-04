export type ApiErrorCode =
  | 'CONTACT_NOT_ALLOWED'
  | 'DUPLICATE_SUSPECTED'
  | 'PREFILL_TIMEOUT'
  | 'VALIDATION_FAILED'
  | 'NETWORK'
  | 'SERVER';

export interface ApiErrorPayload {
  code: ApiErrorCode;
  status: number;
  message: string;
  /** CONTACT_NOT_ALLOWED 命中的字段键名。 */
  fields: string[];
}

export class ApiError extends Error {
  readonly code: ApiErrorCode;
  readonly status: number;
  readonly fields: string[];
  constructor(payload: ApiErrorPayload) {
    super(payload.message);
    this.name = 'ApiError';
    this.code = payload.code;
    this.status = payload.status;
    this.fields = payload.fields.slice();
  }
}
