# -*- coding: utf-8 -*-
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
TARGET = ROOT / 'prototypes' / 'web-pc'

def nav(active='home'):
    pages = {
        'home': '01-首页.html',
        'list': '02-列表页.html',
        'form': '03-表单页.html',
        'single': '04-单页面.html',
        'index': 'index.html',
    }
    def a(key, label):
        cls = ' class="active"' if active == key else ''
        return f'<a href="{pages[key]}"{cls}>{label}</a>'
    return f'''<header class="site-header">
  <div class="container-wide">
    <div class="header-inner">
      <a href="{pages['home']}" class="logo"><div class="logo-mark">卜</div><span>矮萝卜</span></a>
      <nav class="nav-main">
        {a('home','首页')}
        {a('list','短租服务')}
        {a('single','关于矮萝卜')}
      </nav>
      <div class="header-actions">
        <a href="{pages['form']}" class="btn btn-primary btn-sm">线上咨询</a>
      </div>
    </div>
  </div>
</header>'''

def footer():
    return '''<footer class="site-footer">
  <div class="container-wide">
    <div class="footer-grid">
      <div class="footer-brand">
        <div class="logo"><div class="logo-mark">卜</div><span>矮萝卜</span></div>
        <p>专注企业 IT 租赁，灵活短租、极速交付、全国维保。</p>
      </div>
      <div class="footer-col"><h4>新手指南</h4><ul><li><a href="01-首页.html">租赁流程</a></li><li><a href="03-表单页.html">提交申请</a></li></ul></div>
      <div class="footer-col"><h4>售后服务</h4><ul><li><a href="#">维保政策</a></li><li><a href="#">换机规则</a></li></ul></div>
      <div class="footer-col"><h4>关于我们</h4><ul><li><a href="04-单页面.html">行业方案</a></li><li><a href="index.html">效果图导航</a></li></ul>
        <div class="footer-contact"><span class="footer-phone">400-888-6688</span><div class="qr-placeholder">二维码</div></div>
      </div>
    </div>
    <div class="footer-bottom"><span>© 2026 矮萝卜 · 企业 IT 租赁</span><span><a href="index.html">index.html</a> · <a href="01-首页.html">01-首页</a> · <a href="02-列表页.html">02-列表</a> · <a href="03-表单页.html">03-表单</a> · <a href="04-单页面.html">04-单页</a></span></div>
  </div>
</footer>'''

print('TARGET', TARGET)

