(function () {
  var nav = document.getElementById("admin-nav");
  if (!nav) return;

  var active = nav.getAttribute("data-active") || "";
  var page = location.pathname.split("/").pop() || active;

  var groups = [
    {
      id: "workbench",
      label: "工作台",
      items: [
        { href: "index.html", label: "数据看板", icon: '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>' }
      ]
    },
    {
      id: "lease",
      label: "租赁业务",
      items: [
        { href: "leads.html", label: "留资线索", icon: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><line x1="19" y1="8" x2="19" y2="14"/><line x1="22" y1="11" x2="16" y2="11"/>' },
        { href: "sales.html", label: "商务列表", icon: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>' },
        { href: "orders.html", label: "订单管理", icon: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/>' },
        { href: "customers.html", label: "客户列表", icon: '<path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>' }
      ]
    },
    {
      id: "product",
      label: "商品配置",
      items: [
        { href: "device-categories.html", label: "设备分类", icon: '<path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/>' },
        { href: "devices.html", label: "设备管理", icon: '<rect x="2" y="3" width="20" height="14" rx="2"/><line x1="8" y1="21" x2="16" y2="21"/><line x1="12" y1="17" x2="12" y2="21"/>' },
        { href: "regions.html", label: "区域配置", icon: '<path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/>' }
      ]
    },
    {
      id: "content",
      label: "内容运营",
      items: [
        { href: "home-config.html", label: "首页推荐", icon: '<path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/>' },
        { href: "solution-categories.html", label: "行业分类", icon: '<path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/>' },
        { href: "solutions.html", label: "方案列表", icon: '<rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/>' },
        { href: "ads.html", label: "广告管理", icon: '<rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><path d="M21 15l-5-5L5 21"/>' },
        { href: "articles.html", label: "文章管理", icon: '<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/>' },
        { href: "pages.html", label: "单页管理", icon: '<path d="M13 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z"/><polyline points="13 2 13 9 20 9"/>' },
        { href: "messages.html", label: "站内信管理", icon: '<path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/>' }
      ]
    },
    {
      id: "system",
      label: "系统设置",
      items: [
        { href: "site-config.html", label: "客服与站点", icon: '<path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"/>' },
        { href: "feedback.html", label: "意见反馈", icon: '<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>' },
        { href: "api-docs.html", label: "接口文档", icon: '<polyline points="16 18 22 12 16 6"/><polyline points="8 6 2 12 8 18"/><line x1="14" y1="12" x2="10" y2="12"/>' }
      ]
    }
  ];

  function isItemActive(item) {
    return item.href === page || item.href === active;
  }

  function groupHasActive(group) {
    return group.items.some(isItemActive);
  }

  var html = "";
  groups.forEach(function (group, index) {
    var open = groupHasActive(group) || index === 0;
    try {
      var stored = sessionStorage.getItem("nav-group-" + group.id);
      if (stored === "open") open = true;
      if (stored === "closed" && !groupHasActive(group)) open = false;
    } catch (e) {}

    html += '<div class="nav-group' + (open ? " open" : "") + '" data-group="' + group.id + '">';
    html += '<button type="button" class="nav-group-toggle" aria-expanded="' + (open ? "true" : "false") + '">';
    html += '<span class="nav-group-label">' + group.label + "</span>";
    html += '<svg class="nav-chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><polyline points="6 9 12 15 18 9"/></svg>';
    html += "</button>";
    html += '<div class="nav-submenu"><div class="nav-submenu-inner">';

    group.items.forEach(function (item) {
      var cls = "nav-item" + (isItemActive(item) ? " active" : "");
      html +=
        '<a href="' + item.href + '" class="' + cls + '">' +
        '<span class="nav-icon"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">' +
        item.icon +
        "</svg></span>" +
        item.label +
        "</a>";
    });

    html += "</div></div></div>";
  });

  nav.innerHTML = html;

  nav.querySelectorAll(".nav-group-toggle").forEach(function (btn) {
    btn.addEventListener("click", function () {
      var group = btn.closest(".nav-group");
      var id = group.getAttribute("data-group");
      var willOpen = !group.classList.contains("open");
      group.classList.toggle("open", willOpen);
      btn.setAttribute("aria-expanded", willOpen ? "true" : "false");
      try {
        sessionStorage.setItem("nav-group-" + id, willOpen ? "open" : "closed");
      } catch (e) {}
    });
  });
})();
