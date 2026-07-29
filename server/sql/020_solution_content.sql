-- 填充方案详情富文本内容
-- mysql -h 127.0.0.1 -u aibo -p --default-character-set=utf8mb4 aibo < server/sql/020_solution_content.sql

UPDATE solution SET content = '
<div style="background:linear-gradient(135deg,#f0f7ff,#fff);border-radius:12px;padding:32px;margin-bottom:36px;">
  <p style="font-size:18px;line-height:1.8;color:#333;margin:0;">覆盖教学楼、图书馆、行政办公区等多场景文印需求，提供复印机、激光打印机、自助文印终端的一站式租赁部署，按印量计费，含耗材与定期上门维护。</p>
</div>

<div style="display:flex;gap:20px;margin:32px 0;flex-wrap:wrap;">
  <div style="flex:1;min-width:280px;">
    <img src="https://images.unsplash.com/photo-1523050854058-8df90110c476?w=600&q=80" alt="校园打印" style="width:100%;border-radius:10px;object-fit:cover;height:220px;" />
  </div>
  <div style="flex:1;min-width:280px;">
    <img src="https://images.unsplash.com/photo-1588072432836-e10032774350?w=600&q=80" alt="校园教室" style="width:100%;border-radius:10px;object-fit:cover;height:220px;" />
  </div>
</div>

<h2>方案亮点</h2>
<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:20px;margin:20px 0 32px;">
  <div style="background:#fff;border:1px solid #f0f0f0;border-radius:10px;padding:20px;text-align:center;">
    <div style="font-size:28px;margin-bottom:6px;">🖨️</div>
    <h3 style="font-size:15px;margin:0 0 6px;">多点覆盖</h3>
    <p style="font-size:13px;color:#888;margin:0;">教学楼、图书馆、宿舍楼多点部署</p>
  </div>
  <div style="background:#fff;border:1px solid #f0f0f0;border-radius:10px;padding:20px;text-align:center;">
    <div style="font-size:28px;margin-bottom:6px;">💰</div>
    <h3 style="font-size:15px;margin:0 0 6px;">按量计费</h3>
    <p style="font-size:13px;color:#888;margin:0;">按实际印量结算，无闲置浪费</p>
  </div>
  <div style="background:#fff;border:1px solid #f0f0f0;border-radius:10px;padding:20px;text-align:center;">
    <div style="font-size:28px;margin-bottom:6px;">🔧</div>
    <h3 style="font-size:15px;margin:0 0 6px;">全包维护</h3>
    <p style="font-size:13px;color:#888;margin:0;">含耗材更换与定期上门保养</p>
  </div>
</div>

<h2>适用场景</h2>
<ul>
  <li>高校 / 中小学教学楼自助文印角</li>
  <li>图书馆论文打印与复印服务</li>
  <li>行政办公室日常文件处理</li>
  <li>考务中心试卷批量打印</li>
</ul>

<h2>设备配置参考</h2>
<table style="width:100%;border-collapse:collapse;margin:16px 0;">
  <thead><tr style="background:#f8f8f8;"><th style="padding:10px 14px;text-align:left;border-bottom:2px solid #eee;">设备</th><th style="padding:10px 14px;text-align:left;border-bottom:2px solid #eee;">推荐型号</th><th style="padding:10px 14px;text-align:left;border-bottom:2px solid #eee;">参考月租</th></tr></thead>
  <tbody>
    <tr><td style="padding:10px 14px;border-bottom:1px solid #f0f0f0;">黑白复印机</td><td style="padding:10px 14px;border-bottom:1px solid #f0f0f0;">理光 MP 2555SP</td><td style="padding:10px 14px;border-bottom:1px solid #f0f0f0;">¥380/月起</td></tr>
    <tr><td style="padding:10px 14px;border-bottom:1px solid #f0f0f0;">彩色激光打印机</td><td style="padding:10px 14px;border-bottom:1px solid #f0f0f0;">兄弟 HL-L3270CDW</td><td style="padding:10px 14px;border-bottom:1px solid #f0f0f0;">¥220/月起</td></tr>
    <tr><td style="padding:10px 14px;border-bottom:1px solid #f0f0f0;">自助文印终端</td><td style="padding:10px 14px;border-bottom:1px solid #f0f0f0;">定制自助一体机</td><td style="padding:10px 14px;border-bottom:1px solid #f0f0f0;">¥500/月起</td></tr>
  </tbody>