PAGE01_STYLES = """
<style>
.hero-full { position: relative; padding: 88px 0 120px; overflow: hidden; background: linear-gradient(135deg, #0B1B2B 0%, #123456 45%, #1E6FFF 100%); color: #fff; }
.hero-full::before { content: ''; position: absolute; inset: 0; background: radial-gradient(circle at 70% 30%, rgba(255,90,31,.25), transparent 55%); }
.hero-inner { position: relative; z-index: 2; max-width: 1200px; margin: 0 auto; padding: 0 40px; }
.hero-brand { font-size: 72px; font-weight: 700; letter-spacing: -0.02em; margin-bottom: 20px; font-family: var(--font-cn); }
.hero-title { font-size: 44px; font-weight: 700; max-width: 720px; line-height: 1.25; margin-bottom: 20px; }
.hero-desc { font-size: 18px; opacity: .85; max-width: 560px; margin-bottom: 36px; }
.hero-cta { display: flex; flex-wrap: wrap; gap: 16px; }
.hero-devices { position: absolute; right: 5%; bottom: 0; width: 42%; height: 75%; pointer-events: none; opacity: .35; }
.device { position: absolute; background: rgba(255,255,255,.12); border: 1px solid rgba(255,255,255,.2); border-radius: 16px; }
.device-laptop { width: 280px; height: 180px; right: 80px; bottom: 40px; animation: float 6s ease-in-out infinite; }
.device-tablet { width: 120px; height: 160px; right: 0; bottom: 100px; border-radius: 20px; animation: float 5s ease-in-out infinite .5s; }
.device-phone { width: 64px; height: 120px; right: 200px; bottom: 20px; border-radius: 14px; animation: float 4.5s ease-in-out infinite 1s; }
.grid-4 { display: grid; grid-template-columns: repeat(4,1fr); gap: 24px; }
.grid-6 { display: grid; grid-template-columns: repeat(3,1fr); gap: 24px; }
.cap-card { padding: 28px; background: #fff; border-radius: 16px; border: 1px solid var(--border); }
.cap-card h3 { font-size: 18px; margin-bottom: 8px; }
.cap-icon { width: 48px; height: 48px; border-radius: 12px; background: rgba(30,111,255,.1); color: var(--primary); display: flex; align-items: center; justify-content: center; font-weight: 700; margin-bottom: 16px; }
.industry-card { padding: 32px 28px; background: #fff; border-radius: 16px; border: 1px solid var(--border); min-height: 160px; }
.hw-grid { display: grid; grid-template-columns: repeat(4,1fr); gap: 24px; }
.hw-item { background: #fff; border-radius: 16px; border: 1px solid var(--border); overflow: hidden; }
.hw-thumb { height: 140px; background: linear-gradient(145deg, var(--surface-2), #fff); display: flex; align-items: center; justify-content: center; font-size: 48px; opacity: .5; }
.hw-body { padding: 20px; }
.hw-price { color: var(--accent); font-weight: 700; font-size: 20px; font-family: var(--font-en); }
.video-row { display: grid; grid-template-columns: 1.2fr 1fr; gap: 48px; align-items: center; background: #fff; border-radius: 20px; border: 1px solid var(--border); padding: 40px; }
.video-screen { aspect-ratio: 16/9; background: linear-gradient(135deg, #0B1B2B, #1E6FFF); border-radius: 16px; display: flex; align-items: center; justify-content: center; position: relative; }
.play-btn { width: 72px; height: 72px; border-radius: 50%; background: rgba(255,255,255,.95); color: var(--primary); display: flex; align-items: center; justify-content: center; font-size: 28px; box-shadow: 0 8px 32px rgba(0,0,0,.2); }
.case-grid { display: grid; grid-template-columns: repeat(4,1fr); gap: 24px; }
.case-card { padding: 24px; background: #fff; border-radius: 16px; border: 1px solid var(--border); }
.case-tag { font-size: 12px; color: var(--primary); font-weight: 600; margin-bottom: 8px; }
@media (max-width: 1024px) { .grid-4, .hw-grid, .case-grid { grid-template-columns: repeat(2,1fr); } .grid-6 { grid-template-columns: 1fr 1fr; } .video-row { grid-template-columns: 1fr; } .hero-brand { font-size: 48px; } }
</style>
"""

