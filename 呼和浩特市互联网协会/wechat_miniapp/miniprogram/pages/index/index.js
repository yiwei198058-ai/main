const API_ROOT = 'http://localhost:3000';
Page({
  data: {},
  doLogin(){
    const that = this;
    wx.login({
      success(res){
        if(res.code){
          wx.request({
            url: API_ROOT + '/api/auth/login',
            method: 'POST',
            data: { code: res.code },
            success(r){
              wx.setStorageSync('memberToken', r.data.token);
              wx.setStorageSync('member', r.data.member);
              wx.showToast({ title: '登录成功' });
            },
            fail(){ wx.showToast({ title: '请求失败', icon:'none' }); }
          })
        }
      }
    })
  }
})