</table>

<div style="background:#fff8f0;border-radius:10px;padding:24px;margin-top:32px;">
  <p style="font-weight:600;margin:0 0 8px;">📞 咨询热线：400-888-6688</p>
  <p style="color:#666;margin:0;">专属教育行业顾问一对一定制方案，2 小时内响应。</p>
</div>
' WHERE id = 'sol_demo_1';

UPDATE solution SET content = '
<div style="background:linear-gradient(135deg,#f0fff4,#fff);border-radius:12px;padding:32px;margin-bottom:36px;">
  <p style="font-size:18px;line-height:1.8;color:#333;margin:0;">面向 10–200 人成长型企业，提供笔记本 + 台式机 + 显示器 + 打印机的灵活组合租赁，一台起租、按月续租，助力企业轻资产运营。</p>
</div>

<div style="display:flex;gap:20px;margin:32px 0;flex-wrap:wrap;">
  <div style="flex:1;min-width:280px;">
    <img src="https://images.unsplash.com/photo-1497366216548-37526070297c?w=600&q=80" alt="办公空间" style="width:100%;border-radius:10px;object-fit:cover;height:220px;" />
  </div>
  <div style="flex:1;min-width:280px;">
    <img src="https://images.unsplash.com/photo-1553877522-43269d4ea984?w=600&q=80" alt="团队协作" style="width:100%;border-radius:10px;object-fit:cover;height:220px;" />
  </div>
</div>

<h2>方案亮点</h2>
<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:20px;margin:20px 0 32px;">
  <div style="background:#fff;border:1px solid #f0f0f0;border-radius:10px;padding:20px;text-align:center;">
    <div style="font-size:28px;margin-bottom:6px;">📦</div>
    <h3 style="font-size:15px;margin:0 0 6px;">一台起租</h3>
    <p style="font-size:13px;color:#888;margin:0;">无起租量门槛，按需增减</p>
  </div>
  <div style="background:#fff;border:1px solid #f0f0f0;border-radius:10px;padding:20px;text-align:center;">
    <div style="font-size:28px;margin-bottom:6px;">🔄</div>
    <h3 style="font-size:15px;margin:0 0 6px;">灵活调配</h3>
    <p style="font-size:13px;color:#888;margin:0;">随业务增减设备，退租换机无忧</p>
  </div>
  <div style="background:#fff;border:1px solid #f0f0f0;border-radius:10px;padding:20px;text-align:center;">
    <div style="font-size:28px;margin-bottom:6px;">🏢</div>
    <h3 style="font-size:15px;margin:0 0 6px;">免押金</h3>
    <p style="font-size:13px;color:#888;margin:0;">企业认证后可享免押租赁</p>
  </div>
</div>

