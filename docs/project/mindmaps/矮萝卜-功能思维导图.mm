<map version="1.0.1">
<!-- 矮萝卜 · 企业 IT 设备租赁 · 功能思维导图 -->
<!-- 导入方式：ProcessOn → 文件 → 导入 → 选择本 .mm 文件（FreeMind） -->
<node TEXT="矮萝卜 · 企业 IT 设备租赁" ID="root" STYLE="bubble">

<node TEXT="业务边界" ID="boundary" POSITION="right">
  <node TEXT="企业 IT / 打印设备租赁"/>
  <node TEXT="官网纯展示（无价格、无租期、无促销）"/>
  <node TEXT="小程序提交意向（不直接下单）"/>
  <node TEXT="正式订单仅后台创建"/>
  <node TEXT="履约：线下装机交付（无快递物流对接）"/>
</node>

<node TEXT="注册登录" ID="auth" POSITION="right">
  <node TEXT="小程序登录">
    <node TEXT="微信一键登录"/>
    <node TEXT="授权获取绑定手机号"/>
  </node>
  <node TEXT="用户协议"/>
  <node TEXT="隐私政策"/>
  <node TEXT="后台登录">
    <node TEXT="账号密码"/>
    <node TEXT="滑块验证码"/>
    <node TEXT="退出登录"/>
  </node>
</node>

<node TEXT="官网 PC（展示获客）" ID="web" POSITION="right">
  <node TEXT="顶栏">
    <node TEXT="欢迎语"/>
    <node TEXT="业务咨询电话"/>
    <node TEXT="售后服务电话"/>
  </node>
  <node TEXT="页头">
    <node TEXT="Logo / 品牌"/>
    <node TEXT="设备搜索"/>
    <node TEXT="导航：首页 · 短租设备 · 关于矮萝卜"/>
    <node TEXT="主 CTA：线上咨询"/>
  </node>
  <node TEXT="首页">
    <node TEXT="Banner 轮播（后台可维护广告位）"/>
    <node TEXT="服务承诺"/>
    <node TEXT="热销设备（无价格 / 无租期）"/>
    <node TEXT="A3 办公打印专区"/>
    <node TEXT="合作客户案例"/>
    <node TEXT="页尾咨询条"/>
  </node>
  <node TEXT="短租设备列表">
    <node TEXT="分类筛选"/>
    <node TEXT="产品卡片（进详情）"/>
  </node>
  <node TEXT="产品详情">
    <node TEXT="参数与介绍"/>
    <node TEXT="线上咨询入口"/>
  </node>
  <node TEXT="线上咨询表单（留资）"/>
  <node TEXT="关于矮萝卜（单页）"/>
  <node TEXT="页脚">
    <node TEXT="官方咨询电话"/>
    <node TEXT="二维码"/>
  </node>
</node>

<node TEXT="小程序 H5（交易闭环）" ID="mini" POSITION="left">
  <node TEXT="底部 Tab">
    <node TEXT="首页"/>
    <node TEXT="设备"/>
    <node TEXT="客服"/>
    <node TEXT="我的"/>
  </node>
  <node TEXT="首页">
    <node TEXT="城市切换"/>
    <node TEXT="广告位轮播（后台可配置）"/>
    <node TEXT="行业方案"/>
    <node TEXT="推荐设备"/>
  </node>
  <node TEXT="设备">
    <node TEXT="设备列表 / 筛选"/>
    <node TEXT="商品详情"/>
    <node TEXT="加入待租赁清单"/>
  </node>
  <node TEXT="待租赁清单">
    <node TEXT="设备增减"/>
    <node TEXT="提交租赁意向 → 表单留资"/>
  </node>
  <node TEXT="提交租赁意向表单">
    <node TEXT="联系人 / 电话 / 需求说明"/>
    <node TEXT="生成留资线索（非正式订单）"/>
  </node>
  <node TEXT="我的">
    <node TEXT="登录入口"/>
    <node TEXT="我的订单（仅后台已建单可见）"/>
    <node TEXT="我的提交（意向跟进状态）"/>
    <node TEXT="站内信"/>
    <node TEXT="待租赁清单"/>
    <node TEXT="联系客服"/>
    <node TEXT="帮助中心（文章）"/>
    <node TEXT="关于矮萝卜"/>
    <node TEXT="意见反馈"/>
  </node>
  <node TEXT="订单详情">
    <node TEXT="订单状态"/>
    <node TEXT="关联商务"/>
    <node TEXT="装机凭证"/>
  </node>
  <node TEXT="站内信">
    <node TEXT="消息列表"/>
    <node TEXT="消息详情"/>
  </node>
  <node TEXT="文章">
    <node TEXT="文章列表"/>
    <node TEXT="文章详情"/>
  </node>
  <node TEXT="客服中心"/>
