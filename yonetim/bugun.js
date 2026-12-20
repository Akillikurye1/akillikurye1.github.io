/* Akıllı Kurye – Bugün sekmesi (sade takip ekranı).
 * Yalnız seçilen iş gününün vardiyaları; üstte dikkat ve yaklaşanlar, altta restoran restoran.
 * Dört sayı (Dikkat / Mesaide / Sıradaki / Bitti) aynı zamanda süzgeçtir. Geçmiş/gelecek gün takvimden seçilir.
 * Ayrıntılar ve işlemler (Gelmeyecek, Bıraktı, adına başlat, işletmeye bilgi…) satıra dokununca açılır. */
if (!Y.bg) Y.bg = { filtre: '', tarih: '' };

var BG_GRUP = [
  ['sorun', 'Dikkat', 'Geç kalan, gelmeyen, uyarıya cevap vermeyen, restorandan uzaklaşan'],
  ['mesaide', 'Mesaide', 'Şu an çalışanlar'],
  ['sirada', 'Sıradaki', 'Bugün başlayacaklar'],
  ['bitti', 'Bitti', 'Mesaisini bitirenler, izinli ve gelmeyecekler']
];
var BG_YAKIN_DK = 90; // bu kadar dakika içinde başlayacaklar "Yaklaşanlar"da görünür

/** Günün vardiya takibi ve açık mesaileri tek listede birleştirir; her kayda bir grup ve tek etiket verir. */
function bgListe() {
  var d = Y.veri, z = simdi(), ac = aciklar(), l = [], gorulen = {};
  takipListesi().forEach(function (t) {
    var v = t.v, m = null, o = { id: 'v' + v.id, t: t, v: v, k: t.k, restoran: v.restoran || '', restoranId: v.restoranId || '', saat: v.bas + '–' + v.bit, gun: v.tarih, ss: saatSira(v.bas) + (v.tarih > isGunu() ? 1440 : 0) };
    if (v.mesai && v.mesai.durum === 'Mesaide') m = ac.filter(function (x) { return x.id === v.mesai.id || (x.kuryeId === v.kuryeId && !gorulen[x.id]); })[0] || null;
    if (m) gorulen[m.id] = 1;
    o.m = m;
    if (t.durum === 'Mesaide') {
      var kotu = m && (m.terkZaman || (m.terkUyari && !m.terkCevap));
      o.grup = kotu ? 'sorun' : 'mesaide';
      o.etiket = kotu ? (m.terkZaman ? 'İzinsiz terk' : 'Restorandan uzak') : 'Mesaide';
      o.renk = kotu ? 'kirmizi' : 'yesil';
      o.alt = m ? 'Giriş ' + m.giris.slice(11) + ' · ' + sureF((z - m.girisMs) / 60000) : t.alt;
      o.sira = m ? m.girisMs : v.basMs;
    } else if (t.durum === 'Bitirdi') {
      o.grup = 'bitti'; o.etiket = 'Bitirdi'; o.renk = 'gri'; o.alt = t.alt; o.sira = -v.bitMs;
    } else if (t.sorun) {
      o.grup = 'sorun'; o.etiket = t.durum === 'Açık' ? 'Kurye yok' : /kaldı$/.test(t.durum) ? t.alt.replace(/^"(.+)" demedi.*$/, '$1 demedi') : t.durum;
      o.renk = 'kirmizi'; o.alt = t.alt; o.sira = v.basMs;
    } else if (t.durum === 'Gelmedi') {
      o.grup = 'bitti'; o.etiket = 'Gelmedi'; o.renk = 'kirmizi'; o.alt = t.alt; o.sira = -v.basMs;
    } else if (t.durum === 'İzinli' || t.durum === 'Gelmeyecek') {
      o.grup = 'bitti'; o.etiket = t.durum; o.renk = 'gri'; o.alt = t.alt; o.sira = -v.basMs;
    } else if (t.durum === 'Açık' && v.bitMs < z) {
      o.grup = 'bitti'; o.etiket = 'Kurye yoktu'; o.renk = 'gri'; o.alt = t.alt; o.sira = -v.basMs;
    } else {
      o.grup = 'sirada'; o.sira = v.basMs; o.alt = t.alt;
      o.etiket = t.durum === 'Planlandı' ? kalanF(v.basMs - z) + ' sonra' : t.durum === 'Açık' ? 'Kurye yok' : t.durum;
      o.renk = t.durum === 'Açık' ? 'turuncu' : v.basMs - z < 60 * 60000 ? 'sari' : 'mavi';
    }
    l.push(o);
  });
  // vardiyası olmadan açılmış mesailer
  ac.forEach(function (m) {
    if (gorulen[m.id] || l.some(function (o) { return o.v && o.v.mesai && o.v.mesai.id === m.id; })) return;
    var k = kurye(m.kuryeId) || { id: m.kuryeId, ad: m.kurye }, kotu = m.terkZaman || (m.terkUyari && !m.terkCevap);
    l.push({ id: 'm' + m.id, k: k, m: m, restoran: m.restoran || '', restoranId: m.restoranId || '', saat: 'Giriş ' + m.giris.slice(11), gun: m.giris.slice(0, 10), ss: saatSira(m.giris.slice(11)),
      grup: kotu ? 'sorun' : 'mesaide', etiket: kotu ? (m.terkZaman ? 'İzinsiz terk' : 'Restorandan uzak') : 'Mesaide', renk: kotu ? 'kirmizi' : 'yesil',
      alt: sureF((z - m.girisMs) / 60000) + ' · vardiyasız', sira: m.girisMs });
  });
  return l;
}

