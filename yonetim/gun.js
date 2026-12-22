/* Akıllı Kurye – gün gün görünüm.
 * Bugün ve Vardiyalar sekmeleri aynı parçaları kullanır: tarih seçici, restoran restoran gruplama,
 * restoranların yönetim WhatsApp gruplarına günün kadrosunu gönderme. */
var GUN_TAM = ['Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi', 'Pazar'];

/** İş günü: gece 05:00'e kadar önceki gün sayılır (02:00'de biten vardiya o günün kadrosudur). */
function isGunu() { return (Y.veri && Y.veri.isGunu) || tarihStr(simdi()); }
function gunAdi(t) {
  var b = isGunu(), f = Math.round((tarihMs(t) - tarihMs(b)) / 86400000);
  return { 0: 'Bugün', 1: 'Yarın', '-1': 'Dün' }[f] || '';
}
function gunYazi(t) { return tarihGoster(t) + ' ' + GUN_TAM[haftaGunu(t)]; }

/** ◀ tarih ▶ — tarihe dokununca takvim açılır */
function gunNavHtml(t, eylem) {
  var b = isGunu(), e = gunAdi(t);
  return '<div class="gun-nav">' +
    '<button class="ikon-btn" data-is="' + eylem + '" data-n="-1" aria-label="Önceki gün">' + IK.geri + '</button>' +
    '<label class="gun-sec' + (t === b ? ' bugun' : '') + '"><span class="gs-ust">' + (e ? e + ' · ' : '') + GUN_TAM[haftaGunu(t)] + '</span><b>' + esc(tarihGoster(t) + (t.slice(0, 4) !== b.slice(0, 4) ? ' ' + t.slice(0, 4) : '')) + '</b>' +
    '<input type="date" data-gun="' + eylem + '" value="' + t + '" aria-label="Tarih seç">' + IK.takvim + '</label>' +
    '<button class="ikon-btn" data-is="' + eylem + '" data-n="1" aria-label="Sonraki gün">' + IK.ok + '</button>' +
    (t !== b ? '<button class="btn kucuk ikincil gun-bugun" data-is="' + eylem + '" data-n="0">Bugün</button>' : '') + '</div>';
}
function gunKaydir(simdiki, el) {
  var n = +el.getAttribute('data-n');
  return n ? gunEkle(simdiki || isGunu(), n) : isGunu();
}

/** Bir listeyi restoranlara ayırır. Vardiyası olmayan restoran listede yer almaz. */
function restoranGrupla(liste) {
  var g = {}, sira = [];
  liste.forEach(function (o) {
    var id = o.restoranId || '', r = id ? restoran(id) : null;
    if (!g[id]) { g[id] = { id: id, ad: r ? r.ad : (o.restoran || 'Restoran seçilmemiş'), r: r, l: [] }; sira.push(id); }
    g[id].l.push(o);
  });
  return sira.map(function (id) { return g[id]; }).sort(function (a, b) {
    if (!a.id !== !b.id) return a.id ? -1 : 1;
    return a.ad.localeCompare(b.ad, 'tr');
  });
}
/** Gece yarısını geçen vardiyalar akşamın devamı sayılır (01:00, 23:00'ten sonra gelir). */
function saatSira(bas) { var d = dk(bas); return d < 300 ? d + 1440 : d; }
function dk(s) { var p = String(s || '0:0').split(':'); return +p[0] * 60 + +p[1]; }

/* ---------------- Günün vardiyaları (geçmiş / gelecek) ---------------- */
var GUN_ON = {};
/** Seçilen günün vardiyalarını getirir; sonuç gelince ekranı yeniler. */
function gunVeri(t) {
  var c = GUN_ON[t];
  if (c && c.veri && Date.now() - c.zaman < 60000) return c.veri;
  if (!c || !c.yuk) {
    GUN_ON[t] = { yuk: true, veri: c ? c.veri : null, zaman: 0 };
    api('vardiyaListe', token(), t, t).then(function (r) {
      GUN_ON[t] = { yuk: false, veri: r.vardiyalar, zaman: Date.now() };
      if (!modalAcik()) ciz();
    }).catch(function (e) { GUN_ON[t] = { yuk: false, veri: c ? c.veri : null, zaman: 0, hata: hataMetni(e) }; if (!hataIsle(e, false) && !modalAcik()) ciz(); });
  }
  return GUN_ON[t].veri;
}
function gunVeriSil() { GUN_ON = {}; }

