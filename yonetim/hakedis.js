/* Akıllı Kurye – haftalık hakediş Excel'i (tek dokunuşla).
 * Sayfalar: Haftalık Hakediş (kurye başına toplam, IBAN), Gün Gün (her gün saat / paket / TL),
 * Mesai Dökümü (her giriş-çıkış), Kesintiler (ceza). Toplamlar formüldür: dökümde bir paket
 * sayısı düzeltilirse gün gün ve haftalık toplamlar kendiliğinden değişir. */

/** Sunucudan gelen döküm verisinden çalışma kitabı kurar (XLSX = SheetJS). */
function hakedisKitap(d, X, olusturma) {
  var GUN = ['Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt', 'Paz'];
  var TL = '#,##0.00 "₺"', SAAT = '0.00', TAM = '0', TARIH = 'dd.mm.yyyy';
  function seri(t) { var p = t.split('-'); return (Date.UTC(+p[0], +p[1] - 1, +p[2]) - Date.UTC(1899, 11, 30)) / 86400000; }
  function gunNo(t) { var p = t.split('-'); return (new Date(Date.UTC(+p[0], +p[1] - 1, +p[2])).getUTCDay() + 6) % 7; }
  function gunEkle(t, n) { var p = t.split('-'), x = new Date(Date.UTC(+p[0], +p[1] - 1, +p[2]) + n * 86400000); return x.toISOString().slice(0, 10); }
  function tg(t) { return t.slice(8, 10) + '.' + t.slice(5, 7) + '.' + t.slice(0, 4); }
  function yuv(n) { return Math.round((Number(n) || 0) * 100) / 100; }
  function hucre(ws, adr, h) { ws[adr] = h; }
  function A(c, r) { return X.utils.encode_cell({ c: c, r: r }); }
  function S(c) { return X.utils.encode_col(c); }
  function yaz(ws, c, r, v, z) {
    if (v === null || v === undefined || v === '') return;
    var h = typeof v === 'number' ? { t: 'n', v: v } : { t: 's', v: String(v) };
    if (z) h.z = z;
    hucre(ws, A(c, r), h);
  }
  function form(ws, c, r, f, v, z) { var h = { t: 'n', f: f, v: yuv(v) }; if (z) h.z = z; hucre(ws, A(c, r), h); }
  function bitir(ws, sonSut, sonSat) { ws['!ref'] = X.utils.encode_range({ s: { c: 0, r: 0 }, e: { c: sonSut, r: sonSat } }); }
  var ref = function (sayfa, sut, r1, r2) { return "'" + sayfa + "'!$" + S(sut) + '$' + (r1 + 1) + ':$' + S(sut) + '$' + (r2 + 1); };

  var gunler = []; for (var t = d.bas; t <= d.bit; t = gunEkle(t, 1)) gunler.push(t);
  var baslik = (d.firma || 'Akıllı Kurye') + ' – hakediş ' + tg(d.bas) + ' – ' + tg(d.bit);
  var kur = {}; d.kuryeler.forEach(function (k) { kur[k.id] = k; });
  var ms = d.mesailer.slice().sort(function (a, b) {
    var x = (kur[a.kuryeId] || {}).ad || a.kurye, y = (kur[b.kuryeId] || {}).ad || b.kurye;
    return x.localeCompare(y, 'tr') || (a.giris < b.giris ? -1 : 1);
  });

  /* ---- Mesai Dökümü ---- */
  var MD = 'Mesai Dökümü', md = {}, b0 = 3;
  var mBas = ['Tarih', 'Gün', 'Kurye', 'Restoran', 'Giriş', 'Çıkış', 'Süre (dk)', 'Saat', 'Paket', 'Çift paket', 'Ödenen paket', 'Saatlik ücret', 'Paket ücreti',
    'Saat kazancı', 'Paket kazancı', 'Toplam hakediş', 'Durum', 'Ödeme', 'Not', 'Kurye No'];
  yaz(md, 0, 0, baslik + ' · mesai dökümü');
  yaz(md, 0, 1, 'Her satır bir giriş-çıkış. Paket ya da süreyi düzeltirsen kazanç ve diğer sayfalardaki toplamlar kendiliğinden değişir.');
  mBas.forEach(function (x, i) { yaz(md, i, b0, x); });
  ms.forEach(function (m, i) {
    var r = b0 + 1 + i, R = r + 1, gi = m.giris.slice(11, 16), ci = m.cikis ? m.cikis.slice(11, 16) + (m.cikis.slice(0, 10) !== m.giris.slice(0, 10) ? ' (+1)' : '') : '';
    var not = [m.oto ? 'Çıkışı unuttu, otomatik kapandı' : '', m.paketBekliyor ? 'Paket sayısı bekleniyor' : ''].filter(Boolean).join(' · ');
    yaz(md, 0, r, seri(m.tarih), TARIH); yaz(md, 1, r, GUN[gunNo(m.tarih)]); yaz(md, 2, r, (kur[m.kuryeId] || {}).ad || m.kurye); yaz(md, 3, r, m.restoran);
    yaz(md, 4, r, gi); yaz(md, 5, r, ci); yaz(md, 6, r, m.sure, TAM);
    form(md, 7, r, 'ROUND(G' + R + '/60,2)', m.sure / 60, SAAT);
    yaz(md, 8, r, m.paket, TAM); yaz(md, 9, r, m.cift || 0, TAM);
    form(md, 10, r, 'I' + R + '+J' + R, m.paket + (m.cift || 0), TAM);
    yaz(md, 11, r, m.saatlik, TL); yaz(md, 12, r, m.paketUcret, TL);
    form(md, 13, r, 'ROUND(G' + R + '/60*L' + R + ',2)', m.saatKazanc, TL);
    form(md, 14, r, 'ROUND(K' + R + '*M' + R + ',2)', m.paketKazanc, TL);
    form(md, 15, r, 'N' + R + '+O' + R, m.toplam, TL);
    yaz(md, 16, r, m.durum); yaz(md, 17, r, m.odeme); yaz(md, 18, r, not); yaz(md, 19, r, m.kuryeId);
  });
  var mSon = b0 + ms.length, mIlk = b0 + 1;
  if (ms.length) {
    var tr = mSon + 1;
    yaz(md, 0, tr, 'TOPLAM');
    [[6, 'sure', TAM], [7, null, SAAT], [8, 'paket', TAM], [9, 'cift', TAM], [10, null, TAM], [13, 'saatKazanc', TL], [14, 'paketKazanc', TL], [15, 'toplam', TL]].forEach(function (x) {
      var v = x[1] ? ms.reduce(function (a, m) { return a + (m[x[1]] || 0); }, 0) : x[0] === 7 ? ms.reduce(function (a, m) { return a + yuv(m.sure / 60); }, 0) : ms.reduce(function (a, m) { return a + m.paket + (m.cift || 0); }, 0);
      form(md, x[0], tr, 'SUM(' + S(x[0]) + (mIlk + 1) + ':' + S(x[0]) + (mSon + 1) + ')', v, x[2]);
    });
    md['!autofilter'] = { ref: 'A' + (b0 + 1) + ':T' + (mSon + 1) };
  }
  bitir(md, 19, Math.max(b0, mSon + 1));
  md['!cols'] = [12, 6, 22, 26, 8, 10, 9, 8, 8, 9, 11, 12, 12, 13, 13, 15, 14, 11, 30, 12].map(function (w) { return { wch: w }; });
  md['!merges'] = [{ s: { c: 0, r: 0 }, e: { c: 10, r: 0 } }, { s: { c: 0, r: 1 }, e: { c: 15, r: 1 } }];

  /* ---- Kesintiler ---- */
  var KS = 'Kesintiler', ks = {}, kl = d.kesintiler.slice().sort(function (a, b) { return a.kurye.localeCompare(b.kurye, 'tr') || (a.tarih < b.tarih ? -1 : 1); });
  yaz(ks, 0, 0, baslik + ' · ceza kesintileri');
  yaz(ks, 0, 1, 'Tutar = kesinti saati × saatlik ücret + sabit TL kesintisi.');
  ['Tarih', 'Kurye', 'Olay', 'Uygulanan kesinti', 'Kesinti (saat)', 'Kesinti (TL)', 'Saatlik ücret', 'Tutar', 'Kurye No'].forEach(function (x, i) { yaz(ks, i, b0, x); });
  kl.forEach(function (x, i) {
    var r = b0 + 1 + i, R = r + 1;
    yaz(ks, 0, r, seri(x.tarih), TARIH); yaz(ks, 1, r, (kur[x.kuryeId] || {}).ad || x.kurye); yaz(ks, 2, r, x.olay); yaz(ks, 3, r, x.kesinti);
    yaz(ks, 4, r, x.saat || 0, SAAT); yaz(ks, 5, r, x.tl || 0, TL); yaz(ks, 6, r, x.saatlik || 0, TL);
    form(ks, 7, r, 'ROUND(E' + R + '*G' + R + '+F' + R + ',2)', x.tutar, TL); yaz(ks, 8, r, x.kuryeId);
  });
  var kSon = b0 + kl.length, kIlk = b0 + 1;
  if (kl.length) { yaz(ks, 0, kSon + 1, 'TOPLAM'); form(ks, 7, kSon + 1, 'SUM(H' + (kIlk + 1) + ':H' + (kSon + 1) + ')', kl.reduce(function (a, x) { return a + x.tutar; }, 0), TL); }
  else yaz(ks, 0, b0 + 1, 'Bu tarihlerde ceza kesintisi yok.');
  bitir(ks, 8, Math.max(b0 + 1, kSon + 1));
  ks['!cols'] = [12, 22, 24, 44, 13, 13, 13, 13, 12].map(function (w) { return { wch: w }; });
  ks['!merges'] = [{ s: { c: 0, r: 0 }, e: { c: 7, r: 0 } }, { s: { c: 0, r: 1 }, e: { c: 7, r: 1 } }];

  // döküm aralıkları (boşsa tek satırlık boş aralık)
  var mR1 = mIlk, mR2 = Math.max(mIlk, mSon), kR1 = kIlk, kR2 = Math.max(kIlk, kSon);
  function sumifs(sut, kosullar) {
    return 'SUMIFS(' + ref(MD, sut, mR1, mR2) + kosullar.map(function (k) { return ',' + ref(MD, k[0], mR1, mR2) + ',' + k[1]; }).join('') + ')';
  }

  /* ---- Gün Gün ---- */
  var GG = 'Gün Gün', gg = {}, gb = 3;
  yaz(gg, 0, 0, baslik + ' · gün gün');
  yaz(gg, 0, 1, 'Her gün için çalışılan saat, ödenen paket (çift paket dahil) ve o günün hakedişi. Sağda haftalık toplam.');
  yaz(gg, 0, gb, 'Kurye'); yaz(gg, 0, gb + 1, '');
  var merges = [{ s: { c: 0, r: 0 }, e: { c: 12, r: 0 } }, { s: { c: 0, r: 1 }, e: { c: 20, r: 1 } }, { s: { c: 0, r: gb }, e: { c: 0, r: gb + 1 } }];
  gunler.forEach(function (t, i) {
    var c = 1 + i * 3;
    yaz(gg, c, gb, GUN[gunNo(t)] + ' ' + tg(t).slice(0, 5));
    merges.push({ s: { c: c, r: gb }, e: { c: c + 2, r: gb } });
    yaz(gg, c, gb + 1, 'Saat'); yaz(gg, c + 1, gb + 1, 'Paket'); yaz(gg, c + 2, gb + 1, 'TL');
  });
  var tc = 1 + gunler.length * 3;
  yaz(gg, tc, gb, gunler.length === 7 ? 'HAFTA TOPLAMI' : 'TOPLAM'); merges.push({ s: { c: tc, r: gb }, e: { c: tc + 2, r: gb } });
  yaz(gg, tc, gb + 1, 'Saat'); yaz(gg, tc + 1, gb + 1, 'Paket'); yaz(gg, tc + 2, gb + 1, 'TL'); yaz(gg, tc + 3, gb, 'Kurye No');
  var kListe = d.kuryeler.filter(function (k) { return ms.some(function (m) { return m.kuryeId === k.id; }); });
  kListe.forEach(function (k, i) {
    var r = gb + 2 + i, R = r + 1, km = ms.filter(function (m) { return m.kuryeId === k.id; });
    yaz(gg, 0, r, k.ad); yaz(gg, tc + 3, r, k.id);
    var sa = [], pa = [], tlr = [];
    gunler.forEach(function (t, j) {
      var c = 1 + j * 3, gm = km.filter(function (m) { return m.tarih === t; }), ser = seri(t);
      var kos = [[19, '$' + S(tc + 3) + R], [0, ser]];
      if (!gm.length) { yaz(gg, c, r, 0, SAAT); yaz(gg, c + 1, r, 0, TAM); yaz(gg, c + 2, r, 0, TL); }
      else {
        form(gg, c, r, sumifs(7, kos), gm.reduce(function (a, m) { return a + yuv(m.sure / 60); }, 0), SAAT);
        form(gg, c + 1, r, sumifs(10, kos), gm.reduce(function (a, m) { return a + m.paket + (m.cift || 0); }, 0), TAM);
        form(gg, c + 2, r, sumifs(15, kos), gm.reduce(function (a, m) { return a + m.toplam; }, 0), TL);
      }
      sa.push(S(c) + R); pa.push(S(c + 1) + R); tlr.push(S(c + 2) + R);
    });
    form(gg, tc, r, 'SUM(' + sa.join(',') + ')', km.reduce(function (a, m) { return a + yuv(m.sure / 60); }, 0), SAAT);
    form(gg, tc + 1, r, 'SUM(' + pa.join(',') + ')', km.reduce(function (a, m) { return a + m.paket + (m.cift || 0); }, 0), TAM);
    form(gg, tc + 2, r, 'SUM(' + tlr.join(',') + ')', km.reduce(function (a, m) { return a + m.toplam; }, 0), TL);
  });
  var gIlk = gb + 2, gSon = gb + 1 + kListe.length;
  if (kListe.length) {
    var gt = gSon + 1;
    yaz(gg, 0, gt, 'TOPLAM');
    for (var c = 1; c < tc + 3; c++) {
      var j = (c - 1) % 3, t2 = gunler[Math.floor((c - 1) / 3)], ilgili = c >= tc ? ms : ms.filter(function (m) { return m.tarih === t2; });
      var v = j === 0 ? ilgili.reduce(function (a, m) { return a + yuv(m.sure / 60); }, 0) : j === 1 ? ilgili.reduce(function (a, m) { return a + m.paket + (m.cift || 0); }, 0) : ilgili.reduce(function (a, m) { return a + m.toplam; }, 0);
      form(gg, c, gt, 'SUM(' + S(c) + (gIlk + 1) + ':' + S(c) + (gSon + 1) + ')', v, j === 0 ? SAAT : j === 1 ? TAM : TL);
    }
  }
  bitir(gg, tc + 3, Math.max(gb + 1, gSon + 1));
  gg['!merges'] = merges;
  gg['!cols'] = [{ wch: 22 }].concat(gunler.concat(['T']).reduce(function (a) { return a.concat([{ wch: 7 }, { wch: 7 }, { wch: 11 }]); }, [])).concat([{ wch: 12 }]);

  /* ---- Haftalık Hakediş (özet) ---- */
  var HH = 'Haftalık Hakediş', hh = {}, hb = 3;
  yaz(hh, 0, 0, baslik);
  yaz(hh, 0, 1, 'Oluşturma: ' + (olusturma || '') + ' · Brüt = saat + paket kazancı · Net = brüt − ceza kesintisi' +
    (d.mesailer.some(function (m) { return m.durum !== 'Onaylandı'; }) ? ' · Paket sayısı bekleyen mesailer dahil (sağdaki sütun)' : '') + (d.acik ? ' · ' + d.acik + ' mesai hâlâ açık, dahil değil' : ''));
  var hBas = ['Kurye', 'Telefon', 'IBAN', 'Çalışma tipi', 'Fatura', 'Restoran', 'Çalıştığı gün', 'Saat', 'Paket', 'Çift paket', 'Saat kazancı', 'Paket kazancı',
    'Brüt hakediş', 'Ceza kesintisi', 'NET HAKEDİŞ', 'Paket bekleyen mesai', 'Kurye onayı', 'Kurye No'];
  hBas.forEach(function (x, i) { yaz(hh, i, hb, x); });
  d.kuryeler.forEach(function (k, i) {
    var r = hb + 1 + i, R = r + 1, km = ms.filter(function (m) { return m.kuryeId === k.id; }), kk = kl.filter(function (x) { return x.kuryeId === k.id; });
    var restoranlar = []; km.forEach(function (m) { if (m.restoran && restoranlar.indexOf(m.restoran) < 0) restoranlar.push(m.restoran); });
    var gunSay = {}; km.forEach(function (m) { gunSay[m.tarih] = 1; });
    var kos = [[19, '$R' + R]];
    var top = function (a) { return km.reduce(function (s, m) { return s + (m[a] || 0); }, 0); };
    var brut = top('saatKazanc') + top('paketKazanc'), kes = kk.reduce(function (s, x) { return s + x.tutar; }, 0);
    yaz(hh, 0, r, k.ad); yaz(hh, 1, r, k.tel ? k.tel.replace(/^(\d{4})(\d{3})(\d{2})(\d{2})$/, '$1 $2 $3 $4') : ''); yaz(hh, 2, r, k.iban); yaz(hh, 3, r, k.tip); yaz(hh, 4, r, k.fatura);
    yaz(hh, 5, r, restoranlar.join(', ') || k.restoran); yaz(hh, 6, r, Object.keys(gunSay).length, TAM);
    form(hh, 7, r, sumifs(7, kos), km.reduce(function (a, m) { return a + yuv(m.sure / 60); }, 0), SAAT);
    form(hh, 8, r, sumifs(8, kos), top('paket'), TAM);
    form(hh, 9, r, sumifs(9, kos), top('cift'), TAM);
    form(hh, 10, r, sumifs(13, kos), top('saatKazanc'), TL);
    form(hh, 11, r, sumifs(14, kos), top('paketKazanc'), TL);
    form(hh, 12, r, 'K' + R + '+L' + R, brut, TL);
    form(hh, 13, r, 'SUMIFS(' + ref(KS, 7, kR1, kR2) + ',' + ref(KS, 8, kR1, kR2) + ',$R' + R + ')', kes, TL);
    form(hh, 14, r, 'M' + R + '-N' + R, brut - kes, TL);
    form(hh, 15, r, 'COUNTIFS(' + ref(MD, 19, mR1, mR2) + ',$R' + R + ',' + ref(MD, 16, mR1, mR2) + ',"<>Onaylandı")', km.filter(function (m) { return m.durum !== 'Onaylandı'; }).length, TAM);
    yaz(hh, 16, r, k.onay || 'Gönderilmedi'); yaz(hh, 17, r, k.id);
  });
  var hIlk = hb + 1, hSon = hb + d.kuryeler.length;
  if (d.kuryeler.length) {
    var ht = hSon + 1;
    yaz(hh, 0, ht, 'TOPLAM (' + d.kuryeler.length + ' kurye)');
    for (var c2 = 6; c2 <= 15; c2++) {
      var z = c2 >= 10 && c2 <= 14 ? TL : c2 === 7 ? SAAT : TAM, v2 = 0;
      d.kuryeler.forEach(function (k, i) { var h = hh[A(c2, hb + 1 + i)]; v2 += h ? h.v : 0; });
      form(hh, c2, ht, 'SUM(' + S(c2) + (hIlk + 1) + ':' + S(c2) + (hSon + 1) + ')', v2, z);
    }
    hh['!autofilter'] = { ref: 'A' + (hb + 1) + ':R' + (hSon + 1) };
  }
  bitir(hh, 17, Math.max(hb, hSon + 1));
  hh['!cols'] = [24, 15, 30, 13, 11, 28, 8, 9, 8, 8, 14, 14, 15, 14, 16, 10, 30, 12].map(function (w) { return { wch: w }; });
  hh['!merges'] = [{ s: { c: 0, r: 0 }, e: { c: 14, r: 0 } }, { s: { c: 0, r: 1 }, e: { c: 14, r: 1 } }];

  var wb = X.utils.book_new();
  X.utils.book_append_sheet(wb, hh, HH);
  X.utils.book_append_sheet(wb, gg, GG);
  X.utils.book_append_sheet(wb, md, MD);
  X.utils.book_append_sheet(wb, ks, KS);
  wb.Props = { Title: baslik, Author: d.firma || 'Akıllı Kurye' };
  return wb;
}

