window.AiboOps = {
  toast: function (msg) {
    var el = document.getElementById("toast");
    if (!el) {
      el = document.createElement("div");
      el.id = "toast";
      el.className = "toast";
      document.body.appendChild(el);
    }
    el.textContent = msg;
    el.classList.add("show");
    clearTimeout(el._t);
    el._t = setTimeout(function () {
      el.classList.remove("show");
    }, 1600);
  },
  confirmOp: function (msg, onOk) {
    if (window.confirm(msg)) onOk();
  },
  autoNo: function (prefix) {
    var d = new Date();
    var date = d.getFullYear() +
      String(d.getMonth() + 1).padStart(2, "0") +
      String(d.getDate()).padStart(2, "0");
    var seq = String(Math.floor(Math.random() * 900) + 1).padStart(3, "0");
    return prefix + "-" + date + "-" + seq;
  },
  bindAutoCode: function (input, valueOrFn) {
    if (!input) return;
    input.readOnly = true;
    input.classList.add("field-auto-code");
    if (!input.value) {
      input.value = typeof valueOrFn === "function" ? valueOrFn() : (valueOrFn || "");
    }
  }
};

document.addEventListener("click", function (e) {
  var toggle = e.target.closest(".toggle[role='switch']");
  if (toggle) {
    e.preventDefault();
    var on = toggle.classList.toggle("on");
    toggle.setAttribute("aria-checked", on ? "true" : "false");
    var cell = toggle.closest("td, label, .form-panel");
    var badge = cell && cell.querySelector(".status-label");
    if (badge) {
      badge.className = on ? "badge badge-installed status-label" : "badge badge-signed status-label";
      badge.textContent = on ? "在岗" : "已停用";
    }
    var text = cell && cell.querySelector(".status-text");
    if (text) text.textContent = on ? "在岗（可关联新订单）" : "已停用（不可关联新订单）";
    var toastOn = toggle.getAttribute("data-toast-on");
    var toastOff = toggle.getAttribute("data-toast-off");
    AiboOps.toast(on ? (toastOn || "已启用") : (toastOff || "已停用"));
    return;
  }

  var t = e.target.closest("[data-op]");
  if (!t) return;
  var op = t.getAttribute("data-op");
  var msg = t.getAttribute("data-msg") || "操作成功";
  if (op === "toast") {
    e.preventDefault();
    AiboOps.toast(msg);
  }
  if (op === "confirm-toast") {
    e.preventDefault();
    AiboOps.confirmOp(msg, function () {
      AiboOps.toast(t.getAttribute("data-ok") || "已完成");
      if (t.getAttribute("data-remove-row") === "1") {
        var tr = t.closest("tr");
        if (tr) tr.remove();
      }
    });
  }
  if (op === "confirm-delete") {
    e.preventDefault();
    var orders = parseInt(t.getAttribute("data-orders") || "0", 10);
    if (orders > 0) {
      AiboOps.toast("该商务已关联 " + orders + " 单订单，无法删除，请改用停用");
      return;
    }
    AiboOps.confirmOp(t.getAttribute("data-msg") || "确认删除？", function () {
      AiboOps.toast(t.getAttribute("data-ok") || "已删除");
      var tr = t.closest("tr");
      if (tr) tr.remove();
    });
  }
});

(function () {
  var iconUser = '<svg viewBox="0 0 24 24"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>';
  var iconSwitch = '<svg viewBox="0 0 24 24"><path d="M16 3h5v5"/><path d="M8 21H3v-5"/><path d="M21 8l-7 7-4-4"/><path d="M3 16l7-7 4 4"/></svg>';
  var iconLogout = '<svg viewBox="0 0 24 24"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></svg>';

  document.querySelectorAll(".topbar-user").forEach(function (userEl) {
    if (userEl.querySelector(".topbar-user-menu")) return;
    var avatar = userEl.querySelector(".topbar-avatar");
    if (!avatar) return;

    var menu = document.createElement("div");
    menu.className = "topbar-user-menu";

    var btn = document.createElement("button");
    btn.type = "button";
    btn.className = "topbar-avatar";
    btn.textContent = (avatar.textContent || "CY").trim();
    btn.setAttribute("aria-label", "账户菜单");
    btn.setAttribute("aria-haspopup", "true");

    var dropdown = document.createElement("div");
    dropdown.className = "topbar-dropdown";
    dropdown.setAttribute("role", "menu");
    dropdown.innerHTML =
      '<a href="#" role="menuitem" data-op="toast" data-msg="个人信息（演示）">' + iconUser + "个人信息</a>" +
      '<a href="login.html" role="menuitem">' + iconSwitch + "切换账号</a>" +
      '<div class="topbar-dropdown-divider" role="separator"></div>' +
      '<a href="login.html" role="menuitem" class="is-danger">' + iconLogout + "退出登录</a>";

    menu.appendChild(btn);
    menu.appendChild(dropdown);
    avatar.replaceWith(menu);
  });
})();