<h2>推荐配置方案</h2>
<table style="width:100%;border-collapse:collapse;margin:16px 0;">
  <thead><tr style="background:#f8f8f8;"><th style="padding:10px 14px;text-align:left;border-bottom:2px solid #eee;">岗位类型</th><th style="padding:10px 14px;text-align:left;border-bottom:2px solid #eee;">推荐设备</th><th style="padding:10px 14px;text-align:left;border-bottom:2px solid #eee;">参考月租</th></tr></thead>
  <tbody>
    <tr><td style="padding:10px 14px;border-bottom:1px solid #f0f0f0;">普通办公</td><td style="padding:10px 14px;border-bottom:1px solid #f0f0f0;">联想 ThinkPad E14 + 24寸显示器</td><td style="padding:10px 14px;border-bottom:1px solid #f0f0f0;">¥260/月起</td></tr>
    <tr><td style="padding:10px 14px;border-bottom:1px solid #f0f0f0;">设计 / 开发</td><td style="padding:10px 14px;border-bottom:1px solid #f0f0f0;">戴尔 Latitude 5540 + 27寸 2K</td><td style="padding:10px 14px;border-bottom:1px solid #f0f0f0;">¥380/月起</td></tr>
    <tr><td style="padding:10px 14px;border-bottom:1px solid #f0f0f0;">前台 / 客服</td><td style="padding:10px 14px;border-bottom:1px solid #f0f0f0;">联想一体机 M920z</td><td style="padding:10px 14px;border-bottom:1px solid #f0f0f0;">¥200/月起</td></tr>
    <tr><td style="padding:10px 14px;border-bottom:1px solid #f0f0f0;">公共打印</td><td style="padding:10px 14px;border-bottom:1px solid #f0f0f0;">兄弟 MFC-L2750DW</td><td style="padding:10px 14px;border-bottom:1px solid #f0f0f0;">¥150/月起</td></tr>
  </tbody>
</table>

<h2>适用场景</h2>
<ul>
  <li>初创公司快速搭建办公环境</li>
  <li>项目制团队短期扩编</li>
  <li>分支办公室快速开业</li>
  <li>季节性业务人员增补</li>
</ul>

<div style="background:#fff8f0;border-radius:10px;padding:24px;margin-top:32px;">
  <p style="font-weight:600;margin:0 0 8px;">📞 咨询热线：400-888-6688</p>
  <p style="color:#666;margin:0;">专属企业顾问一对一定制方案，最快 48 小时完成全部署。</p>
</div>
' WHERE id = 'sol_demo_2';

UPDATE solution SET content = '
<div style="background:linear-gradient(135deg,#f5f0ff,#fff);border-radius:12px;padding:32px;margin-bottom:36px;">
  <p style="font-size:18px;line-height:1.8;color:#333;margin:0;">针对教室、实验室、电子阅览室等场景，提供笔记本/台式机 + 打印机 + 投影的组合部署，支持学期租、学年租，假期可退可续。</p>
</div>

<img src="https://images.unsplash.com/photo-1580582932707-520aed937b7b?w=800&q=80" alt="智慧教室" style="width:100%;border-radius:10px;object-fit:cover;height:280px;margin-bottom:32px;" />

<h2>方案亮点</h2>
<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:20px;margin:20px 0 32px;">
  <div style="background:#fff;border:1px solid #f0f0f0;border-radius:10px;padding:20px;text-align:center;">
    <div style="font-size:28px;margin-bottom:6px;">🎓</div>
    <h3 style="font-size:15px;margin:0 0 6px;">教育专属</h3>
    <p style="font-size:13px;color:#888;margin:0;">针对教育场景优化选型</p>
  </div>
  <div style="background:#fff;border:1px solid #f0f0f0;border-radius:10px;padding:20px;text-align:center;">
    <div style="font-size:28px;margin-bottom:6px;">📅</div>
    <h3 style="font-size:15px;margin:0 0 6px;">学期灵活</h3>
    <p style="font-size:13px;color:#888;margin:0;">支持学期租、学年租</p>
  </div>
  <div style="background:#fff;border:1px solid #f0f0f0;border-radius:10px;padding:20px;text-align:center;">
    <div style="font-size:28px;margin-bottom:6px;">🔧</div>
    <h3 style="font-size:15px;margin:0 0 6px;">驻场运维</h3>
    <p style="font-size:13px;color:#888;margin:0;">可选校内驻点技术支持</p>
  </div>
</div>

<h2>适用场景</h2>
<ul>
  <li>多媒体教室 / 电子阅览室</li>
  <li>计算机实验室批量部署</li>
  <li>教师办公区设备升级</li>
  <li>校园文印中心自助终端</li>
</ul>

<div style="background:#fff8f0;border-radius:10px;padding:24px;margin-top:32px;">
  <p style="font-weight:600;margin:0 0 8px;">📞 咨询热线：400-888-6688</p>
  <p style="color:#666;margin:0;">教育行业专属折扣，欢迎来电咨询。</p>