/* ---- Panel: tek dokunuşla indir ---- */
function hakedisHafta(n) { var hb = gunEkle(haftaBasi(tarihStr()), -7 * n); return { bas: hb, bit: gunEkle(hb, 6) }; }
function hakedisKartHtml() {
  var g = hakedisHafta(1), b = hakedisHafta(0), ozel = ['buhafta', 'gecenhafta'].indexOf(Y.aralik) < 0;
  function d(a) { return a.bas.slice(8) + '.' + a.bas.slice(5, 7) + ' – ' + a.bit.slice(8) + '.' + a.bit.slice(5, 7); }
  return '<div class="kart hakedis-kart"><div class="hk-bas">' + IK.indir + '<div><b>Hakediş Excel\'i</b><span>Saat, paket ve hakediş gün gün ve haftalık toplam, IBAN\'larla</span></div></div>' +
    '<div class="hk-dugme"><button class="btn sari" data-is="hakedisIndir" data-b="' + g.bas + '" data-e="' + g.bit + '">Geçen hafta <small>' + d(g) + '</small></button>' +
    '<button class="btn ikincil" data-is="hakedisIndir" data-b="' + b.bas + '" data-e="' + b.bit + '">Bu hafta <small>' + d(b) + '</small></button>' +
    (ozel && Y.bas && Y.bit ? '<button class="btn ikincil" data-is="hakedisIndir" data-b="' + Y.bas + '" data-e="' + Y.bit + '">Seçili tarihler <small>' + d({ bas: Y.bas, bit: Y.bit }) + '</small></button>' : '') + '</div></div>';
}
function hakedisIndir(bas, bit, btn) {
  var bitti = mesgul(btn, 'Hazırlanıyor');
  Promise.all([api('hakedisDokum', token(), bas, bit), betikYukle(XLSX_YOL)]).then(function (s) {
    bitti();
    var d = s[0];
    if (!d.mesailer.length && !d.kesintiler.length) { bildir('Bu tarihlerde kapanmış mesai yok.' + (d.acik ? ' ' + d.acik + ' mesai hâlâ açık.' : '')); return; }
    var z = new Date(), ol = tarihStr() + ' ' + ('0' + z.getHours()).slice(-2) + ':' + ('0' + z.getMinutes()).slice(-2);
    var wb = hakedisKitap(d, XLSX, ol.slice(8, 10) + '.' + ol.slice(5, 7) + '.' + ol.slice(0, 4) + ol.slice(10));
    var bek = d.mesailer.filter(function (m) { return m.durum !== 'Onaylandı'; }).length;
    var ozet = d.kuryeler.length + ' kurye, ' + d.mesailer.length + ' mesai' + (bek ? '. ' + bek + ' mesai onay bekliyor, dosyada işaretli.' : '.');
    if (AK.DEMO) { bildir('Önizlemede dosya inmez. Gerçek panelde "hakedis-' + d.bas + '_' + d.bit + '.xlsx" iner: ' + ozet, null, null, 7000); return; }
    XLSX.writeFile(wb, 'hakedis-' + d.bas + '_' + d.bit + '.xlsx', { compression: true });
    bildir('Excel indi: ' + ozet, null, null, 6000);
  }).catch(function (e) { bitti(); if (!hataIsle(e)) bildir(hataMetni(e)); });
}
eylemleriBagla({ hakedisIndir: function (el) { hakedisIndir(el.getAttribute('data-b'), el.getAttribute('data-e'), el); } });

