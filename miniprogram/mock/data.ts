import type { FormFieldKey, PrefillResult, ResourceRecord, ResourceType, ValidDays } from '../domain/types';

/** 3 条虚构示例（点击填入一句话输入框）。 */
export const ONE_LINER_EXAMPLES: string[] = [
  '我们园区有一批闲置的共享会议室，工作日白天空档较多，想对接需要小型路演的创业团队，可按小时预约。',
  '我司主营企业财税咨询，希望结识更多园区内的科技型中小企业，提供注册、记账与年度审计的年度服务方案。',
  '我们是一家做工业设计的外包团队，想寻找有产品外观升级需求的本土制造企业，承接从打样到量产的外观落地。',
];

export const RESOURCE_TYPE_OPTIONS: Array<{ value: ResourceType; label: string }> = [
  { value: 'supply', label: '我能提供' },
  { value: 'demand', label: '我需要' },
  { value: 'service', label: '专业服务' },
];

export const CATEGORY_OPTIONS: string[] = [
  '办公空间',
  '市场渠道',
  '技术支持',
  '财税法务',
  '人才招聘',
  '投融资',
];

export const INDUSTRY_TAG_OPTIONS: string[] = [
  '人工智能',
  '先进制造',
  '生物医药',
  '新能源',
  '文创设计',
  '企业服务',
  '跨境电商',
  '软件信息',
];

export const VALIDITY_LABELS: Array<{ value: ValidDays; label: string }> = [
  { value: 30, label: '30 天' },
  { value: 60, label: '60 天' },
  { value: 90, label: '90 天' },
];

/** 一组虚构的 AI 预填结果（正常）。 */
export const PREFILL_SAMPLE: PrefillResult = {
  fields: {
    type: 'supply',
    category: '办公空间',
    title: '园区共享会议室工作日档期开放对接',
    description:
      '本园区现有 6 间 20–60 平方米的共享会议室，工作日 9:00–18:00 空档较多，配备投影、白板与视频会议设备，可按小时预约，适合小型路演、客户洽谈与团队工作坊。欢迎有短期会议场地需求的创业团队对接。',
    industryTags: ['企业服务', '软件信息'],
    validityDays: 60,
  },
  missingFields: ['images'],
  degraded: false,
};

/** 降级场景的预填结果：AI 不可用，全部字段留给用户手动完善。 */
export const PREFILL_DEGRADED: PrefillResult = {
  fields: {},
  missingFields: ['type', 'category', 'title', 'description', 'industryTags', 'images', 'validityDays'],
  degraded: true,
};

/** 从「我的发布」进入编辑时的回显记录（虚构）。 */
export const EDIT_RECORD: ResourceRecord = {
  id: 'RS-20261204-0007',
  updatedAt: '2026-12-04 09:20:11',
  form: {
    type: 'demand',
    category: '技术支持',
    title: '寻找小程序会员端的技术合作团队',
    description:
      '我司正在建设面向会员企业的服务小程序，需要一支熟悉微信原生与 TypeScript 的团队承接会员端页面开发，接口由我方后端提供，希望能在两个月内完成首版上线。',
    industryTags: ['软件信息', '企业服务'],
    images: [],
    validityDays: 30,
  },
};

/** 模拟「疑似重复」的标题（提交时若开启重复开关会命中 409）。 */
export const DUPLICATE_TITLE_HINT = '园区共享会议室工作日档期开放对接';

export function cloneForm<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

/** 供页面在演示态定位缺失字段高亮时的默认值。 */
export const DEFAULT_MISSING: FormFieldKey[] = ['images'];
