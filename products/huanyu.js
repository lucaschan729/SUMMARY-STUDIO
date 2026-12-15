/* 環宇盈活／財富盈活：產品設定檔（含現金提取方案） */
(function () {
  const { normalize, parseNumber } = window.StudioHelpers;
  const T = '.sheet.t-huanyu';

  const CSS = `
  ${T}{--navy:#062b36;--blue:#0c4a5a;--gold:#c8a45c;--gold-dark:#9a7731;--gold-soft:#ecd79f;--ink:#17313a;--muted:#587079;--line:#c7dadd}
  ${T}::before{height:10px;background:linear-gradient(90deg,#041f28 0%,#0c4a5a 55%,#c8a45c 100%)}
  ${T} .hero{position:relative;overflow:hidden;background:linear-gradient(118deg,#041f28 0%,#0a3f4e 58%,#126a7c 100%);border-bottom:3px solid #c8a45c}
  ${T} .hero::before{content:"";position:absolute;right:-70px;top:-110px;width:300px;height:300px;border-radius:50%;border:1px solid rgba(236,215,159,.38)}
  ${T} .hero::after{content:"";position:absolute;right:-20px;top:-60px;width:200px;height:200px;border-radius:50%;border:1px solid rgba(236,215,159,.22)}
  ${T} .hero-main,${T} .hero aside{position:relative;z-index:1}
  ${T} .hero h1{letter-spacing:9px}
  ${T} .section{border-color:#a9c4c9}
  ${T} .section-head{background:linear-gradient(90deg,#062b36,#0c4a5a)}
  ${T} .benefit th{background:#0c4a5a;border-bottom-color:#062b36}
  ${T} .benefit .age{background:#e2eff1}
  ${T} .benefit tbody tr:nth-child(even) td:not(.age):not(.multi){background:#f2f8f9}
  ${T} .last-row td{background:#d3e7ea!important}
  ${T} .basic-grid{background:#f2f8f9;border-color:#c7dadd}
  ${T} .bcell{background:#f2f8f9;border-bottom-color:#c7dadd}
  ${T} .bcell:nth-child(odd){border-right-color:#c7dadd}
  ${T} .bcell.total{background:linear-gradient(90deg,#fbf3de,#f3e1b4)}
  ${T} .feature-row{background:#eef6f7}
  ${T} .feature-row:nth-child(even){background:#e2eff1}
  ${T} .footer{color:#3d5a63}
  ${T} .sum{padding:14px 16px 16px;background:#f4f9fa}
  ${T} .sum-block{margin-top:14px}
  ${T} .sum-block:first-child{margin-top:0}
  ${T} .sum-title{display:flex;align-items:center;gap:9px;margin-bottom:8px;font-family:var(--serif);font-size:14px;font-weight:900;color:#062b36;letter-spacing:2px}
  ${T} .sum-title i{font-style:normal;min-width:26px;padding:3px 0;text-align:center;border-radius:6px;background:#0c4a5a;color:#ecd79f;font-size:13px;letter-spacing:0}
  ${T} .sum-sub{margin:10px 0 5px;font-size:11px;font-weight:800;color:#9a7731;letter-spacing:1px}
  ${T} .sum-cards{display:grid;grid-template-columns:repeat(2,1fr);gap:8px}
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
  ${T}.big .sum-title{font-size:19px}
  ${T}.big .sum-sub{font-size:14px}
  ${T}.big .sum-card small{font-size:13px}
  ${T}.big .sum-card b{font-size:21px}
  ${T}.big .sum-line span{font-size:15px}
  ${T}.big .sum-line em{font-size:13px}
  ${T}.big .sum-line b{font-size:18px}
  ${T}.big .sum-note{font-size:13px}
  `;
  if (!document.getElementById('theme-huanyu')) {
    const style = document.createElement('style');
    style.id = 'theme-huanyu';
    style.textContent = CSS;
    document.head.appendChild(style);
  }

  /* ===== 現金提取舉例：從 PDF 讀取，並用主表核對 ===== */
  function extra(pdfPages, rows) {
    const KEY = '現金提取後之退保發還金額';
    const pgs = pdfPages.filter(p => p.normalized.includes(KEY));
    if (!pgs.length) return { note: '未找到「現金提取舉例」頁，提取方案已隱藏。' };
    const mainBy = new Map(rows.map(r => [r.year, r]));
    const offset = rows[0].age - rows[0].year;
    const premium = rows[rows.length - 1].premium;

    const lines = [];
    pgs.forEach(p => {
      const its = [...p.items].sort((a, b) => a.y - b.y);
      let cur = null;
      its.forEach(it => {
        if (!cur || Math.abs(it.y - cur.y) > 3) { cur = { y: it.y, items: [] }; lines.push(cur); }
        cur.items.push(it);
      });
    });
    const mats = lines.map(l => l.items.sort((a, b) => a.x - b.x)
      .flatMap(i => i.s.split(/\s+/).map(parseNumber))
      .filter(v => v !== null)).filter(a => a.length >= 6);
    const fail = msg => ({
      note: msg, warn: true,
      detail: '提取表：' + mats.length + ' 行\n' + pgs.map(p => p.raw.slice(0, 1200)).join('\n---\n')
    });
    if (!mats.length) return fail('讀不到提取表的數字，提取方案已隱藏。');

    const cnt = {};
    mats.forEach(a => { cnt[a.length] = (cnt[a.length] || 0) + 1; });
    const n = +Object.keys(cnt).sort((a, b) => cnt[b] - cnt[a])[0];
    const M = mats.filter(a => a.length === n);

    /* 1) 找出「年度」與「年齡」欄 */
    let best = null;
    for (let a = 0; a < n; a++) {
      for (let b = 0; b < n; b++) {
        if (a === b) continue;
        const seen = new Map();
        M.forEach(v => {
          if (Number.isInteger(v[a]) && v[a] >= 1 && v[a] <= 120
            && v[b] - v[a] === offset && !seen.has(v[a])) seen.set(v[a], v);
        });
        if (seen.size >= 5 && (!best || seen.size > best.d.size)) best = { a, b, d: seen };
      }
    }
    if (!best) return fail('提取表的年度及年齡欄對不上主表，提取方案已隱藏。');
    const data = [...best.d.entries()].sort((x, y) => x[0] - y[0])
      .map(e => ({ year: e[0], v: e[1] }));

    /* 2) 找出「每年提取」欄：只有一個固定非零金額 */
    let wc = -1, cc = -1, amount = 0;
    for (let c = 0; c < n && wc < 0; c++) {
      if (c === best.a || c === best.b) continue;
      const vs = data.map(d => d.v[c]);
      const nz = vs.filter(x => x > 0);
      if (nz.length < 2 || new Set(nz).size !== 1) continue;
      let run = 0;
      const cums = vs.map(x => (run += x));
      const k = [...Array(n).keys()].find(j =>
        j !== c && j !== best.a && j !== best.b
        && data.every((d, i) => Math.abs(d.v[j] - cums[i]) <= 2));
      wc = c; amount = nz[0]; cc = k === undefined ? -1 : k;
    }
    if (wc < 0) return fail('提取表找不到固定的每年提取金額，提取方案已隱藏。');

    const start = data.find(d => d.v[wc] > 0).year;
    const early = data.filter(d => d.year < start && mainBy.has(d.year));
    if (early.length < 3) return fail('提取前的年度太少，無法與主表核對，提取方案已隱藏。');

    /* 3) 提取前的退保總額必須與主表一致，用來確認「提取後退保總額」欄 */
    const used = new Set([best.a, best.b, wc, cc]);
    let cashC = -1;
    for (let c = 0; c < n; c++) {
      if (used.has(c)) continue;
      if (early.every(d => Math.abs(d.v[c] - mainBy.get(d.year).cash) <= 2)) { cashC = c; break; }
    }
    if (cashC < 0) return fail('提取前的退保總額與主表不一致，提取方案已隱藏。');

    let run = 0;
    const wRows = data.map(d => {
      run += d.v[wc];
      return {
        year: d.year, age: d.v[best.b], w: d.v[wc],
        cum: cc >= 0 ? d.v[cc] : run, cash: d.v[cashC]
      };
    });
    const wd = wRows.filter(r => r.w > 0);
    const end = wd[wd.length - 1];
    const meta = {
      wRows,
      wAmount: amount,
      wStartYear: wd[0].year, wStartAge: wd[0].age,
      wEndYear: end.year, wEndAge: end.age,
      wYears: wd.length,
      wTotalOut: end.cum,
      wBalance: end.cash,
      wNet: end.cash + end.cum - premium
    };
    return {
      meta,
      note: '已讀取現金提取方案：第 ' + meta.wStartYear + ' 年起每年提取 ' + amount + '，共 ' + meta.wYears + ' 年。請核對原文件。',
      detail: '提取表：' + data.length + ' 個年度，欄位數 ' + n
    };
  }

  /* ===== 提取方案摘要（圖 1 式四段） ===== */
  function summaryHtml(ctx) {
    const m = ctx.meta, f = ctx.fmt, e = ctx.esc;
    const cur = m.currency ? ' ' + e(m.currency) : '';
    const card = (l, v, cls) => '<div class="sum-card' + (cls ? ' ' + cls : '') + '"><small>' + e(l) + '</small><b class="num">' + v + '</b></div>';
    const title = (i, t) => '<div class="sum-title"><i>' + i + '</i>' + e(t) + '</div>';
    const picked = ctx.rows.filter(r => ctx.selected.has(r.year));
    let h = '<section class="section">' + ctx.head('提取方案摘要', '以下數字取自計劃書，須以正式文件為準') + '<div class="sum">';

    h += '<div class="sum-block">' + title('一', '繳費方案') + '<div class="sum-cards">'
      + card('繳費方式', e(m.payMode || '—')) + card('繳付保費總額', f(m.total) + cur, 'gold') + '</div></div>';

    h += '<div class="sum-block">' + title('二', '不提取方案（退保發還金額總額）');
    h += picked.length ? '<div class="sum-lines">' + picked.map(r =>
      '<div class="sum-line"><span>第 ' + r.year + ' 年<em>' + r.age + ' 歲</em></span><b class="num">' + f(r.cash) + '</b></div>').join('') + '</div>'
      : '<div class="sum-note">請在「選擇年度」選取年度。</div>';
    h += '</div>';

    h += '<div class="sum-block">' + title('三', '提取方案')
      + '<div class="sum-sub">階段一：每年提取</div><div class="sum-cards">'
      + card('開始提取', '第 ' + m.wStartYear + ' 年（' + m.wStartAge + ' 歲）')
      + card('每年提取金額', f(m.wAmount) + cur)
      + card('累計提取年期', '共 ' + m.wYears + ' 年（第 ' + m.wStartYear + ' 至 ' + m.wEndYear + ' 年，' + m.wStartAge + ' 至 ' + m.wEndAge + ' 歲）')
      + card('累計已提取', f(m.wTotalOut) + cur, 'gold') + '</div>'
      + '<div class="sum-sub">階段二：提取期末（第 ' + m.wEndYear + ' 年，' + m.wEndAge + ' 歲）</div><div class="sum-cards">'
      + card('預計退保發還金額', f(m.wBalance) + cur, 'gold') + '</div></div>';

    h += '<div class="sum-block">' + title('四', '提取方案預期總收益') + '<div class="sum-formula">'
      + card('期末退保發還金額', f(m.wBalance)) + '<span class="sum-op">+</span>'
      + card('累計提取', f(m.wTotalOut)) + '<span class="sum-op">−</span>'
      + card('總保費', f(m.total)) + '<span class="sum-op">=</span>'
      + card('預期總收益' + (m.currency ? '（' + e(m.currency) + '）' : ''), f(m.wNet), 'gold')
      + '</div><div class="sum-note">預期總收益包含非保證的紅利，實際金額可能較低或較高，並非保證。</div></div>';
    return h + '</div></section>';
  }

  function summaryExcel(ctx) {
    const m = ctx.meta;
    const picked = ctx.rows.filter(r => ctx.selected.has(r.year));
    const out = [
      { head: '一、繳費方案' },
      { label: '繳費方式', value: m.payMode },
      { label: '繳付保費總額', value: m.total },
      { head: '二、不提取方案（退保發還金額總額）' }
    ];
    picked.forEach(r => out.push({ label: '第 ' + r.year + ' 年（' + r.age + ' 歲）', value: r.cash }));
    out.push(
      { head: '三、提取方案' },
      { label: '開始提取', value: '第 ' + m.wStartYear + ' 年（' + m.wStartAge + ' 歲）' },
      { label: '每年提取金額', value: m.wAmount },
      { label: '累計提取年期', value: '共 ' + m.wYears + ' 年（第 ' + m.wStartYear + ' 至 ' + m.wEndYear + ' 年）' },
      { label: '累計已提取', value: m.wTotalOut },
      { label: '提取期末退保發還金額（第 ' + m.wEndYear + ' 年）', value: m.wBalance },
      { head: '四、提取方案預期總收益（含非保證紅利）' },
      { label: '期末退保發還金額 + 累計提取 − 總保費', value: m.wNet }
    );
    return out;
  }

  /* ===== 提取方案表 ===== */
  function tableHtml(ctx) {
    const f = ctx.fmt;
    const mainBy = new Map(ctx.rows.map(r => [r.year, r]));
    const list = ctx.meta.wRows.filter(r => ctx.selected.has(r.year));
    if (!list.length) return '';
    return '<section class="section">' + ctx.head('提取方案表', '提取後退保發還金額（含非保證紅利）')
      + '<table class="benefit"><thead><tr><th>年齡（歲）</th><th>每年提取</th><th>累計提取</th>'
      + '<th>提取後退保總額</th><th>不提取退保總額</th></tr></thead><tbody>'
      + list.map(r => '<tr><td class="age num">' + r.age + '<small>第 ' + r.year + ' 年</small></td>'
        + '<td class="money num">' + f(r.w) + '</td><td class="money num">' + f(r.cum) + '</td>'
        + '<td class="money num">' + f(r.cash) + '</td>'
        + '<td class="money num nong">' + (mainBy.has(r.year) ? f(mainBy.get(r.year).cash) : '—') + '</td></tr>').join('')
      + '</tbody></table></section>';
  }

  function tableExcel(ctx) {
    const mainBy = new Map(ctx.rows.map(r => [r.year, r]));
    const out = [];
    ctx.meta.wRows.filter(r => ctx.selected.has(r.year)).forEach(r => {
      out.push({ head: '第 ' + r.year + ' 年（' + r.age + ' 歲）' },
        { label: '每年提取', value: r.w },
        { label: '累計提取', value: r.cum },
        { label: '提取後退保總額', value: r.cash },
        { label: '不提取退保總額', value: mainBy.has(r.year) ? mainBy.get(r.year).cash : null });
    });
    return out;
  }

  const hasW = m => !!(m && m.wRows && m.wRows.length);

  window.registerProduct({
    id: 'huanyu',
    name: '環宇盈活',
    title: '環宇盈活',
    tag: '儲蓄保險計劃',
    poster: true,
    themeClass: 't-huanyu',
    detect: t => /[環环]宇盈活|[財财]富盈活|[環环]宇/.test(t),
    keyYears: '5,10,11,20,30,40,50,60,70,80,93',
    hero: { sub: '儲蓄保險計劃', lines: ['友邦保險（國際）有限公司', '保障摘要'] },
    parse: {
      include: '總賠償金額',
      exclude: '現金提取後之退保發還金額',
      fields: ['year', 'age', 'premium', 'claimG', 'claim', 'cashG', 'cash',
               'final', 'final2', 'bonus', 'bonus2', 'gTot'],
      orders: [
        { name: '原始序列', index: [1, 11, 7, 0, 3, 5, 6, 8, 9, 2, 4, 10] },
        { name: '反向序列', index: [10, 0, 4, 11, 8, 6, 5, 3, 2, 9, 7, 1] }
      ],
      coordOrders: 0,
      validate: r => r.claimG > 0
        && r.final === r.final2 && r.bonus === r.bonus2
        && Math.abs(r.cashG + r.final + r.bonus - r.cash) <= 2
        && Math.abs(r.gTot - r.cash) <= 2
        && r.claim + 2 >= r.cash && r.claim + 2 >= r.claimG
        && r.claimG + 2 >= r.premium
    },
    meta: (pdfPages, rows) => {
      const meta = {};
      const full = normalize(pdfPages.map(p => p.raw).join('\n'));
      const first = rows[0];
      const last = rows[rows.length - 1];
      meta.age = first.age - first.year;
      const cur = full.match(/(?:保單貨幣|貨幣)[:：]?(美元|港元|人民幣)/);
      if (cur) meta.currency = cur[1];
      meta.total = last.premium;
      const payRow = rows.find(r => r.premium === last.premium);
      const payYears = payRow ? payRow.year : 1;
      meta.payMode = payYears === 1 ? '整付保費（一次過）' : payYears + ' 年繳費';
      return meta;
    },
    extra,
    basic: [
      { id: 'age', label: '受保人投保年齡', type: 'age' },
      { id: 'currency', label: '保單貨幣', type: 'text' },
      { id: 'payMode', label: '繳費方式', type: 'text' },
      { id: 'total', label: '繳付保費總額', type: 'money', highlight: true }
    ],
    allColumns: [
      ['保單年度', 10, 'year'],
      ['年齡（歲）', 11, 'age'],
      ['繳付保費總額', 16, 'premium'],
      ['身故保證金額', 16, 'claimG'],
      ['保證現金價值', 16, 'cashG'],
      ['非保證終期分紅', 17, 'final'],
      ['非保證復歸紅利', 17, 'bonus'],
      ['預期退保總額', 16, 'cash'],
      ['總賠償金額', 16, 'claim']
    ],
    sections: [
      { id: 'basic', type: 'basic', label: '基本資料' },
      {
        id: 'cash', type: 'table', label: '退保發還金額', highlightAge: 100,
        columns: [
          { id: 'T', key: 'cash', name: '預期退保總額' },
          { id: 'G', key: 'cashG', name: '保證現金價值' },
          { id: 'F', key: 'final', name: '非保證終期分紅', non: true, default: false },
          { id: 'B', key: 'bonus', name: '非保證復歸紅利', non: true, default: false }
        ]
      },
      {
        id: 'wsum', type: 'custom', label: '提取方案摘要', when: hasW,
        html: summaryHtml, excel: summaryExcel
      },
      {
        id: 'wtable', type: 'custom', label: '提取方案表', when: hasW,
        html: tableHtml, excel: tableExcel
      },
      {
        id: 'claim', type: 'table', label: '身故賠償', default: false,
        columns: [
          { id: 'T', key: 'claim', name: '總賠償金額' },
          { id: 'G', key: 'claimG', name: '保證金額', default: false },
          { id: 'P', key: 'premium', name: '繳付保費總額', default: false }
        ]
      },
      {
        id: 'features', type: 'list', label: '產品特點一覽', page2: true,
        items: [
          '【申請保單】可選擇保單貨幣。',
          '【申請保單】可選擇保費繳付期。',
          '【申請保單】可選擇指定第二受保人、第二持有人。',
          '【申請保單】可選擇指定保單暫管人及未來守護選項*。',
          '【申請保單】可選擇未來心願安排*（新）。',
          '【第 1 個保單週年日起】可選擇行使保單分拆選項（或於保費繳付期完結後起，以較後者為準）。',
          '【第 1 個保單週年日起】可選擇更改受保人。',
          '【第 2 個保單週年日起】可選擇行使貨幣轉換選項，轉換保單貨幣，把握環球機遇。',
          '【第 3 個保單週年日起】可選擇行使健康障礙選項：預先指定收款人及／或指定擁有權接收人（指定擁有權需於保費繳付期完後指定）。',
          '【第 5 個保單週年日起】靈活提取選項：於您指定的期間內定期提取保單價值，並指定一名合資格對象收取該提取款項。',
          '【第 6 個保單週年日起】價值保障選項：可選擇將保單價值提取，及後轉移至價值保障戶口，以賺取非保證利息。',
          '【第 15 個保單週年日起】可選擇行使紅利及分紅鎖定選項，隨時於紅利及分紅鎖定戶口提取現金。',
          '【第 15 個保單週年日起】可選擇行使紅利及分紅解鎖選項（於行使紅利及分紅鎖定選項的至少一年後）。'
        ]
      }
    ]
  });
})();