/* ---- Kurye hakediş onayı: yönetici doğrular → kurye onaylar ya da nedeniyle itiraz eder ---- */
function hoDurum() { if (!Y.ho) Y.ho = { hafta: gunEkle(haftaBasi(tarihStr()), -7), veri: null, anahtar: '' }; return Y.ho; }
function hakedisOnayYukle(zorla) {
  var o = hoDurum(), bas = o.hafta, bit = gunEkle(bas, 6), an = bas + '|' + bit;
  if (!zorla && (o.anahtar === an || o.yukleniyor === an)) return;
  o.yukleniyor = an; o.hata = '';
  api('hakedisListe', token(), bas, bit).then(function (r) {
    if (o.yukleniyor !== an) return;
    o.veri = r; o.anahtar = an; o.yukleniyor = '';
    if (Y.sekme === 'rapor' && (Y.raporGorunum || 'hkonay') === 'hkonay' && !modalAcik()) ciz();
  }).catch(function (e) { o.yukleniyor = ''; o.hata = hataMetni(e); if (!hataIsle(e) && Y.sekme === 'rapor') ciz(); });
}
function hoGonderilebilir(x) { return !x.bekleyen && !x.acik && (!x.kayit || (x.degisti && x.kayit.durum !== 'İtiraz etti')); }
function hakedisOnaySayfa() {
  var o = hoDurum(), bas = o.hafta, bit = gunEkle(bas, 6), bugun = tarihStr();
  hakedisOnayYukle();
  function kisa(t) { return t.slice(8) + '.' + t.slice(5, 7); }
  var h = '<p class="soluk">Mesaileri onayladıktan sonra haftanın hakedişini kuryelere gönder. Kurye uygulamada gün gün dökümü görür; doğruysa onaylar, hata varsa nedenini yazıp reddeder.</p>' +
    '<div class="hk-hafta"><button class="ikon-btn" data-is="hoHafta" data-n="-7" aria-label="Önceki hafta">' + IK.geri + '</button><div><b>' + kisa(bas) + ' – ' + kisa(bit) + '</b><span>' +
    (bas === gunEkle(haftaBasi(bugun), -7) ? 'Geçen hafta' : bas === haftaBasi(bugun) ? 'Bu hafta' : 'Hafta') + '</span></div>' +
    '<button class="ikon-btn" data-is="hoHafta" data-n="7" aria-label="Sonraki hafta"' + (bas >= haftaBasi(bugun) ? ' disabled' : '') + '>' + IK.ok + '</button></div>';
  if (o.hata && !o.veri) return h + '<div class="hata-mesaj">' + esc(o.hata) + '</div>';
  if (!o.veri || o.anahtar !== bas + '|' + bit) return h + '<div class="yukleniyor"><span class="donuyor"></span></div>';
  var v = o.veri, z = v.ozet, l = v.satirlar.slice();
  var gon = l.filter(hoGonderilebilir);
  h += '<div class="hk-ozet"><span class="chip c-onay">' + z.onay + ' onayladı</span><span class="chip c-bekliyor">' + z.bekliyor + ' kuryenin onayında</span>' +
    (z.itiraz ? '<span class="chip c-red">' + z.itiraz + ' itiraz</span>' : '') + '<span class="chip c-pasif">' + z.gonderilmedi + ' gönderilmedi</span>' +
    (z.eksik ? '<span class="chip c-turuncu">' + z.eksik + ' kuryenin mesai onayı eksik</span>' : '') + '</div>';
  if (bit >= bugun) h += '<div class="oneri" style="margin:0 0 12px">Bu hafta henüz bitmedi. Hafta bitince göndermen daha doğru olur.</div>';
  h += gon.length ? '<button class="btn sari tam mt8" data-is="hoGonder" data-ids="' + esc(gon.map(function (x) { return x.kuryeId; }).join(',')) + '">' + IK.onay + gon.length + ' kuryeye onaya gönder</button>'
    : l.length ? '<p class="not-kucuk">Gönderilecek yeni hakediş yok.' + (z.eksik ? ' Paket sayısı yazılmamış mesaisi olan kuryeler, paket yazılınca gönderilebilir.' : '') + '</p>' : '';
  if (!l.length) return h + '<div class="kart bos-mesaj">' + IK.cuzdan + 'Bu hafta mesai yok.</div>';
  var sira = function (x) { return x.kayit && x.kayit.durum === 'İtiraz etti' ? 0 : x.degisti ? 1 : (x.bekleyen || x.acik) ? 2 : !x.kayit ? 3 : x.kayit.durum === 'Onay bekliyor' ? 4 : 5; };
  l.sort(function (a, b) { return sira(a) - sira(b) || a.ad.localeCompare(b.ad, 'tr'); });
  h += '<div class="liste mt8">' + l.map(function (x) {
    var k = x.kayit, chip = !k ? '<span class="chip c-pasif">Gönderilmedi</span>' : k.durum === 'Onayladı' ? '<span class="chip c-onay">Onayladı</span>' :
      k.durum === 'İtiraz etti' ? '<span class="chip c-red">İtiraz etti</span>' : '<span class="chip c-bekliyor">Kuryenin onayında</span>';
    var r = '<div class="k-satir hk-y">' + avatar({ id: x.kuryeId, ad: x.ad }) + '<div class="govde"><b>' + esc(x.ad) + '</b><div class="alt">Net <b>' + tl(x.net) + '</b> · ' + saatF(x.sure) + ' · ' +
      sayiF(x.paket + x.cift) + ' paket' + (x.kesinti ? ' · ' + tl(x.kesinti) + ' kesinti' : '') + '</div><div class="chipler">' + chip +
      (x.bekleyen ? '<span class="chip c-turuncu">' + x.bekleyen + ' mesai paket bekliyor</span>' : '') + (x.acik ? '<span class="chip c-turuncu">' + x.acik + ' mesai açık</span>' : '') +
      (x.degisti ? '<span class="chip c-turuncu">Gönderdikten sonra değişti (' + tl(k.net) + ' → ' + tl(x.net) + ')</span>' : '') +
      (k && k.cevap ? '<span class="soluk" style="font-size:12px">' + esc(k.cevap) + '</span>' : '') + '</div>';
    if (k && k.durum === 'İtiraz etti') r += '<div class="hk-itiraz"><b>Kuryenin itirazı:</b> ' + esc(k.neden) + '</div>' +
      '<div class="hk-cevap"><input id="hoNot_' + esc(x.kuryeId) + '" maxlength="300" placeholder="Kuryeye not (isteğe bağlı): ör. 12.12 paketi düzeltildi">' +
      '<button class="btn kucuk sari" data-is="hoTekrar" data-k="' + esc(x.kuryeId) + '"' + (x.bekleyen || x.acik ? ' disabled' : '') + '>Düzelttim, tekrar gönder</button></div>';
    else if (x.bekleyen || x.acik) r += '<button class="metin-btn" data-is="sekme" data-s="onay" style="font-size:13px">Mesailere git</button>';
    else if (!k || x.degisti) r += '<button class="btn kucuk ikincil mt8" data-is="hoTekrar" data-k="' + esc(x.kuryeId) + '">' + (k ? 'Güncelini gönder' : 'Onaya gönder') + '</button>';
    if (k && k.gecmis) r += '<details class="hk-gecmis"><summary>Geçmiş</summary><pre>' + esc(k.gecmis) + '</pre></details>';
    return r + '</div></div>';
  }).join('') + '</div>';
  return h;
}
function hoGonder(ids, not, btn) {
  var o = hoDurum(), bas = o.hafta, bit = gunEkle(bas, 6), bitti = mesgul(btn, 'Gönderiliyor');
  api('hakedisGonder', token(), bas, bit, ids, not || '').then(function (r) {
    bildir(r.gonderilen ? r.gonderilen + ' kuryenin hakedişi onaya gönderildi.' + (r.eksik.length ? ' ' + r.eksik.length + ' kuryenin mesai onayı eksik, gönderilmedi.' : '') :
      r.eksik.length ? 'Gönderilmedi: önce mesaileri onayla (' + r.eksik.map(function (x) { return x.ad; }).join(', ') + ').' : 'Gönderilecek yeni hakediş yok.', null, null, 6000);
    hakedisOnayYukle(true); yukle(true);
  }).catch(function (e) { bitti(); if (!hataIsle(e)) bildir(hataMetni(e)); });
}
eylemleriBagla({
  hoHafta: function (el) { var o = hoDurum(); o.hafta = gunEkle(o.hafta, +el.getAttribute('data-n')); o.veri = null; ciz(); },
  hoGonder: function (el) { hoGonder(el.getAttribute('data-ids').split(','), '', el); },
  hoTekrar: function (el) { var k = el.getAttribute('data-k'), n = document.getElementById('hoNot_' + k); hoGonder([k], n ? n.value : '', el); }
});