def page01():
    caps = [
        ('01', '灵活短租', '按月起租，随时扩容或退租，匹配项目周期。'),
        ('02', '极速交付', '全国仓配联动，48 小时到场部署。'),
        ('03', '企业维保', '7×24 响应，备机替换与上门支持。'),
        ('04', '数据安全', '标准化镜像与退租擦除流程。'),
    ]
    industries = [
        ('智慧教育', '教室、实验室一体化终端方案'),
        ('连锁零售', '收银与巡店设备统一租赁'),
        ('创意设计', '高性能工作站按月升级'),
        ('互联网', '研发测试机群弹性配置'),
        ('制造业', '产线检测与办公双场景'),
        ('政务服务', '窗口与大厅终端合规交付'),
    ]
    hardware = [
        ('MacBook Pro 14', '899'),
        ('ThinkPad T14', '459'),
        ('iPad Pro 11', '329'),
        ('Dell 27 显示器', '89'),
    ]
    cases = [
        ('AI智能教育', '多校部署 AI 实训终端，统一运维。'),
        ('校园云打印', '宿舍与图书馆自助打印网络。'),
        ('连锁新开店', '30 店同步开业设备包。'),
        ('研发敏捷组', '测试机池按月弹性扩缩。'),
    ]
    cap_html = ''.join(f'<div class="cap-card animate-fade-up"><div class="cap-icon">{n}</div><h3>{t}</h3><p>{d}</p></div>' for n,t,d in caps)
    ind_html = ''.join(f'<div class="card industry-card"><h3>{t}</h3><p>{d}</p></div>' for t,d in industries)
    hw_html = ''.join(f'<div class="hw-item"><div class="hw-thumb">💻</div><div class="hw-body"><h3>{n}</h3><p class="hw-price">¥{p}/月</p></div></div>' for n,p in hardware)
    case_html = ''.join(f'<div class="case-card"><div class="case-tag">{t}</div><p>{d}</p></div>' for t,d in cases)
    return f'''<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>矮萝卜 · 企业 IT 租赁 · 首页</title>
  <link rel="stylesheet" href="assets/common.css">
  {PAGE01_STYLES}
</head>
<body class="page-bg">
{nav('home')}
<section class="hero-full">
  <div class="hero-devices" aria-hidden="true"><div class="device device-laptop"></div><div class="device device-tablet"></div><div class="device device-phone"></div></div>
  <div class="hero-inner">
    <div class="hero-brand animate-fade-up">矮萝卜</div>
    <h1 class="hero-title animate-fade-up animate-fade-up-delay-1">企业 IT 租赁 · 轻资产增长引擎</h1>
    <p class="hero-desc animate-fade-up animate-fade-up-delay-2">笔记本、工作站、平板与显示器一站式短租，助力教育、零售、互联网团队快速启动。</p>
    <div class="hero-cta animate-fade-up animate-fade-up-delay-3">
      <a href="03-表单页.html" class="btn btn-accent btn-lg">立即咨询</a>
      <a href="02-列表页.html" class="btn btn-outline btn-lg" style="color:#fff;border-color:rgba(255,255,255,.35)">浏览短租服务</a>
    </div>
  </div>
</section>
<section class="section"><div class="container"><div class="section-header"><span class="section-tag">Capabilities</span><h2 class="section-title">四大核心能力</h2></div><div class="grid-4">{cap_html}</div></div></section>
<section class="section" style="padding-top:0"><div class="container"><div class="section-header"><span class="section-tag">Industries</span><h2 class="section-title">六大行业解决方案</h2></div><div class="grid-6">{ind_html}</div></div></section>
<section class="section" style="padding-top:0"><div class="container"><div class="section-header"><span class="section-tag">Hardware</span><h2 class="section-title">热门租赁硬件</h2><p class="section-desc">透明月租，含基础维保与全国配送。</p></div><div class="hw-grid">{hw_html}</div></div></section>
<section class="section" style="padding-top:0"><div class="container"><div class="video-row"><div class="video-screen"><div class="play-btn">▶</div></div><div><span class="section-tag">Enterprise</span><h2 class="section-title" style="text-align:left;margin-bottom:16px">企业客户说</h2><p class="section-desc" style="margin:0;text-align:left">观看矮萝卜客户交付实录，了解从需求梳理到全国部署的全流程服务。</p><a href="03-表单页.html" class="btn btn-primary" style="margin-top:24px">预约顾问</a></div></div></div></section>
<section class="section" style="padding-top:0"><div class="container"><div class="section-header"><span class="section-tag">Cases</span><h2 class="section-title">成功案例</h2></div><div class="case-grid">{case_html}</div></div></section>
{footer()}
</body>
</html>'''

PAGE02_STYLES = """
<style>
.page-head { padding: 48px 0 24px; }
.page-head h1 { font-size: 32px; margin-bottom: 12px; }
.breadcrumb { font-size: 14px; color: var(--ink-muted); }
.breadcrumb a { color: var(--primary); }
.filter-bar { display: flex; flex-wrap: wrap; gap: 16px; align-items: center; padding: 20px 24px; background: #fff; border-radius: 16px; border: 1px solid var(--border); margin-bottom: 32px; }
.filter-tags { display: flex; flex-wrap: wrap; gap: 8px; }
.tag { padding: 8px 16px; border-radius: 999px; font-size: 14px; border: 1px solid var(--border); background: var(--surface); cursor: pointer; }
.tag.active { background: var(--primary); color: #fff; border-color: var(--primary); }
.filter-select { padding: 10px 16px; border-radius: 10px; border: 1px solid var(--border); font-family: var(--font-cn); }
.product-grid { display: grid; grid-template-columns: repeat(4,1fr); gap: 24px; }
.product-card { position: relative; background: #fff; border-radius: 16px; border: 1px solid var(--border); overflow: hidden; }
.product-thumb { height: 120px; background: linear-gradient(145deg, var(--surface-2), #fff); display: flex; align-items: center; justify-content: center; font-size: 40px; opacity: .45; }
.product-body { padding: 16px 20px 20px; }
.product-price { color: var(--accent); font-weight: 700; font-family: var(--font-en); font-size: 18px; }
.badge-hot { position: absolute; top: 12px; left: 12px; background: var(--accent); color: #fff; font-size: 12px; font-weight: 600; padding: 4px 10px; border-radius: 6px; }
@media (max-width: 1024px) { .product-grid { grid-template-columns: repeat(2,1fr); } }
</style>
"""

