/* 環宇盈活：產品設定檔（含專屬海報主題） */
(function () {
  const { normalize } = window.StudioHelpers;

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
    tag: '整付保費儲蓄計劃',
    themeClass: 't-huanyu',
    detect: t => /[環环]宇盈活/.test(t),
    keyYears: '5,10,11,20,30,40,50,60,70,80,93',
    hero: {
      sub: '儲蓄保險計劃（整付保費）',
      lines: ['友邦保險（國際）有限公司', '一筆過付清']
    },
    parse: {
      include: '總賠償金額',
      exclude: '現金提取後之退保發還金額',
      /* 欄位順序：前三項必須是 year、age、premium */
      fields: ['year', 'age', 'premium', 'claimG', 'claim', 'cashG', 'cash',
               'final', 'final2', 'bonus', 'bonus2', 'gTot'],
      orders: [
        /* 依 PDF 文字序列：保證金額*、年度、復歸紅利、總賠償、復歸紅利、保證現金價值、退保總額、保費、終期分紅、終期分紅、(G)、年齡 */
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
      const full = normalize(pdfPages.map(page => page.raw).join('\n'));
      meta.age = rows[0].age - rows[0].year;
      const currency = full.match(/(?:保單貨幣|貨幣)[:：]?(美元|港元|人民幣)/);
      if (currency) meta.currency = currency[1];
      meta.payMode = '整付保費（一次過）';
      meta.total = rows[0].premium;
      meta.firstClaim = rows[0].claimG;
      return meta;
    },
    basic: [
      { id: 'age', label: '受保人投保年齡', type: 'age' },
      { id: 'currency', label: '保單貨幣', type: 'text' },
      { id: 'payMode', label: '繳費方式', type: 'text' },
      { id: 'firstClaim', label: '首年身故保證金額', type: 'money' },
      { id: 'total', label: '一次過繳付保費總額', type: 'money', highlight: true }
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
        id: 'features', type: 'list', label: '方案特點', page2: true,
        items: [
          /* 以下只根據計劃書表格內容撰寫，請按官方宣傳資料核對及替換 */
          '整付保費計劃：投保時一次過繳付保費，之後無需再供款。',
          '計劃書按保單年度終結列示各年度數字，包括身故賠償及退保發還金額。',
          '身故賠償設有保證金額；表中的總賠償金額按計劃書所載兩項計算結果取較高者。',
          '退保發還金額由保證現金價值，加上非保證的終期分紅及復歸紅利組成；非保證部分並非保證，可能調整，甚至為零。',
          '計劃書另附「現金提取舉例」，列示提取現金後的退保發還金額變化；提取會影響之後的保單價值，詳情以正式計劃書及條款為準。'
        ]
      }
    ]
  });
})();