function bgSayilar(l) { var s = { sorun: 0, mesaide: 0, sirada: 0, bitti: 0 }; l.forEach(function (o) { s[o.grup]++; }); return s; }

function canliSayfa() {
  var ig = isGunu();
  if (Y.bg.tarih && Y.bg.tarih !== ig) return bgGunSayfa(Y.bg.tarih);
  var z = simdi(), tum = bgListe(), say = bgSayilar(tum);
  var l = Y.bg.filtre ? tum.filter(function (o) { return o.grup === Y.bg.filtre; }) : tum;

  var h = '<div class="bg-bas"><div><h1>Bugün</h1><span>' + esc(saatStr(z)) + ' · ' + restoranGrupla(tum).filter(function (g) { return g.id; }).length + ' restoranda ' + tum.length + ' kurye</span></div></div>';
  h += gunNavHtml(ig, 'bgGun');
  var isl = bgYapilacaklar(), hat = kgHatirlatma();
  if (hat) isl = isl ? isl.replace('<div class="bg-isler">', '<div class="bg-isler">' + hat) : '<div class="bg-isler">' + hat + '</div>';
  h += isl;

  h += '<div class="bg-sayilar">' + BG_GRUP.map(function (g) {
    return '<button class="bg-sayi ' + g[0] + (Y.bg.filtre === g[0] ? ' secili' : '') + (say[g[0]] ? '' : ' bos') + '" data-is="bgFiltre" data-f="' + g[0] + '" aria-pressed="' + (Y.bg.filtre === g[0]) + '">' +
      '<b>' + say[g[0]] + '</b><span>' + g[1] + '</span></button>';
  }).join('') + '</div>';

  if (!tum.length) {
    h += '<div class="kart bos-mesaj">' + IK.takvim + 'Bugün için vardiya yok.<br><button class="btn kucuk mt" data-is="sekme" data-s="vardiya">Vardiya gir</button></div>';
    return h + bgDiger();
  }
  // Yaklaşanlar ve dikkat: hangi restoranda olursa olsun en üstte
  if (!Y.bg.filtre) {
    var dikkat = tum.filter(function (o) { return o.grup === 'sorun'; }).sort(function (a, b) { return a.sira - b.sira; });
    var yakin = tum.filter(function (o) { return o.grup === 'sirada' && o.v && o.v.basMs - z <= BG_YAKIN_DK * 60000; }).sort(function (a, b) { return a.sira - b.sira; });
    if (dikkat.length) h += '<section class="bg-grup sorun"><h3>Dikkat <span>' + dikkat.length + '</span></h3><div class="bg-liste">' + dikkat.map(function (o) { return bgSatir(o); }).join('') + '</div></section>';
    if (yakin.length) h += '<section class="bg-grup yakin"><h3>Yaklaşanlar <span>' + yakin.length + '</span><small>' + BG_YAKIN_DK + ' dk içinde başlayacak</small></h3><div class="bg-liste">' + yakin.map(function (o) { return bgSatir(o); }).join('') + '</div></section>';
  }
  // Restoran restoran
  var gr = restoranGrupla(l);
  if (!gr.length) h += '<div class="kart bos-mesaj" style="padding:20px">' + (Y.bg.filtre === 'sorun' ? IK.onay + 'Şu an dikkat gerektiren kurye yok.' : 'Bu grupta kurye yok.') + '</div>';
  gr.forEach(function (g) {
    var s = bgSayilar(g.l), ozet = [];
    if (s.sorun) ozet.push('<em class="k">' + s.sorun + ' dikkat</em>');
    if (s.mesaide) ozet.push('<em class="y">' + s.mesaide + ' mesaide</em>');
    if (s.sirada) ozet.push(s.sirada + ' sırada');
    if (s.bitti) ozet.push(s.bitti + ' bitti');
    var sirali = g.l.slice().sort(function (a, b) { return a.ss - b.ss || String(a.k.ad || '').localeCompare(String(b.k.ad || ''), 'tr'); });
    h += '<section class="rk"><div class="rk-bas"><b>' + esc(g.ad) + '</b><span>' + ozet.join(' · ') + '</span></div><div class="bg-liste">' + sirali.map(function (o) { return bgSatir(o, true); }).join('') + '</div></section>';
  });
  h += bgDiger();
  return h;
}