def page02():
    products = [
        ('MacBook Air M3', '699', True), ('MacBook Pro 14', '899', True),
        ('ThinkPad X1 Carbon', '559', False), ('ThinkPad T14', '459', True),
        ('Dell Latitude 5440', '429', False), ('HP EliteBook 840', '449', False),
        ('iPad Pro 11', '329', True), ('Surface Pro 9', '389', False),
        ('Dell 27 4K 显示器', '89', False), ('罗技会议套装', '129', False),
        ('高性能工作站 RTX', '1299', True), ('打印机商用一体机', '199', False),
    ]
    cards = []
    for name, price, hot in products:
        badge = '<span class="badge-hot">畅销</span>' if hot else ''
        cards.append(f'<article class="product-card card">{badge}<div class="product-thumb">📦</div><div class="product-body"><h3>{name}</h3><p class="product-price">¥{price}/月</p></div></article>')
    return f'''<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>短租服务 · 矮萝卜</title>
  <link rel="stylesheet" href="assets/common.css">
  {PAGE02_STYLES}
</head>
<body class="page-bg">
{nav('list')}
<div class="container">
  <div class="page-head">
    <div class="breadcrumb"><a href="01-首页.html">首页</a> / 短租服务</div>
    <h1>短租服务</h1>
  </div>
  <div class="filter-bar">
    <div class="filter-tags">
      <span class="tag active">全部</span><span class="tag">笔记本</span><span class="tag">平板</span><span class="tag">显示器</span><span class="tag">外设</span>
    </div>
    <select class="filter-select" aria-label="租期"><option>租期：1 个月起</option><option>3 个月</option><option>6 个月</option><option>12 个月</option></select>
    <select class="filter-select" aria-label="排序"><option>排序：默认推荐</option><option>月租从低到高</option><option>月租从高到低</option></select>
  </div>
  <div class="product-grid">{''.join(cards)}</div>
</div>
{footer()}
</body>
</html>'''

PAGE03_STYLES = """
<style>
.form-layout { display: grid; grid-template-columns: 1fr 1fr; gap: 48px; align-items: start; padding: 60px 0 100px; }
.form-slogan { font-size: 28px; font-weight: 700; margin-bottom: 32px; color: var(--ink); }
.steps { display: flex; flex-direction: column; gap: 20px; margin-bottom: 32px; }
.step { display: flex; gap: 16px; align-items: flex-start; padding: 20px; background: #fff; border-radius: 16px; border: 1px solid var(--border); }
.step-num { font-family: var(--font-en); font-size: 24px; font-weight: 700; color: var(--primary); min-width: 48px; }
.phone-box { padding: 24px; background: var(--ink); color: #fff; border-radius: 16px; }
.phone-box .footer-phone { font-size: 28px; }
.form-panel { background: #fff; border-radius: 20px; border: 1px solid var(--border); padding: 40px; }
.form-panel label { display: block; font-size: 14px; font-weight: 600; margin-bottom: 8px; }
.form-panel input, .form-panel textarea { width: 100%; padding: 12px 16px; border-radius: 10px; border: 1px solid var(--border); font-family: var(--font-cn); margin-bottom: 20px; }
.form-panel textarea { min-height: 120px; resize: vertical; }
@media (max-width: 900px) { .form-layout { grid-template-columns: 1fr; } }
</style>
"""

def page03():
    return f'''<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>线上咨询 · 矮萝卜</title>
  <link rel="stylesheet" href="assets/common.css">
  {PAGE03_STYLES}
</head>
<body class="page-bg">
{nav('form')}
<div class="container form-layout">
  <div>
    <p class="form-slogan">矮萝卜 · 专注企业租赁</p>
    <div class="steps">
      <div class="step"><span class="step-num">01</span><div><strong>提交申请</strong><p style="color:var(--ink-muted);font-size:14px;margin-top:4px">填写公司与联系人信息，顾问 2 小时内响应。</p></div></div>
      <div class="step"><span class="step-num">02</span><div><strong>租赁洽谈</strong><p style="color:var(--ink-muted);font-size:14px;margin-top:4px">确认机型、数量、租期与配送方案。</p></div></div>
      <div class="step"><span class="step-num">03</span><div><strong>合作共赢</strong><p style="color:var(--ink-muted);font-size:14px;margin-top:4px">签约发货， ongoing 维保与换机支持。</p></div></div>
    </div>
    <div class="phone-box"><p style="opacity:.7;font-size:14px;margin-bottom:8px">全国统一服务热线</p><span class="footer-phone">400-888-6688</span></div>
  </div>
  <div class="form-panel">
    <h2 style="font-size:22px;margin-bottom:24px">预约租赁顾问</h2>
    <form action="#" method="post">
      <label for="name">如何称呼您</label><input id="name" name="name" type="text" required placeholder="请输入您的称呼">
      <label for="contact">联系方式</label><input id="contact" name="contact" type="tel" required placeholder="手机号码或其他联系方式">
      <label for="city">企业所在城市</label><input id="city" name="city" type="text" required placeholder="请输入企业所在城市">
      <label>企业每个月打印量</label>
      <div style="display:flex;flex-wrap:wrap;gap:12px 18px;margin:8px 0 16px;">
        <label style="font-weight:500;"><input type="radio" name="printVolume" value="5-10包纸" required> 5-10包纸</label>
        <label style="font-weight:500;"><input type="radio" name="printVolume" value="10-20包纸"> 10-20包纸</label>
        <label style="font-weight:500;"><input type="radio" name="printVolume" value="20-30包纸"> 20-30包纸</label>
        <label style="font-weight:500;"><input type="radio" name="printVolume" value="30包纸以上"> 30包纸以上</label>
      </div>
      <label for="industryNeed">企业所属行业及需求</label><textarea id="industryNeed" name="industryNeed" placeholder="所属行业、设备类型或租赁需求（选填）"></textarea>
      <button type="submit" class="btn btn-primary btn-lg" style="width:100%">提交申请</button>
    </form>
  </div>
</div>
{footer()}
</body>
</html>'''