</div>
' WHERE id = 'sol_c61358fc1fcc4281';

UPDATE solution SET content = '
<div style="background:linear-gradient(135deg,#fff5f5,#fff);border-radius:12px;padding:32px;margin-bottom:36px;">
  <p style="font-size:18px;line-height:1.8;color:#333;margin:0;">面向期末考试、资格认证考试、会展活动等短期项目，提供 50–500 台电脑的快速批量部署，考后即还，零库存压力。</p>
</div>

<img src="https://images.unsplash.com/photo-1516321497487-e288fb19713f?w=800&q=80" alt="考试机房" style="width:100%;border-radius:10px;object-fit:cover;height:280px;margin-bottom:32px;" />

<h2>方案亮点</h2>
<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:20px;margin:20px 0 32px;">
  <div style="background:#fff;border:1px solid #f0f0f0;border-radius:10px;padding:20px;text-align:center;">
    <div style="font-size:28px;margin-bottom:6px;">⚡</div>
    <h3 style="font-size:15px;margin:0 0 6px;">极速交付</h3>
    <p style="font-size:13px;color:#888;margin:0;">最快 72 小时完成百台部署</p>
  </div>
  <div style="background:#fff;border:1px solid #f0f0f0;border-radius:10px;padding:20px;text-align:center;">
    <div style="font-size:28px;margin-bottom:6px;">📋</div>
    <h3 style="font-size:15px;margin:0 0 6px;">统一镜像</h3>
    <p style="font-size:13px;color:#888;margin:0;">预装考试系统，到场即用</p>
  </div>
  <div style="background:#fff;border:1px solid #f0f0f0;border-radius:10px;padding:20px;text-align:center;">
    <div style="font-size:28px;margin-bottom:6px;">🔄</div>
    <h3 style="font-size:15px;margin:0 0 6px;">用完即还</h3>
    <p style="font-size:13px;color:#888;margin:0;">项目结束即回收，零库存</p>
  </div>
</div>

<h2>适用场景</h2>
<ul>
  <li>学校期末机考 / 在线考试</li>
  <li>职业资格认证机考</li>
  <li>企业培训考核</li>
  <li>会展活动临时工作站</li>
</ul>

<h2>服务流程</h2>
<p>需求确认 → 设备调配 → 镜像预装 → 现场部署 → 驻场保障 → 考后回收</p>

<div style="background:#fff8f0;border-radius:10px;padding:24px;margin-top:32px;">
  <p style="font-weight:600;margin:0 0 8px;">📞 咨询热线：400-888-6688</p>
  <p style="color:#666;margin:0;">支持紧急项目加急交付，请提前 5 个工作日联系。</p>
</div>
' WHERE id = 'sol_d4cbe8aa6e6e4958';

UPDATE solution SET content = '
<div style="background:linear-gradient(135deg,#f0f7ff,#fff);border-radius:12px;padding:32px;margin-bottom:36px;">
  <p style="font-size:18px;line-height:1.8;color:#333;margin:0;">专为财务、审计、合规部门设计，提供票据专用打印机 + 碎纸机的组合租赁，满足财务凭证打印、发票开具、机密文件销毁等合规需求。</p>
</div>

<img src="https://images.unsplash.com/photo-1554224155-6726b3ff858f?w=800&q=80" alt="财务办公" style="width:100%;border-radius:10px;object-fit:cover;height:280px;margin-bottom:32px;" />