/** Geçmiş ya da gelecek bir gün: restoran restoran kadro ve kim çalıştı */
function bgGunSayfa(t) {
  var h = '<div class="bg-bas"><div><h1>' + esc(gunAdi(t) || (t < isGunu() ? 'Geçmiş gün' : 'Gelecek gün')) + '</h1><span>' + esc(gunYazi(t)) + '</span></div></div>';
  h += gunNavHtml(t, 'bgGun');
  var vl = gunVeri(t), c = GUN_ON[t] || {};
  if (!vl) return h + (c.hata ? '<div class="hata-mesaj">' + esc(c.hata) + '</div>' : '<div class="yukleniyor"><span class="donuyor"></span></div>');
  return h + gunOzetHtml(vl, t) + gunRestoranlarHtml(vl, t, false);
}
/** Günün sayıları: çalıştı / gelmedi / izinli / planlı */
function gunOzetHtml(vl, t) {
  var s = { calisti: 0, gelmedi: 0, izin: 0, plan: 0, dk: 0 }, z = simdi();
  vl.forEach(function (v) {
    if (v.durum === 'İptal') return;
    s.dk += (v.bitMs - v.basMs) / 60000;
    if (v.mesai) s.calisti++;
    else if (v.durum === 'İzinli' || v.durum === 'Gelmeyecek') s.izin++;
    else if (v.bitMs < z && v.kuryeId) s.gelmedi++;
    else s.plan++;
  });
  var k = [['calisti', 'Çalıştı'], ['gelmedi', 'Gelmedi'], ['izin', 'İzinli / gelmeyecek'], ['plan', t >= isGunu() ? 'Planlı' : 'Kayıtsız / açık']];
  return '<div class="gun-ozet">' + k.filter(function (x) { return s[x[0]] || x[0] === 'calisti' || (x[0] === 'plan' && t >= isGunu()); }).map(function (x) {
    return '<div class="' + x[0] + '"><b>' + s[x[0]] + '</b><span>' + x[1] + '</span></div>'; }).join('') + '</div>';
}
/** Restoran kartları: her satır saat, kurye, durum. vardiyaSayfasi: başlıkta ekle düğmesi */
function gunRestoranlarHtml(vl, t, vardiyaSayfasi) {
  var gr = restoranGrupla(vl.filter(function (v) { return v.durum !== 'İptal'; }));
  if (!gr.length) return '<div class="kart bos-mesaj">' + IK.takvim + esc(gunYazi(t)) + ' için vardiya yok.' +
    '<br><button class="btn kucuk mt sari" data-is="vEkleAc" data-t="' + t + '">' + IK.arti + 'Vardiya ekle</button></div>';
  return gr.map(function (g) {
    var l = g.l.slice().sort(function (a, b) { return saatSira(a.bas) - saatSira(b.bas) || String(a.kurye).localeCompare(String(b.kurye), 'tr'); });
    var calisan = l.filter(function (v) { return v.mesai; }).length;
    return '<section class="rk"><div class="rk-bas"><b>' + esc(g.ad) + '</b><span>' + l.length + ' kurye' + (calisan && !vardiyaSayfasi ? ' · ' + calisan + ' çalıştı' : '') + '</span>' +
      (vardiyaSayfasi ? '<button class="ikon-btn" data-is="vEkleAc" data-t="' + t + '" data-r="' + esc(g.id) + '" aria-label="' + esc(g.ad) + ' için vardiya ekle">' + IK.arti + '</button>' : '') + '</div>' +
      '<div class="bg-liste">' + l.map(gunSatir).join('') + '</div></section>';
  }).join('');
}
function gunSatir(v) {
  var ch = vardiyaChip(v), alt = '';
  if (v.mesai) alt = 'Giriş ' + v.mesai.giris.slice(-5) + (v.mesai.cikis ? ' · çıkış ' + v.mesai.cikis.slice(-5) : '') + (v.mesai.gecikme > (Y.veri.ayar.tolerans || 0) ? ' · ' + v.mesai.gecikme + ' dk geç' : '');
  else if (v.not) alt = v.not;
  return '<button class="gs" data-is="vDuzenle" data-id="' + esc(v.id) + '"><span class="sa">' + v.bas + '<small>' + v.bit + '</small></span>' +
    '<span class="ad"><b>' + esc(v.kurye || 'Açık vardiya') + '</b>' + (alt ? '<small>' + esc(alt) + '</small>' : '') + '</span>' +
    (ch ? '<span class="chip ' + ch[1] + '">' + esc(ch[0]) + '</span>' : '') + '</button>';
}
function bgGunSec(t) { Y.bg.tarih = t === isGunu() ? '' : t; Y.bg.filtre = ''; ciz(); window.scrollTo(0, 0); }

