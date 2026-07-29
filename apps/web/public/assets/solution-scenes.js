/**
 * 行业方案 · 场景占位图（首页 / 列表 / 详情共用）
 */
(function (global) {
  'use strict';

  var CATEGORY_ALIAS = {
    '校园云打印': '智慧教育',
    '分支机构部署': '企业办公',
    '分支机构': '企业办公',
    '文印中心': '企业办公',
    '数字政府': '政务机关',
    '智慧制造': '生产制造',
    '零售物流': '连锁零售'
  };

  var SCENES = {
    '全场景': '<ellipse cx="140" cy="200" rx="110" ry="18" fill="rgba(232,93,4,0.12)"/><rect x="48" y="108" width="88" height="58" rx="6" fill="rgba(255,255,255,0.55)" stroke="rgba(232,93,4,0.25)" stroke-width="1.5"/><rect x="56" y="116" width="72" height="40" rx="3" fill="rgba(232,93,4,0.15)"/><rect x="148" y="92" width="96" height="74" rx="6" fill="rgba(255,255,255,0.7)" stroke="rgba(232,93,4,0.28)" stroke-width="1.5"/><rect x="156" y="100" width="80" height="50" rx="3" fill="rgba(232,93,4,0.12)"/><rect x="178" y="166" width="36" height="6" rx="2" fill="rgba(232,93,4,0.2)"/><rect x="72" y="166" width="40" height="6" rx="2" fill="rgba(232,93,4,0.18)"/><circle cx="210" cy="72" r="22" fill="rgba(255,255,255,0.45)" stroke="rgba(232,93,4,0.2)" stroke-width="1.5"/><path d="M200 72h20M210 62v20" stroke="rgba(232,93,4,0.35)" stroke-width="2" stroke-linecap="round"/>',
    '智慧教育': '<ellipse cx="100" cy="108" rx="72" ry="10" fill="rgba(232,93,4,0.1)"/><rect x="28" y="36" width="88" height="58" rx="6" fill="rgba(255,255,255,0.6)" stroke="rgba(232,93,4,0.25)" stroke-width="1.5"/><rect x="36" y="44" width="72" height="38" rx="3" fill="rgba(232,93,4,0.12)"/><rect x="52" y="94" width="40" height="5" rx="2" fill="rgba(232,93,4,0.18)"/><rect x="126" y="52" width="36" height="8" rx="2" fill="rgba(255,255,255,0.7)" stroke="rgba(232,93,4,0.2)" stroke-width="1"/><rect x="126" y="64" width="36" height="8" rx="2" fill="rgba(255,255,255,0.55)" stroke="rgba(232,93,4,0.18)" stroke-width="1"/><rect x="126" y="76" width="28" height="8" rx="2" fill="rgba(255,255,255,0.45)" stroke="rgba(232,93,4,0.15)" stroke-width="1"/><path d="M148 28v12M142 34h12" stroke="rgba(232,93,4,0.4)" stroke-width="2" stroke-linecap="round"/>',
    '企业办公': '<ellipse cx="100" cy="108" rx="72" ry="10" fill="rgba(232,93,4,0.1)"/><rect x="20" y="48" width="72" height="48" rx="5" fill="rgba(255,255,255,0.65)" stroke="rgba(232,93,4,0.25)" stroke-width="1.5"/><rect x="28" y="56" width="56" height="32" rx="2" fill="rgba(232,93,4,0.1)"/><path d="M44 96h24" stroke="rgba(232,93,4,0.25)" stroke-width="3" stroke-linecap="round"/><rect x="104" y="32" width="76" height="58" rx="6" fill="rgba(255,255,255,0.7)" stroke="rgba(232,93,4,0.28)" stroke-width="1.5"/><rect x="112" y="40" width="60" height="38" rx="3" fill="rgba(232,93,4,0.12)"/><rect x="128" y="90" width="28" height="5" rx="2" fill="rgba(232,93,4,0.18)"/>',
    '医疗健康': '<ellipse cx="100" cy="108" rx="72" ry="10" fill="rgba(232,93,4,0.1)"/><rect x="34" y="34" width="88" height="60" rx="6" fill="rgba(255,255,255,0.65)" stroke="rgba(232,93,4,0.25)" stroke-width="1.5"/><rect x="42" y="42" width="72" height="40" rx="3" fill="rgba(232,93,4,0.1)"/><rect x="58" y="94" width="40" height="5" rx="2" fill="rgba(232,93,4,0.18)"/><circle cx="142" cy="52" r="20" fill="rgba(255,255,255,0.5)" stroke="rgba(232,93,4,0.22)" stroke-width="1.5"/><path d="M142 42v20M132 52h20" stroke="rgba(232,93,4,0.45)" stroke-width="2.5" stroke-linecap="round"/>',
    '生产制造': '<ellipse cx="100" cy="108" rx="72" ry="10" fill="rgba(232,93,4,0.1)"/><rect x="30" y="38" width="84" height="56" rx="6" fill="rgba(255,255,255,0.65)" stroke="rgba(232,93,4,0.25)" stroke-width="1.5"/><rect x="38" y="46" width="68" height="36" rx="3" fill="rgba(232,93,4,0.1)"/><rect x="54" y="94" width="36" height="5" rx="2" fill="rgba(232,93,4,0.18)"/><circle cx="142" cy="58" r="18" fill="none" stroke="rgba(232,93,4,0.35)" stroke-width="2"/><circle cx="142" cy="58" r="6" fill="rgba(232,93,4,0.2)"/><path d="M142 44v6M142 66v6M128 58h-6M156 58h6" stroke="rgba(232,93,4,0.35)" stroke-width="1.5" stroke-linecap="round"/>',
    '政务机关': '<ellipse cx="100" cy="108" rx="72" ry="10" fill="rgba(232,93,4,0.1)"/><rect x="32" y="40" width="80" height="54" rx="6" fill="rgba(255,255,255,0.65)" stroke="rgba(232,93,4,0.25)" stroke-width="1.5"/><rect x="40" y="48" width="64" height="34" rx="3" fill="rgba(232,93,4,0.1)"/><rect x="56" y="94" width="32" height="5" rx="2" fill="rgba(232,93,4,0.18)"/><path d="M130 78V48h8v30M138 48h16v8h-16M138 62h12v8h-12M138 76h8v8h-8" fill="rgba(255,255,255,0.55)" stroke="rgba(232,93,4,0.25)" stroke-width="1.2"/>',
    '连锁零售': '<ellipse cx="100" cy="108" rx="72" ry="10" fill="rgba(232,93,4,0.1)"/><rect x="24" y="44" width="56" height="48" rx="5" fill="rgba(255,255,255,0.65)" stroke="rgba(232,93,4,0.25)" stroke-width="1.5"/><rect x="32" y="52" width="40" height="28" rx="2" fill="rgba(232,93,4,0.1)"/><rect x="36" y="84" width="32" height="4" rx="2" fill="rgba(232,93,4,0.18)"/><rect x="92" y="36" width="64" height="56" rx="6" fill="rgba(255,255,255,0.7)" stroke="rgba(232,93,4,0.28)" stroke-width="1.5"/><rect x="100" y="44" width="48" height="32" rx="3" fill="rgba(232,93,4,0.12)"/><path d="M108 80h32M116 72v16" stroke="rgba(232,93,4,0.3)" stroke-width="1.5" stroke-linecap="round"/>'
  };

  var VIEWBOX = {
    sm: '0 0 200 120',
    md: '0 0 200 120',
    lg: '0 0 280 220'
  };

  function resolveCategory(cat) {
    if (!cat) return '全场景';
    return CATEGORY_ALIAS[cat] || cat;
  }

  function buildSvg(category, size) {
    var key = resolveCategory(category);
    var inner = SCENES[key] || SCENES['全场景'];
    var vb = VIEWBOX[size] || VIEWBOX.sm;
    return (
      '<svg class="solution-scene-art solution-scene-art--' + size + '" viewBox="' + vb + '" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">' +
      inner +
      '</svg>'
    );
  }

  function renderScene(el) {
    if (!el) return;
    var cat = el.getAttribute('data-solution-scene');
    var size = el.getAttribute('data-scene-size') || 'sm';
    var showHint = el.getAttribute('data-scene-hint') !== 'false';
    el.innerHTML = buildSvg(cat, size) + (showHint ? '<span class="solution-scene-hint">背景附加场景图片</span>' : '');
  }

  function initSolutionScenes(root) {
    (root || document).querySelectorAll('[data-solution-scene]').forEach(renderScene);
  }

  global.SolutionScenes = {
    init: initSolutionScenes,
    render: renderScene,
    resolveCategory: resolveCategory,
    buildSvg: buildSvg
  };
})(typeof window !== 'undefined' ? window : this);