<h2>方案亮点</h2>
<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:20px;margin:20px 0 32px;">
  <div style="background:#fff;border:1px solid #f0f0f0;border-radius:10px;padding:20px;text-align:center;">
    <div style="font-size:28px;margin-bottom:6px;">🧾</div>
    <h3 style="font-size:15px;margin:0 0 6px;">票据专打</h3>
    <p style="font-size:13px;color:#888;margin:0;">针式 / 热敏打印机精准适配</p>
  </div>
  <div style="background:#fff;border:1px solid #f0f0f0;border-radius:10px;padding:20px;text-align:center;">
    <div style="font-size:28px;margin-bottom:6px;">🔒</div>
    <h3 style="font-size:15px;margin:0 0 6px;">安全销毁</h3>
    <p style="font-size:13px;color:#888;margin:0;">碎纸机满足保密级文件处理</p>
  </div>
  <div style="background:#fff;border:1px solid #f0f0f0;border-radius:10px;padding:20px;text-align:center;">
    <div style="font-size:28px;margin-bottom:6px;">✅</div>
    <h3 style="font-size:15px;margin:0 0 6px;">合规达标</h3>
    <p style="font-size:13px;color:#888;margin:0;">满足审计与内控要求</p>
  </div>
</div>

<h2>设备配置参考</h2>
<table style="width:100%;border-collapse:collapse;margin:16px 0;">
  <thead><tr style="background:#f8f8f8;"><th style="padding:10px 14px;text-align:left;border-bottom:2px solid #eee;">设备</th><th style="padding:10px 14px;text-align:left;border-bottom:2px solid #eee;">推荐型号</th><th style="padding:10px 14px;text-align:left;border-bottom:2px solid #eee;">参考月租</th></tr></thead>
  <tbody>
    <tr><td style="padding:10px 14px;border-bottom:1px solid #f0f0f0;">针式打印机</td><td style="padding:10px 14px;border-bottom:1px solid #f0f0f0;">爱普生 LQ-790KII</td><td style="padding:10px 14px;border-bottom:1px solid #f0f0f0;">¥120/月起</td></tr>
    <tr><td style="padding:10px 14px;border-bottom:1px solid #f0f0f0;">发票打印机</td><td style="padding:10px 14px;border-bottom:1px solid #f0f0f0;">映美 FP-630K+</td><td style="padding:10px 14px;border-bottom:1px solid #f0f0f0;">¥80/月起</td></tr>
    <tr><td style="padding:10px 14px;border-bottom:1px solid #f0f0f0;">碎纸机</td><td style="padding:10px 14px;border-bottom:1px solid #f0f0f0;">科密 C-838D 四级保密</td><td style="padding:10px 14px;border-bottom:1px solid #f0f0f0;">¥60/月起</td></tr>
  </tbody>
</table>

<div style="background:#fff8f0;border-radius:10px;padding:24px;margin-top:32px;">
  <p style="font-weight:600;margin:0 0 8px;">📞 咨询热线：400-888-6688</p>
  <p style="color:#666;margin:0;">财务场景专属方案，支持发票对接调试。</p>
</div>
' WHERE id = 'sol_4af405008ad54905';

UPDATE solution SET content = '
<div style="background:linear-gradient(135deg,#fff8f0,#fff);border-radius:12px;padding:32px;margin-bottom:36px;">
  <p style="font-size:18px;line-height:1.8;color:#333;margin:0;">面向连锁品牌与多门店企业，按店配置笔记本 + 打印机 + POS 周边的标准化设备包，统一管理、分店交付，支持随开店增配、闭店退租。</p>
</div>

<div style="display:flex;gap:20px;margin:32px 0;flex-wrap:wrap;">
  <div style="flex:1;min-width:280px;">
    <img src="https://images.unsplash.com/photo-1604719312566-8912e9227c6a?w=600&q=80" alt="门店" style="width:100%;border-radius:10px;object-fit:cover;height:220px;" />
  </div>
  <div style="flex:1;min-width:280px;">
    <img src="https://images.unsplash.com/photo-1556742049-0cfed4f6a45d?w=600&q=80" alt="零售" style="width:100%;border-radius:10px;object-fit:cover;height:220px;" />
  </div>
</div>