function bgSatir(o, restoranYok) {
  var k = o.k, z = simdi(), ara = o.grup !== 'bitti' && k && k.tel;
  var gunEk = o.gun && o.gun !== isGunu() ? (gunAdi(o.gun) || tarihGoster(o.gun)) + ' · ' : '';
  return '<div class="bg-satir ' + o.renk + '" data-is="bgAc" data-id="' + esc(o.id) + '" role="button" tabindex="0">' +
    avatar(k.id ? k : { id: 'x', ad: '?' }) +
    '<div class="g"><b>' + esc(k.ad || 'Açık vardiya') + '</b>' +
    '<span class="s2"><em class="bg-etiket">' + esc(o.etiket) + '</em>' + (o.grup === 'sirada' && o.v && o.v.kuryeId && o.v.basMs - z <= Y.veri.ayar.uyariDk * 60000 ? bgNoktalar(o.v) : '') +
    '<i>' + esc(gunEk + [o.saat, restoranYok ? '' : o.restoran].filter(Boolean).join(' · ')) + '</i></span></div>' +
    (ara ? '<a class="ikon-btn yesil" href="' + esc(telLink(k.tel)) + '" aria-label="' + esc(k.ad) + ' ara" data-durdur="1">' + IK.tel + '</a>' : '<span class="bg-bosluk"></span>') +
    '</div>';
}
/** Uyarı adımları üç nokta: Gördüm · Geliyorum · Vardım */
function bgNoktalar(v) {
  return '<i class="bg-nokta" title="Gördüm · Geliyorum · Vardım">' + ASAMA_SIRASI.map(function (s) { return '<em class="' + (v[s] ? 'tamam' : '') + '"></em>'; }).join('') + '</i>';
}

/** Yapılacaklar: onay, yeni kayıt, kayıtsız kişi, eksik saat. Sadece varsa görünür. */
function bgYapilacaklar() {
  var d = Y.veri, c = [];
  var on = bekleyenler().length, yk = yeniKayitlar(), ks = d.kayitsizVardiya || [];
  var eks = (d.kapsam || []).reduce(function (a, r) { return a + r.eksik.length; }, 0);
  if (on) c.push('<button class="bg-is" data-is="sekme" data-s="onay"><b>' + on + '</b> mesai onayı bekliyor</button>');
  if (yk.length) c.push('<button class="bg-is" data-is="' + (yk.length === 1 ? 'kDuzenle" data-id="' + esc(yk[0].id) : 'sekme" data-s="kurye') + '"><b>' + yk.length + '</b> yeni kurye kaydı</button>');
  if (ks.length) c.push('<button class="bg-is" data-is="bgDiger" data-d="kayitsiz"><b>' + ks.length + '</b> kayıtsız kişi (şef yazdı)</button>');
  if (eks) c.push('<button class="bg-is" data-is="bgDiger" data-d="kadro"><b>' + eks + '</b> saat aralığında kurye eksik</button>');
  return c.length ? '<div class="bg-isler">' + c.join('') + '</div>' : '';
}

