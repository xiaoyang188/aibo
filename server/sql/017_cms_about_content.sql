-- 填充公司介绍页富文本（图文 + 视频）
-- mysql -h 127.0.0.1 -u aibo -p --default-character-set=utf8mb4 aibo < server/sql/017_cms_about_content.sql

UPDATE cms_page SET content = '
<!-- 品牌宣传视频 -->
<div style="text-align:center;margin:0 auto 48px;max-width:800px;">
  <video controls playsinline preload="metadata" poster="https://images.unsplash.com/photo-1497366216548-37526070297c?w=800&q=80" style="width:100%;border-radius:12px;box-shadow:0 4px 24px rgba(0,0,0,.08);">
    <source src="https://www.w3schools.com/html/mov_bbb.mp4" type="video/mp4" />
    您的浏览器不支持视频播放，请升级浏览器。
  </video>
  <p style="color:#999;font-size:13px;margin-top:8px;">▲ 矮萝卜企业宣传片</p>
</div>

<h2>关于矮萝卜</h2>
<p>矮萝卜（Aibo）是一家专注于企业 IT 设备租赁与配套运维服务的科技公司，总部位于深圳市南山区科技园。我们致力于为中小企业、成长型公司及集团客户提供<strong>一站式设备租赁解决方案</strong>，涵盖笔记本电脑、台式机、显示器、打印机/复印机、投影仪、会议设备等主流办公设备。</p>

<div style="display:flex;gap:20px;margin:32px 0;flex-wrap:wrap;">
  <div style="flex:1;min-width:280px;">
    <img src="https://images.unsplash.com/photo-1497366216548-37526070297c?w=600&q=80" alt="现代办公空间" style="width:100%;border-radius:10px;object-fit:cover;height:240px;" />
    <p style="color:#999;font-size:12px;text-align:center;margin-top:6px;">现代化办公环境</p>
  </div>
  <div style="flex:1;min-width:280px;">
    <img src="https://images.unsplash.com/photo-1553877522-43269d4ea984?w=600&q=80" alt="团队协作" style="width:100%;border-radius:10px;object-fit:cover;height:240px;" />
    <p style="color:#999;font-size:12px;text-align:center;margin-top:6px;">专业服务团队</p>
  </div>
</div>

<h2>我们的使命</h2>
<p>让每一家企业都能<strong>用最低的成本，用上最好的设备</strong>。我们相信，轻资产运营是企业降本增效的核心趋势。通过"以租代买"的模式，企业无需一次性投入大量资金采购设备，即可快速配齐所需办公硬件，将资金投入到更具价值的业务发展中。</p>

<h2>核心优势</h2>
<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:24px;margin:24px 0 36px;">
  <div style="background:#fff8f0;border-radius:10px;padding:24px;text-align:center;">
    <div style="font-size:32px;margin-bottom:8px;">🏢</div>
    <h3 style="font-size:16px;margin:0 0 8px;color:#333;">免押金租赁</h3>
    <p style="font-size:14px;color:#666;margin:0;">企业认证后即可申请免押金，降低资金占用，轻松起租。</p>
  </div>
  <div style="background:#f0f7ff;border-radius:10px;padding:24px;text-align:center;">
    <div style="font-size:32px;margin-bottom:8px;">⚡</div>
    <h3 style="font-size:16px;margin:0 0 8px;color:#333;">灵活租期</h3>
    <p style="font-size:14px;color:#666;margin:0;">按月续租，随时退租换机，完美适配业务波动与人员变化。</p>
  </div>
  <div style="background:#f0fff4;border-radius:10px;padding:24px;text-align:center;">
    <div style="font-size:32px;margin-bottom:8px;">🔧</div>
    <h3 style="font-size:16px;margin:0 0 8px;color:#333;">无忧运维</h3>
    <p style="font-size:14px;color:#666;margin:0;">4 小时上门响应，专业工程师团队提供全生命周期技术支持。</p>
  </div>
  <div style="background:#fff5f5;border-radius:10px;padding:24px;text-align:center;">
    <div style="font-size:32px;margin-bottom:8px;">📦</div>
    <h3 style="font-size:16px;margin:0 0 8px;color:#333;">一台起租</h3>
    <p style="font-size:14px;color:#666;margin:0;">无最低起租量限制，从初创团队到大型集团均可灵活配置。</p>
  </div>
</div>

<h2>服务范围</h2>
<div style="display:flex;gap:20px;margin:24px 0;flex-wrap:wrap;">
  <div style="flex:1;min-width:280px;">
    <img src="https://images.unsplash.com/photo-1593062096033-9a26b09da705?w=600&q=80" alt="笔记本电脑" style="width:100%;border-radius:10px;object-fit:cover;height:200px;" />
  </div>
  <div style="flex:1;min-width:280px;">
    <img src="https://images.unsplash.com/photo-1612815154858-60aa4c59eaa6?w=600&q=80" alt="打印设备" style="width:100%;border-radius:10px;object-fit:cover;height:200px;" />
  </div>
