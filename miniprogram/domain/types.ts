/** 资源发布相关的领域类型（纯类型，可在 node 与小程序运行时共用）。 */

export type ResourceType = 'supply' | 'demand' | 'service';

export type ValidDays = 30 | 60 | 90;

/** 第 2 步「确认并完善」的表单结构。空字符串表示未填写。 */
export interface ResourceForm {
  type: ResourceType | '';
  category: string;
  title: string;
  description: string;
  industryTags: string[];
  images: string[];
  validityDays: ValidDays | 0;
}

/** 表单字段的稳定键名，用于 AI 标记、缺失高亮与联系方式命中定位。 */
export type FormFieldKey = keyof ResourceForm;

/** POST /api/mini/resources/prefill 的返回结构。 */
export interface PrefillResult {
  /** AI 推断出的字段值，只包含能确定的字段。 */
  fields: Partial<ResourceForm>;
  /** AI 未能推断、需要用户补充的字段键名。 */
  missingFields: FormFieldKey[];
  /** true 表示 AI 服务临时不可用，需提示用户手动完善。 */
  degraded: boolean;
}

/** 从「我的发布」进入编辑时回显的资源记录。 */
export interface ResourceRecord {
  id: string;
  form: ResourceForm;
  updatedAt: string;
}

/** 草稿快照（本地缓存序列化用）。 */
export interface DraftSnapshot {
  step: 1 | 2;
  oneLiner: string;
  form: ResourceForm;
  aiMarked: FormFieldKey[];
  missing: FormFieldKey[];
  savedAt: number;
}