/** Ayrıntılı bölümler katlanır: kadro durumu, gün içi değişiklik, bugünün eksileri, kayıtsız kişiler. */
function bgDiger() {
  var d = Y.veri, z = simdi(), ac = Y.bg.diger || '', h = '<div class="bg-diger">';
  function bolum(an, baslik, say, icerik) {
    return '<details class="bg-bolum" data-b="' + an + '"' + (ac === an ? ' open' : '') + '><summary>' + baslik + (say ? ' <span>' + say + '</span>' : '') + '</summary><div class="ic">' + icerik + '</div></details>';
  }
  var ks = d.kayitsizVardiya || [];
  if (ks.length) h += bolum('kayitsiz', 'Şefin yazdığı kayıtsız kişiler', ks.length, ks.map(function (v) {
    return '<button class="kayitsiz-satir" data-is="vAtaAc" data-id="' + esc(v.id) + '"><span><b>' + esc(v.kurye) + '</b> · ' + esc(v.restoran) + '</span><span>' + esc(tarihGoster(v.tarih) + ' ' + v.bas + '–' + v.bit) + ' ›</span></button>';
  }).join('') + '<p class="not-kucuk" style="margin:8px 0 0">Kişiyi Kuryeler\'den ekle, sonra satıra dokunup vardiyaya bağla.</p>');
  var kap = (d.kapsam || []).filter(function (r) { return r.eksik.length || r.uyari.length || r.acik || r.gelmeyecek || (r.hedef && r.kadro < r.hedef); });
  h += bolum('kadro', 'Restoranların kadro durumu', kap.length ? kap.length + ' restoranda eksik' : '', kapsamHtml());
  var dg = (d.degisiklikler || []).filter(function (x) { return x.tarih === tarihStr(z); });
  if (dg.length) h += bolum('degisiklik', 'Gün içi değişiklikler', dg.length, degisiklikHtml());
  var bo = (d.olaylar || []).filter(function (o) { return o.tarih === tarihStr(z) && o.durum !== 'Sayılmaz'; });
  if (bo.length) h += bolum('eksi', 'Bugünün eksileri', bo.length, '<div class="liste">' + bo.slice(0, 12).map(function (o) {
    var k = kurye(o.kuryeId) || { id: o.kuryeId, ad: o.kurye };
    return '<div class="k-satir">' + avatar(k) + '<div class="govde"><b>' + esc(o.kurye) + '</b><div class="chipler">' + olayChip(o) + '</div><div class="alt">' + esc(o.aciklama) + '</div></div></div>';
  }).join('') + '<button class="metin-btn" data-is="dspAc" style="margin:10px 0 2px">Disiplin raporu</button></div>');
  var a = d.ayar;
  h += '<p class="bg-ayar">Uyarılar vardiyadan ' + a.uyariDk + ' / ' + a.uyari2Dk + ' / ' + a.uyari3Dk + ' dk önce · telefonla arama: ' +
    esc(a.arama === 'Kapalı' ? 'kapalı' : !a.aramaHazir && !AK.DEMO ? 'bağlı değil' : a.arama.toLocaleLowerCase('tr')) + '</p></div>';
  return h;
}

