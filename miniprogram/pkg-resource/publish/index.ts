import { AutosaveController, draftKey, restoreDraft, clearDraft, type DraftStorage } from '../../domain/autosave';
import { countChars, validateOneLiner, validateForm, emptyForm, contactFields } from '../../domain/form';
import { prefillWithTimeout } from '../../domain/prefill';
import { submitResource } from '../../domain/submit';
import { createState, editField, applyPrefillToState, applyDegraded, editFromMine, goToStep2, type PublishState } from '../../domain/publishModel';
import type { DraftSnapshot, FormFieldKey, ResourceForm, ResourceRecord } from '../../domain/types';
import { resourceService } from '../../services/resourceApi';
import { parseEntry, type PageEntry } from '../../services/entry';
import {
  ONE_LINER_EXAMPLES,
  RESOURCE_TYPE_OPTIONS,
  CATEGORY_OPTIONS,
  INDUSTRY_TAG_OPTIONS,
  VALIDITY_LABELS,
  PREFILL_SAMPLE,
  cloneForm,
} from '../../mock/data';

interface PublishData {
  step: 1 | 2;
  oneLiner: string;
  oneLinerCount: number;
  oneLinerError: string;
  examples: string[];
  typeOptions: typeof RESOURCE_TYPE_OPTIONS;
  categoryOptions: string[];
  industryTagOptions: string[];
  validityLabels: typeof VALIDITY_LABELS;
  form: ResourceForm;
  aiMarked: FormFieldKey[];
  aiMarkedMap: Record<string, boolean>;
  missing: FormFieldKey[];
  missingMap: Record<string, boolean>;
  degraded: boolean;
  prefillLoading: boolean;
  prefillText: string;
  submitting: boolean;
  contactFields: string[];
  contactMap: Record<string, boolean>;
  contactError: string;
  errors: Record<string, string>;
  errorMap: Record<string, boolean>;
  duplicateVisible: boolean;
  categoryIndex: number;
  tagOnMap: Record<string, boolean>;
  savedHint: string;
}

let state: PublishState = createState();
let autosave: AutosaveController | null = null;
let entryState: PageEntry = parseEntry(undefined);
let pendingConfirm: ((ok: boolean) => void) | null = null;

function toMap(keys: string[]): Record<string, boolean> {
  const map: Record<string, boolean> = {};
  for (const key of keys) {
    map[key] = true;
  }
  return map;
}

function storageAdapter(): DraftStorage {
  return {
    getItem: (key: string) => {
      const value = wx.getStorageSync(key);
      return typeof value === 'string' && value.length > 0 ? value : null;
    },
    setItem: (key: string, value: string) => {
      wx.setStorageSync(key, value);
    },
    removeItem: (key: string) => {
      wx.removeStorageSync(key);
    },
  };
}

