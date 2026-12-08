/* 環宇盈活／財富盈活：產品設定檔（含專屬海報主題、方案摘要、現金提取方案） */
(function () {
  const { normalize, parseNumber } = window.StudioHelpers;
  const T = '.sheet.t-huanyu';

  /* ===== 專屬主題：深海藍綠 + 香檳金 ===== */
  const CSS = `
  .sheet.t-huanyu{
    --navy:#062b36;--blue:#0c4a5a;--gold:#c8a45c;--gold-dark:#9a7731;--gold-soft:#ecd79f;
    --ink:#17313a;--muted:#587079;--line:#c7dadd;
  }
  .sheet.t-huanyu::before{height:10px;background:linear-gradient(90deg,#041f28 0%,#0c4a5a 55%,#c8a45c 100%)}
  .sheet.t-huanyu .hero{
    position:relative;overflow:hidden;
    background:linear-gradient(118deg,#041f28 0%,#0a3f4e 58%,#126a7c 100%);
    border-bottom:3px solid #c8a45c;
  }
  .sheet.t-huanyu .hero::before{
    content:"";position:absolute;right:-70px;top:-110px;width:300px;height:300px;
    border-radius:50%;border:1px solid rgba(236,215,159,.38);
  }
  .sheet.t-huanyu .hero::after{
    content:"";position:absolute;right:-20px;top:-60px;width:200px;height:200px;
    border-radius:50%;border:1px solid rgba(236,215,159,.22);
  }
  .sheet.t-huanyu .hero-main,.sheet.t-huanyu .hero aside{position:relative;z-index:1}
  .sheet.t-huanyu .hero h1{letter-spacing:9px}
  .sheet.t-huanyu .section{border-color:#a9c4c9}
  .sheet.t-huanyu .section-head{background:linear-gradient(90deg,#062b36,#0c4a5a)}
  .sheet.t-huanyu .benefit th{background:#0c4a5a;border-bottom-color:#062b36}
  .sheet.t-huanyu .benefit .age{background:#e2eff1}
  .sheet.t-huanyu .benefit tbody tr:nth-child(even) td:not(.age):not(.multi){background:#f2f8f9}
  .sheet.t-huanyu .last-row td{background:#d3e7ea!important}
  .sheet.t-huanyu .basic-grid{background:#f2f8f9;border-color:#c7dadd}
  .sheet.t-huanyu .bcell{background:#f2f8f9;border-bottom-color:#c7dadd}
  .sheet.t-huanyu .bcell:nth-child(odd){border-right-color:#c7dadd}
  .sheet.t-huanyu .bcell.total{background:linear-gradient(90deg,#fbf3de,#f3e1b4)}
  .sheet.t-huanyu .feature-row{background:#eef6f7}
  .sheet.t-huanyu .feature-row:nth-child(even){background:#e2eff1}
  .sheet.t-huanyu .footer{color:#3d5a63}
  `;

  /* ===== 方案摘要區塊樣式 ===== */
  const CSS2 = `
  ${T} .sum{padding:14px 16px 16px;background:#f4f9fa}
  ${T} .sum-block{margin-top:14px}
  ${T} .sum-block:first-child{margin-top:0}
  ${T} .sum-title{display:flex;align-items:center;gap:9px;margin-bottom:8px;font-family:var(--serif);font-size:14px;font-weight:900;color:#062b36;letter-spacing:2px}
  ${T} .sum-title i{font-style:normal;display:inline-block;min-width:26px;padding:3px 0;text-align:center;border-radius:6px;background:#0c4a5a;color:#ecd79f;font-size:13px;letter-spacing:0}
  ${T} .sum-title small{margin-left:auto;font-size:9px;font-weight:600;color:#587079;letter-spacing:0;text-align:right}
  ${T} .sum-sub{margin:10px 0 5px;font-size:11px;font-weight:800;color:#9a7731;letter-spacing:1px}
  ${T} .sum-cards{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}
  ${T} .sum-cards.c2{grid-template-columns:repeat(2,1fr)}
  ${T} .sum-card{padding:9px 11px;background:#fff;border:1px solid #c7dadd;border-left:3px solid #c8a45c;border-radius:6px}
  ${T} .sum-card small{display:block;font-size:10px;font-weight:700;color:#587079;line-height:1.4}
  ${T} .sum-card b{display:block;margin-top:3px;font-size:16px;font-weight:900;color:#062b36;line-height:1.3}
  ${T} .sum-card.gold{background:linear-gradient(90deg,#fbf3de,#f3e1b4);border-color:#e0c681;border-left-color:#9a7731}
  ${T} .sum-card.gold b{color:#7a4a0c}
  ${T} .sum-lines{display:grid;grid-template-columns:repeat(2,1fr);gap:6px 10px}
  ${T} .sum-line{display:flex;justify-content:space-between;align-items:center;gap:8px;padding:7px 11px;background:#fff;border:1px solid #c7dadd;border-radius:6px}
  ${T} .sum-line span{font-size:11px;font-weight:700;color:#17313a}
  ${T} .sum-line em{font-style:normal;margin-left:6px;font-size:10px;color:#587079;font-weight:600}
  ${T} .sum-line b{font-size:14px;font-weight:900;color:#062b36}
  ${T} .sum-formula{display:flex;align-items:stretch;gap:6px}
  ${T} .sum-formula .sum-card{flex:1;min-width:0}
  ${T} .sum-op{flex:none;align-self:center;font-size:20px;font-weight:900;color:#9a7731}
  ${T} .sum-note{margin-top:7px;font-size:10px;line-height:1.7;color:#587079}
  ${T} .sum-warn{margin-top:8px;padding:7px 11px;font-size:10px;line-height:1.7;color:#8a2a25;background:#fdeeee;border:1px solid #f1d7d4;border-radius:6px}
  ${T}.big .sum-title{font-size:19px}
  ${T}.big .sum-title i{font-size:16px;min-width:32px}
  ${T}.big .sum-title small{font-size:12px}
  ${T}.big .sum-sub{font-size:14px}
  ${T}.big .sum-card small{font-size:13px}
  ${T}.big .sum-card b{font-size:21px}
  ${T}.big .sum-line span{font-size:15px}
  ${T}.big .sum-line em{font-size:13px}
  ${T}.big .sum-line b{font-size:18px}
  ${T}.big .sum-op{font-size:26px}
  ${T}.big .sum-note,${T}.big .sum-warn{font-size:13px}
  `;

  if (!document.getElementById('theme-huanyu')) {
    const style = document.createElement('style');
    style.id = 'theme-huanyu';
    style.textContent = CSS + CSS2;
    document.head.appendChild(style);
  }

  /* ===================================================================
     現金提取舉例：從 PDF 讀取，並用主表交叉驗證，驗證不過就不顯示
     =================================================================== */
  function extractWithdraw(pdfPages, rows) {
    const byYear = new Map(rows.map(r => [r.year, r]));
    const offset = rows[0].age - rows[0].year;
    const KEY = '現金提取後之退保發還金額';
    const pages = pdfPages.filter(p => p.normalized.includes(KEY));
    if (!pages.length) {
      return { note: '未找到「現金提取舉例」頁，提取方案區塊已隱藏。' };
