import type { FormFieldKey, PrefillResult, ResourceForm } from './types';
import { applyPrefill, clearAiMark, emptyForm } from './form';

/** 发布页的可归约状态（第 1/2 步共用，便于纯函数单测）。 */
export interface PublishState {
  step: 1 | 2;
  oneLiner: string;
  form: ResourceForm;
  aiMarked: FormFieldKey[];
  missing: FormFieldKey[];
  degraded: boolean;
}

export function createState(): PublishState {
  return { step: 1, oneLiner: '', form: emptyForm(), aiMarked: [], missing: [], degraded: false };
}

/** 用户编辑表单某字段：写入新值并清除该字段的 AI 标记（AC2）。 */
export function editField(
  state: PublishState,
  field: FormFieldKey,
  value: ResourceForm[FormFieldKey],
): PublishState {
  const form: ResourceForm = { ...state.form, [field]: value } as ResourceForm;
  return {
    ...state,
    form,
    aiMarked: clearAiMark(state.aiMarked, field),
    missing: state.missing.filter((key) => key !== field),
  };
}

/** 进入第 2 步（AI 预填成功后 / 手动跳过时）。 */
export function goToStep2(state: PublishState): PublishState {
  return { ...state, step: 2 };
}

/** 应用 AI 预填结果：合入字段、登记标记与缺失、记录降级状态。 */
export function applyPrefillToState(state: PublishState, prefill: PrefillResult): PublishState {
  const applied = applyPrefill({ form: state.form, aiMarked: state.aiMarked }, prefill);
  return {
    ...state,
    step: 2,
    form: applied.form,
    aiMarked: applied.aiMarked,
    missing: applied.missing,
    degraded: prefill.degraded,
  };
}

/** 降级：AI 不可用时直接进第 2 步、全部字段标注缺失、提示手动完善。 */
export function applyDegraded(state: PublishState): PublishState {
  return {
    ...state,
    step: 2,
    degraded: true,
    missing: ['type', 'category', 'title', 'description', 'industryTags', 'images', 'validityDays'],
  };
}

/** 从「我的发布」进入编辑：直接进第 2 步并回显数据。 */
export function editFromMine(state: PublishState, form: ResourceForm): PublishState {
  return { ...state, step: 2, form, aiMarked: [], missing: [], degraded: false };
}