</div>
<table style="width:100%;border-collapse:collapse;margin:16px 0 32px;">
  <thead>
    <tr style="background:#f8f8f8;">
      <th style="padding:12px 16px;text-align:left;border-bottom:2px solid #eee;font-weight:600;">设备品类</th>
      <th style="padding:12px 16px;text-align:left;border-bottom:2px solid #eee;font-weight:600;">覆盖品牌</th>
      <th style="padding:12px 16px;text-align:left;border-bottom:2px solid #eee;font-weight:600;">典型场景</th>
    </tr>
  </thead>
  <tbody>
    <tr><td style="padding:10px 16px;border-bottom:1px solid #f0f0f0;">笔记本电脑</td><td style="padding:10px 16px;border-bottom:1px solid #f0f0f0;">联想、戴尔、惠普、华为</td><td style="padding:10px 16px;border-bottom:1px solid #f0f0f0;">员工办公、外勤携带</td></tr>
    <tr><td style="padding:10px 16px;border-bottom:1px solid #f0f0f0;">台式机 / 一体机</td><td style="padding:10px 16px;border-bottom:1px solid #f0f0f0;">联想、戴尔、惠普</td><td style="padding:10px 16px;border-bottom:1px solid #f0f0f0;">固定工位、客服坐席</td></tr>
    <tr><td style="padding:10px 16px;border-bottom:1px solid #f0f0f0;">显示器</td><td style="padding:10px 16px;border-bottom:1px solid #f0f0f0;">戴尔、AOC、飞利浦</td><td style="padding:10px 16px;border-bottom:1px solid #f0f0f0;">设计制图、双屏办公</td></tr>
    <tr><td style="padding:10px 16px;border-bottom:1px solid #f0f0f0;">打印机 / 复印机</td><td style="padding:10px 16px;border-bottom:1px solid #f0f0f0;">理光、柯尼卡美能达、兄弟</td><td style="padding:10px 16px;border-bottom:1px solid #f0f0f0;">文印中心、行政前台</td></tr>
    <tr><td style="padding:10px 16px;border-bottom:1px solid #f0f0f0;">投影 / 会议设备</td><td style="padding:10px 16px;border-bottom:1px solid #f0f0f0;">爱普生、明基、MAXHUB</td><td style="padding:10px 16px;border-bottom:1px solid #f0f0f0;">培训室、会议室</td></tr>
  </tbody>
</table>

<h2>服务流程</h2>
<div style="display:flex;align-items:flex-start;gap:0;margin:24px 0 36px;flex-wrap:wrap;justify-content:center;">
  <div style="text-align:center;flex:1;min-width:140px;padding:16px 8px;">
    <div style="width:56px;height:56px;border-radius:50%;background:#e8520a;color:#fff;font-size:22px;font-weight:700;line-height:56px;margin:0 auto 10px;">1</div>
    <p style="font-weight:600;margin:0 0 4px;font-size:15px;">提交需求</p>
    <p style="color:#888;font-size:13px;margin:0;">线上咨询或电话沟通</p>
  </div>
  <div style="color:#ccc;font-size:24px;align-self:center;margin-top:-20px;">→</div>
  <div style="text-align:center;flex:1;min-width:140px;padding:16px 8px;">
    <div style="width:56px;height:56px;border-radius:50%;background:#e8520a;color:#fff;font-size:22px;font-weight:700;line-height:56px;margin:0 auto 10px;">2</div>
    <p style="font-weight:600;margin:0 0 4px;font-size:15px;">方案报价</p>
    <p style="color:#888;font-size:13px;margin:0;">1 对 1 定制租赁方案</p>
  </div>
  <div style="color:#ccc;font-size:24px;align-self:center;margin-top:-20px;">→</div>
  <div style="text-align:center;flex:1;min-width:140px;padding:16px 8px;">
    <div style="width:56px;height:56px;border-radius:50%;background:#e8520a;color:#fff;font-size:22px;font-weight:700;line-height:56px;margin:0 auto 10px;">3</div>
    <p style="font-weight:600;margin:0 0 4px;font-size:15px;">签约下单</p>
    <p style="color:#888;font-size:13px;margin:0;">线上签署电子合同</p>
  </div>
  <div style="color:#ccc;font-size:24px;align-self:center;margin-top:-20px;">→</div>
  <div style="text-align:center;flex:1;min-width:140px;padding:16px 8px;">
    <div style="width:56px;height:56px;border-radius:50%;background:#e8520a;color:#fff;font-size:22px;font-weight:700;line-height:56px;margin:0 auto 10px;">4</div>
    <p style="font-weight:600;margin:0 0 4px;font-size:15px;">配送安装</p>
    <p style="color:#888;font-size:13px;margin:0;">专人上门部署调试</p>
  </div>
  <div style="color:#ccc;font-size:24px;align-self:center;margin-top:-20px;">→</div>
  <div style="text-align:center;flex:1;min-width:140px;padding:16px 8px;">
    <div style="width:56px;height:56px;border-radius:50%;background:#e8520a;color:#fff;font-size:22px;font-weight:700;line-height:56px;margin:0 auto 10px;">5</div>
    <p style="font-weight:600;margin:0 0 4px;font-size:15px;">售后运维</p>
    <p style="color:#888;font-size:13px;margin:0;">4h 响应，全程无忧</p>
  </div>