/* ---------------- Restoranlara kadro gönderme ---------------- */
var KG_ANAHTAR = 'ak_kadro_gonderim';
function kgOku() { try { return JSON.parse(depo.al(KG_ANAHTAR) || '{}') || {}; } catch (e) { return {}; } }
function kgYaz(t, rid, imza) {
  var o = kgOku(); o[t] = o[t] || {}; o[t][rid] = { z: Date.now(), i: imza };
  Object.keys(o).forEach(function (x) { if (x < gunEkle(isGunu(), -7)) delete o[x]; });
  depo.koy(KG_ANAHTAR, JSON.stringify(o));
}
/** Gönderildi mi? Kadro sonradan değiştiyse "değişti" der. */
function kgDurum(t, rid, imza) {
  var x = (kgOku()[t] || {})[rid];
  if (!x) return null;
  return { saat: saatStr(x.z), degisti: x.i !== imza };
}
function kadroSatirlari(vl) {
  return vl.filter(function (v) { return v.durum !== 'İptal' && v.durum !== 'Gelmeyecek' && v.durum !== 'İzinli'; })
    .sort(function (a, b) { return saatSira(a.bas) - saatSira(b.bas) || String(a.kurye).localeCompare(String(b.kurye), 'tr'); });
}
function kadroImza(vl) { return kadroSatirlari(vl).map(function (v) { return v.bas + v.bit + (v.kuryeId || v.kurye || ''); }).join('|'); }
function kadroMetni(g, t) {
  var l = kadroSatirlari(g.l), firma = (Y.veri.ayar.firma || 'Akıllı Kurye');
  return '*' + g.ad + '*\n' + tarihGoster2(t) + ' ' + GUN_TAM[haftaGunu(t)] + ' kurye kadrosu\n\n' +
    l.map(function (v) { return v.bas + ' - ' + v.bit + '  ' + (v.kurye || '(kurye belli değil)'); }).join('\n') +
    '\n\nToplam ' + l.length + ' kurye · ' + firma;
}
/** Günün kadrosunu restoran restoran WhatsApp'a gönderme penceresi */
function kadroGonderAc(t, vl) {
  var gr = restoranGrupla(vl).filter(function (g) { return g.id && kadroSatirlari(g.l).length; });
  if (!gr.length) { bildir('Bu gün için gönderilecek vardiya yok.'); return; }
  var h = '<h2>Kadroyu restoranlara gönder</h2><p class="soluk" style="margin:-4px 0 12px">' + esc(gunYazi(t)) +
    ' · Her restoran için WhatsApp açılır, restoranın yönetim grubunu seçip gönder.</p><div class="kg-liste">';
  gr.forEach(function (g) {
    var im = kadroImza(g.l), d = kgDurum(t, g.id, im), metin = kadroMetni(g, t), grp = g.r && g.r.waGrup;
    h += '<div class="kg-satir' + (d && !d.degisti ? ' tamam' : '') + '"><div class="g"><b>' + esc(g.ad) + '</b><span>' + kadroSatirlari(g.l).length + ' kurye' +
      (grp ? ' · grup: ' + esc(grp) : '') + '</span>' +
      (d ? '<em class="' + (d.degisti ? 'degisti' : '') + '">' + (d.degisti ? 'Gönderildikten sonra değişti' : 'Gönderildi ' + d.saat) + '</em>' : '') + '</div>' +
      '<a class="btn kucuk ' + (d && !d.degisti ? 'ikincil' : 'yesil') + '" href="' + esc('https://wa.me/?text=' + encodeURIComponent(metin)) + '" target="_blank" rel="noopener" data-is="kgGonder" data-t="' + t + '" data-r="' + esc(g.id) + '" data-i="' + esc(im) + '">' +
      IK.whatsapp + (d ? 'Tekrar' : 'Gönder') + '</a></div>';
  });
  h += '</div><details class="kg-onizle"><summary>Mesaj örneği</summary><pre class="mesaj-kutu">' + esc(kadroMetni(gr[0], t)) + '</pre></details>' +
    '<p class="not-kucuk">WhatsApp grubunu otomatik seçmek mümkün değil; grubu bir kez seçip göndermen yeterli. Restoranın grup adını Restoranlar\'dan yazarsan burada hatırlatılır.</p>';
  modalAc(h);
}
/** Akşam hatırlatması: yarının kadrosu restoranlara gönderilmedi mi? (18:00'den sonra) */
function kgHatirlatma() {
  var sa = +saatStr(simdi()).slice(0, 2);
  if (sa < 18 && sa >= 5) return '';
  var t = gunEkle(isGunu(), 1), vl = (Y.veri.yakinVardiyalar || []).filter(function (v) { return v.tarih === t; });
  var gr = restoranGrupla(vl).filter(function (g) { return g.id && kadroSatirlari(g.l).length; });
  var kalan = gr.filter(function (g) { var d = kgDurum(t, g.id, kadroImza(g.l)); return !d || d.degisti; }).length;
  if (!kalan) return '';
  return '<button class="bg-is yesil" data-is="kgAc" data-t="' + t + '">' + IK.whatsapp + 'Yarının kadrosu: <b>' + kalan + '</b> restorana gönder</button>';
}

eylemleriBagla({
  kgGonder: function (el) {
    kgYaz(el.getAttribute('data-t'), el.getAttribute('data-r'), el.getAttribute('data-i'));
    setTimeout(function () {
      var s = el.closest('.kg-satir'); if (!s) return;
      s.classList.add('tamam'); el.classList.remove('yesil'); el.classList.add('ikincil'); el.innerHTML = IK.whatsapp + 'Tekrar';
      var g = s.querySelector('.g'), em = g.querySelector('em') || g.appendChild(document.createElement('em'));
      em.className = ''; em.textContent = 'Gönderildi ' + saatStr(Date.now());
    }, 300);
  },
  kgAc: function (el) {
    var t = el.getAttribute('data-t');
    var vl = (Y.veri.yakinVardiyalar || []).filter(function (v) { return v.tarih === t; });
    if (!vl.length && Y.v.veri && Y.v.gun === t) vl = Y.v.veri.vardiyalar;
    kadroGonderAc(t, vl);
  }
});
/* Takvimden tarih seçilince */
document.addEventListener('change', function (e) {
  var el = e.target; if (!el || !el.getAttribute || !el.getAttribute('data-gun') || !el.value) return;
  var hedef = el.getAttribute('data-gun');
  if (hedef === 'bgGun') { bgGunSec(el.value); }
  else if (hedef === 'vGun') { vGunSec(el.value); }
  else if (hedef === 'mGun') { mGunSec(el.value); }
});
