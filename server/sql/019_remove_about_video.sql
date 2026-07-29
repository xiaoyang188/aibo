UPDATE cms_page SET content = REPLACE(
  content,
  '<div style="position:relative;max-width:720px;margin:0 auto 48px;border-radius:16px;overflow:hidden;box-shadow:0 8px 32px rgba(0,0,0,.12);">
  <video controls playsinline preload="metadata" poster="https://images.unsplash.com/photo-1497366216548-37526070297c?w=800&q=80" style="display:block;width:100%;aspect-ratio:16/9;object-fit:cover;background:#000;">
    <source src="https://www.w3schools.com/html/mov_bbb.mp4" type="video/mp4" />
  </video>
</div>
<p style="text-align:center;color:#aaa;font-size:12px;margin:-32px 0 40px;letter-spacing:.5px;">矮萝卜 · 企业宣传片</p>',
  ''
) WHERE path = '/about';
