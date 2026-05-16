const API_ROOT = 'http://localhost:3000';
Page({
  data:{ username:'', password:'', token:'', pending:[] },
  onUser(e){ this.setData({ username: e.detail.value }); },
  onPwd(e){ this.setData({ password: e.detail.value }); },
  adminLogin(){ const that=this; wx.request({ url: API_ROOT + '/api/admin/login', method:'POST', data:{ username:this.data.username, password:this.data.password }, success(r){ that.setData({ token: r.data.token }); wx.showToast({ title: '登录成功' }); }, fail(){ wx.showToast({ title: '登录失败', icon:'none' }); } }); },
  loadPending(){ const that=this; wx.request({ url: API_ROOT + '/api/members', success(r){ const pending = r.data.filter(m=>m.status==='pending'); that.setData({ pending }); } }) },
  approve(e){ const id = e.currentTarget.dataset.id; const token = this.data.token; const that=this; wx.request({ url: API_ROOT + '/api/members/' + id + '/approve', method:'PUT', header:{ Authorization: 'Bearer ' + token }, success(r){ wx.showToast({ title: '已通过' }); that.loadPending(); }, fail(){ wx.showToast({ title: '失败', icon:'none' }); } }) }
})