<h2>方案亮点</h2>
<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:20px;margin:20px 0 32px;">
  <div style="background:#fff;border:1px solid #f0f0f0;border-radius:10px;padding:20px;text-align:center;">
    <div style="font-size:28px;margin-bottom:6px;">🏪</div>
    <h3 style="font-size:15px;margin:0 0 6px;">按店配置</h3>
    <p style="font-size:13px;color:#888;margin:0;">标准化设备包，开店即配</p>
  </div>
  <div style="background:#fff;border:1px solid #f0f0f0;border-radius:10px;padding:20px;text-align:center;">
    <div style="font-size:28px;margin-bottom:6px;">📊</div>
    <h3 style="font-size:15px;margin:0 0 6px;">统一管理</h3>
    <p style="font-size:13px;color:#888;margin:0;">总部统一管控，分店独立结算</p>
  </div>
  <div style="background:#fff;border:1px solid #f0f0f0;border-radius:10px;padding:20px;text-align:center;">
    <div style="font-size:28px;margin-bottom:6px;">🚚</div>
    <h3 style="font-size:15px;margin:0 0 6px;">全国交付</h3>
    <p style="font-size:13px;color:#888;margin:0;">覆盖主要城市，上门部署</p>
  </div>
</div>

<h2>适用场景</h2>
<ul>
  <li>连锁餐饮 / 零售品牌新店开业</li>
  <li>教育培训机构分校区扩张</li>
  <li>连锁酒店前台 / 后台设备配置</li>
  <li>物业管理多项目部</li>
</ul>

<div style="background:#fff8f0;border-radius:10px;padding:24px;margin-top:32px;">
  <p style="font-weight:600;margin:0 0 8px;">📞 咨询热线：400-888-6688</p>
  <p style="color:#666;margin:0;">连锁企业专属优惠，10 店以上享批量折扣。</p>
</div>
' WHERE id = 'sol_e2dfefc21e4d4d57';

UPDATE solution SET content = '
<div style="background:linear-gradient(135deg,#f0f0ff,#fff);border-radius:12px;padding:32px;margin-bottom:36px;">
  <p style="font-size:18px;line-height:1.8;color:#333;margin:0;">面向政府机关、事业单位与大型办公场景，提供复印机 + 打印机的按印量结算托管服务，含耗材配送、定期保养与上门维修，零管理成本。</p>
</div>

<img src="https://images.unsplash.com/photo-1568992687947-868a62a9f521?w=800&q=80" alt="政务办公" style="width:100%;border-radius:10px;object-fit:cover;height:280px;margin-bottom:32px;" />

<h2>方案亮点</h2>
<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:20px;margin:20px 0 32px;">
  <div style="background:#fff;border:1px solid #f0f0f0;border-radius:10px;padding:20px;text-align:center;">
    <div style="font-size:28px;margin-bottom:6px;">📄</div>
    <h3 style="font-size:15px;margin:0 0 6px;">按量结算</h3>
    <p style="font-size:13px;color:#888;margin:0;">按实际打印/复印量计费</p>
  </div>
  <div style="background:#fff;border:1px solid #f0f0f0;border-radius:10px;padding:20px;text-align:center;">
    <div style="font-size:28px;margin-bottom:6px;">📦</div>
    <h3 style="font-size:15px;margin:0 0 6px;">耗材全包</h3>
    <p style="font-size:13px;color:#888;margin:0;">墨粉、硒鼓定期配送到位</p>
  </div>
  <div style="background:#fff;border:1px solid #f0f0f0;border-radius:10px;padding:20px;text-align:center;">
    <div style="font-size:28px;margin-bottom:6px;">🏛️</div>
    <h3 style="font-size:15px;margin:0 0 6px;">政采合规</h3>
    <p style="font-size:13px;color:#888;margin:0;">支持政府采购流程与开票</p>
  </div>
</div>

<h2>适用场景</h2>
<ul>
  <li>政府机关办公楼文印中心</li>
  <li>事业单位集中采购替代</li>
  <li>大型企业总部行政文印</li>
  <li>园区物业公共打印服务</li>
</ul>

<div style="background:#fff8f0;border-radius:10px;padding:24px;margin-top:32px;">
  <p style="font-weight:600;margin:0 0 8px;">📞 咨询热线：400-888-6688</p>
  <p style="color:#666;margin:0;">支持政府采购对接，提供合规报价单与合同模板。</p>
</div>
' WHERE id = 'sol_f0bcaf810bc84af2';

