/* ============================================================
   設計海報 · Poster Studio
   以 pdf-lib 直接繪製 A4 向量 PDF（文字可選取、可搜尋），
   並用 pdf.js 回渲成預覽。所有數字均取自產品 meta() 與主表 rows。
   ============================================================ */
(function () {
  'use strict';

  var PW = 595.28, PH = 841.89;          // A4 pt
  var M = 30;                             // 左右邊距
  var CW = PW - M * 2;

  var PDFLIB = 'https://cdn.jsdelivr.net/npm/pdf-lib@1.17.1/dist/pdf-lib.min.js';
  var FONTKIT = 'https://cdn.jsdelivr.net/npm/@pdf-lib/fontkit@1.1.1/dist/fontkit.umd.min.js';

  var C = {
    navy:   [11 / 255, 31 / 255, 58 / 255],
    blue:   [22 / 255, 49 / 255, 90 / 255],
    gold:   [201 / 255, 162 / 255, 75 / 255],
    goldD:  [150 / 255, 112 / 255, 42 / 255],
    ink:    [28 / 255, 43 / 255, 64 / 255],
    muted:  [93 / 255, 110 / 255, 134 / 255],
    soft:   [244 / 255, 246 / 255, 250 / 255],
    soft2:  [235 / 255, 240 / 255, 247 / 255],
    line:   [205 / 255, 214 / 255, 229 / 255],
    white:  [1, 1, 1]
  };

  var fontCache = null, lastBytes = null, lastBlobUrl = null, canvasFaces = null, canvasFacesKey = '', renderSeq = 0, timer = null, attaching = false;

  /* ---------- 小工具 ---------- */
  function bridge() { return window.StudioBridge || null; }
  function $(id) { return document.getElementById(id); }
  function T(s) { var b = bridge(); try { return b ? b.conv(String(s)) : String(s); } catch (e) { return String(s); } }
  function num(v) { var n = Number(v); return isFinite(n) ? n : 0; }
  function fmt(v) {
    var n = Math.round(num(v));
    var neg = n < 0; n = Math.abs(n);
    var s = String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
    return (neg ? '−' : '') + s;
  }
  function wan(v) { // 以「萬」表示的大字
    var n = num(v);
    if (Math.abs(n) >= 1e8) return (n / 1e8).toFixed(2) + ' 億';
    if (Math.abs(n) >= 1e4) return (n / 1e4).toFixed(1) + ' 萬';
    return fmt(n);
  }
  function roundRect(doc, x, y, w, h, r, opt) {
    var p = doc.drawRectangle(Object.assign({ x: x, y: y, width: w, height: h }, opt || {}));
    if (r) {
      // pdf-lib 無圓角，這裡用白色/同色小方塊疊角做出視覺圓角太繁複；
      // 改用極細邊框矩形（現代扁平風格已足夠俐落）。
    }
    return p;
  }
  function loadScriptOnce(src, globalName) {
    return new Promise(function (resolve, reject) {
      if (globalName && window[globalName]) return resolve();
      var sc = document.createElement('script');
      sc.src = src;
      sc.onload = function () { resolve(); };
      sc.onerror = function () { reject(new Error('無法載入 ' + src)); };
      document.head.appendChild(sc);
    });
  }
  async function ensureFonts() {
    var b = bridge();
    var sc = b && b.lang === 'sc';
    if (fontCache && fontCache.sc === sc) return fontCache;
    await Promise.all([loadScriptOnce(PDFLIB, 'PDFLib'), loadScriptOnce(FONTKIT, 'fontkit')]);
    if (!window.PDFLib || !window.fontkit) throw new Error('PDF 繪圖引擎載入失敗。');
    var base = window.location.href.replace(/[^/]*$/, '');
    async function grab(rel) {
      var r = await fetch(base + rel);
      if (!r.ok) throw new Error('找不到字體檔：' + rel);
      return new Uint8Array(await r.arrayBuffer());
    }
    var files = sc ? ['sans-regular-sc.ttf', 'sans-bold-sc.ttf', 'serif-bold-sc.ttf'] : ['sans-regular.ttf', 'sans-bold.ttf', 'serif-bold.ttf'];
    var parts = await Promise.all(files.map(function (rel) { return grab('assets/fonts/' + rel); }));
    fontCache = { sc: sc, PDFLib: window.PDFLib, fontkit: window.fontkit, regular: parts[0], bold: parts[1], serif: parts[2] };
    return fontCache;
  }

  /* ---------- 預覽用字型（Canvas） ---------- */
  async function ensureCanvasFaces() {
    var b = bridge();
    var sc = b && b.lang === 'sc';
    var key = sc ? 'sc' : 'tc';
    if (canvasFaces && canvasFacesKey === key) return canvasFaces;
    var base = window.location.href.replace(/[^/]*$/, '');
    var sfx = sc ? 'SC' : '';
    var files = sc ? ['sans-regular-sc.ttf', 'sans-bold-sc.ttf', 'serif-bold-sc.ttf'] : ['sans-regular.ttf', 'sans-bold.ttf', 'serif-bold.ttf'];
    var fams = { sans: 'PosterSans' + sfx, bold: 'PosterBold' + sfx, serif: 'PosterSerif' + sfx };
    var wts = { sans: '400', bold: '700', serif: '700' };
    for (var k in fams) {
      if (document.fonts && document.fonts.check('12px "' + fams[k] + '"')) continue;
      var ff = new FontFace(fams[k], 'url("' + base + 'assets/fonts/' + files[k === 'sans' ? 0 : k === 'bold' ? 1 : 2] + '")', { weight: wts[k] });
      await ff.load();
      document.fonts.add(ff);
    }
    canvasFaces = fams; canvasFacesKey = key;
    return canvasFaces;
  }
  function cssColor(v) {
    v = v || C.ink;
    if (typeof v === 'string') return v;
    if (v.length === 3) return 'rgb(' + Math.round(v[0] * 255) + ',' + Math.round(v[1] * 255) + ',' + Math.round(v[2] * 255) + ')';
    var r = typeof v.red === 'number' ? v.red : 0, g = typeof v.green === 'number' ? v.green : 0, b = typeof v.blue === 'number' ? v.blue : 0;
    return 'rgb(' + Math.round(r * 255) + ',' + Math.round(g * 255) + ',' + Math.round(b * 255) + ')';
  }
  function makeCanvasPage(cv, scale, faces) {
    var g = cv.getContext('2d');
    g.setTransform(scale, 0, 0, scale, 0, 0);
    g.fillStyle = '#ffffff'; g.fillRect(0, 0, PW, PH);
    g.textBaseline = 'alphabetic';
    return {
      drawText: function (str, o) {
        var k = (o.font && o.font._key) || 'sans';
        g.font = (o.size || 10) + 'px "' + (faces[k] || faces.sans) + '"';
        g.fillStyle = cssColor(o.color);
        g.fillText(str, o.x, PH - o.y);
      },
      drawRectangle: function (o) {
        var yy = PH - o.y - o.height;
        g.save();
        if (o.color) { g.globalAlpha = typeof o.opacity === 'number' ? o.opacity : 1; g.fillStyle = cssColor(o.color); g.fillRect(o.x, yy, o.width, o.height); }
        if (o.borderColor && o.borderWidth) { g.globalAlpha = 1; g.strokeStyle = cssColor(o.borderColor); g.lineWidth = o.borderWidth; g.strokeRect(o.x, yy, o.width, o.height); }
        g.restore();
      },
      drawLine: function (o) {
        g.save(); g.strokeStyle = cssColor(o.color); g.lineWidth = o.thickness || 0.6;
        g.beginPath(); g.moveTo(o.start.x, PH - o.start.y); g.lineTo(o.end.x, PH - o.end.y); g.stroke(); g.restore();
      }
    };
  }

  /* ---------- 版面繪字 ---------- */
  async function makeCtx(doc, fonts, fakePage) {
    var page = fakePage || doc.addPage([PW, PH]);
    var F = { sans: await doc.embedFont(fonts.regular, { subset: false }), bold: await doc.embedFont(fonts.bold, { subset: false }), serif: await doc.embedFont(fonts.serif, { subset: false }) };
    F.sans._key = 'sans'; F.bold._key = 'bold'; F.serif._key = 'serif';
    function col(v) { v = v || C.ink; return (window.PDFLib && v.length === 3) ? window.PDFLib.rgb(v[0], v[1], v[2]) : v; }
    function tw(text, font, size) { try { return font.widthOfTextAtSize(text, size); } catch (e) { return text.length * size; } }
    function text(str, x, yTop, o) {
      o = o || {};
      str = T(str);
      var size = o.size || 10, font = F[o.font || 'sans'];
      var maxW = o.maxW || 0;
      if (maxW && tw(str, font, size) > maxW) {
        var ratio = maxW / tw(str, font, size);
        size = Math.max(o.minSize || 6, size * ratio);
      }
      if (o.shrinkToFit && maxW) {
        while (tw(str, font, size) > maxW && size > (o.minSize || 6)) size -= 0.25;
      }
      var w = tw(str, font, size);
      var px = x;
      if (o.align === 'right') px = x - w;
      else if (o.align === 'center') px = x - w / 2;
      page.drawText(str, { x: px, y: PH - yTop - size * 0.86, size: size, font: font, color: col(o.color || C.ink) });
      return w;
    }
    function rect(x, yTop, w, h, o) {
      page.drawRectangle({ x: x, y: PH - yTop - h, width: w, height: h, color: col(o.color || C.soft), borderColor: (o.border ? col(o.border) : undefined), borderWidth: o.borderWidth || 0, opacity: o.opacity });
    }
    function line(x1, yTop, x2, o) {
      page.drawLine({ start: { x: x1, y: PH - yTop }, end: { x: x2, y: PH - yTop }, thickness: (o && o.w) || 0.6, color: col((o && o.color) || C.line) });
    }
    function wrap(str, font, size, maxW) {
      str = T(str);
      var out = [], cur = '';
      for (var i = 0; i < str.length; i++) {
        var ch = str[i];
        if (ch === '\n') { out.push(cur); cur = ''; continue; }
        if (tw(cur + ch, font, size) > maxW && cur) { out.push(cur); cur = ch; } else cur += ch;
      }
      if (cur) out.push(cur);
      return out;
    }
    return { page: page, F: F, tw: tw, text: text, rect: rect, line: line, wrap: wrap };
  }

  function sectionHead(c, n, title, y, right) {
    c.rect(M, y - 1, 17, 17, { color: C.navy });
    c.text(String(n), M + 8.5, y + 1.6, { font: 'serif', size: 10, color: C.white, align: 'center' });
    c.text(title, M + 25, y, { font: 'serif', size: 13.5, color: C.navy });
    if (right) c.text(right, PW - M, y + 2.5, { size: 7.5, color: C.muted, align: 'right' });
    return y + 24;
  }

  /* ---------- 收集資料 ---------- */
  function collect(ctx) {
    var m = ctx.meta || {}, cur = m.currency || '';
    var selected = Array.from(ctx.selected || []).map(Number).filter(function (n) { return n > 0; }).sort(function (a, b) { return a - b; });
    var byYear = {};
    (ctx.rows || []).forEach(function (r) { byYear[r.year] = r; });
    var picks = selected.map(function (y) { return byYear[y]; }).filter(Boolean);
    if (!picks.length) { // 未選年度時預設取 10 年倍數
      picks = (ctx.rows || []).filter(function (r) { return r.year % 10 === 0; });
      if (!picks.length) picks = (ctx.rows || []).slice(-6);
    }
    var total = num(m.total);
    if (!total && ctx.rows && ctx.rows.length) total = num(ctx.rows[ctx.rows.length - 1].premium);
    var first = ctx.rows && ctx.rows[0];
    var payMode = m.payMode || '';
    var mterm = payMode.match(/(\d+)\s*年繳費/);
    var term = mterm ? parseInt(mterm[1], 10) : (m.total && first ? (num(first.premium) && num(first.premium) < total ? -1 : 1) : 1);
    if (term === -1) { // 從 premium 變化推年期
      term = 0; var lastPrem = 0;
      for (var i = 0; i < ctx.rows.length; i++) { if (num(ctx.rows[i].premium) > lastPrem) { lastPrem = num(ctx.rows[i].premium); term = ctx.rows[i].year; } else break; }
      if (!term) term = 1;
    }
    var annual = term > 1 ? (first ? num(first.premium) : total / term) : total;
    var fx = num(ctx.fx || 6.7) || 6.7;
    var age = num(ctx.age || 0);
    var wRows = (m.wRows || []).filter(function (r) { return num(r.w) > 0; });
    var hasW = wRows.length > 0 && num(m.wAmount) > 0;
    var wEnd = hasW ? wRows[wRows.length - 1] : null;
    return {
      m: m, cur: cur, rows: ctx.rows || [], picks: picks, total: total, term: term, annual: annual,
      payMode: payMode, fx: fx, age: age, hasW: hasW, wRows: wRows, wEnd: wEnd,
      wStartYear: num(m.wStartYear), wStartAge: num(m.wStartAge), wEndYear: num(m.wEndYear), wEndAge: num(m.wEndAge),
      wYears: num(m.wYears), wAmount: num(m.wAmount), wTotalOut: num(m.wTotalOut), wBalance: num(m.wBalance), wNet: num(m.wNet),
      title: ctx.title || '方案摘要', product: ctx.product || '', ageText: num(m.age) || (ctx.rows && ctx.rows[0] ? (ctx.rows[0].age - ctx.rows[0].year) : 0)
    };
  }

  /* ---------- 主繪圖 ---------- */
  async function buildPdfDoc(ctx, fakePage) {
    var fonts = await ensureFonts();
    var Lib = fonts.PDFLib;
    var doc = await Lib.PDFDocument.create();
    doc.registerFontkit(fonts.fontkit);
    var c = await makeCtx(doc, fonts, fakePage);
    var d = collect(ctx);
    var cur = d.cur || '';
    var y = 24;

    /* ---- Header ---- */
    c.rect(0, 0, PW, 5, { color: C.navy });
    c.rect(0, 5, PW, 2.2, { color: C.gold });
    c.text('POLICY SUMMARY', M, 20, { size: 7.5, color: C.goldD });
    c.text(d.title, M, 33, { font: 'serif', size: 28, color: C.navy, maxW: CW * 0.5 });
    if (d.product && d.product !== d.title) {
      c.text(d.product, PW - M, 34, { size: 10.5, color: C.blue, align: 'right', maxW: CW * 0.48 });
    }
    var sub = [d.payMode, d.ageText ? '投保年齡 ' + d.ageText + ' 歲' : '', cur ? '保單貨幣 ' + cur : ''].filter(Boolean).join('　·　');
    if (sub) c.text(sub, PW - M, 48, { size: 7.5, color: C.muted, align: 'right' });
    c.line(M, 66, PW - M, { w: 1.2, color: C.gold });
    y = 80;

    /* ---- 一、繳費方案 ---- */
    y = sectionHead(c, 1, '繳費方案', y);
    var cols = 3, gap = 10, cw = (CW - gap * (cols - 1)) / cols, ch = 58;
    var prem = [
      { l: '每年保費', v: fmt(d.annual) + ' ' + cur, s: d.term > 1 ? '約 ' + fmt(d.annual * d.fx) + ' 人民幣' : '一次過繳付' },
      { l: '繳費年期', v: d.term > 1 ? d.term + ' 年' : '整付', s: d.term > 1 ? '期滿無需再繳' : '一次繳清' },
      { l: '總繳保費', v: fmt(d.total) + ' ' + cur, s: '約 ' + fmt(d.total * d.fx) + ' 人民幣' }
    ];
    prem.forEach(function (it, i) {
      var x = M + i * (cw + gap);
      c.rect(x, y, cw, ch, { color: C.soft, border: C.line, borderWidth: 0.5 });
      c.rect(x, y, 2.4, ch, { color: C.gold });
      c.text(it.l, x + 12, y + 9, { size: 8, color: C.muted });
      c.text(it.v, x + 12, y + 22, { font: 'bold', size: 15, color: C.navy, maxW: cw - 20, shrinkToFit: true, minSize: 9 });
      c.text(it.s, x + 12, y + 43, { size: 7.2, color: C.muted });
    });
    y += ch + 16;

    /* ---- 二、不提取方案 ---- */
    y = sectionHead(c, 2, cur ? '不提取方案（帳戶價值）' : '不提取方案（退保發還金額總額）', y);

    // 先計算後面段塊高度，決定此表行高
    var sec3H = d.hasW ? 128 : 46;
    var sec4H = 118;
    var footerH = 50;
    var avail = PH - footerH - (y + 22) - 14 - (22 + sec3H) - 14 - (22 + sec4H) - 6;
    var nRows = d.picks.length;
    var rowH = Math.max(15, Math.min(24, Math.floor(avail / Math.max(1, nRows))));

    // 表頭
    c.rect(M, y, CW, 22, { color: C.navy });
    c.text('保單年度', M + 10, y + 6.5, { font: 'bold', size: 8.2, color: C.white });
    c.text('年齡', M + 96, y + 6.5, { font: 'bold', size: 8.2, color: C.white });
    var colA = M + CW * 0.44, colB = PW - M - 10;
    c.text(cur ? '帳戶價值（' + cur + '）' : '退保發還總額（' + cur + '）', colA + 62, y + 6.5, { font: 'bold', size: 8.2, color: C.white });
    c.text('折合人民幣', colB, y + 6.5, { font: 'bold', size: 8.2, color: C.white, align: 'right' });
    y += 22;
    if (!nRows) {
      c.rect(M, y, CW, 26, { color: C.white, border: C.line, borderWidth: 0.5 });
      c.text('未有可顯示的年度，請在左側選擇年度。', M + 10, y + 8, { size: 8.5, color: C.muted });
      y += 26;
    }
    var fs = Math.max(7.6, Math.min(10, rowH * 0.48));
    d.picks.forEach(function (r, idx) {
      var bg = idx % 2 ? C.soft : C.white;
      c.rect(M, y, CW, rowH, { color: bg });
      var ty = y + (rowH - fs) / 2 - 0.6;
      c.text('第 ' + r.year + ' 年', M + 10, ty, { font: 'bold', size: fs, color: C.navy });
      c.text((num(r.age) || '—') + ' 歲', M + 96, ty, { size: fs - 0.6, color: C.muted });
      c.text(fmt(r.cash) || '—', colA + 62, ty, { font: 'bold', size: fs, color: C.blue });
      c.text(fmt(num(r.cash) * d.fx), colB, ty, { size: fs, color: C.ink, align: 'right' });
      c.line(M, y + rowH, PW - M, { w: 0.35, color: C.line });
      y += rowH;
    });
    y += 16;

    /* ---- 三、提取方案 ---- */
    y = sectionHead(c, 3, '提取方案', y);
    if (!d.hasW) {
      c.rect(M, y, CW, 38, { color: C.soft, border: C.line, borderWidth: 0.5 });
      c.text('此計劃書未載有現金提取示例，或未能自動讀取。', M + 12, y + 14, { size: 8.5, color: C.muted });
      y += 38 + 14;
    } else {
      var wgap = 10, wcols = 3, wcw = (CW - wgap * (wcols - 1)) / wcols;
      var stage = [
        { t: '提取安排', lines: [
            '第 ' + d.wStartYear + ' 年（' + d.wStartAge + ' 歲）起，每年提取 ' + fmt(d.wAmount) + ' ' + cur,
            '提取至第 ' + d.wEndYear + ' 年（' + d.wEndAge + ' 歲），共 ' + d.wYears + ' 年',
            '累計提取 ' + fmt(d.wTotalOut) + ' ' + cur
          ], note: '約 ' + fmt(d.wTotalOut * d.fx) + ' 人民幣', gold: true },
        { t: '提取後結餘', lines: [
            '第 ' + d.wEndYear + ' 年（' + d.wEndAge + ' 歲）退保發還總額',
            fmt(d.wBalance) + ' ' + cur,
            '本金已取回，帳戶仍有結餘'
          ], note: '約 ' + fmt(d.wBalance * d.fx) + ' 人民幣', big: 2 },
        { t: '提取後淨收益', lines: [
            '結餘 ＋ 累計提取 － 總保費',
            fmt(d.wNet) + ' ' + cur,
            '已扣除總保費 ' + fmt(d.total) + ' ' + cur
          ], note: '約 ' + fmt(d.wNet * d.fx) + ' 人民幣', big: 2, gold: true }
      ];
      stage.forEach(function (st, i) {
        var x = M + i * (wcw + wgap);
        c.rect(x, y, wcw, 112, { color: i === 0 ? C.soft : C.white, border: C.line, borderWidth: 0.7 });
        c.rect(x, y, wcw, 3, { color: i === 0 ? C.navy : C.gold });
        c.text(st.t, x + 11, y + 12, { font: 'bold', size: 10.5, color: C.navy });
        if (st.big) {
          c.text('· ' + st.lines[0], x + 11, y + 28, { size: 7.6, color: C.ink, maxW: wcw - 20, shrinkToFit: true, minSize: 6.5 });
          c.text(st.lines[1], x + 11, y + 40, { font: 'bold', size: 13.5, color: st.gold ? C.goldD : C.blue, maxW: wcw - 22, shrinkToFit: true, minSize: 8 });
          c.text('· ' + st.lines[2], x + 11, y + 63, { size: 7.6, color: C.ink, maxW: wcw - 20, shrinkToFit: true, minSize: 6.5 });
        } else {
          st.lines.forEach(function (ln, k) {
            c.text('· ' + ln, x + 11, y + 29 + k * 17.5, { size: 7.6, color: C.ink, maxW: wcw - 20, shrinkToFit: true, minSize: 6.5 });
          });
        }
        c.text(st.note, x + 11, y + 92, { size: 8.4, color: C.goldD, font: 'bold' });
      });
      y += 112 + 16;
    }

    /* ---- 四、預期總收益 ---- */
    y = sectionHead(c, 4, '預期總收益', y);
    var cash = d.hasW ? d.wBalance : num(d.picks.length ? d.picks[d.picks.length - 1].cash : 0);
    var ageShow = d.age || d.wEndAge || (d.picks.length ? num(d.picks[d.picks.length - 1].age) : 0);
    var net = d.hasW ? d.wNet : num(cash) - d.total;
    var totalOut = d.hasW ? d.wTotalOut : 0;

    c.rect(M, y, CW, 104, { color: C.soft, border: C.line, borderWidth: 0.8 });
    c.rect(M, y, 4, 104, { color: C.gold });

    var lx = M + 18, rw = 176, rx = PW - M - rw - 10;
    c.text(ageShow + ' 歲預期淨收益（' + cur + '）', lx, y + 11, { size: 8.6, color: C.muted });
    c.text(wan(net) + (String(wan(net)).indexOf('萬') < 0 && String(wan(net)).indexOf('億') < 0 ? ' ' + cur : ''), lx, y + 24, { font: 'serif', size: 25, color: C.navy, maxW: rx - lx - 8, shrinkToFit: true, minSize: 12 });
    c.text('≈ ' + wan(net * d.fx) + '人民幣', lx, y + 57, { font: 'bold', size: 13, color: C.goldD, maxW: rx - lx - 8, shrinkToFit: true, minSize: 8 });
    c.text('已扣除總保費 ' + fmt(d.total) + ' ' + cur + '（' + fmt(d.annual) + ' × ' + (d.term > 1 ? d.term + ' 年' : '1 次') + '）', lx, y + 82, { size: 7.3, color: C.muted, maxW: rx - lx - 8, shrinkToFit: true, minSize: 5.5 });

    // 右側小卡
    c.rect(rx, y + 8, rw, 88, { color: C.white, border: C.line, borderWidth: 0.5 });
    var rows4 = [
      [ageShow + ' 歲結餘', fmt(cash)],
      ['累計提取', '+' + fmt(totalOut)],
      ['減：總保費', '−' + fmt(d.total)]
    ];
    rows4.forEach(function (r, i) {
      c.text(r[0], rx + 10, y + 17 + i * 20, { size: 7.8, color: C.muted });
      c.text(r[1] + ' ' + cur, rx + rw - 10, y + 17 + i * 20, { size: 8.6, color: C.ink, font: 'bold', align: 'right', maxW: 96, shrinkToFit: true, minSize: 6 });
    });
    c.line(rx + 10, y + 78, rx + rw - 10, { w: 0.6, color: C.gold });
    c.text('淨收益合計', rx + 10, y + 84, { size: 8, color: C.navy, font: 'bold' });
    c.text(fmt(net) + ' ' + cur, rx + rw - 10, y + 84, { size: 9.2, color: C.goldD, font: 'bold', align: 'right', maxW: 98, shrinkToFit: true, minSize: 6.5 });

    /* ---- Footer ---- */
    var fy = PH - 46;
    c.line(M, fy, PW - M, { w: 1, color: C.gold });
    var disc = '※ 本表格只供資料整理及展示，自動解析結果、非保證金額及固定方案特點須核對原文件，一切以正式計劃書及保單條款為準。';
    var lines = c.wrap(disc, c.F.sans, 6.4, CW);
    lines.forEach(function (ln, i) { c.text(ln, M, fy + 5 + i * 8.2, { size: 6.4, color: C.muted }); });
    if (d.fx) c.text('註：人民幣折算按 1 ' + cur + ' ≈ ' + d.fx + ' 人民幣計，僅供參考。', M, fy + 5 + lines.length * 8.2, { size: 6.2, color: C.muted });

    return doc;
  }

  /* ---------- 取得當下狀態 ---------- */
  function getCtx() {
    var b = bridge();
    if (!b || !b.state || !b.state.rows || !b.state.rows.length) return null;
    var product = b.product;
    var posterTitle = $('posterTitle') ? $('posterTitle').value.trim() : '';
    return {
      meta: b.state.meta || {}, rows: b.state.rows, selected: b.state.selected,
      product: product ? (product.name || '') : '',
      title: (posterTitle && (!product || posterTitle !== product.title)) ? posterTitle : '方案摘要',
      fx: num($('posterFx') && $('posterFx').value || 6.7),
      age: num($('posterAge') && $('posterAge').value || 0)
    };
  }

  /* ---------- 預覽 ---------- */
  async function renderPreview() {
    var b = bridge();
    if (!b) return;
    var host = $('previewPages');
    if (!host) return;
    if (b.pages !== 'poster') return;
    var seq = ++renderSeq;
    var ctx = getCtx();
    if (!ctx) {
      host.innerHTML = '<div class="poster-preview" style="padding:28px;color:#5d6e86;font-family:inherit">請先上載計劃書 PDF。</div>';
      return;
    }
    host.innerHTML = '<div class="poster-preview" style="padding:28px;color:#5d6e86">正在生成向量海報預覽…</div>';
    try {
      var faces = await ensureCanvasFaces();
      var cssW = Math.min(900, Math.max(360, host.clientWidth ? host.clientWidth - 2 : 720));
      var dpr = Math.max(1, Math.min(2.5, window.devicePixelRatio || 1));
      var cv = document.createElement('canvas');
      cv.width = Math.round(cssW * dpr); cv.height = Math.round(cv.width * PH / PW);
      await buildPdfDoc(ctx, makeCanvasPage(cv, cv.width / PW, faces));
      if (seq !== renderSeq) return;
      host.innerHTML = '';
      var wrapEl = document.createElement('div');
      wrapEl.className = 'poster-preview';
      cv.style.width = '100%'; cv.style.height = 'auto'; cv.style.display = 'block';
      cv.style.maxWidth = Math.round(cssW) + 'px'; cv.style.margin = '0 auto';
      wrapEl.appendChild(cv);
      host.appendChild(wrapEl);
      b.setPreviewValid(true);
      b.sync();
      // 背景生成真正 PDF 位元組，不阻塞預覽
      lastBytes = null;
      setTimeout(function () {
        buildPdfDoc(ctx).then(function (doc) { return doc.save(); }).then(function (bytes) { lastBytes = bytes; }).catch(function () {});
      }, 120);
    } catch (e) {
      if (seq !== renderSeq) return;
      host.innerHTML = '<div class="poster-preview" style="padding:28px;color:#b3261e">海報生成失敗：' + String(e.message || e) + '</div>';
      b.setPreviewValid(false);
      b.sync();
    }
  }

  /* ---------- PDF 下載 ---------- */
  async function download() {
    var b = bridge();
    if (!b) return;
    var ctx = getCtx();
    if (!ctx) { b.message('請先上載計劃書 PDF。', true); return; }
    try {
      b.setBusy(true);
      var doc = await buildPdfDoc(ctx);
      var bytes = await doc.save();
      var blob = new Blob([bytes], { type: 'application/pdf' });
      if (lastBlobUrl) URL.revokeObjectURL(lastBlobUrl);
      var url = URL.createObjectURL(blob);
      lastBlobUrl = url;
      var a = document.createElement('a');
      a.href = url;
      a.download = (b.safeFilename ? b.safeFilename() : 'summary') + '_' + T('方案摘要') + '_A4.pdf';
      document.body.appendChild(a); a.click(); a.remove();
      b.message('已下載 A4 向量 PDF 海報（文字可選取）。');
      setTimeout(function () { URL.revokeObjectURL(url); lastBlobUrl = null; }, 60000);
    } catch (e) {
      b.message('匯出失敗：' + String(e.message || e), true);
    } finally {
      b.setBusy(false);
    }
  }

  /* ---------- 模式切換 ---------- */
  function isPoster() { var b = bridge(); return b && b.pages === 'poster'; }

  function syncState() {
    var on = isPoster();
    var pm = $('paperMode');
    if (pm) {
      pm.classList.toggle('disabled', on);
      pm.querySelectorAll('button').forEach(function (b) {
        var isA3 = (b.dataset && b.dataset.paper === 'A3') || /A3/.test(b.textContent);
        if (on) { b._prevDisabled = !!b.disabled; b.disabled = true; if (isA3) b.classList.remove('active'); }
        else if (b._prevDisabled !== undefined) { b.disabled = b._prevDisabled; }
      });
    }
    var po = $('posterOpts'); if (po) { po.hidden = !on; }
    if (on) {
      var eb = $('excelButton'); if (eb) eb.disabled = true;
    }
  }

  /* ---------- 延遲重繪 ---------- */
  function schedule(ms) {
    clearTimeout(timer);
    timer = setTimeout(function () {
      if (isPoster()) {
        var b = bridge();
        if (b) { b.setPreviewValid(false); }
        renderPreview().then(function () { if (b) b.sync(); });
      }
    }, ms || 180);
  }

  function attach() {
    if (attaching) return; attaching = true;
    // 切換海報模式按鈕
    document.addEventListener('click', function (ev) {
      var t = ev.target;
      var btn = t && t.closest ? t.closest('#pageMode button') : null;
      if (btn) { setTimeout(function () { syncState(); if (isPoster()) schedule(60); else { /* 由主程式 renderPreview 接管 */ } }, 0); }
    }, true);
    // 年度勾選
    document.addEventListener('change', function (ev) {
      if (!isPoster()) return;
      if (ev.target && ev.target.matches && ev.target.matches('#yearList input[type=checkbox], #yearMode input, #keyInput')) schedule(320);
    }, true);
    // 標題
    var pt = $('posterTitle');
    if (pt) pt.addEventListener('input', function () { if (isPoster()) schedule(520); });
    var fx = $('posterFx'); if (fx) fx.addEventListener('input', function () { if (isPoster()) schedule(520); });
    var ag = $('posterAge'); if (ag) ag.addEventListener('input', function () { if (isPoster()) schedule(520); });
    var dl = $('pdfButton');
    if (dl) dl.addEventListener('click', function (ev) {
      if (!isPoster()) return;
      ev.stopImmediatePropagation();
      ev.preventDefault();
      download();
    }, true);
    window.addEventListener('resize', function () { if (isPoster()) schedule(300); });
  }

  async function init() {
    attach();
    // 預填設定
    var ag = $('posterAge');
    var b = bridge();
    try {
      if (b && b.state && b.state.meta && b.state.meta.age && ag && !ag.value) ag.value = b.state.meta.age;
    } catch (e) {}
  }

  window.PosterStudio = {
    renderPreview: renderPreview,
    schedule: schedule,
    syncState: syncState,
    download: download,
    isActive: isPoster,
    getBytes: function () { return lastBytes; },
    init: init
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
