import type { FormFieldKey, ResourceForm, ValidDays } from './types';

export const MIN_ONELINER = 10;
export const MAX_ONELINER = 200;
export const MIN_TITLE = 4;
export const MAX_TITLE = 50;
export const MIN_DESCRIPTION = 10;
export const MAX_DESCRIPTION = 1000;
export const MAX_IMAGES = 6;
export const VALIDITY_OPTIONS: ValidDays[] = [30, 60, 90];

/** 第 1 步一句话描述的实时字数（按用户实际输入的字符计）。 */
export function countChars(input: string | null | undefined): number {
  return (input ?? '').length;
}

export interface TextCheck {
  ok: boolean;
  count: number;
  message: string;
}

/** 校验一句话描述：去除首尾空白后 10–200 字。 */
export function validateOneLiner(input: string | null | undefined): TextCheck {
  const raw = input ?? '';
  const count = countChars(raw);
  const trimmed = raw.trim();
  if (trimmed.length === 0) {
    return { ok: false, count, message: '请先输入一句话描述，至少 ' + MIN_ONELINER + ' 字' };
  }
  if (trimmed.length < MIN_ONELINER) {
    return { ok: false, count, message: '至少 ' + MIN_ONELINER + ' 字，当前 ' + trimmed.length + ' 字' };
  }
  if (trimmed.length > MAX_ONELINER) {
    return { ok: false, count, message: '最多 ' + MAX_ONELINER + ' 字，当前 ' + trimmed.length + ' 字' };
  }
  return { ok: true, count, message: '' };
}

export function emptyForm(): ResourceForm {
  return { type: '', category: '', title: '', description: '', industryTags: [], images: [], validityDays: 0 };
}

export interface FormErrors {
  ok: boolean;
  /** 字段键 -> 错误文案。 */
  errors: Partial<Record<FormFieldKey, string>>;
}

/** 第 2 步必填校验：类型、分类、标题、描述、有效期必填；图片最多 6 张。 */
export function validateForm(form: ResourceForm): FormErrors {
  const errors: Partial<Record<FormFieldKey, string>> = {};
  if (!form.type) {
    errors.type = '请选择资源类型';
  }
  if (!form.category.trim()) {
    errors.category = '请选择分类';
  }
  const title = form.title.trim();
  if (title.length < MIN_TITLE) {
    errors.title = '标题至少 ' + MIN_TITLE + ' 个字';
  } else if (title.length > MAX_TITLE) {
    errors.title = '标题最多 ' + MAX_TITLE + ' 个字';
  }
  const desc = form.description.trim();
  if (desc.length < MIN_DESCRIPTION) {
    errors.description = '描述至少 ' + MIN_DESCRIPTION + ' 个字';
  } else if (desc.length > MAX_DESCRIPTION) {
    errors.description = '描述最多 ' + MAX_DESCRIPTION + ' 个字';
  }
  if (!form.validityDays) {
    errors.validityDays = '请选择有效期';
  }
  if (form.images.length > MAX_IMAGES) {
    errors.images = '图片最多 ' + MAX_IMAGES + ' 张';
  }
  return { ok: Object.keys(errors).length === 0, errors };
}

/** 标记某个 AI 预填字段已被用户修改：从 AI 标记集合里移除该字段。 */
export function clearAiMark(marked: FormFieldKey[], field: FormFieldKey): FormFieldKey[] {
  return marked.filter((key) => key !== field);
}

export function hasAiMark(marked: FormFieldKey[], field: FormFieldKey): boolean {
  return marked.indexOf(field) >= 0;
}

export interface PrefillApplyInput {
  form: ResourceForm;
  /** 已存在的 AI 标记。 */
  aiMarked: FormFieldKey[];
}

export interface PrefillApplyResult {
  form: ResourceForm;
  aiMarked: FormFieldKey[];
  missing: FormFieldKey[];
}

/** 把 prefill 结果合入当前表单：写入字段值、登记 AI 标记、登记缺失字段。 */
export function applyPrefill(
  current: PrefillApplyInput,
  prefill: { fields: Partial<ResourceForm>; missingFields: FormFieldKey[] },
): PrefillApplyResult {
  const next: ResourceForm = { ...current.form };
  const marked = new Set<FormFieldKey>(current.aiMarked);
  const fieldKeys = Object.keys(prefill.fields) as FormFieldKey[];
  for (const key of fieldKeys) {
    const value = prefill.fields[key];
    if (value === undefined || value === null) {
      continue;
    }
    if (Array.isArray(value) && value.length === 0) {
      continue;
    }
    if (typeof value === 'string' && value.trim() === '') {
      continue;
    }
    if (typeof value === 'number' && value === 0) {
      continue;
    }
    (next as unknown as Record<string, unknown>)[key] = value;
    marked.add(key);
  }
  return {
    form: next,
    aiMarked: Array.from(marked),
    missing: prefill.missingFields.slice(),
  };
}

/** 从命中的联系方式字段生成红框集合（去重）。 */
export function contactFields(fields: string[]): FormFieldKey[] {
  const valid: FormFieldKey[] = ['type', 'category', 'title', 'description', 'industryTags', 'images', 'validityDays'];
  const result: FormFieldKey[] = [];
  for (const f of fields) {
    if ((valid as string[]).indexOf(f) >= 0 && result.indexOf(f as FormFieldKey) < 0) {
      result.push(f as FormFieldKey);
    }
  }
  return result;
}
