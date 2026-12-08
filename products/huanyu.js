/* 環宇盈活／財富盈活：產品設定檔 */
(function () {
  const { normalize } = window.StudioHelpers;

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
  if (!document.getElementById('theme-huanyu')) {
    const style = document.createElement('style');
    style.id = 'theme-huanyu';
    style.textContent = CSS;
    document.head.appendChild(style);
  }

  window.registerProduct({
    id: 'huanyu',
    name: '環宇盈活',
    title: '環宇盈活',
    tag: '儲蓄保險計劃',
    themeClass: 't-huanyu',
    detect: t => /[環环]宇盈活|[財财]富盈活|[環环]宇/.test(t),
    keyYears: '5,10,11,20,30,40,50,60,70,80,93',
    hero: {
      sub: '儲蓄保險計劃',
      lines: ['友邦保險（國際）有限公司', '保障摘要']
    },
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
      meta.firstClaim = first.claimG;
      return meta;
    },
    basic: [
      { id: 'age', label: '受保人投保年齡', type: 'age' },
      { id: 'currency', label: '保單貨幣', type: 'text' },
      { id: 'payMode', label: '繳費方式', type: 'text' },
      { id: 'firstClaim', label: '首年身故保證金額', type: 'money' },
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
        id: 'claim', type: 'table', label: '身故賠償',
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