Page<PublishData, WechatMiniprogram.Page.CustomOption>({
  data: {
    step: 1,
    oneLiner: '',
    oneLinerCount: 0,
    oneLinerError: '',
    examples: ONE_LINER_EXAMPLES,
    typeOptions: RESOURCE_TYPE_OPTIONS,
    categoryOptions: CATEGORY_OPTIONS,
    industryTagOptions: INDUSTRY_TAG_OPTIONS,
    validityLabels: VALIDITY_LABELS,
    form: emptyForm(),
    aiMarked: [],
    aiMarkedMap: {},
    missing: [],
    missingMap: {},
    degraded: false,
    prefillLoading: false,
    prefillText: '正在整理…',
    submitting: false,
    contactFields: [],
    contactMap: {},
    contactError: '',
    errors: {},
    errorMap: {},
    duplicateVisible: false,
    categoryIndex: -1,
    tagOnMap: {},
    savedHint: '',
  },

  onLoad(query: Record<string, unknown>) {
    const entry: PageEntry = parseEntry(query);
    entryState = entry;
    state = createState();
    this.setData({ step: 1 });
    const key = draftKey(entry.resourceId);
    autosave = new AutosaveController(storageAdapter(), key);

    if (entry.resourceId) {
      resourceService.loadRecord(entry.resourceId).then((record: ResourceRecord) => {
        state = editFromMine(state, record.form);
        this.render();
      });
      return;
    }

    // 演示/取证入口：带参数进入时先清掉上次遗留的草稿，避免不同场景互相污染。
    const isDemo = typeof query.text === 'string' || query.autofill === '1' || query.autosubmit === '1';
    const draft = isDemo ? null : restoreDraft(storageAdapter(), key);
    if (draft) {
      this.applyDraft(draft);
      this.setData({ savedHint: '已从本地草稿恢复' });
    }
    // 演示/取证入口：预填一句话描述但停留在第 1 步（不绕过任何校验）。
    if (typeof query.text === 'string' && query.text.length > 0) {
      state = { ...state, oneLiner: query.text, step: 1 };
      this.render();
      this.setData({ oneLinerCount: countChars(query.text) });
    }
    if (query.autofill === '1') {
      if (entry.prefill === 'degraded') {
        state = { ...state, oneLiner: typeof query.text === 'string' && query.text.length > 0 ? query.text : ONE_LINER_EXAMPLES[0] };
        state = applyDegraded(state);
        this.render();
        this.setData({ oneLinerCount: countChars(state.oneLiner) });
      } else {
        this.autoFillDemo(typeof query.text === 'string' ? query.text : undefined);
      }
    }
    if (query.autosubmit === '1') {
      setTimeout(() => {
        this.onSubmit();
      }, 300);
    }
    this.startAutosave();
  },

  onShow() {
    if (autosave && !autosave.running) {
      this.startAutosave();
    }
  },

  onHide() {
    this.flushAutosave();
  },

  onUnload() {
    this.flushAutosave();
    if (autosave) {
      autosave.stop();
      autosave = null;
    }
  },

  snapshot(): DraftSnapshot {
    return {
      step: state.step,
      oneLiner: state.oneLiner,
      form: state.form,
      aiMarked: state.aiMarked,
      missing: state.missing,
      savedAt: Date.now(),
    };
  },

  startAutosave() {
    if (autosave) {
      autosave.start(() => this.snapshot());
    }
  },

  flushAutosave() {
    if (autosave) {
      autosave.flush(() => this.snapshot());
    }
  },

  applyDraft(draft: DraftSnapshot) {
    state = {
      step: draft.step,
      oneLiner: draft.oneLiner,
      form: draft.form,
      aiMarked: draft.aiMarked,
      missing: draft.missing,
      degraded: false,
    };
    this.render();
  },

  /** 把纯函数状态同步到视图，并生成 WXML 需要的各类标志位映射。 */
  render() {
    const form = state.form;
    this.setData({
      step: state.step,
      oneLiner: state.oneLiner,
      oneLinerCount: countChars(state.oneLiner),
      form,
      aiMarked: state.aiMarked,
      aiMarkedMap: toMap(state.aiMarked),
      missing: state.missing,
      missingMap: toMap(state.missing),
      degraded: state.degraded,
      categoryIndex: CATEGORY_OPTIONS.indexOf(form.category),
      tagOnMap: toMap(form.industryTags),
    });
  },

  autoFillDemo(text?: string) {
    const sample = cloneForm(PREFILL_SAMPLE);
    const oneLiner = text && text.trim().length > 0 ? text : ONE_LINER_EXAMPLES[0];
    state = { ...state, oneLiner, step: 1 };
    state = applyPrefillToState(state, sample);
    this.render();
    this.setData({ oneLinerCount: countChars(state.oneLiner) });
  },

  onOneLinerInput(event: WechatMiniprogram.CustomEvent) {
    const value = String((event.detail as { value?: string }).value ?? '');
    state = { ...state, oneLiner: value };
    const check = validateOneLiner(value);
    this.setData({ oneLiner: value, oneLinerCount: countChars(value), oneLinerError: check.ok ? '' : check.message });
  },

  onExampleTap(event: WechatMiniprogram.CustomEvent) {
    const index = Number((event.currentTarget as unknown as { dataset: { index: number } }).dataset.index);
    const text = ONE_LINER_EXAMPLES[index] ?? '';
    state = { ...state, oneLiner: text };
    this.setData({ oneLiner: text, oneLinerCount: countChars(text), oneLinerError: '' });
  },

  onAiPrefill() {
    const check = validateOneLiner(state.oneLiner);
    if (!check.ok) {
      this.setData({ oneLinerError: check.message });
      return;
    }
    this.setData({ prefillLoading: true });
    prefillWithTimeout((oneLiner) => resourceService.prefill(oneLiner, { prefill: entryState.prefill, latencyMs: entryState.latency }), state.oneLiner.trim(), 10000).then((outcome) => {
      this.setData({ prefillLoading: false });
      if (outcome.timedOut) {
        state = applyDegraded(state);
        this.render();
        return;
      }
      if (outcome.result && !outcome.result.degraded) {
        state = applyPrefillToState(state, outcome.result);
        this.render();
        return;
      }
      state = applyDegraded(state);
      this.render();
    });
  },

  onSkip() {
    state = goToStep2(state);
    this.render();
  },

  onBackStep1() {
    this.setData({ step: 1 });
    state = { ...state, step: 1 };
  },

  onTypeChange(event: WechatMiniprogram.RadioGroupChange) {
    state = editField(state, 'type', event.detail.value as ResourceForm['type']);
    this.render();
  },

  onCategoryChange(event: WechatMiniprogram.PickerChange) {
    const index = Number(event.detail.value);
    const value = CATEGORY_OPTIONS[index] ?? '';
    state = editField(state, 'category', value);
    this.render();
  },

  onTitleInput(event: WechatMiniprogram.CustomEvent) {
    state = editField(state, 'title', String((event.detail as { value?: string }).value ?? ''));
    this.render();
  },

  onDescInput(event: WechatMiniprogram.CustomEvent) {
    state = editField(state, 'description', String((event.detail as { value?: string }).value ?? ''));
    this.render();
  },

  onTagToggle(event: WechatMiniprogram.CustomEvent) {
    const tag = String((event.currentTarget as unknown as { dataset: { tag: string } }).dataset.tag);
    const current = state.form.industryTags.slice();
    const at = current.indexOf(tag);
    if (at >= 0) {
      current.splice(at, 1);
    } else {
      current.push(tag);
    }
    state = editField(state, 'industryTags', current);
    this.render();
  },

  onValidityChange(event: WechatMiniprogram.RadioGroupChange) {
    state = editField(state, 'validityDays', Number(event.detail.value) as ResourceForm['validityDays']);
    this.render();
  },

  onAddImage() {
    wx.chooseMedia({
      count: 6 - state.form.images.length,
      mediaType: ['image'],
      success: (res) => {
        const paths = res.tempFiles.map((f) => f.tempFilePath).filter((p) => typeof p === 'string');
        const images = state.form.images.concat(paths).slice(0, 6);
        state = editField(state, 'images', images);
        this.render();
      },
    });
  },

  onRemoveImage(event: WechatMiniprogram.CustomEvent) {
    const index = Number((event.currentTarget as unknown as { dataset: { index: number } }).dataset.index);
    const images = state.form.images.slice();
    images.splice(index, 1);
    state = editField(state, 'images', images);
    this.render();
  },

  onSaveDraft() {
    this.flushAutosave();
    this.setData({ savedHint: '草稿已保存到本地' });
  },

  onSubmit() {
    if (this.data.submitting) {
      return;
    }
    const validation = validateForm(state.form);
    if (!validation.ok) {
      this.setData({ errors: validation.errors as Record<string, string>, errorMap: toMap(Object.keys(validation.errors)) });
      return;
    }
    this.setData({ submitting: true, errors: {}, errorMap: {}, contactError: '', contactMap: {}, contactFields: [] });
    const confirm = () =>
      new Promise<boolean>((resolve) => {
        pendingConfirm = resolve;
        this.setData({ duplicateVisible: true });
      });
    submitResource((payload) => resourceService.submit(payload, { submit: entryState.submit, latencyMs: entryState.latency }), state.form, { confirmDuplicate: confirm })
      .then((result) => {
        this.setData({ submitting: false });
        if (result.status === 'success') {
          clearDraft(storageAdapter(), draftKey(''));
          if (autosave) {
            autosave.stop();
          }
          wx.navigateTo({ url: '/pkg-resource/publish/success?id=' + result.resourceId });
          return;
        }
        if (result.status === 'contact_not_allowed') {
          const fields = contactFields(result.fields);
          this.setData({ contactFields: result.fields, contactMap: toMap(fields), contactError: '请勿填写联系方式，对接由平台工作人员协助' });
          return;
        }
        if (result.status === 'duplicate_cancelled') {
          this.setData({ savedHint: '已取消重复提交' });
          return;
        }
        this.setData({ savedHint: result.message || '提交失败，请重试' });
      });
  },

  onDuplicateConfirm() {
    this.setData({ duplicateVisible: false });
    if (pendingConfirm) {
      pendingConfirm(true);
      pendingConfirm = null;
    }
  },

  onDuplicateCancel() {
    this.setData({ duplicateVisible: false });
    if (pendingConfirm) {
      pendingConfirm(false);
      pendingConfirm = null;
    }
  },
});
