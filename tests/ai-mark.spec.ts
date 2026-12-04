import { describe, it, expect } from 'vitest';
import { createState, editField, applyPrefillToState, applyDegraded, editFromMine } from '../miniprogram/domain/publishModel';
import type { FormFieldKey, PrefillResult, ResourceForm } from '../miniprogram/domain/types';

const prefill: PrefillResult = {
  fields: { type: 'supply', category: '办公空间', title: '园区共享会议室档期', description: '工作日 9 点到 18 点空档较多，可按小时预约的小型会议室。', industryTags: ['企业服务'], validityDays: 60 },
  missingFields: ['images'],
  degraded: false,
};

describe('AC2 用户修改 AI 预填字段后该字段的 AI 标记消失', () => {
  it('预填后 title 带 AI 标记', () => {
    const state = applyPrefillToState(createState(), prefill);
    expect(state.aiMarked).toContain('title');
    expect(state.aiMarked).toContain('description');
    expect(state.step).toBe(2);
  });

  it('修改 title 后 title 的 AI 标记消失，其他字段标记保留', () => {
    const withPrefill = applyPrefillToState(createState(), prefill);
    const afterEdit = editField(withPrefill, 'title', '我手动改过的标题');
    expect(afterEdit.aiMarked).toContain('description');
    expect(afterEdit.aiMarked).not.toContain('title');
    expect(afterEdit.form.title).toBe('我手动改过的标题');
  });

  it('同时修改多个字段，逐个清除对应标记', () => {
    let state = applyPrefillToState(createState(), prefill);
    state = editField(state, 'title', '新标题');
    state = editField(state, 'description', '新的描述文本内容足够长以满足要求。');
    expect(state.aiMarked).not.toContain('title');
    expect(state.aiMarked).not.toContain('description');
    expect(state.aiMarked).toContain('category');
  });

  it('未修改的字段标记保持不变', () => {
    const state = applyPrefillToState(createState(), prefill);
    expect(state.aiMarked).toEqual(expect.arrayContaining(['type', 'category', 'title', 'description', 'industryTags', 'validityDays']));
  });
});

describe('缺失字段与降级', () => {
  it('missingFields 记为缺失字段', () => {
    const state = applyPrefillToState(createState(), prefill);
    expect(state.missing).toEqual(['images']);
  });
  it('degraded=true 全部字段标缺失并提示手动完善', () => {
    const state = applyDegraded(createState());
    expect(state.degraded).toBe(true);
    const keys: FormFieldKey[] = ['type', 'category', 'title', 'description', 'industryTags', 'images', 'validityDays'];
    expect(state.missing.sort()).toEqual(keys.slice().sort());
  });
  it('编辑缺失字段后该字段移出 missing', () => {
    const degraded = applyDegraded(createState());
    const edited = editField(degraded, 'images', ['x.png']);
    expect(edited.missing).not.toContain('images');
  });
});

describe('从我的发布进入编辑', () => {
  it('直接进第 2 步并回显数据', () => {
    const form: ResourceForm = { type: 'demand', category: '技术支持', title: '寻找小程序合作团队', description: '需要一支熟悉微信原生的团队承接会员端页面开发工作。', industryTags: ['软件信息'], images: [], validityDays: 30 };
    const state = editFromMine(createState(), form);
    expect(state.step).toBe(2);
    expect(state.form.title).toBe('寻找小程序合作团队');
    expect(state.aiMarked).toEqual([]);
  });
});