/* ================================================================= */
/* Restoran restoran hakediş: kuryeler, işletme ekstresi, ödemeler     */
/* ================================================================= */
function hrD() { var o = hoDurum(); if (!o.r) o.r = { liste: null, la: '', detay: null, da: '', yuk: {}, hata: '' }; return o; }
function hrYukle(an, cagri, yaz) {
  var o = hrD();
  if (o.r.yuk[an]) return;
  o.r.yuk[an] = 1; o.r.hata = '';
  cagri().then(function (r) { delete o.r.yuk[an]; yaz(r); if (Y.sekme === 'rapor' && (Y.raporGorunum || 'hkonay') === 'hkonay' && !modalAcik()) ciz(); })
    .catch(function (e) { delete o.r.yuk[an]; o.r.hata = hataMetni(e); if (!hataIsle(e) && Y.sekme === 'rapor' && !modalAcik()) ciz(); });
}
function hrYenile() { var o = hrD(); o.r.la = ''; o.r.da = ''; o.r.ka = ''; o.r.dk = null; ciz(); }
function hrHaftaHtml(bas) {
  var bit = gunEkle(bas, 6), bugun = tarihStr();
  function kisa(t) { return t.slice(8) + '.' + t.slice(5, 7); }
  return '<div class="hk-hafta"><button class="ikon-btn" data-is="hoHafta" data-n="-7" aria-label="Önceki hafta">' + IK.geri + '</button><div><b>' + kisa(bas) + ' – ' + kisa(bit) + '</b><span>' +
    (bas === gunEkle(haftaBasi(bugun), -7) ? 'Geçen hafta' : bas === haftaBasi(bugun) ? 'Bu hafta' : 'Hafta') + '</span></div>' +
    '<button class="ikon-btn" data-is="hoHafta" data-n="7" aria-label="Sonraki hafta"' + (bas >= haftaBasi(bugun) ? ' disabled' : '') + '>' + IK.ok + '</button></div>';
}
function tahsilChip(th, is) {
  if (is && is.ucretYok) return '<span class="chip c-turuncu">İşletme ücreti yazılmadı</span>';
  if (th && th.durum === 'Alındı') return '<span class="chip c-onay">Ödeme alındı</span>';
  return '<span class="chip c-bekliyor">Ödeme alınmadı' + (th && th.gonderim ? ' · ekstre gönderildi' : '') + '</span>';
}
/** Restoran hakediş sekmesi: liste ya da seçili restoranın ayrıntısı */
function hakedisRestoranSayfa() {
  var o = hrD();
  if (o.eski) return '<button class="metin-btn hr-geri" data-is="hrEski" data-v="0">' + IK.geri + 'Restoranlara dön</button>' + hakedisOnaySayfa();
  if (o.rid) return hrDetaySayfa(o.rid);
  var g = o.gorunum || 'restoran';
  return '<div class="sekme hr-sec"><button data-is="hrGorunum" data-g="restoran" class="' + (g === 'restoran' ? 'aktif' : '') + '">Restoran restoran</button>' +
    '<button data-is="hrGorunum" data-g="kurye" class="' + (g === 'kurye' ? 'aktif' : '') + '">Kurye kurye</button></div>' + (g === 'kurye' ? hrKuryeSayfa() : hrListeSayfa());
}
function hrListeSayfa() {
  var o = hrD(), bas = o.hafta, bit = gunEkle(bas, 6);
  if (o.r.la !== bas) hrYukle('l' + bas, function () { return api('hakedisRestoranlar', token(), bas, bit); }, function (r) { o.r.liste = r; o.r.la = bas; });
  var h = '<p class="soluk">Restorana dokun: o hafta orada çalışan kuryeler, saatleri ve paketleri. Kuryeye dokununca gün gün çalışması açılır.</p>' + hrHaftaHtml(bas);
  if (o.r.hata && o.r.la !== bas) return h + '<div class="hata-mesaj">' + esc(o.r.hata) + '</div>';
  if (!o.r.liste || o.r.la !== bas) return h + '<div class="yukleniyor"><span class="donuyor"></span></div>';
  var v = o.r.liste, t = v.toplam;
  h += '<div class="istat genis">' +
    '<div class="kutu sari"><div class="e">Kuryelere</div><div class="d">' + tl(t.kuryeTutar) + '</div><div class="a">' + v.restoranlar.length + ' restoran</div></div>' +
    '<div class="kutu vurgu"><div class="e">İşletmelerden (KDV dahil)</div><div class="d">' + tl(t.dahil) + '</div><div class="a">KDV hariç ' + tl(t.haric) + '</div></div>' +
    '<div class="kutu"><div class="e">Alınan</div><div class="d">' + tl(t.alinan) + '</div><div class="a">kalan ' + tl(Math.max(0, t.dahil - t.alinan)) + '</div></div></div>';
  if (!v.restoranlar.length) h += '<div class="kart bos-mesaj">' + IK.restoran + 'Bu hafta restoranlarda mesai yok.</div>';
  h += v.restoranlar.map(function (r) {
    var n = r.kurye, on = r.onay, chips = [];
    if (on.itiraz) chips.push('<span class="chip c-red">' + on.itiraz + ' itiraz</span>');
    if (on.onay) chips.push('<span class="chip c-onay">' + on.onay + '/' + n + ' onayladı</span>');
    if (on.bekliyor) chips.push('<span class="chip c-bekliyor">' + on.bekliyor + ' kuryenin onayında</span>');
    if (r.gonderilmedi) chips.push('<span class="chip c-pasif">' + r.gonderilmedi + ' gönderilmedi</span>');
    if (r.bekleyen || r.acik) chips.push('<span class="chip c-turuncu">' + (r.bekleyen + r.acik) + ' mesai eksik</span>');
    chips.push(r.odenmedi > 0 ? '<span class="chip c-bekliyor">' + tl(r.odenmedi) + ' kuryelere ödenecek</span>' : r.odendi > 0 ? '<span class="chip c-onay">Kuryelere ödendi</span>' : '');
    return '<button class="hr-kart" data-is="hrAc" data-r="' + esc(r.id) + '"><div class="hr-bas"><b>' + esc(r.ad) + '</b>' + tahsilChip(r.tahsilat, r.isletme) + '</div>' +
      '<div class="hr-rakam"><div><span>Kurye</span><b>' + n + '</b></div><div><span>Çalışma</span><b>' + saatF(r.sure) + '</b></div><div><span>Paket</span><b>' + sayiF(r.paket + r.cift) + '</b></div>' +
      '<div><span>İşletmeden</span><b>' + (r.isletme.ucretYok ? '–' : tl(r.isletme.dahil)) + '</b></div></div><div class="chipler">' + chips.join('') + '</div></button>';
  }).join('');
  h += '<button class="metin-btn" data-is="hrEski" data-v="1" style="margin-top:6px">Kurye bazında (tüm işletmeler birlikte) eski görünüm</button>';
  return h;
}
function hrDetaySayfa(rid) {
  var o = hrD(), bas = o.hafta, bit = gunEkle(bas, 6), r0 = restoran(rid) || {}, bugun = tarihStr();
  var an = rid + '|' + bas + '|' + (r0.isSaatlik || '') + '|' + (r0.isPaket || '') + '|' + (r0.kdv || ''); // ücret değişince yeniden hesapla
  if (o.r.da !== an) hrYukle('d' + an, function () { return api('hakedisListe', token(), bas, bit, rid); }, function (r) { o.r.detay = r; o.r.da = an; });
  var h = '<button class="metin-btn hr-geri" data-is="hrAc" data-r="">' + IK.geri + 'Tüm restoranlar</button><h2 class="hr-baslik">' + esc(r0.ad || 'Restoran') + '</h2>' + hrHaftaHtml(bas);
  if (o.r.hata && o.r.da !== an) return h + '<div class="hata-mesaj">' + esc(o.r.hata) + '</div>';
  if (!o.r.detay || o.r.da !== an) return h + '<div class="yukleniyor"><span class="donuyor"></span></div>';
  var v = o.r.detay, z = v.ozet, l = v.satirlar.slice(), is = v.isletme || {}, th = v.tahsilat;
  var gon = l.filter(hoGonderilebilir), odenecek = l.reduce(function (a, x) { return a + x.odenmedi; }, 0), odenen = l.reduce(function (a, x) { return a + x.odendi; }, 0);
  // Kuryeler
  h += '<h3 class="hr-alt">Kuryeler <span>' + l.length + '</span></h3>';
  if (!l.length) h += '<div class="kart bos-mesaj">' + IK.cuzdan + 'Bu hafta bu restoranda mesai yok.</div>';
  else {
    h += '<div class="hk-ozet"><span class="chip c-onay">' + z.onay + ' onayladı</span><span class="chip c-bekliyor">' + z.bekliyor + ' kuryenin onayında</span>' +
      (z.itiraz ? '<span class="chip c-red">' + z.itiraz + ' itiraz</span>' : '') + '<span class="chip c-pasif">' + z.gonderilmedi + ' gönderilmedi</span>' +
      (z.eksik ? '<span class="chip c-turuncu">' + z.eksik + ' kuryenin mesai onayı eksik</span>' : '') + '</div>';
    if (bit >= bugun) h += '<div class="oneri" style="margin:0 0 12px">Bu hafta henüz bitmedi. Hafta bitince göndermen daha doğru olur.</div>';
    h += '<div class="hr-dugmeler">' + (gon.length ? '<button class="btn sari" data-is="hrGonder" data-ids="' + esc(gon.map(function (x) { return x.kuryeId; }).join(',')) + '">' + IK.onay + 'Kuryelerin onayına gönder (' + gon.length + ')</button>' : '<span class="hr-not">' + (z.gonderilmedi ? 'Önce mesai onaylarını tamamla.' : 'Hepsi kuryelere gönderildi.') + '</span>') +
      (odenecek > 0 ? '<button class="btn yesil" data-is="hrOdendi" data-t="' + odenecek + '">' + IK.cuzdan + 'Hepsi ödendi (' + tl(odenecek) + ')</button>' :
        odenen > 0 ? '<span class="hr-not yesil">' + IK.tik + 'Kuryelere ödendi · <button class="metin-btn" data-is="hrOdemeGeri">geri al</button></span>' : '') + '</div>';
    var sira = function (x) { return x.kayit && x.kayit.durum === 'İtiraz etti' ? 0 : x.degisti ? 1 : (x.bekleyen || x.acik) ? 2 : !x.kayit ? 3 : x.kayit.durum === 'Onay bekliyor' ? 4 : 5; };
    l.sort(function (a, b) { return sira(a) - sira(b) || a.ad.localeCompare(b.ad, 'tr'); });
    h += '<div class="liste">' + l.map(function (x) {
      var k = x.kayit, chip = !k ? '<span class="chip c-pasif">Gönderilmedi</span>' : k.durum === 'Onayladı' ? '<span class="chip c-onay">Onayladı</span>' :
        k.durum === 'İtiraz etti' ? '<span class="chip c-red">İtiraz etti</span>' : '<span class="chip c-bekliyor">Kuryenin onayında</span>';
      var r = '<div class="k-satir hk-y tik" data-is="hkCalisma" data-k="' + esc(x.kuryeId) + '" data-r="' + esc(rid) + '">' + avatar({ id: x.kuryeId, ad: x.ad }) + '<div class="govde"><div class="hr-k1"><b>' + esc(x.ad) + '</b><b>' + tl(x.net) + ' ›</b></div>' +
        '<div class="alt">' + x.gunSayisi + ' gün · ' + saatF(x.sure) + ' · ' + sayiF(x.paket + x.cift) + ' paket' + (x.kesinti ? ' · ' + tl(x.kesinti) + ' kesinti' : '') + '</div><div class="chipler">' + chip +
        (x.odenmedi > 0 ? '<span class="chip c-bekliyor">Ödenmedi</span>' : x.odendi > 0 ? '<span class="chip c-onay">Ödendi</span>' : '') +
        (x.bekleyen ? '<span class="chip c-turuncu">' + x.bekleyen + ' mesai paket bekliyor</span>' : '') + (x.acik ? '<span class="chip c-turuncu">' + x.acik + ' mesai açık</span>' : '') +
        (x.degisti ? '<span class="chip c-turuncu">Gönderdikten sonra değişti (' + tl(k.net) + ' → ' + tl(x.net) + ')</span>' : '') + '</div>';
      if (k && k.durum === 'İtiraz etti') r += '<div class="hk-itiraz"><b>Kuryenin itirazı:</b> ' + esc(k.neden) + '</div>' +
        '<div class="hk-cevap"><input id="hoNot_' + esc(x.kuryeId) + '" maxlength="300" placeholder="Kuryeye not (isteğe bağlı)">' +
        '<button class="btn kucuk sari" data-is="hrTekrar" data-k="' + esc(x.kuryeId) + '"' + (x.bekleyen || x.acik ? ' disabled' : '') + '>Düzelttim, tekrar gönder</button></div>';
      else if (x.bekleyen || x.acik) r += '<button class="metin-btn" data-is="sekme" data-s="onay" style="font-size:13px">Mesailere git</button>';
      else if (k && x.degisti) r += '<button class="btn kucuk ikincil mt8" data-is="hrTekrar" data-k="' + esc(x.kuryeId) + '">Güncelini gönder</button>';
      return r + '</div></div>';
    }).join('') + '</div>';
  }
  // İşletme
  h += '<h3 class="hr-alt">İşletmeden alınacak</h3>';
  if (is.ucretYok) {
    h += '<div class="kart hr-isletme"><p class="soluk" style="margin:0 0 12px">Bu restoranın işletme ücreti yazılmamış. Saatlik ve paket başı ücreti (KDV hariç) yaz, ekstre hesaplansın.</p>' +
      '<button class="btn sari" data-is="rDuzenle" data-id="' + esc(rid) + '">' + IK.kalem + 'İşletme ücretini yaz</button></div>';
    return h;
  }
  h += '<div class="kart hr-isletme"><dl class="hr-tutar">' +
    '<dt>Çalışma<small>' + saatF(is.sure) + ' × ' + tl(is.saatlik) + '</small></dt><dd>' + tl(is.saatTutar) + '</dd>' +
    '<dt>Paket<small>' + sayiF(is.paket + is.cift) + ' × ' + tl(is.paketUcret) + (is.cift ? ' (' + is.cift + ' çift dahil)' : '') + '</small></dt><dd>' + tl(is.paketTutar) + '</dd>' +
    '<dt class="cizgi">KDV hariç</dt><dd class="cizgi">' + tl(is.haric) + '</dd>' +
    '<dt>KDV (%' + is.kdvOran + ')</dt><dd>' + tl(is.kdv) + '</dd>' +
    '<dt class="buyuk">KDV dahil</dt><dd class="buyuk">' + tl(is.dahil) + '</dd></dl>' +
    (is.bekleyen ? '<p class="oneri" style="margin:10px 0 0">' + is.bekleyen + ' mesaide paket sayısı bekleniyor; yazılınca tutar değişebilir.</p>' : '') +
    '<div class="hr-tahsil">' + tahsilChip(th, is) + (th && th.alinma ? '<span class="soluk">' + esc(th.alinma) + '</span>' : th && th.gonderim ? '<span class="soluk">Gönderildi ' + esc(th.gonderim) + '</span>' : '') + '</div>' +
    '<div class="hr-dugmeler">' +
    '<button class="btn ikincil" data-is="hrLink" data-r="' + esc(rid) + '">' + IK.whatsapp + 'Ekstre linkini gönder</button>' +
    '<button class="btn ikincil" data-is="hrGorsel" data-r="' + esc(rid) + '">' + IK.indir + 'Ödeme görseli</button>' +
    (th && th.durum === 'Alındı' ? '<button class="btn ikincil" data-is="hrTahsil" data-d="Alınmadı">Alınmadı olarak işaretle</button>'
      : '<button class="btn yesil" data-is="hrTahsil" data-d="Alındı">' + IK.tik + 'Ödeme alındı</button>') + '</div></div>';
  return h;
}
function isletmeUrl(an, bas) { return location.href.replace(/[#?].*$/, '').replace(/yonetim\/.*$/, 'isletme/') + '?k=' + an + (bas ? '&h=' + bas : ''); }
function hrIsletmeMetni(v, url) {
  var is = v.isletme, o = hrD();
  return 'Merhaba, ' + (v.restoran ? v.restoran.ad : '') + ' için ' + tarihGoster2(o.hafta) + ' – ' + tarihGoster2(gunEkle(o.hafta, 6)) + ' haftası kurye hizmeti:\n' +
    saatF(is.sure) + ' çalışma, ' + (is.paket + is.cift) + ' paket\nKDV hariç: ' + tl(is.haric) + '\nKDV (%' + is.kdvOran + '): ' + tl(is.kdv) + '\n*KDV dahil: ' + tl(is.dahil) + '*' +
    (url ? '\n\nKurye, gün ve saat ayrıntısı: ' + url : '') + (Y.veri.ayar.odemeBilgi ? '\n\nÖdeme: ' + Y.veri.ayar.odemeBilgi : '');
}
eylemleriBagla({
  hrAc: function (el) { var o = hrD(); o.rid = el.getAttribute('data-r') || ''; o.r.da = ''; ciz(); window.scrollTo(0, 0); },
  hrEski: function (el) { var o = hrD(); o.eski = el.getAttribute('data-v') === '1'; ciz(); window.scrollTo(0, 0); },
  hrGonder: function (el) {
    var o = hrD(), bas = o.hafta, bit = gunEkle(bas, 6), ids = el.getAttribute('data-ids').split(','), b = mesgul(el, 'Gönderiliyor');
    api('hakedisGonder', token(), bas, bit, ids, '', o.rid).then(function (r) {
      bildir(r.gonderilen ? r.gonderilen + ' kuryenin hakedişi uygulamasına gönderildi; kuryeler onaylayacak.' : 'Gönderilecek yeni hakediş yok.', null, null, 5000);
      hrYenile(); yukle(true);
    }).catch(function (e) { b(); if (!hataIsle(e)) bildir(hataMetni(e)); });
  },
  hrTekrar: function (el) {
    var o = hrD(), k = el.getAttribute('data-k'), n = document.getElementById('hoNot_' + k), b = mesgul(el, 'Gönderiliyor');
    api('hakedisGonder', token(), o.hafta, gunEkle(o.hafta, 6), [k], n ? n.value : '', o.rid).then(function (r) { bildir(r.gonderilen ? 'Kuryeye tekrar gönderildi.' : 'Gönderilmedi.'); hrYenile(); yukle(true); })
      .catch(function (e) { b(); if (!hataIsle(e)) bildir(hataMetni(e)); });
  },
  hrOdendi: function (el) {
    if (el.getAttribute('data-onay') !== '1') {
      el.setAttribute('data-onay', '1'); var eski = el.innerHTML; el.innerHTML = IK.cuzdan + 'Hepsi ödendi olarak işaretlensin mi? Tekrar dokun';
      setTimeout(function () { if (document.body.contains(el) && el.getAttribute('data-onay') === '1') { el.removeAttribute('data-onay'); el.innerHTML = eski; } }, 5000);
      return;
    }
    var o = hrD(), b = mesgul(el, 'İşaretleniyor');
    api('odemeHepsi', token(), o.hafta, gunEkle(o.hafta, 6), o.rid, true).then(function (r) {
      bildir(r.isaretlenen + ' mesai ödendi olarak işaretlendi (' + tl(r.tutar) + ').' + (r.bekleyen ? ' ' + r.bekleyen + ' mesaide paket sayısı beklendiği için işaretlenmedi.' : ''), null, null, 5000);
      hrYenile(); yukle(true);
    }).catch(function (e) { b(); if (!hataIsle(e)) bildir(hataMetni(e)); });
  },
  hrOdemeGeri: function (el) {
    var o = hrD(), b = mesgul(el, '…');
    api('odemeHepsi', token(), o.hafta, gunEkle(o.hafta, 6), o.rid, false).then(function (r) { bildir(r.isaretlenen + ' mesainin ödemesi geri alındı.'); hrYenile(); yukle(true); })
      .catch(function (e) { b(); if (!hataIsle(e)) bildir(hataMetni(e)); });
  },
  hrTahsil: function (el) {
    var o = hrD(), d = el.getAttribute('data-d'), b = mesgul(el, 'Kaydediliyor');
    api('tahsilatYaz', token(), o.rid, o.hafta, d).then(function () { bildir(d === 'Alındı' ? 'Ödeme alındı olarak işaretlendi.' : 'Ödeme alınmadı olarak işaretlendi.'); hrYenile(); })
      .catch(function (e) { b(); if (!hataIsle(e)) bildir(hataMetni(e)); });
  },
  hrLink: function (el) {
    var o = hrD(), v = o.r.detay, rid = el.getAttribute('data-r'), r = restoran(rid) || {};
    modalAc('<h2>Ekstreyi işletmeye gönder</h2><p class="soluk">İşletme bu linkten haftanın kurye, gün, saat ve paket dökümünü ve KDV hariç / dahil tutarı görür, görsel olarak indirebilir. Giriş gerektirmez.</p><div id="hrL"><span class="donuyor"></span></div>');
    api('isletmeLinki', token(), rid, false).then(function (an) {
      var u = isletmeUrl(an, o.hafta), m = hrIsletmeMetni(v, u), kutu = document.getElementById('hrL'); if (!kutu) return;
      kutu.innerHTML = '<pre class="mesaj-kutu">' + esc(m) + '</pre>' +
        '<a class="btn yesil" target="_blank" rel="noopener" data-is="hrGonderildi" href="' + esc(wa(r.yetkiliTel || '', m)) + '">' + IK.whatsapp + (r.yetkiliTel ? 'Yetkiliye WhatsApp\'tan gönder' : 'WhatsApp\'tan gönder') + '</a>' +
        (r.yetkiliTel ? '<a class="btn ikincil mt8" target="_blank" rel="noopener" data-is="hrGonderildi" href="' + esc('https://wa.me/?text=' + encodeURIComponent(m)) + '">' + IK.whatsapp + 'Gruba / başka kişiye gönder</a>' : '') +
        '<div class="link-kutu mt8"><input readonly value="' + esc(u) + '" onclick="this.select()"><a class="ikon-btn" href="' + esc(u) + '" target="_blank" rel="noopener" aria-label="Linki aç">' + IK.ok + '</a></div>' +
        '<button class="metin-btn mt8" data-is="hrLinkYenile" data-r="' + esc(rid) + '">Linki yenile (eski link çalışmaz)</button>';
    }).catch(function (e) { var k = document.getElementById('hrL'); if (k) hataGoster(k, e); });
  },
  hrLinkYenile: function (el) {
    if (el.getAttribute('data-onay') !== '1') { el.setAttribute('data-onay', '1'); el.textContent = 'Eski link kapanacak. Emin misin? Tekrar dokun'; return; }
    var b = mesgul(el, 'Yenileniyor');
    api('isletmeLinki', token(), el.getAttribute('data-r'), true).then(function () { modalKapat(); bildir('Yeni link oluşturuldu. Tekrar "Ekstre linkini gönder"e dokun.'); })
      .catch(function (e) { b(); if (!hataIsle(e)) bildir(hataMetni(e)); });
  },
  hrGonderildi: function () { var o = hrD(); api('tahsilatYaz', token(), o.rid, o.hafta, '', true).then(function () { o.r.da = ''; }).catch(function () {}); },
  hrGorsel: function (el) {
    var o = hrD(), rid = el.getAttribute('data-r'), v = o.r.detay, b = mesgul(el, 'Hazırlanıyor');
    api('isletmeLinki', token(), rid, false).then(function (an) {
      return api('isletmeEkstre', an, o.hafta).then(function (d) { return { d: d, an: an }; });
    }).then(function (x) {
      var m = hrIsletmeMetni(v, isletmeUrl(x.an, o.hafta));
      return ekstrePaylas(x.d, m).then(function (s) {
        b();
        if (s === 'paylasildi') { api('tahsilatYaz', token(), rid, o.hafta, '', true).then(function () { o.r.da = ''; }).catch(function () {}); bildir('Görsel paylaşıldı.'); }
        else if (s === 'indirildi') bildir('Görsel indirildi: telefonunun İndirilenler klasöründe.');
      });
    }).catch(function (e) { b(); if (!hataIsle(e)) bildir(hataMetni(e)); });
  }
});

/* ---- Kurye kurye: haftalık çalışma ekranı ---- */
/** Haftanın bütün mesai ve kesinti dökümü (bir kez yüklenir, kuryelerin çalışma ekranında kullanılır) */
function hrDokum(bas) {
  var o = hrD();
  if (o.r.dk && o.r.dk.bas === bas && Date.now() - o.r.dk.z < 60000) return Promise.resolve(o.r.dk.v);
  return api('hakedisDokum', token(), bas, gunEkle(bas, 6)).then(function (v) { o.r.dk = { bas: bas, v: v, z: Date.now() }; return v; });
}
function hkSade(s) { return String(s || '').toLocaleLowerCase('tr').replace(/\s+/g, ' ').trim(); }
/** Kuryenin haftası gün gün: hangi gün, hangi restoranda, kaç saat, kaç paket, ne kadar. rid boşsa tüm restoranlar. */
function hkCalismaAc(kid, rid) {
  var o = hrD(), bas = o.hafta, bit = gunEkle(bas, 6), k = kurye(kid) || { id: kid, ad: '' }, r = rid ? restoran(rid) : null;
  modalAc('<div id="hkC"><div class="yukleniyor"><span class="donuyor"></span></div></div>', { genis: true });
  hrDokum(bas).then(function (d) {
    var el = document.getElementById('hkC'); if (!el) return;
    var ml = d.mesailer.filter(function (m) { return m.kuryeId === kid && (!rid || m.restoranId === rid || (!m.restoranId && r && hkSade(m.restoran) === hkSade(r.ad))); });
    var kl = d.kesintiler.filter(function (x) { return x.kuryeId === kid && (!rid || (r && hkSade(x.restoran) === hkSade(r.ad))); });
    var ad = k.ad || ((d.kuryeler.filter(function (x) { return x.id === kid; })[0] || {}).ad) || (ml[0] || {}).kurye || '';
    var t = { gun: {}, sure: 0, paket: 0, cift: 0, brut: 0, kes: 0, bek: 0, odenmedi: 0 };
    ml.forEach(function (m) { t.gun[m.tarih] = 1; t.sure += m.sure; t.paket += m.paket; t.cift += m.cift; t.brut += m.toplam; if (m.durum !== 'Onaylandı') t.bek++; else if (m.odeme !== 'Ödendi') t.odenmedi += m.toplam; });
    kl.forEach(function (x) { t.kes += x.tutar; });
    var net = Math.round((t.brut - t.kes) * 100) / 100;
    var h = '<div class="hkc-bas">' + avatar({ id: kid, ad: ad || '?' }, 48) + '<div><h2>' + esc(ad) + '</h2><span>' + esc(tarihGoster2(bas) + ' – ' + tarihGoster2(bit)) + ' · ' + esc(r ? r.ad : 'Tüm restoranlar') + '</span></div></div>';
    h += '<div class="hkc-ozet' + (t.kes ? ' k5' : '') + '"><div><span>Gün</span><b>' + Object.keys(t.gun).length + '</b></div><div><span>Çalışma</span><b>' + saatF(t.sure) + '</b></div>' +
      '<div><span>Paket</span><b>' + sayiF(t.paket + t.cift) + (t.cift ? '<small> (' + t.cift + ' çift)</small>' : '') + '</b></div><div><span>Brüt</span><b>' + tl(t.brut) + '</b></div>' +
      (t.kes ? '<div><span>Kesinti</span><b class="kirmizi-yazi">−' + tl(t.kes) + '</b></div>' : '') + '<div class="net"><span>Net hakediş</span><b>' + tl(net) + '</b></div></div>';
    if (t.bek) h += '<p class="oneri" style="margin:0 0 10px">' + t.bek + ' mesai henüz onaylanmadı; tutar değişebilir.</p>';
    h += '<div class="hkc-gunler">';
    for (var i = 0; i < 7; i++) {
      var g = gunEkle(bas, i), gl = ml.filter(function (m) { return m.tarih === g; });
      h += '<div class="hkc-gun' + (gl.length ? '' : ' bos') + '"><div class="hkc-t"><b>' + GUN_K[haftaGunu(g)] + '</b><span>' + g.slice(8) + '.' + g.slice(5, 7) + '</span></div><div class="hkc-m">';
      if (!gl.length) h += '<span class="soluk">Çalışmadı</span>';
      gl.forEach(function (m) {
        h += '<div class="hkc-satir"><div><b>' + esc(m.giris.slice(11) + '–' + (m.cikis ? m.cikis.slice(11) : '…')) + '</b>' + (rid ? '' : '<small>' + esc(m.restoran) + '</small>') +
          '<small>' + saatF(m.sure) + ' · ' + m.paket + ' paket' + (m.cift ? ' + ' + m.cift + ' çift' : '') + '</small></div><div class="sag"><b>' + tl(m.toplam) + '</b>' + mesaiChip(m.durum, m.odeme) + '</div></div>';
      });
      h += '</div></div>';
    }
    h += '</div>';
    if (kl.length) h += '<h3 class="hr-alt">Kesintiler</h3><div class="hkc-gunler">' + kl.map(function (x) {
      return '<div class="hkc-gun"><div class="hkc-t"><b>' + GUN_K[haftaGunu(x.tarih)] + '</b><span>' + x.tarih.slice(8) + '.' + x.tarih.slice(5, 7) + '</span></div><div class="hkc-m"><div class="hkc-satir"><div><b>' + esc(x.olay) + '</b><small>' + esc(x.kesinti) + '</small></div><div class="sag"><b class="kirmizi-yazi">−' + tl(x.tutar) + '</b></div></div></div></div>';
    }).join('') + '</div>';
    var metin = 'Merhaba ' + String(ad).split(' ')[0] + ', ' + tarihGoster2(bas) + ' – ' + tarihGoster2(bit) + ' haftası' + (r ? ' (' + r.ad + ')' : '') + ':\n' +
      ml.map(function (m) { return GUN_K[haftaGunu(m.tarih)] + ' ' + m.tarih.slice(8) + '.' + m.tarih.slice(5, 7) + ' ' + m.giris.slice(11) + '–' + (m.cikis ? m.cikis.slice(11) : '') + ' · ' + saatF(m.sure) + ' · ' + (m.paket + m.cift) + ' paket · ' + tl(m.toplam); }).join('\n') +
      '\n\nToplam ' + saatF(t.sure) + ', ' + (t.paket + t.cift) + ' paket' + (t.kes ? ', kesinti ' + tl(t.kes) : '') + '\n*Net: ' + tl(net) + '*';
    var tel = (kurye(kid) || {}).tel || '';
    h += '<div class="hr-dugmeler mt">' + (tel ? '<a class="btn ikincil" target="_blank" rel="noopener" href="' + esc(wa(tel, metin)) + '">' + IK.whatsapp + 'Kuryeye WhatsApp\'tan gönder</a>' : '') +
      (rid ? '<button class="btn ikincil" data-is="hkCalisma" data-k="' + esc(kid) + '" data-r="">Tüm restoranlarda</button>' : '') + '</div>';
    el.innerHTML = h;
  }).catch(function (e) { var el = document.getElementById('hkC'); if (el) hataGoster(el, e); });
}
/** Hakediş sekmesinde kurye kurye liste (bütün restoranlar birlikte) */
function hrKuryeSayfa() {
  var o = hrD(), bas = o.hafta, bit = gunEkle(bas, 6);
  if (o.r.ka !== bas) hrYukle('k' + bas, function () { return api('hakedisListe', token(), bas, bit); }, function (r) { o.r.kl = r; o.r.ka = bas; });
  var h = hrHaftaHtml(bas);
  if (o.r.hata && o.r.ka !== bas) return h + '<div class="hata-mesaj">' + esc(o.r.hata) + '</div>';
  if (!o.r.kl || o.r.ka !== bas) return h + '<div class="yukleniyor"><span class="donuyor"></span></div>';
  var q = araSade(o.ara || ''), l = o.r.kl.satirlar.filter(function (x) { return x.mesai || x.net; });
  var top = l.reduce(function (a, x) { return a + x.net; }, 0), od = l.reduce(function (a, x) { return a + x.odenmedi; }, 0);
  h += '<div class="istat genis"><div class="kutu sari"><div class="e">Kuryelerin net hakedişi</div><div class="d">' + tl(top) + '</div><div class="a">' + l.length + ' kurye</div></div>' +
    '<div class="kutu vurgu"><div class="e">Ödenecek</div><div class="d">' + tl(od) + '</div><div class="a">onaylı, ödenmemiş</div></div></div>';
  h += '<div class="kurye-ara">' + IK.ara + '<input id="hkAra" type="search" placeholder="Kurye ara" value="' + esc(o.ara || '') + '" autocomplete="off" aria-label="Kurye ara"></div>';
  var g = l.filter(function (x) { return !q || araSade(x.ad).indexOf(q) >= 0; });
  if (!g.length) return h + '<div class="kart bos-mesaj">' + IK.kullanicilar + (l.length ? 'Bu adla kurye yok.' : 'Bu hafta mesai yok.') + '</div>';
  h += '<div class="liste">' + g.map(function (x) {
    return '<div class="k-satir tik" data-is="hkCalisma" data-k="' + esc(x.kuryeId) + '" data-r="">' + avatar({ id: x.kuryeId, ad: x.ad }) + '<div class="govde"><div class="hr-k1"><b>' + esc(x.ad) + '</b><b>' + tl(x.net) + '</b></div>' +
      '<div class="alt">' + x.gunSayisi + ' gün · ' + saatF(x.sure) + ' · ' + sayiF(x.paket + x.cift) + ' paket' + (x.kesinti ? ' · ' + tl(x.kesinti) + ' kesinti' : '') + '</div><div class="chipler">' +
      (x.odenmedi > 0 ? '<span class="chip c-bekliyor">' + tl(x.odenmedi) + ' ödenecek</span>' : x.odendi > 0 ? '<span class="chip c-onay">Ödendi</span>' : '') +
      (x.bekleyen ? '<span class="chip c-turuncu">' + x.bekleyen + ' mesai paket bekliyor</span>' : '') + (x.acik ? '<span class="chip c-turuncu">' + x.acik + ' mesai açık</span>' : '') + '</div></div>' +
      '<div class="sag">' + IK.ok.replace('<svg', '<svg width="20" height="20" style="color:var(--gri2)"') + '</div></div>';
  }).join('') + '</div>';
  return h;
}
eylemleriBagla({
  hkCalisma: function (el, e) {
    var t = e && e.target, c = t && t.closest ? t.closest('button,input,textarea,select,a,details') : null;
    if (c && c !== el && el.contains(c)) return; // satırdaki düğme ya da kutuya dokunuldu
    hkCalismaAc(el.getAttribute('data-k'), el.getAttribute('data-r') || '');
  },
  hrGorunum: function (el) { var o = hrD(); o.gorunum = el.getAttribute('data-g'); o.rid = ''; ciz(); }
});
document.addEventListener('input', function (e) {
  if (!e.target || e.target.id !== 'hkAra') return;
  var o = hrD(); o.ara = e.target.value; clearTimeout(o.araZ);
  o.araZ = setTimeout(function () { var p = e.target.selectionStart; ciz(); var i = document.getElementById('hkAra'); if (i) { i.focus(); i.setSelectionRange(p, p); } }, 250);
});
