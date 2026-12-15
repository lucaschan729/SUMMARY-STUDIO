/* 愛伴航 2：產品設定檔
   修改特點文字、欄位名稱、重點年度，只需編輯此檔案。 */
(function () {
  const { normalize, parseNumber } = window.StudioHelpers;

  window.registerProduct({
    id: 'aibanhang2',
    name: '愛伴航 2',
    title: '愛伴航 2',
    tag: '危疾保障方案',
    poster: true,
    detect: t => t.includes('愛伴航') && t.includes('計劃2'),
    keyYears: '10,20,30,40,50,60,70',
    hero: {
      sub: '全方位危疾保障',
      lines: ['危疾 · 人壽 · 儲蓄', '三合一保障'],
      termMeta: 'term',
      termText: '年供款計劃'
    },
    parse: {
      include: '詳細說明',
      exclude: '總賬一覽表',
      fields: ['year', 'age', 'premium', 'cashG', 'cashN', 'cash', 'claimG', 'claimN', 'claim'],
      orders: [
        { name: '退保組在前', index: [0, 1, 2, 3, 4, 5, 6, 7, 8] },
        { name: '賠償組在前', index: [0, 1, 2, 6, 7, 8, 3, 4, 5] },
        { name: '附件原始序列', index: [1, 6, 5, 3, 8, 4, 0, 7, 2] }
      ],
      coordOrders: 2,
      validate: r => r.claimG > 0
        && Math.abs(r.cashG + r.cashN - r.cash) <= 2
        && Math.abs(r.claimG + r.claimN - r.claim) <= 2
        && r.cashG <= r.claimG + 2 && r.cash <= r.claim + 2
    },
    meta: (pdfPages, rows) => {
      const meta = {};
      const raw = pdfPages.map(page => page.raw).join('\n');
      const full = normalize(raw);
      meta.age = rows[0].age - rows[0].year;
      const currency = full.match(/保單貨幣[:：]?(美元|港元|人民幣)/);
      if (currency) meta.currency = currency[1];
      const term = full.match(/計劃2[（(](\d{1,2})年繳費[）)]/)
        || full.match(/供款期[:：]?(\d{1,2})年/);
      if (term) meta.term = Number(term[1]);
      if (meta.term == null) {
        const flat = rows.find((row, index) => index > 0
          && row.year === rows[index - 1].year + 1
          && row.premium === rows[index - 1].premium);
        if (flat) meta.term = flat.year - 1;
      }
      const first = rows.find(row => row.year === 1);
      if (first) {
        const decimals = [...raw.matchAll(/(?:\d{1,3}(?:,\d{3})+|\d+)\.\d{2}/g)]
          .map(match => parseNumber(match[0]));
        const near = [...new Set(decimals.filter(value =>
          value != null && Math.abs(value - first.premium) <= .5
        ))];
        if (near.length === 1) meta.annual = near[0];
      }
      const later = rows.filter(row => meta.term != null && row.year > meta.term);
      if (later.length >= 3 && later.every(row => row.claimG === later[0].claimG)) {
        meta.sum = later[0].claimG;
      }
      if (first && meta.sum != null && first.claimG >= meta.sum) {
        meta.upgrade = first.claimG - meta.sum;
      }
      if (meta.annual != null && meta.term != null) {
        meta.total = Math.round(meta.annual * meta.term * 100) / 100;
      } else {
        meta.total = rows[rows.length - 1].premium;
      }
      return meta;
    },
    basic: [
      { id: 'age', label: '受保人投保年齡', type: 'age' },
      { id: 'currency', label: '保單貨幣', type: 'text' },
      { id: 'term', label: '供款期', type: 'years' },
      { id: 'sum', label: '投保時原有保額', type: 'money' },
      { id: 'upgrade', label: '首 10 年額外保障', type: 'money' },
      { id: 'annual', label: '每年基本保費', type: 'money' },
      { id: 'total', label: '累積繳付總保費', type: 'money', highlight: true }
    ],
    allColumns: [
      ['保單年度', 10, 'year'],
      ['年齡（歲）', 11, 'age'],
      ['累計已繳保費', 16, 'premium'],
      ['保證現金價值', 16, 'cashG'],
      ['非保證終期分紅\n（退保）', 17, 'cashN'],
      ['預期退保總額', 16, 'cash'],
      ['保證金額\n（首次危疾／身故）', 20, 'claimG'],
      ['非保證終期分紅\n（賠償）', 17, 'claimN'],
      ['預期賠償總額', 16, 'claim']
    ],
    sections: [
      { id: 'basic', type: 'basic', label: '基本資料' },
      {
        id: 'multi', type: 'callout', label: '多重危疾賠償', caption: '附條件保障',
        small: '每次按原有保額 100%', amountMeta: 'sum', times: '額外最多 10 次', pill: '保障至 85 歲',
        tableHead: '額外多重危疾賠償',
        rows: [
          { label: '每次賠償金額（原有保額 100%）', meta: 'sum' },
          { label: '額外多重賠償次數', text: '最多 10 次' },
          { label: '保障年期', text: '至 85 歲' }
        ]
      },
      {
        id: 'claim', type: 'table', label: '首次危疾／身故賠償', attach: 'multi',
        columns: [
          { id: 'G', key: 'claimG', name: '保證金額', default: false },
          { id: 'N', key: 'claimN', name: '非保證終期分紅', non: true, default: false },
          { id: 'T', key: 'claim', name: '預期總額' },
          { id: 'P', key: 'premium', name: '累計已繳保費', default: false }
        ]
      },
      {
        id: 'cash', type: 'table', label: '退保發還金額', highlightAge: 100,
        columns: [
          { id: 'T', key: 'cash', name: '預期退保總額' },
          { id: 'G', key: 'cashG', name: '保證現金價值', default: false },
          { id: 'N', key: 'cashN', name: '非保證終期分紅', non: true, default: false },
          { id: 'P', key: 'premium', name: '累計已繳保費', default: false }
        ]
      },
      {
        id: 'features', type: 'list', label: '方案特點', page2: true,
        items: [
          '危疾＋人壽＋儲蓄三合一，為自己及家庭提供終身健康保障。',
          '115 種受保疾病（包括 58 種重疾＋44 種早期重疾＋13 種嚴重兒童疾病）。',
          '入住深切治療病房賠償，成因包括危疾或意外事故，如車禍、意外等；須符合條款。',
          '賠償總額最高可達原有保額的 11 倍（首次賠償＋額外多重賠償）；癌症最多 6 次、心臟病及中風合共最多 3 次、指定腦退化疾病／柏金遜症最多 1 次。相關次數包括首次嚴重疾病賠償，須符合條件。',
          '當預支賠償累計相等於原有保額，可按條款豁免基本計劃餘下年份的保費，指定保障持續有效。',
          '投保父或母不幸身故，受保子女可獲豁免繳付保費至 25 歲，期間保障持續有效。',
          '懷孕 22 周或以上可為即將出生的寶寶投保，出生後獲得保障，包括先天性疾病的保障範圍。',
          '首 10 年，受保人 30 歲或以下額外提供投保時保額的 50%；31 歲或以上額外提供 35%，適用於指定賠償。',
          '預繳保費選項，同時繳付定期保費及額外保費，可減低應付總保費約 15%。',
          '具備儲蓄功能，未有理賠的假設下，隨年月增長，預期退保總額可超過總保費；非保證利益可能調整，甚至為零，並非保證持續增長。',
          '受保人的配偶為保單持有人或受益人，於 75 歲前不幸身故，且保單已生效至少兩年，可按條款豁免基本計劃往後的保費。'
        ]
      }
    ]
  });
})();
