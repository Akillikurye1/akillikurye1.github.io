/* Akıllı Kurye – şef atama: her restorana bir şef kurye.
 * Şef, kurye uygulamasında restoranının canlı kadrosunu görür. */
function sefKurye(r) { return r && r.sefId ? (Y.veri.kuryeler || []).filter(function (k) { return k.id === r.sefId; })[0] : null; }
function hedefOzet(l) {
  if (!l || l.length !== 7 || l.every(function (x) { return x === null || x === ''; })) return '';
  var g = ['Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt', 'Paz'], parca = [], i = 0;
  while (i < 7) {
    var j = i; while (j + 1 < 7 && String(l[j + 1]) === String(l[i])) j++;
    if (l[i] !== null && l[i] !== '') parca.push((i === j ? g[i] : g[i] + '–' + g[j]) + ' ' + l[i]);
    i = j + 1;
  }
  return parca.length === 1 && parca[0].indexOf('Pzt–Paz') === 0 ? 'Her gün ' + l[0] : parca.join(' · ');
}
function sefOneri(r) {
  var atanmis = {}; (Y.veri.restoranlar || []).forEach(function (x) { if (x.sefId) atanmis[x.sefId] = 1; });
  return (Y.veri.kuryeler || []).filter(function (k) { return k.durum === 'Aktif' && k.rol === 'Şef' && k.restoranId === r.id && !atanmis[k.id]; });
}
function seflerSayfa() {
  var rl = (Y.veri.restoranlar || []), atanan = rl.filter(function (r) { return sefKurye(r); }).length;
  var h = '<p class="soluk">Her restorana bir şef kurye ata. Şef, kendi uygulamasında restoranının canlı kadrosunu görür: kim geldi, kim gelmedi, hangi saatte kurye eksik.</p>';
  h += '<div class="istat"><div class="kutu sari"><div class="e">Şefi atanmış</div><div class="d">' + atanan + ' / ' + rl.length + '</div><div class="a">restoran</div></div>' +
    '<div class="kutu' + (rl.length - atanan ? ' vurgu' : '') + '"><div class="e">Şef atanacak</div><div class="d">' + (rl.length - atanan) + '</div></div></div>';
  if (!rl.length) return h + '<div class="kart bos-mesaj">' + IK.restoran + 'Önce restoran ekle.</div>';
  var sirali = rl.slice().sort(function (a, b) { return (sefKurye(a) ? 1 : 0) - (sefKurye(b) ? 1 : 0) || a.ad.localeCompare(b.ad, 'tr'); });
  h += '<div class="restoran-izgara">' + sirali.map(function (r) {
    var s = sefKurye(r), kur = (Y.veri.kuryeler || []).filter(function (k) { return k.restoranId === r.id && k.durum === 'Aktif' && (!s || k.id !== s.id); }).length, hd = hedefOzet(r.hedef);
    var x = '<div class="rkart sef-rkart' + (s ? '' : ' atanacak') + '"><div class="bas"><div class="r-ikon">' + IK.restoran + '</div><b>' + esc(r.ad) + '</b></div>';
    if (s) {
      x += '<div class="sef-kim">' + avatar(s) + '<div><b>' + esc(s.ad) + '</b><span>' + esc(telGoster(s.tel)) + ' · ' + tl(s.saatlik) + '/sa + ' + tl(s.paketUcret) + ' paket' + (s.fatura ? ' · ' + esc(s.fatura) : '') + '</span></div>' +
        (s.tel ? '<a class="ikon-btn" href="' + esc(telLink(s.tel)) + '" aria-label="' + esc(s.ad) + ' ara">' + IK.tel + '</a>' : '') + '</div>';
    } else {
      x += '<div class="sef-yok">' + IK.uyari + '<b>Şef atanacak</b>' + (r.sef ? '<span>Eski kayıtta: ' + esc(r.sef) + '</span>' : '') + '</div>';
      var on = sefOneri(r);
      if (on.length) x += '<div class="sef-oneri"><span>Önceki kayıtlarda şef görünüyor:</span>' + on.map(function (k) {
        return '<button class="chip c-acik" data-is="sefAtaYap"data-r="' + esc(r.id) + '" data-k="' + esc(k.id) + '">' + IK.arti + esc(k.ad) + '</button>';
      }).join('') + '</div>';
    }
    x += '<div class="chipler" style="display:flex;gap:6px;flex-wrap:wrap;margin:8px 0"><span class="chip c-pasif">' + kur + ' aktif kurye' + (s ? ' (şef hariç)' : '') + '</span>' + (hd ? '<span class="chip c-pasif">Hedef: ' + esc(hd) + '</span>' : '') + '</div>';
    x += '<div class="sef-dugme"><button class="btn kucuk ' + (s ? 'ikincil' : 'sari') + '" data-is="sefAtaAc" data-r="' + esc(r.id) + '">' + (s ? IK.kalem + 'Şefi değiştir' : IK.arti + 'Şef ata') + '</button>' +
      (s ? '<button class="btn kucuk ikincil" data-is="sefLinkAc" data-r="' + esc(r.id) + '">' + IK.whatsapp + 'Kadro linki</button>' +
        '<button class="metin-btn kirmizi" data-is="sefKaldir" data-r="' + esc(r.id) + '">Şefi kaldır</button>' : '') + '</div></div>';
    return x;
  }).join('') + '</div>';
  return h;
}
function sefAtaAc(rid) {
  var r = restoran(rid); if (!r) return;
  var s = sefKurye(r);
  modalAc('<h2>Şef ata · ' + esc(r.ad) + '</h2><p class="soluk">Şef olacak kuryeyi seç. Bu restoranda çalışanlar üstte.' + (s ? ' Şimdiki şef: <b>' + esc(s.ad) + '</b>.' : '') + '</p>' +
    '<input id="saAra" type="search" placeholder="Kurye ara" autocomplete="off"><div id="saListe" class="sef-liste"></div>', { genis: true });
  Y.saRid = rid; sefListeCiz('');
  document.getElementById('saAra').addEventListener('input', function (e) { sefListeCiz(e.target.value); });
}
function sefListeCiz(ara) {
  var r = restoran(Y.saRid), el = document.getElementById('saListe'); if (!r || !el) return;
  var q = String(ara || '').toLocaleLowerCase('tr').trim();
  var l = (Y.veri.kuryeler || []).filter(function (k) { return k.durum === 'Aktif' && (!q || k.ad.toLocaleLowerCase('tr').indexOf(q) >= 0 || String(k.tel || '').indexOf(q.replace(/\D/g, '') || '§') >= 0); });
  var burada = l.filter(function (k) { return k.restoranId === r.id; }), diger = l.filter(function (k) { return k.restoranId !== r.id; });
  function satir(k) {
    var simdi = k.id === r.sefId, baska = (Y.veri.restoranlar || []).filter(function (x) { return x.id !== r.id && x.sefId === k.id; })[0], rr = restoran(k.restoranId);
    return '<div class="k-satir">' + avatar(k) + '<div class="govde"><b>' + esc(k.ad) + '</b><div class="alt">' + esc([k.tip, rr ? rr.ad : '', telGoster(k.tel)].filter(Boolean).join(' · ')) + '</div>' +
      (baska ? '<div class="chipler"><span class="chip c-turuncu">' + esc(baska.ad) + ' şefi</span></div>' : k.rol === 'Şef' && !simdi ? '<div class="chipler"><span class="chip c-acik">Rolü şef</span></div>' : '') + '</div>' +
      (simdi ? '<span class="chip c-onay">Şimdiki şef</span>' : '<button class="btn kucuk sari" data-is="sefAtaYap" data-r="' + esc(r.id) + '" data-k="' + esc(k.id) + '">Şef yap</button>') + '</div>';
  }
  var h = '';
  if (burada.length) h += '<h3>Bu restoranda çalışanlar</h3><div class="liste">' + burada.map(satir).join('') + '</div>';
  if (diger.length) h += '<h3' + (burada.length ? ' class="mt"' : '') + '>Diğer kuryeler</h3><div class="liste">' + diger.slice(0, 60).map(satir).join('') + '</div>' +
    (diger.length > 60 ? '<p class="not-kucuk">' + (diger.length - 60) + ' kurye daha var, adını yazarak ara.</p>' : '');
  el.innerHTML = h || '<div class="bos-mesaj">Aramaya uyan aktif kurye yok.</div>';
}
function sefAtaYap(rid, kid, btn) {
  var bitti = mesgul(btn, '');
  api('sefAta', token(), rid, kid).then(function (r) {
    var l = Y.veri.restoranlar || [], eski = (l.filter(function (x) { return x.id === rid; })[0] || {}).sefId;
    for (var i = 0; i < l.length; i++) if (l[i].id === rid) l[i] = r;
    (Y.veri.kuryeler || []).forEach(function (k) {
      if (k.id === kid) k.rol = 'Şef';
      if (eski && k.id === eski && k.id !== kid && !l.some(function (x) { return x.sefId === eski; })) k.rol = '';
    });
    modalKapat(); ciz();
    var k = (Y.veri.kuryeler || []).filter(function (x) { return x.id === kid; })[0];
    bildir(kid ? (k ? k.ad : 'Kurye') + ' artık ' + r.ad + ' şefi. Uygulamasında restoranın canlı kadrosunu görür.' : r.ad + ' şefi kaldırıldı.', null, null, 5000);
    yukle(true);
  }).catch(function (e) { bitti(); if (!hataIsle(e)) bildir(hataMetni(e)); });
}
eylemleriBagla({
  rGor: function (el) { Y.rGor = el.getAttribute('data-g'); ciz(); },
  sefAtaAc: function (el) { modalKapat(); sefAtaAc(el.getAttribute('data-r')); },
  sefAtaYap: function (el) { sefAtaYap(el.getAttribute('data-r'), el.getAttribute('data-k'), el); },
  sefKaldir: function (el) {
    if (el.getAttribute('data-onay') !== '1') { el.setAttribute('data-onay', '1'); el.textContent = 'Kaldırmak için tekrar dokun'; setTimeout(function () { el.removeAttribute('data-onay'); el.textContent = 'Şefi kaldır'; }, 4000); return; }
    sefAtaYap(el.getAttribute('data-r'), '', el);
  }
});