/** Kurye ayrıntısı: bütün bilgiler ve işlemler burada. */
function bgAc(id) {
  var o = bgListe().filter(function (x) { return x.id === id; })[0];
  if (!o) return;
  var k = o.k, v = o.v, m = o.m, t = o.t, z = simdi(), a = Y.veri.ayar;
  var h = '<div class="bg-detay-bas">' + avatar(k.id ? k : { id: 'x', ad: '?' }, 48) + '<div><h2>' + esc(k.ad || 'Açık vardiya') + '</h2>' +
    (k.tel ? '<span>' + esc(telGoster(k.tel)) + (k.tip ? ' · ' + esc(k.tip) : '') + '</span>' : '') + '</div><span class="bg-etiket ' + o.renk + '">' + esc(o.etiket) + '</span></div>';
  var bilgi = [];
  if (o.restoran) bilgi.push(['Restoran', o.restoran]);
  if (v) bilgi.push(['Vardiya', (v.tarih !== tarihStr(z) ? tarihUzun(v.tarih).split(',')[0] + ' ' : '') + v.bas + '–' + v.bit]);
  if (t && t.alt && !m) bilgi.push(['Durum', t.alt]);
  if (m) {
    bilgi.push(['Mesai', 'Giriş ' + m.giris.slice(11) + ' · ' + sureF((z - m.girisMs) / 60000) + (m.gecikme > a.tolerans ? ' · ' + m.gecikme + ' dk geç' : '')]);
    var uz = uzakMetni(m); if (uz) bilgi.push(['Konum', uz]);
    if (m.saatlik) bilgi.push(['Şu ana kadar', tl((z - m.girisMs) / 3600000 * m.saatlik)]);
  }
  if (v && v.not) bilgi.push(['Not', v.not]);
  h += '<dl class="bg-bilgi">' + bilgi.map(function (b) { return '<dt>' + esc(b[0]) + '</dt><dd>' + esc(b[1]) + '</dd>'; }).join('') + '</dl>';
  if (v && v.kuryeId && !v.mesai && (t.ara || v.gordu)) h += '<h3 class="bg-alt">Uyarılara cevabı</h3>' + adimlarHtml(v, t.bekleyen);
  if (v && (v.aramalar || []).length) h += '<h3 class="bg-alt">Otomatik aramalar</h3>' + aramaHtml(v);
  if (k.tel) {
    var mesaj = v ? 'Merhaba ' + String(k.ad).split(' ')[0] + ', vardiyan ' + tarihUzun(v.tarih).split(',')[0].toLocaleLowerCase('tr') + ' ' + v.bas + '\'de başlıyor.' : 'Merhaba ' + String(k.ad).split(' ')[0];
    h += '<div class="bg-ara"><a class="btn yesil" href="' + esc(telLink(k.tel)) + '">' + IK.tel + 'Ara</a>' +
      '<a class="btn ikincil" href="' + esc(waLink(k.tel, mesaj)) + '" target="_blank" rel="noopener">' + IK.whatsapp + 'WhatsApp</a>' +
      (k.tel2 ? '<a class="btn ikincil" href="' + esc(telLink(k.tel2)) + '">' + IK.tel + 'Diğer no</a>' : '') + '</div>';
  }
  var is = [];
  if (v && !v.mesai && v.kuryeId && !v.durum && v.basMs - z < 3 * 3600000 && v.bitMs > z) is.push('<button class="btn ikincil" data-is="adinaBaslat" data-k="' + esc(k.id) + '">' + IK.oynat + 'Kurye adına mesaiyi başlat</button>');
  if (m && m.terkZaman) is.push('<button class="btn yesil" data-is="terkIptal" data-id="' + esc(m.id) + '">' + IK.tik + 'Terki iptal et, vardiyaya geri al</button>');
  if (m) is.push('<button class="btn ikincil" data-is="mDuzenle" data-id="' + esc(m.id) + '">' + IK.kalem + 'Mesaiyi düzenle / bitir</button>');
  var bm = !m && v && v.mesai && v.mesai.durum !== 'Mesaide' ? v.mesai : null;
  if (bm) is.push('<button class="btn ikincil" data-is="mDuzenle" data-id="' + esc(bm.id) + '">' + IK.kalem + 'Bitmiş mesaiyi düzenle / yeniden aç</button>');
  if (t) {
    var e = vardiyaEylemHtml(t);
    if (e) is.push(e.replace('<div class="eylem-satir">', '<div class="bg-eylem">').replace(/class="metin-btn"/g, 'class="btn ikincil"'));
  }
  if (v && !v.kuryeId) is.push('<button class="btn sari" data-is="vAtaAc" data-id="' + esc(v.id) + '">Kurye ata</button>');
  if (is.length) h += '<div class="bg-islem">' + is.join('') + '</div>';
  modalAc(h);
}

eylemleriBagla({
  bgFiltre: function (el) { var f = el.getAttribute('data-f'); Y.bg.filtre = Y.bg.filtre === f ? '' : f; ciz(); },
  bgGun: function (el) { bgGunSec(gunKaydir(Y.bg.tarih, el)); },
  bgBitti: function () { Y.bg.bittiAcik = !Y.bg.bittiAcik; ciz(); },
  bgAc: function (el, e) { if (e && e.target && e.target.closest && e.target.closest('[data-durdur]')) return; bgAc(el.getAttribute('data-id')); },
  bgDiger: function (el) {
    Y.bg.diger = el.getAttribute('data-d'); ciz();
    var b = document.querySelector('.bg-bolum[data-b="' + Y.bg.diger + '"]'); if (b) b.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
});
document.addEventListener('toggle', function (e) {
  var t = e.target; if (!t || !t.classList || !t.classList.contains('bg-bolum')) return;
  if (t.open) Y.bg.diger = t.getAttribute('data-b'); else if (Y.bg.diger === t.getAttribute('data-b')) Y.bg.diger = '';
}, true);