</div>

<h2>行业覆盖</h2>
<p>我们已累计服务超过 <strong>3,000 家企业客户</strong>，覆盖教育、金融、医疗、互联网、制造、零售等多个行业：</p>
<div style="display:flex;gap:20px;margin:24px 0;flex-wrap:wrap;">
  <div style="flex:1;min-width:170px;background:#fafafa;border-radius:8px;padding:20px;text-align:center;">
    <div style="font-size:28px;margin-bottom:6px;">🎓</div>
    <p style="font-weight:600;margin:0;">智慧教育</p>
    <p style="font-size:13px;color:#888;margin:4px 0 0;">校园机房、电子教室</p>
  </div>
  <div style="flex:1;min-width:170px;background:#fafafa;border-radius:8px;padding:20px;text-align:center;">
    <div style="font-size:28px;margin-bottom:6px;">🏦</div>
    <p style="font-weight:600;margin:0;">金融机构</p>
    <p style="font-size:13px;color:#888;margin:4px 0 0;">网点终端、柜面设备</p>
  </div>
  <div style="flex:1;min-width:170px;background:#fafafa;border-radius:8px;padding:20px;text-align:center;">
    <div style="font-size:28px;margin-bottom:6px;">🏥</div>
    <p style="font-weight:600;margin:0;">医疗健康</p>
    <p style="font-size:13px;color:#888;margin:4px 0 0;">门诊工作站、HIS 终端</p>
  </div>
  <div style="flex:1;min-width:170px;background:#fafafa;border-radius:8px;padding:20px;text-align:center;">
    <div style="font-size:28px;margin-bottom:6px;">💻</div>
    <p style="font-weight:600;margin:0;">互联网科技</p>
    <p style="font-size:13px;color:#888;margin:4px 0 0;">研发工位、测试环境</p>
  </div>
</div>

<h2>企业资质</h2>
<div style="display:flex;gap:20px;margin:24px 0;flex-wrap:wrap;">
  <div style="flex:1;min-width:280px;">
    <img src="https://images.unsplash.com/photo-1553877522-43269d4ea984?w=600&q=80" alt="企业荣誉" style="width:100%;border-radius:10px;object-fit:cover;height:220px;" />
  </div>
  <div style="flex:1;min-width:280px;display:flex;flex-direction:column;justify-content:center;">
    <ul style="list-style:none;padding:0;margin:0;">
      <li style="padding:10px 0;border-bottom:1px solid #f0f0f0;font-size:15px;">✅ 国家高新技术企业认证</li>
      <li style="padding:10px 0;border-bottom:1px solid #f0f0f0;font-size:15px;">✅ ISO 9001 质量管理体系认证</li>
      <li style="padding:10px 0;border-bottom:1px solid #f0f0f0;font-size:15px;">✅ ISO 27001 信息安全管理认证</li>
      <li style="padding:10px 0;border-bottom:1px solid #f0f0f0;font-size:15px;">✅ AAA 级信用企业</li>
      <li style="padding:10px 0;font-size:15px;">✅ 广东省守合同重信用企业</li>
    </ul>
  </div>
</div>

<h2>联系我们</h2>
<div style="background:linear-gradient(135deg,#fff8f0,#fff);border-radius:12px;padding:32px;margin:24px 0;">
  <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:24px;">
    <div>
      <p style="font-weight:600;margin:0 0 8px;font-size:15px;">📞 商务热线</p>
      <p style="font-size:20px;font-weight:700;color:#e8520a;margin:0;">400-888-6688</p>
    </div>
    <div>
      <p style="font-weight:600;margin:0 0 8px;font-size:15px;">🕐 服务时间</p>
      <p style="font-size:15px;color:#666;margin:0;">工作日 9:00 – 18:00</p>
    </div>
    <div>
      <p style="font-weight:600;margin:0 0 8px;font-size:15px;">📍 公司地址</p>
      <p style="font-size:15px;color:#666;margin:0;">广东省深圳市南山区科技园南区</p>
    </div>
    <div>
      <p style="font-weight:600;margin:0 0 8px;font-size:15px;">📧 商务邮箱</p>
      <p style="font-size:15px;color:#666;margin:0;">contact@aibo.com</p>
    </div>
  </div>
</div>

<p style="color:#999;font-size:13px;text-align:center;margin-top:40px;">© 2026 深圳市矮萝卜科技有限公司 版权所有</p>
', updated_at = NOW()
WHERE path = '/about';
