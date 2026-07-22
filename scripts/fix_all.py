# -*- coding: utf-8 -*-
from pathlib import Path

admin = Path(r"d:/Desktop/aibo/prototypes/admin")
logout_footer = '<a href="login.html" style="color:#9AA8B8;text-decoration:none;">退出登录</a>'
for p in admin.glob("*.html"):
    if p.name == "login.html":
        continue
    t = p.read_text(encoding="utf-8")
    t2 = t.replace("v1.1 · 效果图预览", logout_footer)
    t2 = t2.replace(
        '<div class="topbar-avatar">CY</div>',
        '<a href="login.html" class="topbar-avatar" title="退出登录" style="text-decoration:none;color:#fff;">CY</a>',
    )
    if t2 != t:
        p.write_text(t2, encoding="utf-8")
        print("patched", p.name)

for n in ["_wire_actions.py", "_patch_nav.py"]:
    f = admin / n
    if f.exists():
        f.unlink()
        print("rm", n)

pc = Path(r"d:/Desktop/aibo/prototypes/web-pc")
(pc / "list.html").write_text(
    '<!DOCTYPE html><html lang="zh-CN"><head><meta charset="UTF-8">'
    '<title>短租服务</title><script>location.replace("02-列表页.html");</script>'
    '</head><body><a href="02-列表页.html">短租服务列表</a></body></html>',
    encoding="utf-8",
)
print("list redirect ok")
