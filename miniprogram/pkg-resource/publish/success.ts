interface SuccessData {
  resourceId: string;
}

Page<SuccessData, WechatMiniprogram.Page.CustomOption>({
  data: { resourceId: '' },
  onLoad(query: Record<string, unknown>) {
    this.setData({ resourceId: typeof query.id === 'string' ? query.id : '' });
  },
  onViewMine() {
    wx.redirectTo({ url: '/pkg-resource/mine/index' });
  },
});
