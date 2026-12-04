import { EDIT_RECORD, cloneForm } from '../../mock/data';
import type { ResourceRecord } from '../../domain/types';

interface MineData {
  items: Array<{ id: string; title: string; status: string; updatedAt: string; typeLabel: string }>;
}

const TYPE_LABEL: Record<string, string> = { supply: '我能提供', demand: '我需要', service: '专业服务' };

Page<MineData, WechatMiniprogram.Page.CustomOption>({
  data: { items: [] },
  onShow() {
    const record: ResourceRecord = cloneForm(EDIT_RECORD);
    this.setData({
      items: [
        { id: record.id, title: record.form.title, status: '待审核', updatedAt: record.updatedAt, typeLabel: TYPE_LABEL[record.form.type] || '' },
        { id: 'RS-20261130-0012', title: '园区共享会议室工作日档期', status: '已发布', updatedAt: '2026-11-30 15:02:00', typeLabel: '我能提供' },
      ],
    });
  },
  onEdit(event: WechatMiniprogram.CustomEvent) {
    const id = String((event.currentTarget as unknown as { dataset: { id: string } }).dataset.id);
    wx.navigateTo({ url: '/pkg-resource/publish/index?resourceId=' + id });
  },
  onCreate() {
    wx.navigateTo({ url: '/pkg-resource/publish/index' });
  },
});