</node>

<node TEXT="后台管理（运营 CMS）" ID="admin" POSITION="left">
  <node TEXT="工作台">
    <node TEXT="数据看板">
      <node TEXT="核心业务指标"/>
      <node TEXT="线索 / 订单概览"/>
    </node>
  </node>
  <node TEXT="租赁业务">
    <node TEXT="留资线索">
      <node TEXT="线索列表"/>
      <node TEXT="线索跟进"/>
      <node TEXT="来源：官网咨询 / 小程序意向"/>
    </node>
    <node TEXT="订单管理">
      <node TEXT="创建正式订单"/>
      <node TEXT="关联用户"/>
      <node TEXT="关联商务"/>
      <node TEXT="状态：签合同 → 待装机 → 已装机"/>
      <node TEXT="按商务 / 区域筛选"/>
      <node TEXT="订单详情 · 装机凭证"/>
    </node>
    <node TEXT="客户列表">
      <node TEXT="客户档案"/>
      <node TEXT="历史记录 / 关联订单"/>
    </node>
  </node>
  <node TEXT="商品与区域">
    <node TEXT="设备分类">
      <node TEXT="分类增删改"/>
    </node>
    <node TEXT="设备管理">
      <node TEXT="设备列表"/>
      <node TEXT="新增 / 编辑设备"/>
    </node>
    <node TEXT="区域配置">
      <node TEXT="城市 / 区域"/>
      <node TEXT="新增城市"/>
    </node>
    <node TEXT="商务列表">
      <node TEXT="创建 / 编辑"/>
      <node TEXT="启用 / 停用"/>
      <node TEXT="绑定区域"/>
    </node>
  </node>
  <node TEXT="内容运营（均可后台配置）">
    <node TEXT="文章管理">
      <node TEXT="文章列表 / 编辑"/>
      <node TEXT="文章分类"/>
    </node>
    <node TEXT="广告管理">
      <node TEXT="广告位（官网轮播 / 小程序 Banner）"/>
      <node TEXT="图片广告"/>
    </node>
    <node TEXT="站内信管理">
      <node TEXT="消息列表 / 编辑"/>
      <node TEXT="推送至用户端"/>
    </node>
  </node>
  <node TEXT="系统设置">
    <node TEXT="接口文档"/>
  </node>
</node>

<node TEXT="主流程（跨端）" ID="flow" POSITION="right">
  <node TEXT="官网/小程序浏览设备"/>
  <node TEXT="留资咨询 / 提交租赁意向"/>
  <node TEXT="后台：留资线索跟进"/>
  <node TEXT="后台：创建正式订单 · 关联用户 · 关联商务"/>
  <node TEXT="履约：签合同 → 待装机 → 已装机"/>
  <node TEXT="小程序：我的订单 / 订单详情 / 站内信"/>
</node>

<node TEXT="明确不做" ID="outofscope" POSITION="left">
  <node TEXT="官网：登录 / 购物车 / 在线下单 / 价格租期"/>
  <node TEXT="小程序：用户直接创建正式订单"/>
  <node TEXT="全站：快递物流对接 / 在线支付闭环"/>
</node>

</node>
</map>