UPDATE solution SET content = '
<div style="background:linear-gradient(135deg,#fffbf0,#fff);border-radius:12px;padding:32px;margin-bottom:36px;">
  <p style="font-size:18px;line-height:1.8;color:#333;margin:0;">面向零售门店、仓储物流场景，提供标签打印机 + 云打印方案，支持条码、价签、物流面单的即打即用，按需租赁，无需采购。</p>
</div>

<img src="https://images.unsplash.com/photo-1556742393-d75f468bfcb0?w=800&q=80" alt="零售仓储" style="width:100%;border-radius:10px;object-fit:cover;height:280px;margin-bottom:32px;" />

<h2>方案亮点</h2>
<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:20px;margin:20px 0 32px;">
  <div style="background:#fff;border:1px solid #f0f0f0;border-radius:10px;padding:20px;text-align:center;">
    <div style="font-size:28px;margin-bottom:6px;">🏷️</div>
    <h3 style="font-size:15px;margin:0 0 6px;">多规格标签</h3>
    <p style="font-size:13px;color:#888;margin:0;">价签、条码、物流面单全覆盖</p>
  </div>
  <div style="background:#fff;border:1px solid #f0f0f0;border-radius:10px;padding:20px;text-align:center;">
    <div style="font-size:28px;margin-bottom:6px;">☁️</div>
    <h3 style="font-size:15px;margin:0 0 6px;">云端管理</h3>
    <p style="font-size:13px;color:#888;margin:0;">支持云打印平台统一下发</p>
  </div>
  <div style="background:#fff;border:1px solid #f0f0f0;border-radius:10px;padding:20px;text-align:center;">
    <div style="font-size:28px;margin-bottom:6px;">🔌</div>
    <h3 style="font-size:15px;margin:0 0 6px;">即插即用</h3>
    <p style="font-size:13px;color:#888;margin:0;">预配置到店，开箱即打</p>
  </div>
</div>

<h2>设备配置参考</h2>
<table style="width:100%;border-collapse:collapse;margin:16px 0;">
  <thead><tr style="background:#f8f8f8;"><th style="padding:10px 14px;text-align:left;border-bottom:2px solid #eee;">设备</th><th style="padding:10px 14px;text-align:left;border-bottom:2px solid #eee;">推荐型号</th><th style="padding:10px 14px;text-align:left;border-bottom:2px solid #eee;">参考月租</th></tr></thead>
  <tbody>
    <tr><td style="padding:10px 14px;border-bottom:1px solid #f0f0f0;">热敏标签机</td><td style="padding:10px 14px;border-bottom:1px solid #f0f0f0;">斑马 GK420d</td><td style="padding:10px 14px;border-bottom:1px solid #f0f0f0;">¥80/月起</td></tr>
    <tr><td style="padding:10px 14px;border-bottom:1px solid #f0f0f0;">工业标签机</td><td style="padding:10px 14px;border-bottom:1px solid #f0f0f0;">斑马 ZT411</td><td style="padding:10px 14px;border-bottom:1px solid #f0f0f0;">¥180/月起</td></tr>
    <tr><td style="padding:10px 14px;border-bottom:1px solid #f0f0f0;">面单打印机</td><td style="padding:10px 14px;border-bottom:1px solid #f0f0f0;">汉印 N41</td><td style="padding:10px 14px;border-bottom:1px solid #f0f0f0;">¥50/月起</td></tr>
  </tbody>
</table>

<h2>适用场景</h2>
<ul>
  <li>超市 / 便利店价签打印</li>
  <li>服装门店吊牌制作</li>
  <li>仓储物流面单打印</li>
  <li>生鲜配送分拣标签</li>
</ul>

<div style="background:#fff8f0;border-radius:10px;padding:24px;margin-top:32px;">
  <p style="font-weight:600;margin:0 0 8px;">📞 咨询热线：400-888-6688</p>
  <p style="color:#666;margin:0;">支持免费试用，门店场景实测后再决定。</p>
</div>
' WHERE id = 'sol_f5050b592fa3403d';