PAGE04_STYLES = """
<style>
.single-wrap { max-width: 720px; margin: 0 auto; padding: 48px 40px 100px; }
.single-banner { border-radius: 20px; padding: 48px 32px; background: linear-gradient(135deg, #0B1B2B, #1E6FFF); color: #fff; margin-bottom: 40px; text-align: center; }
.single-banner h1 { font-size: 32px; margin-bottom: 12px; }
.feature-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; margin-bottom: 32px; }
.feature-item { padding: 20px; background: #fff; border-radius: 12px; border: 1px solid var(--border); }
.feature-item h3 { font-size: 16px; margin-bottom: 8px; color: var(--primary); }
.detail-list { background: #fff; border-radius: 16px; border: 1px solid var(--border); padding: 24px 28px; margin-bottom: 40px; }
.detail-list li { padding: 12px 0; border-bottom: 1px solid var(--border); color: var(--ink-muted); list-style: disc; margin-left: 20px; }
.detail-list li:last-child { border-bottom: none; }
.cta-bottom { text-align: center; padding: 32px; background: #fff; border-radius: 16px; border: 1px solid var(--border); }
</style>
"""

def page04():
    features = [
        ('AI 实训终端', '预装教学镜像，统一管控更新。'),
        ('智慧教室管控', '投屏、巡课与设备状态一屏可见。'),
        ('校园云打印', '宿舍与图书馆自助打印联动。'),
        ('数据合规', '退租擦除与审计日志可追溯。'),
    ]
    feat_html = ''.join(f'<div class="feature-item"><h3>{t}</h3><p>{d}</p></div>' for t,d in features)
    return f'''<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>智慧教育 · AI智能教育 · 矮萝卜</title>
  <link rel="stylesheet" href="assets/common.css">
  {PAGE04_STYLES}
</head>
<body class="page-bg">
{nav('single')}
<main class="single-wrap">
  <div class="single-banner">
    <p style="opacity:.85;margin-bottom:8px">行业场景 · 智慧教育</p>
    <h1>AI 智能教育解决方案</h1>
    <p>为 K12 与高校提供 AI 实训、云桌面与终端运维一体化租赁服务。</p>
  </div>
  <h2 style="font-size:22px;margin-bottom:20px">方案亮点</h2>
  <div class="feature-grid">{feat_html}</div>
  <h2 style="font-size:22px;margin-bottom:16px">交付内容</h2>
  <ul class="detail-list">
    <li>笔记本 / 工作站 / 平板按需组合，月租灵活</li>
    <li>机房与教室网络评估与现场部署</li>
    <li>教学软件镜像定制与批量灌装</li>
    <li>学期中 7×24 远程与上门维保</li>
  </ul>
  <div class="cta-bottom">
    <p style="margin-bottom:20px;color:var(--ink-muted)">获取教育行业专属报价与样机方案</p>
    <a href="03-表单页.html" class="btn btn-accent btn-lg">立即咨询</a>
  </div>
</main>
{footer()}
</body>
</html>'''

def main():
    files = {
        '01-首页.html': page01(),
        '02-列表页.html': page02(),
        '03-表单页.html': page03(),
        '04-单页面.html': page04(),
    }
    for name, html in files.items():
        path = TARGET / name
        path.write_text(html, encoding='utf-8')
        print('Wrote', path)

if __name__ == '__main__':
    main()
