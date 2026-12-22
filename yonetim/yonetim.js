/* Akıllı Kurye – yönetim paneli */
var $app = document.getElementById('app');
var YT = 'ak_yonetici_token';
var Y = {
  veri: null, sekme: 'canli', aralik: 'buhafta', bas: '', bit: '', secili: {}, yukleniyor: false,
  v: { gun: '', veri: null, kurye: '', yukleniyor: false, hata: '', link: {} }
};
function token() { return depo.al(YT); }
function simdi() { return Date.now() + (Y.fark || 0); }
function val(id) { var el = document.getElementById(id); return el ? el.value.trim() : ''; }

/* ================================================================= */
/* Giriş                                                              */
/* ================================================================= */
function girisEkrani() {
  $app.innerHTML = '<div class="y-bas"><div class="ic">' + logoHtml('YÖNETİM PANELİ') + '</div></div><div class="kap" style="max-width:440px">' +
    '<div class="kart mt"><h1>Yönetici girişi</h1>' + demoBant('Şifre: 1234. Kurye ekranı için <a href="../kurye/index.html">buraya dokun</a>.') +
    '<form id="fYon" novalidate><label for="ySifre">Şifre</label><input id="ySifre" type="password" autocomplete="current-password" required>' +
    '<button class="btn mt" type="submit">Giriş yap</button><div id="yHata"></div></form></div></div>';
  var f = document.getElementById('fYon');
  f.addEventListener('submit', function (e) {
    e.preventDefault();
    var bitti = mesgul(f.querySelector('button'), 'Giriş yapılıyor…');
    api('yoneticiGiris', document.getElementById('ySifre').value).then(function (r) {
      depo.koy(YT, r.token); Y.veri = null; yukle();
    }).catch(function (er) { bitti(); hataGoster(document.getElementById('yHata'), er); });
  });
}
function oturumBitti() { depo.sil(YT); Y.veri = null; Y.v.veri = null; modalKapat(); girisEkrani(); }
function hataIsle(e, el) {
  if (oturumHatasi(e)) { oturumBitti(); return true; }
  if (el !== false) hataGoster(el, e);
  return false;
}

/* ================================================================= */
/* Veri                                                               */
/* ================================================================= */
function aralikAyarla(tur, bas, bit) {
  Y.aralik = tur;
  if (tur === 'ozel') {
    Y.bas = bas || Y.bas || tarihStr(); Y.bit = bit || Y.bit || tarihStr();
    if (Y.bas > Y.bit) { var t = Y.bas; Y.bas = Y.bit; Y.bit = t; }
  } else { var a = hazirAralik(tur); Y.bas = a.bas; Y.bit = a.bit; }
}
function yukle(sessiz) {
  if (!token()) { girisEkrani(); return Promise.resolve(); }
  if (!Y.bas) aralikAyarla(Y.aralik);
  if (!Y.veri) $app.innerHTML = '<div class="yukleniyor" style="padding-top:30vh"><span class="donuyor"></span></div>';
  Y.yukleniyor = true;
  return api('yoneticiVeri', token(), Y.bas, Y.bit).then(function (d) {
    Y.veri = d; Y.fark = d.zaman - Date.now(); Y.yukleniyor = false; Y.son = Date.now();
    var var_ = {}; d.mesailer.forEach(function (m) { var_[m.id] = 1; });
    Object.keys(Y.secili).forEach(function (id) { if (!var_[id]) delete Y.secili[id]; });
    if (sessiz && modalAcik()) return;
    ciz();
  }).catch(function (e) {
    Y.yukleniyor = false;
    if (hataIsle(e, false)) return;
    if (!Y.veri) $app.innerHTML = '<div class="kap"><div class="hata-mesaj">' + esc(hataMetni(e)) + '</div><button class="btn mt" data-is="yenile">Tekrar dene</button></div>';
    else if (!sessiz) bildir(hataMetni(e));
  });
}
function vardiyaYukle() {
  if (!Y.v.gun) Y.v.gun = isGunu();
  var h = Y.v.gun;
  Y.v.yukleniyor = true;
  if (typeof gunVeriSil === 'function') gunVeriSil();
  return api('vardiyaListe', token(), h, h).then(function (r) {
    if (h !== Y.v.gun) return;
    Y.v.veri = r; Y.v.yukleniyor = false; Y.v.hata = '';
    if (Y.sekme === 'vardiya' && !modalAcik()) ciz();
  }).catch(function (e) { Y.v.yukleniyor = false; if (!hataIsle(e, false)) { Y.v.hata = hataMetni(e); if (Y.sekme === 'vardiya') ciz(); } });
}
function hepsiniYenile() { if (Y.perf) Y.perf.anahtar = ''; var p = yukle(true); if (Y.v.veri || Y.sekme === 'vardiya') vardiyaYukle(); return p; }

/* ================================================================= */
/* Kabuk                                                              */
/* ================================================================= */
function kurye(id) { return (Y.veri ? Y.veri.kuryeler : []).filter(function (k) { return k.id === id; })[0]; }
function bekleyenler() { return Y.veri.mesailer.filter(function (m) { return m.durum === 'Onay bekliyor'; }); }
function aciklar() { return Y.veri.mesailer.filter(function (m) { return m.durum === 'Mesaide'; }); }
function yeniKayitlar() { return Y.veri.kuryeler.filter(function (k) { return k.durum === 'Onay bekliyor'; }); }

function ciz() {
  var d = Y.veri; if (!d) return;
  var y = window.scrollY;
  var sorun = takipListesi().filter(function (t) { return t.sorun; }).length;
  var sekmeler = [['canli', 'Bugün', IK.canli, sorun], ['vardiya', 'Vardiyalar', IK.takvim, 0], ['onay', 'Mesailer', IK.onay, bekleyenler().length],
    ['kurye', 'Kuryeler', IK.kullanicilar, yeniKayitlar().length], ['restoran', 'Restoranlar', IK.restoran, 0], ['takip', 'Takip', IK.dosya, d.izinBekleyen || 0], ['rapor', 'Raporlar', IK.cuzdan, d.hakedisItiraz || 0]];
  var h = '<div class="y-bas"><div class="ic">' + logoHtml(d.ayar.firma && d.ayar.firma !== 'Akıllı Kurye' ? d.ayar.firma.toLocaleUpperCase('tr') + ' · YÖNETİM' : 'YÖNETİM PANELİ') +
    '<div class="ust-sag"><button class="ikon-btn" data-is="yenile" aria-label="Yenile" title="Yenile">' + IK.yenile + '</button>' +
    '<button class="ikon-btn' + (Y.sekme === 'ayar' ? ' ana' : '') + '" data-is="sekme" data-s="ayar" aria-label="Ayarlar" title="Ayarlar">' + IK.ayar + '</button>' +
    '<button class="ikon-btn" data-is="cikis" aria-label="Çıkış" title="Çıkış">' + IK.cikis + '</button></div></div></div>';
  h += '<div class="y-govde">';
  if (d.ayar.varsayilanSifre && !AK.DEMO) h += '<div class="uyari-bant" data-is="sekme" data-s="ayar" style="cursor:pointer">Yönetici şifresi hâlâ 1234. Değiştirmek için dokun.</div>';
  h += demoBant('Örnek verilerle çalışıyor; değişiklikler bu cihazda saklanır ve <a href="../kurye/index.html">kurye ekranında</a> hemen görünür.');
  h += '<div class="sekme ust-sekme">' + sekmeler.map(function (s) {
    return '<button data-is="sekme" data-s="' + s[0] + '" class="' + (Y.sekme === s[0] ? 'aktif' : '') + '">' + s[1] + (s[3] ? '<span class="rz">' + s[3] + '</span>' : '') + '</button>';
  }).join('') + '</div>';
  h += ({ canli: canliSayfa, vardiya: vardiyaSayfa, onay: onaySayfa, kurye: kuryeSayfa, restoran: restoranSayfa, takip: takipSayfa, rapor: raporSayfa, ayar: ayarSayfa }[Y.sekme] || canliSayfa)();
  h += '</div>';
  h += '<nav class="y-alt" aria-label="Menü"><div class="ic">' + sekmeler.map(function (s) {
    return '<button data-is="sekme" data-s="' + s[0] + '" class="' + (Y.sekme === s[0] ? 'aktif' : '') + '"' + (Y.sekme === s[0] ? ' aria-current="page"' : '') + '>' + s[2] +
      '<span>' + ({ restoran: 'Restoran', vardiya: 'Vardiya', rapor: 'Rapor' }[s[0]] || s[1]) + '</span>' + (s[3] ? '<span class="rozet">' + (s[3] > 99 ? '99+' : s[3]) + '</span>' : '') + '</button>';
  }).join('') + '</div></nav>';
  $app.innerHTML = h;
  window.scrollTo(0, y);
}
function avatar(k, boyut) {
  return '<div class="av" style="background:' + kuryeRengi(k.id || k.kuryeId) + (boyut ? ';width:' + boyut + 'px;height:' + boyut + 'px' : '') + '">' + esc(basHarfler(k.ad || k.kurye)) + '</div>';
}
function mesaiChip(durum, odeme) {
  var c = { 'Mesaide': 'c-acik', 'Onay bekliyor': 'c-bekliyor', 'Onaylandı': 'c-onay', 'Reddedildi': 'c-red' }[durum] || 'c-pasif';
  return '<span class="chip ' + c + '">' + esc(durum === 'Onay bekliyor' ? 'Paket bekleniyor' : durum) + '</span>' + (durum === 'Onaylandı' && odeme === 'Ödendi' ? ' <span class="chip c-odendi">Ödendi</span>' : '');
}
function ikinciNoDugme(k) {
  if (!k || !k.tel2) return '';
  return '<a class="ikon-btn ikinci" href="' + esc(telLink(k.tel2)) + '" aria-label="İkinci numarayı ara" title="İkinci numara: ' + esc(telGoster(k.tel2)) + '">' + IK.tel + '<i>2</i></a>';
}
function araDugmeleri(k, mesaj) {
  if (!k || !k.tel) return '';
  return '<a class="ikon-btn yesil" href="' + esc(telLink(k.tel)) + '" aria-label="' + esc(k.ad) + ' ara" title="Ara: ' + esc(telGoster(k.tel)) + '">' + IK.tel + '</a>' +
    '<a class="ikon-btn" href="' + esc(waLink(k.tel, mesaj)) + '" target="_blank" rel="noopener" aria-label="WhatsApp mesajı" title="WhatsApp" style="color:#15803D">' + IK.whatsapp + '</a>';
}

/* ================================================================= */
/* Bugün: canlı vardiya takibi                                        */
/* ================================================================= */
var ASAMA_AD = { gordu: 'Gördüm', geliyor: 'Geliyorum', vardi: 'Vardım', basla: 'Başlamadı', test: 'Deneme' };
var ASAMA_SIRASI = ['gordu', 'geliyor', 'vardi'];
function asamaListesi() { var a = Y.veri.ayar; return [{ k: 'gordu', dk: a.uyariDk }, { k: 'geliyor', dk: a.uyari2Dk }, { k: 'vardi', dk: a.uyari3Dk }]; }
function asamaOnayli(v, k) { for (var i = ASAMA_SIRASI.indexOf(k); i < 3; i++) if (v[ASAMA_SIRASI[i]]) return true; return false; }
/** Kuryenin cevap adımları: Gördüm 20:18 · Geliyorum 20:31 · Vardım — */
function adimlarHtml(v, bekleyen) {
  return '<div class="adimlar">' + ASAMA_SIRASI.map(function (k) {
    var t = v[k], c = t ? 'tamam' : bekleyen === k ? 'bekliyor' : '';
    return '<span class="adim ' + c + '">' + (t ? IK.tik : '') + ASAMA_AD[k] + (t ? ' <b>' + esc(t.slice(11, 16)) + (/telefon/.test(t) ? ' tel.' : '') + '</b>' : bekleyen === k ? ' <b>bekleniyor</b>' : '') + '</span>';
  }).join('') + '</div>';
}
function aramaHtml(v) {
  var l = v.aramalar || [];
  if (!l.length) return '';
  return '<div class="arama-kayit">' + IK.tel + l.map(function (a) {
    return esc(a.z + ' ' + (ASAMA_AD[a.a] || a.a) + ': ' + a.s + (a.cevap ? ' → ' + (ASAMA_AD[a.cevap] || (a.cevap === 'gelemiyor' ? 'GELEMİYORUM dedi' : a.cevap)) : '') + (a.not ? ' (' + a.not + ')' : ''));
  }).join(' · ') + '</div>';
}
function takipListesi() {
  var d = Y.veri, z = simdi(), a = d.ayar, ig = isGunu();
  // yalnız iş gününün vardiyaları (+ ertesi günün 3 saat içinde başlayanları ve hâlâ sürenler)
  return (d.yakinVardiyalar || []).filter(function (v) {
    return v.durum !== 'İptal' && (v.tarih === ig || (v.tarih > ig && v.basMs < z + 3 * 3600000) || (v.tarih < ig && v.bitMs > z - 3600000));
  }).map(function (v) {
    var k = kurye(v.kuryeId) || { id: v.kuryeId, ad: v.kurye || 'Açık vardiya' }, dk = (v.basMs - z) / 60000, t = { v: v, k: k, sorun: false, ara: false, bekleyen: '' };
    if (!v.kuryeId) { t.durum = 'Açık'; t.c = 'c-turuncu'; t.alt = 'Kurye atanmadı'; t.sorun = v.basMs - z < 3 * 3600000 && v.bitMs > z; return t; }
    if (v.durum === 'İzinli') { t.durum = 'İzinli'; t.c = 'c-pasif'; t.alt = 'Onaylı izin günü'; return t; }
    if (v.durum === 'Gelmeyecek') {
      var dg = (d.degisiklikler || []).filter(function (x) { return x.vardiyaId === v.id; })[0];
      t.durum = 'Gelmeyecek'; t.c = 'c-red'; t.alt = dg && dg.yerine ? 'Yerine ' + dg.yerine + ' (' + dg.bas + ')' : dg && dg.durum === 'İptal' ? 'Yerine kurye gerekmiyor' : 'Yerine kurye aranıyor';
      t.sorun = !!(dg && dg.durum === 'Aranıyor'); return t;
    }
    var gelemiyor = (v.aramalar || []).some(function (x) { return x.cevap === 'gelemiyor'; });
    if (v.mesai) {
      if (v.mesai.durum === 'Mesaide') { t.durum = 'Mesaide'; t.c = 'c-acik'; t.alt = 'Giriş ' + v.mesai.giris + (v.mesai.gecikme > a.tolerans ? ' · ' + v.mesai.gecikme + ' dk geç' : ''); }
      else { t.durum = 'Bitirdi'; t.c = 'c-onay'; t.alt = v.mesai.giris + '–' + v.mesai.cikis; }
    } else if (v.bitMs < z) { t.durum = 'Gelmedi'; t.c = 'c-red'; t.alt = 'Vardiya bitti, mesai açılmadı'; t.sorun = v.bitMs > z - 3 * 3600000; t.ara = t.sorun; }
    else if (dk <= 0) {
      var gec = Math.floor(-dk);
      t.ara = true;
      if (gec > a.tolerans) { t.durum = gec + ' dk geç'; t.c = 'c-red'; t.alt = 'Mesaiye başlamadı'; t.sorun = true; }
      else { t.durum = 'Başlıyor'; t.c = 'c-turuncu'; t.alt = 'Mesaiye başlaması bekleniyor'; }
    } else if (dk <= a.uyariDk) {
      var as = null;
      asamaListesi().forEach(function (s) { if (dk <= s.dk) as = s; });
      t.ara = true;
      t.durum = kalanF(v.basMs - z) + ' kaldı'; t.c = 'c-turuncu';
      if (as && !asamaOnayli(v, as.k)) {
        t.bekleyen = as.k;
        var gecen = as.dk - dk;
        t.alt = '"' + ASAMA_AD[as.k] + '" demedi' + (gecen >= 1 ? ' (' + Math.floor(gecen) + ' dk)' : '');
        if (gecen >= Math.max(2, a.aramaBekle)) t.sorun = true;
      } else t.alt = 'Uyarılara cevap veriyor';
    } else { t.durum = 'Planlandı'; t.c = 'c-pasif'; t.alt = kalanF(v.basMs - z) + ' sonra başlıyor'; }
    if (gelemiyor && !v.mesai) { t.durum = 'Gelemiyor'; t.c = 'c-red'; t.sorun = true; t.ara = true; t.alt = 'Telefonda gelemeyeceğini söyledi'; }
    return t;
  });
}
/* canliSayfa (Bugün sekmesi) bugun.js içinde */

/* ================================================================= */
/* Vardiyalar                                                         */
/* ================================================================= */
function vardiyaSayfa() {
  if (!Y.v.gun) Y.v.gun = isGunu();
  var t = Y.v.gun, d = Y.veri;
  var link = Y.v.link[t] || d.kadro;
  var h = '<div class="b-bas"><h1>Vardiyalar</h1><div class="dugmeler">' +
    (link ? '<a class="btn kucuk ikincil" href="' + esc(link) + '" target="_blank" rel="noopener">' + IK.dosya + 'Drive tablosu</a>' : '') +
    '<button class="btn kucuk ikincil" data-is="excelAc">' + IK.yukle + 'Excel\'den aktar</button>' +
    '<button class="btn kucuk ikincil" data-is="acikVardiyaAc">' + IK.arti + 'Açık vardiya</button>' +
    '<button class="btn kucuk sari" data-is="vEkleAc" data-t="' + t + '">' + IK.arti + 'Vardiya ekle</button></div></div>';
  h += gunNavHtml(t, 'vGun');
  if (Y.v.hata && !Y.v.veri) return h + '<div class="hata-mesaj">' + esc(Y.v.hata) + '</div>';
  if (!Y.v.veri || Y.v.veri.bas !== t) {
    if (!Y.v.yukleniyor) setTimeout(vardiyaYukle, 0);
    return h + '<div class="yukleniyor"><span class="donuyor"></span></div>';
  }
  if (d.kadro && !Y.v.link[t] && !Y.v.linkIstek) {
    Y.v.linkIstek = 1;
    api('kadroLinki', token(), t).then(function (u) { Y.v.linkIstek = 0; if (u) { Y.v.link[t] = u; var a = document.querySelector('a[href="' + d.kadro + '"]'); if (a) a.href = u; } }).catch(function () { Y.v.linkIstek = 0; });
  }
  var list = Y.v.veri.vardiyalar.filter(function (v) { return v.durum !== 'İptal'; }), toplam = 0, rs = {};
  list.forEach(function (v) { toplam += (v.bitMs - v.basMs) / 60000; if (v.restoranId) rs[v.restoranId] = 1; });
  if (list.length) h += '<div class="gun-satir"><p class="donem">' + list.length + ' vardiya · ' + Object.keys(rs).length + ' restoran · ' + saatF(toplam) + ' planlı</p>' +
    '<button class="btn kucuk yesil" data-is="kgAcGun">' + IK.whatsapp + 'Restoranlara gönder</button></div>';
  h += gunRestoranlarHtml(list, t, true);
  if (list.length) h += '<p class="not-kucuk">Vardiyalar Drive\'daki "Günlük Kadro" tablosuyla eşit tutulur: tablodan değiştirirsen burası, buradan değiştirirsen tablo güncellenir.</p>';
  return h;
}
function vGunSec(t) { Y.v.gun = t; Y.v.veri = null; ciz(); vardiyaYukle(); window.scrollTo(0, 0); }
function vardiyaChip(v) {
  var z = simdi();
  if (!v.kuryeId) return v.kaynak === 'Kayıtsız' ? ['Kayıtsız · şef yazdı', 'c-turuncu'] : ['Açık', 'c-turuncu'];
  if (v.kaynak === 'Arşiv' && !v.mesai) return ['Arşiv', 'c-pasif'];
  if (v.durum === 'İzinli') return ['İzinli', 'c-pasif'];
  if (v.durum === 'Gelmeyecek') return ['Gelmeyecek', 'c-red'];
  if (v.durum === 'İptal') return ['İptal', 'c-pasif'];
  if (v.kaynak === 'Yerine' && !v.mesai && v.basMs > z) return ['Yerine', 'c-acik'];
  if (v.mesai) return v.mesai.durum === 'Mesaide' ? ['Mesaide', 'c-acik'] : ['Çalıştı', 'c-onay'];
  if (v.bitMs < z) return ['Gelmedi', 'c-red'];
  if (v.basMs <= z) return ['Başlamadı', 'c-red'];
  if (v.vardi) return ['Vardı', 'c-onay'];
  if (v.geliyor) return ['Geliyor', 'c-onay'];
  if (v.gordu) return ['Gördü', 'c-onay'];
  if (v.kaynak === 'Şef') return ['Şef ekledi', 'c-acik'];
  return null;
}
var SABLONLAR = [['08:00', '16:00'], ['09:00', '17:00'], ['10:00', '18:00'], ['12:00', '20:00'], ['14:00', '22:00'], ['16:00', '00:00'], ['18:00', '02:00']];
function vardiyaEkleAc(tarih, rid) {
  var hb = tarih || Y.v.gun || isGunu(), aktif = Y.veri.kuryeler.filter(function (k) { return k.durum === 'Aktif'; });
  if (!aktif.length) { bildir('Önce Kuryeler sekmesinden bir kuryeyi onayla.'); return; }
  var gunler = [];
  for (var i = 0; i < 7; i++) gunler.push(gunEkle(hb, i));
  if (!tarih) tarih = hb;
  modalAc('<h2>Vardiya ekle</h2><form id="fVEkle" novalidate>' +
    '<div class="b-bas" style="margin:14px 0 6px"><label style="margin:0">Kuryeler</label><button type="button" class="metin-btn" data-is="vTumKurye">Tümünü seç</button></div>' +
    '<div class="liste-secenek kurye-sec">' + aktif.map(function (k) {
      return '<label><input type="checkbox" name="vk" value="' + esc(k.id) + '"' + (Y.v.kurye === k.id ? ' checked' : '') + '>' + esc(k.ad) + '<small>' + esc(k.arac) + '</small></label>';
    }).join('') + '</div>' +
    '<div class="b-bas" style="margin:14px 0 6px"><label style="margin:0">Günler</label><button type="button" class="metin-btn" data-is="vTumGun">7 günün hepsi</button></div>' +
    '<div class="secenek">' + gunler.map(function (t, i) {
      return '<label><input type="checkbox" name="vg" value="' + t + '"' + (t === tarih ? ' checked' : '') + '><span>' + GUN_K[haftaGunu(t)] + ' ' + (+t.slice(8)) + '</span></label>';
    }).join('') + '</div>' +
    '<div class="iki"><div><label for="vBas">Başlangıç</label><input id="vBas" type="time" value="10:00" required></div><div><label for="vBit">Bitiş</label><input id="vBit" type="time" value="18:00" required></div></div>' +
    '<div class="saat-sablon">' + SABLONLAR.map(function (s) { return '<button type="button" data-is="vSablon" data-b="' + s[0] + '" data-e="' + s[1] + '">' + s[0] + '–' + s[1] + '</button>'; }).join('') + '</div>' +
    '<label for="vRestoran">Restoran</label><select id="vRestoran">' + restoranSecenekleri(rid || '', 'Kuryenin varsayılan restoranı') + '</select>' +
    '<label for="vNot">Not <span class="soluk" style="font-weight:500">(isteğe bağlı, kurye görür)</span></label><input id="vNot" maxlength="200" placeholder="Örneğin: akşam yoğunluğu">' +
    '<div class="ozet-satir" id="vOzet"></div>' +
    '<button class="btn sari mt" type="submit">' + IK.arti + 'Vardiyaları ekle</button><div id="vHata"></div>' +
    '<p class="not-kucuk">Bitiş başlangıçtan önceyse vardiya gece yarısını geçer (örneğin 18:00–02:00). Kurye, vardiyasından ' + Y.veri.ayar.uyariDk + ' dk önce uyarılır.</p></form>', { genis: true });
  var f = document.getElementById('fVEkle');
  f.addEventListener('change', vOzetGuncelle);
  f.addEventListener('input', vOzetGuncelle);
  vOzetGuncelle();
  f.addEventListener('submit', function (e) {
    e.preventDefault();
    var ks = secilenler('vk'), gs = secilenler('vg');
    var b = mesgul(f.querySelector('button[type=submit]'), 'Ekleniyor…');
    api('vardiyaEkle', token(), { kuryeIdler: ks, tarihler: gs, bas: val('vBas'), bit: val('vBit'), not: val('vNot'), restoranId: val('vRestoran') }).then(function (r) {
      modalKapat();
      bildir(r.eklenen + ' vardiya eklendi' + (r.atlanan ? ', ' + r.atlanan + ' tanesi zaten vardı' : '') + '.');
      vardiyaYukle(); yukle(true);
    }).catch(function (er) { b(); if (!hataIsle(er, false)) hataGoster(document.getElementById('vHata'), er); });
  });
}
function secilenler(ad) { return Array.prototype.map.call(document.querySelectorAll('input[name=' + ad + ']:checked'), function (x) { return x.value; }); }
function vOzetGuncelle() {
  var el = document.getElementById('vOzet'); if (!el) return;
  var k = secilenler('vk').length, g = secilenler('vg').length, b = val('vBas'), e = val('vBit');
  var sure = 0;
  if (b && e) { sure = (tarihMs('2026-01-01', e) - tarihMs('2026-01-01', b)) / 60000; if (sure <= 0) sure += 1440; }
  el.textContent = k && g ? k + ' kurye × ' + g + ' gün = ' + (k * g) + ' vardiya · her biri ' + sureF(sure) : 'Kurye ve gün seç.';
}
function vardiyaBul(id) {
  var ara = [Y.v.veri ? Y.v.veri.vardiyalar : [], (Y.veri && Y.veri.yakinVardiyalar) || []];
  if (typeof GUN_ON !== 'undefined') Object.keys(GUN_ON).forEach(function (t) { if (GUN_ON[t].veri) ara.push(GUN_ON[t].veri); });
  for (var i = 0; i < ara.length; i++) { var v = ara[i].filter(function (x) { return x.id === id; })[0]; if (v) return v; }
  return null;
}
function vardiyaDuzenle(id) {
  var av = vardiyaBul(id); if (av && !av.kuryeId) { vardiyaAtaAc(id); return; }
  var v = vardiyaBul(id); if (!v) return;
  var k = kurye(v.kuryeId) || { id: v.kuryeId, ad: v.kurye };
  var bilgi = v.mesai ? 'Mesai: ' + v.mesai.durum + ' · giriş ' + v.mesai.giris + (v.mesai.cikis ? ', çıkış ' + v.mesai.cikis : '') + (v.mesai.gecikme ? ' · ' + v.mesai.gecikme + ' dk geç' : '')
    : (v.gordu || v.geliyor || v.vardi ? 'Kuryenin cevapları:' : 'Kurye henüz uyarılara cevap vermedi.');
  modalAc('<h2>Vardiyayı düzenle</h2><div class="k-satir" style="padding:4px 0 12px;border:0">' + avatar(k) + '<div class="govde"><b>' + esc(k.ad) + '</b><div class="alt">' + esc(telGoster(k.tel)) + '</div></div><div class="sag">' + araDugmeleri(k, 'Merhaba ' + k.ad.split(' ')[0] + ', vardiyan ' + tarihGoster(v.tarih) + ' ' + v.bas + '–' + v.bit + '.') + '</div></div>' +
    '<div class="bilgi-bant">' + esc(bilgi) + (!v.mesai ? adimlarHtml(v, '') : '') + aramaHtml(v) + '</div>' +
    '<form id="fVD" novalidate><label for="dKurye">Kurye</label><select id="dKurye">' + Y.veri.kuryeler.filter(function (x) { return x.durum === 'Aktif' || x.id === v.kuryeId; }).map(function (x) {
      return '<option value="' + esc(x.id) + '"' + (x.id === v.kuryeId ? ' selected' : '') + '>' + esc(x.ad) + '</option>';
    }).join('') + '</select>' +
    '<label for="dTarih">Tarih</label><input id="dTarih" type="date" value="' + v.tarih + '">' +
    '<div class="iki"><div><label for="dBas">Başlangıç</label><input id="dBas" type="time" value="' + v.bas + '"></div><div><label for="dBit">Bitiş</label><input id="dBit" type="time" value="' + v.bit + '"></div></div>' +
    '<label for="dRestoran">Restoran</label><select id="dRestoran">' + restoranSecenekleri(v.restoranId, 'Kuryenin varsayılan restoranı') + '</select>' +
    '<label for="dNot">Not</label><input id="dNot" maxlength="200" value="' + esc(v.not) + '">' +
    '<button class="btn mt" type="submit">Kaydet</button><button class="btn kirmizi-cizgi mt8" type="button" data-is="vSil" data-id="' + esc(v.id) + '">' + IK.cop + 'Vardiyayı sil</button><div id="dHata"></div></form>');
  document.getElementById('fVD').addEventListener('submit', function (e) {
    e.preventDefault();
    var b = mesgul(e.target.querySelector('button[type=submit]'), 'Kaydediliyor…');
    api('vardiyaGuncelle', token(), v.id, { kuryeId: val('dKurye'), tarih: val('dTarih'), bas: val('dBas'), bit: val('dBit'), not: val('dNot'), restoranId: val('dRestoran') }).then(function () {
      modalKapat(); bildir('Vardiya güncellendi.'); vardiyaYukle(); yukle(true);
    }).catch(function (er) { b(); if (!hataIsle(er, false)) hataGoster(document.getElementById('dHata'), er); });
  });
}

/* ================================================================= */
/* Mesailer: biten mesai kendiliğinden onaylı sayılır.                */
/* Yönetici yalnız yanlışı düzeltir ya da geçersizi reddeder.         */
/* ================================================================= */
var MG_ON = {};
/** Seçilen günün biten mesaileri (yüklü aralık dışındaysa sunucudan çekilir) */
function mesaiGunListe(t) {
  var bitti = function (m) { return m.tarih === t && (m.durum === 'Onaylandı' || m.durum === 'Reddedildi'); };
  if (t >= Y.bas && t <= Y.bit) return Y.veri.mesailer.filter(bitti);
  var c = MG_ON[t];
  if (c && (c.yuk || Date.now() - c.zaman < 60000)) return c.veri;
  MG_ON[t] = { yuk: true, veri: c ? c.veri : null, zaman: 0 };
  api('yoneticiVeri', token(), t, t).then(function (r) {
    MG_ON[t] = { yuk: false, veri: r.mesailer.filter(bitti), zaman: Date.now() };
    if (Y.sekme === 'onay' && !modalAcik()) ciz();
  }).catch(function (e) {
    MG_ON[t] = { yuk: false, veri: c ? c.veri : [], zaman: 0 };
    if (!hataIsle(e, false)) bildir(hataMetni(e));
  });
  return MG_ON[t].veri;
}
function mGunSec(t) { Y.mGun = t; ciz(); window.scrollTo(0, 0); }
function onaySayfa() {
  var b = bekleyenler(), ac = aciklar();
  if (!Y.mGun) Y.mGun = isGunu();
  var t = Y.mGun, l = mesaiGunListe(t);
  var h = '<div class="b-bas"><h1>Mesailer</h1></div>' +
    '<p class="soluk">Kurye mesaiyi bitirince saati ve paketleri kendiliğinden kazancına işlenir. Yanlış olanı <b>Düzelt</b>, geçersiz olanı <b>Reddet</b>.</p>';
  if (b.length) {
    var hepsiPaket = b.every(function (m) { return m.paketBekliyor; });
    h += '<h2 style="margin-top:14px">' + (hepsiPaket ? 'Paket sayısı bekleniyor' : 'Bekleyen mesailer') + ' <span class="chip c-bekliyor">' + b.length + '</span></h2>' +
      '<p class="soluk">' + (hepsiPaket ? 'Bu mesailer otomatik kapandı. Kurye paket sayısını yazınca kendiliğinden işlenir; istersen Düzelt\'ten sen gir.'
        : 'Eski sürümden kalan mesailer birkaç dakika içinde kendiliğinden işlenir. Hemen işlemek için Düzelt → Kaydet.') + '</p>' +
      b.map(mesaiKartHtml).join('');
  }
  h += '<div style="margin-top:14px">' + gunNavHtml(t, 'mGun') + '</div>';
  if (l === null) h += '<div class="yukleniyor"><span class="donuyor"></span></div>';
  else if (!l.length) h += '<div class="kart bos-mesaj">' + IK.tikDaire + 'Bu gün biten mesai yok.</div>';
  else {
    var on = l.filter(function (m) { return m.durum === 'Onaylandı'; }), red = l.length - on.length;
    var tutar = on.reduce(function (x, m) { return x + (+m.toplam || 0); }, 0);
    h += '<div class="onay-ust"><span><b>' + l.length + '</b> mesai · ' + tl(tutar) + (red ? ' · <span style="color:var(--hata)">' + red + ' reddedildi</span>' : '') + '</span></div>';
    var rl = {};
    l.slice().sort(function (x, y) { return x.giris < y.giris ? -1 : 1; }).forEach(function (m) { var k = m.restoranId || ''; (rl[k] = rl[k] || []).push(m); });
    restoranGrupla(l).forEach(function (g) {
      h += '<div class="m-grup"><b>' + esc(g.ad) + '</b><span>' + g.l.length + ' mesai</span></div>' + (rl[g.id] || []).map(mesaiKartHtml).join('');
    });
  }
  if (ac.length) {
    h += '<h2 class="mt" style="margin-top:22px">Açık mesailer</h2><p class="soluk">Çıkış yapmayı unutan kuryenin mesaisini buradan kapatabilirsin.</p>';
    h += '<div class="liste">' + ac.map(function (m) {
      var k = kurye(m.kuryeId) || { id: m.kuryeId, ad: m.kurye };
      return '<div class="k-satir">' + avatar(k) + '<div class="govde"><b>' + esc(k.ad) + '</b><div class="alt">' + esc(tarihUzun(m.tarih)) + ' · giriş ' + esc(m.giris.slice(11)) + ' · ' + sureF((simdi() - m.girisMs) / 60000) + '</div></div>' +
        '<div class="sag"><button class="btn kucuk ikincil" data-is="mDuzenle" data-id="' + esc(m.id) + '">Mesaiyi kapat</button></div></div>';
    }).join('') + '</div>';
  }
  return h;
}
function mesaiKartHtml(m) {
  var k = kurye(m.kuryeId) || { id: m.kuryeId, ad: m.kurye }, tol = Y.veri.ayar.tolerans, red = m.durum === 'Reddedildi';
  return '<div class="okart tek' + (red ? ' red' : '') + '">' +
    '<div class="ust"><b>' + esc(k.ad) + '</b><span class="tutar">' + (red ? '<s>' + tl(m.toplam) + '</s>' : tl(m.toplam)) + '</span></div>' +
    '<div class="bilgi">' + (red ? '<span class="chip c-red">Reddedildi</span> ' : m.durum === 'Onay bekliyor' ? '<span class="chip c-bekliyor">Paket bekleniyor</span> ' : m.odeme === 'Ödendi' ? '<span class="chip c-odendi">Ödendi</span> ' : '') +
    '<b>' + esc(tarihUzun(m.tarih)) + '</b> · ' + esc(m.giris.slice(11)) + '–' + esc(m.cikis.slice(11)) + ' · <b>' + sureF(m.sure) + '</b> · <b>' + (m.paketBekliyor ? 'paket yazılmadı' : sayiF(m.paket) + ' paket' + (m.cift ? ' (' + m.cift + ' çift)' : '')) + '</b><br>' +
    (m.restoran ? esc(m.restoran) + (m.girisMesafe !== null && m.girisMesafe !== '' ? ' (' + m.girisMesafe + ' m)' : '') + ' · ' : '') +
    (m.vardiya ? 'Vardiya ' + esc(m.vardiya.split(' ')[1] || '') + (m.gecikme > tol ? ' · <span style="color:var(--hata);font-weight:700">' + m.gecikme + ' dk geç</span>' : ' · zamanında') : 'Vardiya dışı mesai') +
    ' · ' + saatH(m.sure) + ' × ' + tl(m.saatlik) + ' + ' + (m.cift ? '(' + m.paket + ' + ' + m.cift + ' çift)' : m.paket) + ' × ' + tl(m.paketUcret) + '</div>' +
    (m.otoKapandi ? '<div class="not" style="color:#9A3E00"><b>Otomatik kapandı</b> (' + esc(m.otoKapandi.slice(11)) + '): kurye mesaiyi bitirmedi, çıkış ' + (m.vardiya ? 'vardiya bitişi' : 'üst sınır') + ' olarak yazıldı.' +
      (m.paketBekliyor ? ' Kurye paket sayısını henüz yazmadı.' : '') + '</div>' : '') +
    (m.kuryeNot ? '<div class="not">Kurye notu: ' + esc(m.kuryeNot) + '</div>' : '') +
    (m.not ? '<div class="not" style="background:#F1F4F8;color:var(--gri)">Senin notun: ' + esc(m.not) + '</div>' : '') +
    (function () {
      var ol = mesaiOlaylari(m).filter(function (o) { return o.durum !== 'Uyarı' || o.tur === 'uzak'; });
      if (!ol.length) return '';
      return '<div class="olay-kutu">' + ol.map(function (o) {
        return '<div>' + olayChip(o) + ' <span>' + esc(o.aciklama) + '</span>' + (o.tur === 'erken' && o.durum === 'Eksi' ? ' <button class="metin-btn" data-is="olaySay" data-id="' + esc(o.id) + '" data-d="Sayılmaz">İzin ver</button>' : '') + '</div>';
      }).join('') + '</div>';
    })() +
    '<div class="dugmeler"><button class="btn kucuk ikincil" data-is="mDuzenle" data-id="' + esc(m.id) + '">' + IK.kalem + 'Düzelt</button>' +
    (red ? '<button class="btn kucuk ikincil" data-is="mGeriAl" data-id="' + esc(m.id) + '">' + IK.yenile + 'Reddi geri al</button>'
      : '<button class="btn kucuk kirmizi-cizgi" data-is="mReddet" data-id="' + esc(m.id) + '">Reddet</button>') + '</div></div>';
}
function mesaiBul(id) {
  var m = Y.veri.mesailer.filter(function (x) { return x.id === id; })[0];
  if (m) return m;
  Object.keys(MG_ON).some(function (t) { m = (MG_ON[t].veri || []).filter(function (x) { return x.id === id; })[0]; return !!m; });
  return m;
}
function restoranBul(id) { return id && Y.veri ? restoran(id) || null : null; }
function mesaiDuzenle(id) {
  var m = mesaiBul(id); if (!m) return;
  var k = kurye(m.kuryeId) || { id: m.kuryeId, ad: m.kurye }, acik = m.durum === 'Mesaide';
  var cikisVars = acik ? saatStr(simdi()) : m.cikis.slice(11);
  modalAc('<h2>' + (acik ? 'Mesaiyi kapat' : 'Mesaiyi kontrol et') + '</h2>' +
    '<div class="k-satir" style="padding:4px 0 10px;border:0">' + avatar(k) + '<div class="govde"><b>' + esc(k.ad) + '</b><div class="alt">' + esc(tarihUzun(m.tarih)) + (m.vardiya ? ' · vardiya ' + esc(m.vardiya.split(' ')[1] || '') : '') + '</div></div><div class="sag">' + mesaiChip(m.durum, m.odeme) + '</div></div>' +
    (m.otoKapandi ? '<div class="uyari-bant">Kurye mesaiyi bitirmedi; ' + esc(m.otoKapandi.slice(11)) + '\'de otomatik kapandı ve çıkış ' + (m.vardiya ? 'vardiya bitişi' : 'üst sınır') + ' olarak yazıldı.' +
      (m.paketBekliyor ? ' Paket sayısını henüz yazmadı.' : '') + '</div>' : '') +
    (m.kuryeNot ? '<div class="uyari-bant">Kurye notu: ' + esc(m.kuryeNot) + '</div>' : '') +
    '<form id="fMD" novalidate><div class="iki"><div><label for="mGiris">Giriş</label><input id="mGiris" type="time" value="' + esc(m.giris.slice(11)) + '"></div>' +
    '<div><label for="mCikis">Çıkış</label><input id="mCikis" type="time" value="' + esc(cikisVars) + '"></div></div>' +
    (function () {
      var rs = restoranBul(m.restoranId), cv = (rs && rs.ciftPaket) || m.cift > 0, yazdi = m.paketBekliyor ? 'kurye henüz yazmadı' : 'kurye ' + m.bildirilenPaket + (m.bildirilenCift ? ' + ' + m.bildirilenCift + ' çift' : '') + ' yazdı';
      var pa = '<label for="mPaket">Atılan paket</label><input id="mPaket" type="number" inputmode="numeric" min="0" max="999" value="' + m.paket + '">';
      if (!cv) return '<label for="mPaket">Atılan paket' + (!acik ? ' <span class="soluk" style="font-weight:500">· ' + esc(yazdi) + '</span>' : '') + '</label>' +
        '<input id="mPaket" type="number" inputmode="numeric" min="0" max="999" value="' + m.paket + '">';
      return '<div class="iki">' + '<div>' + pa + '</div><div><label for="mCift">Çift paket' + (rs && rs.ciftKm ? ' <span class="soluk" style="font-weight:500">(' + rs.ciftKm + ' km+)</span>' : '') + '</label>' +
        '<input id="mCift" type="number" inputmode="numeric" min="0" max="999" value="' + (m.cift || 0) + '"></div></div>' +
        (!acik ? '<p class="not-kucuk" style="margin-top:6px">' + esc(yazdi) + '. Her çift paket bir paket daha ödenir.</p>' : '');
    })() +
    '<div class="iki"><div><label for="mSaatlik">Saatlik ücret (TL)</label><input id="mSaatlik" type="number" inputmode="decimal" min="0" step="0.01" value="' + m.saatlik + '"></div>' +
    '<div><label for="mPu">Paket ücreti (TL)</label><input id="mPu" type="number" inputmode="decimal" min="0" step="0.01" value="' + m.paketUcret + '"></div></div>' +
    (m.uzakBas || m.terkZaman ? '<button type="button" class="btn kucuk ikincil mt8" data-is="terkSaati" data-s="' + esc((m.uzakBas || '').slice(11, 16)) + '">' + IK.saat + 'Çıkışı uzaklaşma saatine çek (' + esc((m.uzakBas || '').slice(11, 16)) + ')</button>' : '') +
    '<div class="hesap" id="mHesap"></div>' +
    '<label for="mNot">Yönetici notu <span class="soluk" style="font-weight:500">(kurye görür)</span></label><input id="mNot" maxlength="300" value="' + esc(m.not) + '">' +
    (m.girisKonum || m.restoran ? '<p class="not-kucuk">' + (m.restoran ? esc(m.restoran) + (m.girisMesafe !== null ? ': girişte restorana ' + m.girisMesafe + ' m uzaktaydı. ' : '. ') : '') +
      (m.girisKonum ? 'Giriş konumu: <a href="https://www.google.com/maps/search/?api=1&query=' + esc(m.girisKonum) + '" target="_blank" rel="noopener">haritada aç</a>' : '') + '</p>' : '') +
    '<button class="btn yesil mt" type="button" data-is="mKaydet" data-d="Onaylandı">' + IK.tik + (acik ? 'Mesaiyi kapat ve kaydet' : m.durum === 'Reddedildi' ? 'Kaydet ve reddi geri al' : 'Kaydet') + '</button>' +
    (m.durum === 'Reddedildi' ? '' : '<button class="btn kirmizi-cizgi mt8" type="button" data-is="mKaydet" data-d="Reddedildi">Reddet</button>') +
    (m.durum === 'Onaylandı' ? '<button class="btn ikincil mt8" type="button" data-is="odemeTek" data-id="' + esc(m.id) + '" data-o="' + (m.odeme === 'Ödendi' ? '0' : '1') + '">' + IK.cuzdan + (m.odeme === 'Ödendi' ? 'Ödenmedi olarak işaretle' : 'Ödendi olarak işaretle') + '</button>' : '') +
    (acik && m.terkZaman ? '<button class="btn yesil mt8" type="button" data-is="terkIptal" data-id="' + esc(m.id) + '">' + IK.tik + 'İzinsiz terki iptal et, vardiyaya geri al</button>' : '') +
    (!acik && m.odeme !== 'Ödendi' && m.tarih >= gunEkle(tarihStr(), -1) ? '<button class="btn ikincil mt8" type="button" data-is="mYenidenAc" data-id="' + esc(m.id) + '">' + IK.oynat + 'Mesaiyi yeniden aç (yanlışlıkla bitirildiyse)</button>' : '') +
    '<div id="mHata"></div></form>');
  Y.duzenlenen = m;
  var f = document.getElementById('fMD');
  f.addEventListener('input', mHesap);
  mHesap();
}
function mHesap() {
  var el = document.getElementById('mHesap'); if (!el) return;
  var g = val('mGiris'), c = val('mCikis'), p = parseInt(val('mPaket'), 10) || 0, cf = parseInt(val('mCift'), 10) || 0, s = parseFloat(val('mSaatlik').replace(',', '.')) || 0, pu = parseFloat(val('mPu').replace(',', '.')) || 0;
  if (!g || !c) { el.textContent = 'Giriş ve çıkış saatini yaz.'; return; }
  var dk = (tarihMs('2026-01-01', c) - tarihMs('2026-01-01', g)) / 60000;
  if (dk <= 0) dk += 1440;
  var sk = Math.round(dk / 60 * s * 100) / 100, pk = Math.round((p + cf) * pu * 100) / 100;
  el.innerHTML = 'Süre <b style="font-size:15px">' + sureF(dk) + '</b>' + (dk > 720 ? ' <span style="color:var(--hata)">(12 saatten uzun, kontrol et)</span>' : '') +
    '<br>' + saatH(dk) + ' × ' + tl(s) + ' = ' + tl(sk) + '<br>' + (cf ? '(' + p + ' + ' + cf + ' çift) paket' : p + ' paket') + ' × ' + tl(pu) + ' = ' + tl(pk) + '<br>Toplam: <b>' + tl(sk + pk) + '</b>';
}
function mesaiKaydet(durum, btn) {
  var m = Y.duzenlenen; if (!m) return;
  var g = { giris: val('mGiris'), cikis: val('mCikis'), paket: val('mPaket'), saatlik: val('mSaatlik'), paketUcret: val('mPu'), not: val('mNot') };
  if (document.getElementById('mCift')) g.cift = val('mCift');
  if (m.paketBekliyor && durum === 'Onaylandı' && String(g.paket) === '0' && !Y.sifirOnay) {
    Y.sifirOnay = true; hataGoster(document.getElementById('mHata'), new Error('Kurye paket sayısını yazmadı. 0 paketle kaydetmek için tekrar dokun ya da paket sayısını gir.')); return;
  }
  Y.sifirOnay = false;
  if (durum) g.durum = durum;
  var b = mesgul(btn, 'Kaydediliyor…');
  api('mesaiGuncelle', token(), m.id, g).then(function (r) {
    modalKapat(); delete Y.secili[m.id];
    MG_ON = {}; bildir(r.durum === 'Reddedildi' ? 'Mesai reddedildi.' : m.kurye + ' · ' + tl(r.toplam) + ' kaydedildi.');
    hepsiniYenile();
  }).catch(function (er) { b(); if (!hataIsle(er, false)) hataGoster(document.getElementById('mHata'), er); });
}

/* ================================================================= */
/* Kuryeler                                                           */
/* ================================================================= */
function kuryeSayfa() {
  var d = Y.veri, yk = yeniKayitlar();
  var h = '<div class="b-bas"><h1>Kuryeler</h1><div class="dugmeler"><button class="btn kucuk ikincil" data-is="linkAc">' + IK.whatsapp + 'Uygulama linki</button>' +
    '<button class="btn kucuk sari" data-is="kEkle">' + IK.arti + 'Kurye ekle</button></div></div>';
  h += kuryeAraHtml();
  if (yk.length && !Y.kf.ara) {
    h += '<div class="liste"><h3>Onay bekleyen kayıtlar<span class="chip c-turuncu">' + yk.length + '</span></h3>' + yk.map(function (k) {
      return '<div class="k-satir">' + avatar(k) + '<div class="govde"><b>' + esc(k.ad) + '</b><div class="alt">' + esc(telGoster(k.tel)) + (k.tel2 ? ' · 2. no ' + esc(telGoster(k.tel2)) : '') + '<br>' + esc(k.arac + (k.plaka ? ' · ' + k.plaka : '')) + ' · kayıt ' + esc(tarihGoster(k.kayit.slice(0, 10))) +
        (k.adres ? '<br>' + IK.ev.replace('<svg', '<svg width="13" height="13" style="vertical-align:-2px"') + ' ' + esc(k.adres) : '') + '</div>' +
        '<button class="btn kucuk sari mt8" data-is="kDuzenle" data-id="' + esc(k.id) + '">Ücret yaz ve onayla</button></div></div>';
    }).join('') + '</div>';
  }
  h += kuryeSuzgecHtml();
  var digerleri = kuryeSuz(d.kuryeler.filter(function (k) { return k.durum !== 'Onay bekliyor'; })).sort(function (a, b) { return (a.durum === 'Pasif') - (b.durum === 'Pasif') || a.ad.localeCompare(b.ad, 'tr'); });
  h += '<div class="liste"><h3>Tüm kuryeler<span class="soluk" style="font-weight:500;font-size:13px">' + digerleri.filter(function (k) { return k.durum === 'Aktif'; }).length + ' aktif</span></h3>';
  if (!digerleri.length) h += '<div class="bos-mesaj">' + IK.kullanicilar + 'Henüz kurye yok. Kuryeler uygulamadan kayıt olabilir ya da sen ekleyebilirsin.</div>';
  h += digerleri.map(function (k) {
    return '<div class="k-satir tik" data-is="kDuzenle" data-id="' + esc(k.id) + '">' + avatar(k) + '<div class="govde"><b>' + esc(k.ad) + '</b>' +
      '<div class="alt">' + esc(telGoster(k.tel)) + ' · ' + esc(k.arac + (k.plaka ? ' · ' + k.plaka : '')) + '</div><div class="chipler">' +
      kuryeChipEk(k) + '<span class="chip c-pasif">Saatlik ' + tl(k.saatlik) + '</span><span class="chip c-pasif">Paket ' + tl(k.paketUcret) + '</span>' +
      (k.durum === 'Pasif' ? '<span class="chip c-red">Pasif</span>' : k.mesaide ? '<span class="chip c-acik">Mesaide</span>' : '') + '</div></div>' +
      '<div class="sag">' + IK.ok.replace('<svg', '<svg width="20" height="20" style="color:var(--gri2)"') + '</div></div>';
  }).join('') + '</div>';
  return h;
}
function kuryeFormu(k) {
  var yeni = !k, bekleyen = k && k.durum === 'Onay bekliyor';
  k = k || { ad: '', tel: '', arac: 'Motosiklet', saatlik: '', paketUcret: '', durum: 'Aktif', not: '' };
  var h = '<h2>' + (yeni ? 'Kurye ekle' : bekleyen ? 'Yeni kaydı onayla' : 'Kuryeyi düzenle') + '</h2>';
  if (!yeni) h += '<div class="k-satir" style="padding:0 0 10px;border:0">' + avatar(k) + '<div class="govde"><b>' + esc(k.ad) + '</b><div class="alt">' + esc(telGoster(k.tel)) + ' · kayıt ' + esc(tarihGoster(k.kayit.slice(0, 10))) + '</div></div><div class="sag">' + araDugmeleri(k, 'Merhaba ' + k.ad.split(' ')[0] + ',') + ikinciNoDugme(k) + '</div></div>';
  if (bekleyen) h += '<div class="bilgi-bant">Bu kurye uygulamadan kayıt oldu. Saatlik ve paket başı ücretini yazıp onaylayınca mesaiye başlayabilir.</div>';
  h += '<form id="fK" novalidate>';
  h += '<div class="iki"><div><label for="kSaatlik">Saatlik ücret (TL)</label><input id="kSaatlik" type="number" inputmode="decimal" min="0" step="0.01" placeholder="Örn. 120" value="' + (k.saatlik || k.saatlik === 0 && !bekleyen && !yeni ? k.saatlik : '') + '"></div>' +
    '<div><label for="kPaket">Paket başı ücret (TL)</label><input id="kPaket" type="number" inputmode="decimal" min="0" step="0.01" placeholder="Örn. 35" value="' + (k.paketUcret || k.paketUcret === 0 && !bekleyen && !yeni ? k.paketUcret : '') + '"></div></div>' +
    '<p class="not-kucuk" style="margin-top:6px">Her kuryenin ücreti ayrıdır. Yalnız saatlik ya da yalnız paket başı çalışan kurye için diğerini 0 bırak. Değişiklik yeni mesailere uygulanır.</p>';
  h += '<label for="kAd">Ad soyad</label><input id="kAd" value="' + esc(k.ad) + '" autocomplete="off">' +
    '<div class="iki"><div><label for="kTel">Telefon</label><input id="kTel" type="tel" inputmode="tel" value="' + esc(telGoster(k.tel)) + '" placeholder="05XX XXX XX XX"></div>' +
    '<div><label for="kTel2">İkinci numara</label><input id="kTel2" type="tel" inputmode="tel" value="' + esc(telGoster(k.tel2 || '')) + '" placeholder="05XX XXX XX XX"></div></div>' +
    '<label for="kAdres">Ev adresi</label><textarea id="kAdres" maxlength="250" rows="2" placeholder="Mahalle, sokak, kapı ve daire no, ilçe / il">' + esc(k.adres || '') + '</textarea>' +
    (k.adres ? '<p class="not-kucuk" style="margin-top:6px"><a href="https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(k.adres) + '" target="_blank" rel="noopener">Adresi haritada aç</a></p>' : '') +
    '<label for="kPlaka">Plaka</label><input id="kPlaka" autocomplete="off" autocapitalize="characters" spellcheck="false" maxlength="12" value="' + esc(k.plaka || '') + '" placeholder="34 ABC 123" style="text-transform:uppercase">' +
    '<label>Araç tipi</label><div class="secenek">' + ['Motosiklet', 'Otomobil', 'Bisiklet', 'Yaya'].map(function (a) {
      return '<label><input type="radio" name="kArac" value="' + a + '"' + (k.arac === a ? ' checked' : '') + '><span>' + a + '</span></label>';
    }).join('') + '</div>';
  if (yeni) h += '<label for="kPin">Giriş şifresi</label><input id="kPin" inputmode="numeric" maxlength="6" placeholder="4-6 rakam, kuryeye söyle">';
  if (!yeni && !bekleyen) h += '<label>Durum</label><div class="secenek">' + ['Aktif', 'Pasif', 'Ayrıldı'].map(function (s) {
    return '<label><input type="radio" name="kDurum" value="' + s + '"' + (k.durum === s ? ' checked' : '') + '><span>' + s + '</span></label>';
  }).join('') + '</div>';
  h += '<label for="kRestoran">Varsayılan restoran</label><select id="kRestoran">' + restoranSecenekleri(k.restoranId || '', 'Seçilmedi') + '</select>' +
    '<p class="not-kucuk" style="margin-top:6px">Vardiyada başka restoran seçilmezse kurye bu restoranın yakınında mesaiye başlar.</p>';
  h += kuryeEkHtml(k);
  h += '<label for="kNot">Not <span class="soluk" style="font-weight:500">(sadece sen görürsün)</span></label><input id="kNot" maxlength="200" value="' + esc(k.not) + '">';
  h += '<button class="btn ' + (bekleyen ? 'sari' : '') + ' mt" type="submit">' + (bekleyen ? IK.tik + 'Onayla ve hesabı aç' : yeni ? 'Kuryeyi ekle' : 'Kaydet') + '</button>';
  if (bekleyen) h += '<button class="btn kirmizi-cizgi mt8" type="button" data-is="kReddet" data-id="' + esc(k.id) + '">Kaydı reddet</button>';
  if (!yeni && !bekleyen) h += '<button class="btn ikincil mt8" type="button" data-is="kPin" data-id="' + esc(k.id) + '">' + IK.kilit + 'Şifre sıfırla</button>' +
    '<button class="btn ikincil mt8" type="button" data-is="cezaIsleAc" data-k="' + esc(k.id) + '">' + IK.uyari + 'Ceza / olay işle</button>';
  h += '<div id="kHata"></div></form>';
  return h;
}
function kuryeDuzenle(id) {
  var k = id ? kurye(id) : null;
  modalAc(kuryeFormu(k));
  document.getElementById('fK').addEventListener('submit', function (e) {
    e.preventDefault();
    var f = { ad: val('kAd'), tel: val('kTel'), tel2: val('kTel2'), adres: val('kAdres'), plaka: val('kPlaka'), restoranId: val('kRestoran'), arac: (document.querySelector('input[name=kArac]:checked') || {}).value, saatlik: val('kSaatlik'), paketUcret: val('kPaket'), not: val('kNot') };
    var ekF = kuryeEkOku(); for (var a in ekF) f[a] = ekF[a];
    if (!k) { f.pin = val('kPin'); f.durum = 'Aktif'; }
    else { f.id = k.id; var dr = document.querySelector('input[name=kDurum]:checked'); f.durum = k.durum === 'Onay bekliyor' ? 'Aktif' : (dr ? dr.value : k.durum); }
    if (f.saatlik === '' && f.paketUcret === '' && f.durum === 'Aktif') { hataGoster(document.getElementById('kHata'), new Error('Saatlik ücret ya da paket başı ücret yaz.')); return; }
    var b = mesgul(e.target.querySelector('button[type=submit]'), 'Kaydediliyor…');
    api('kuryeKaydet', token(), f).then(function (r) {
      modalKapat();
      bildir(!k ? r.ad + ' eklendi.' : k.durum === 'Onay bekliyor' ? r.ad + ' onaylandı, artık mesaiye başlayabilir.' : 'Kaydedildi.');
      hepsiniYenile();
    }).catch(function (er) { b(); if (!hataIsle(er, false)) hataGoster(document.getElementById('kHata'), er); });
  });
}
function pinSifirla(id) {
  var k = kurye(id); if (!k) return;
  modalAc('<h2>Şifre sıfırla</h2><p class="soluk">' + esc(k.ad) + ' için yeni bir şifre yaz ve kuryeye söyle. Kurye diğer cihazlardaki oturumundan çıkar, yeni şifreyle girer.</p>' +
    '<form id="fPS" novalidate><label for="psPin">Yeni şifre (4-6 rakam)</label><input id="psPin" inputmode="numeric" maxlength="6" value="' + esc(k.tel.slice(-4)) + '">' +
    '<button class="btn mt" type="submit">Şifreyi değiştir</button><div id="psHata"></div></form>');
  document.getElementById('fPS').addEventListener('submit', function (e) {
    e.preventDefault();
    var b = mesgul(e.target.querySelector('button'), 'Kaydediliyor…');
    api('kuryePinSifirla', token(), id, val('psPin')).then(function () { modalKapat(); bildir('Yeni şifre: ' + val('psPin') + ' (kuryeye söyle).', null, null, 6000); })
      .catch(function (er) { b(); if (!hataIsle(er, false)) hataGoster(document.getElementById('psHata'), er); });
  });
}
function kuryeLinki() { return location.href.replace(/[#?].*$/, '').replace(/yonetim\/.*$/, 'kurye/'); }
function linkAc() {
  var link = kuryeLinki(), mesaj = (Y.veri.ayar.firma || 'Akıllı Kurye') + ' kurye uygulaması: ' + link + ' — Telefon numaranla kayıt ol, onaylayınca mesaiye başlayabilirsin.';
  modalAc('<h2>Kurye uygulaması linki</h2><p class="soluk">Kuryeler bu linkten kayıt olur. Sen ücretlerini yazıp onaylayınca mesaiye başlayabilirler.</p>' +
    '<div class="link-kutu"><input id="lnk" readonly value="' + esc(link) + '"><button class="ikon-btn" data-is="kopyala" aria-label="Kopyala">' + IK.kopya + '</button></div>' +
    '<a class="btn mt" href="https://wa.me/?text=' + encodeURIComponent(mesaj) + '" target="_blank" rel="noopener" style="background:#15803D">' + IK.whatsapp + 'WhatsApp ile gönder</a>');
}

/* ================================================================= */
/* Raporlar ve ödemeler                                               */
/* ================================================================= */
function raporMesailer() {
  return Y.veri.mesailer.filter(function (m) { return m.tarih >= Y.bas && m.tarih <= Y.bit && m.durum !== 'Mesaide'; });
}
function raporSayfa() {
  var d = Y.veri, t = d.toplam, ms = raporMesailer(), gr = Y.raporGorunum || 'hkonay', dsp = gr === 'disiplin', prf = gr === 'performans', pjg = gr === 'puantaj', hko = gr === 'hkonay';
  var h = '<div class="b-bas"><h1>' + (dsp ? 'Disiplin raporu' : prf ? 'Performans puanları' : pjg ? 'Puantaj ve hakediş' : hko ? 'Hakediş ve ödemeler' : 'Raporlar ve ödemeler') + '</h1>' +
    (prf || hko ? '' : '<div class="dugmeler"><button class="btn kucuk ikincil" data-is="' + (dsp ? 'dspCsv' : pjg ? 'pjCsv' : 'csv') + '">' + IK.indir + 'Excel (CSV)</button></div>') + '</div>';
  h += '<div class="sekme" style="max-width:620px">' +
    '<button data-is="raporGorunum" data-g="hkonay" class="' + (hko ? 'aktif' : '') + '">Hakediş' + (d.hakedisItiraz ? ' <span class="rz">' + d.hakedisItiraz + '</span>' : '') + '</button>' +
    '<button data-is="raporGorunum" data-g="kazanc" class="' + (gr === 'kazanc' ? 'aktif' : '') + '">Kazanç</button>' +
    '<button data-is="raporGorunum" data-g="puantaj" class="' + (pjg ? 'aktif' : '') + '">Puantaj</button>' +
    '<button data-is="raporGorunum" data-g="performans" class="' + (prf ? 'aktif' : '') + '">Performans</button>' +
    '<button data-is="raporGorunum" data-g="disiplin" class="' + (dsp ? 'aktif' : '') + '">Disiplin' + ((d.olaylar || []).some(function (o) { return o.durum === 'Eksi' && o.tarih === tarihStr(simdi()); }) ? ' <span class="rz">!</span>' : '') + '</button></div>';
  if (hko) return h + hakedisRestoranSayfa();
  if (!dsp && !prf && typeof hakedisKartHtml === 'function') h += hakedisKartHtml();
  h += '<div class="filtre kaydir">' + ARALIKLAR.map(function (x) {
    return '<button class="on' + (Y.aralik === x[0] ? ' aktif' : '') + '" data-is="aralik" data-a="' + x[0] + '">' + x[1] + '</button>';
  }).join('') + '</div>';
  if (Y.aralik === 'ozel') h += '<div class="tarih-sec" style="max-width:520px"><div><label for="rBas">Başlangıç</label><input type="date" id="rBas" value="' + Y.bas + '"></div>' +
    '<div><label for="rBit">Bitiş</label><input type="date" id="rBit" value="' + Y.bit + '"></div><button class="btn kucuk" data-is="ozelUygula" style="min-height:44px">Göster</button></div>';
  h += '<p class="donem">' + esc(aralikMetni(Y.bas, Y.bit)) + (Y.yukleniyor ? ' <span class="donuyor"></span>' : '') + '</p>';
  if (dsp) return h + disiplinSayfa();
  if (prf) return h + performansSayfa();
  if (pjg) return h + puantajSayfa();
  h += '<div class="istat genis">' +
    '<div class="kutu sari"><div class="e">Kurye ödemesi (onaylı)</div><div class="d">' + tl(t.onayli) + '</div><div class="a">' + tl(t.odenen) + ' ödendi</div></div>' +
    '<div class="kutu vurgu"><div class="e">Ödenecek</div><div class="d">' + tl(t.odenmemis) + '</div><div class="a">onaylı, ödenmemiş</div></div>' +
    '<div class="kutu"><div class="e">Onay bekleyen</div><div class="d">' + tl(t.bekleyen) + '</div><div class="a">tahmini</div></div>' +
    '<div class="kutu"><div class="e">Çalışma</div><div class="d">' + saatF(t.sure) + '</div><div class="a">' + t.mesai + ' mesai</div></div>' +
    '<div class="kutu"><div class="e">Paket</div><div class="d">' + sayiF(t.paket) + '</div><div class="a">' + (t.cift ? sayiF(t.cift) + ' çift · ' : '') + tl(t.paketKazanc) + ' paket ücreti</div></div>' +
    '<div class="kutu"><div class="e">Saat ücreti</div><div class="d">' + tl(t.saatKazanc) + '</div><div class="a">onaylı + bekleyen</div></div></div>';
  // kurye bazında
  var g = {};
  ms.forEach(function (m) {
    var x = g[m.kuryeId] = g[m.kuryeId] || { id: m.kuryeId, ad: m.kurye, mesai: 0, sure: 0, paket: 0, cift: 0, onayli: 0, bekleyen: 0, odenen: 0, odenecek: [], saatK: 0, paketK: 0 };
    if (m.durum === 'Reddedildi') return;
    x.mesai++; x.sure += m.sure; x.paket += m.paket; x.cift += m.cift || 0; x.saatK += m.saatKazanc; x.paketK += m.paketKazanc;
    if (m.durum === 'Onaylandı') { x.onayli += m.toplam; if (m.odeme === 'Ödendi') x.odenen += m.toplam; else x.odenecek.push(m.id); }
    else x.bekleyen += m.toplam;
  });
  var gl = Object.keys(g).map(function (id) { return g[id]; }).sort(function (a, b) { return b.onayli + b.bekleyen - a.onayli - a.bekleyen; });
  h += '<h2 style="margin-top:6px">Kurye bazında</h2>';
  if (!gl.length) h += '<div class="kart bos-mesaj">' + IK.cuzdan + 'Bu tarihlerde kapanmış mesai yok.</div>';
  gl.forEach(function (x) {
    var kal = Math.round((x.onayli - x.odenen) * 100) / 100;
    h += '<div class="rkart"><div class="bas">' + avatar(x) + '<b>' + esc(x.ad) + '</b>' + (kal > 0 ? '<span class="chip c-bekliyor">' + tl(kal) + ' ödenecek</span>' : x.onayli ? '<span class="chip c-onay">Ödendi</span>' : '') + '</div>' +
      '<div class="rakam"><div><span>Çalışma</span><b>' + saatF(x.sure) + '</b></div><div><span>Paket</span><b>' + sayiF(x.paket) + (x.cift ? ' <small style="font-weight:600">+' + x.cift + ' çift</small>' : '') + '</b></div>' +
      '<div><span>Saat + paket</span><b>' + tl(x.saatK) + ' + ' + tl(x.paketK) + '</b></div><div><span>Onaylı toplam</span><b>' + tl(x.onayli) + '</b></div></div>' +
      '<div class="alt"><span class="soluk">' + x.mesai + ' mesai' + (x.bekleyen ? ' · ' + tl(x.bekleyen) + ' onay bekliyor' : '') + '</span>' +
      (x.odenecek.length ? '<button class="btn kucuk" data-is="odeme" data-ids="' + esc(x.odenecek.join(',')) + '" data-ad="' + esc(x.ad) + '" data-t="' + kal + '">' + IK.cuzdan + 'Ödendi işaretle</button>' : '') + '</div></div>';
  });
  h += '<h2 style="margin-top:18px">Tüm mesailer</h2>';
  if (ms.length) {
    h += '<div class="tablo-kap"><table class="mtablo"><thead><tr><th>Tarih</th><th>Kurye</th><th>Giriş–çıkış</th><th class="sayi">Süre</th><th class="sayi">Paket</th><th class="sayi">Kazanç</th><th>Durum</th></tr></thead><tbody>' +
      ms.map(function (m) {
        return '<tr data-is="mDuzenle" data-id="' + esc(m.id) + '"><td>' + esc(tarihGoster(m.tarih)) + '</td><td class="ad">' + esc(m.kurye) + '</td><td>' + esc(m.giris.slice(11)) + '–' + esc(m.cikis.slice(11)) + '</td>' +
          '<td class="sayi">' + sureF(m.sure) + '</td><td class="sayi">' + m.paket + (m.cift ? ' <small>+' + m.cift + 'ç</small>' : '') + '</td><td class="sayi">' + tl(m.toplam) + '</td><td>' + mesaiChip(m.durum, m.odeme) + '</td></tr>';
      }).join('') + '</tbody></table></div>';
  } else h += '<p class="soluk">Kayıt yok.</p>';
  return h;
}
function csvIndir() {
  var ms = raporMesailer();
  var satir = [['Tarih', 'Kurye', 'Vardiya', 'Giriş', 'Çıkış', 'Süre (dk)', 'Paket', 'Çift paket', 'Saatlik ücret', 'Paket ücreti', 'Saat kazancı', 'Paket kazancı', 'Toplam', 'Durum', 'Ödeme', 'Not']];
  ms.forEach(function (m) {
    satir.push([m.tarih, m.kurye, m.vardiya, m.giris, m.cikis, m.sure, m.paket, m.cift || 0, m.saatlik, m.paketUcret, m.saatKazanc, m.paketKazanc, m.toplam, m.durum, m.odeme, m.not]);
  });
  var csv = '﻿' + satir.map(function (r) {
    return r.map(function (x) { var s = String(x == null ? '' : x); if (typeof x === 'number') s = s.replace('.', ','); return /[;"\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; }).join(';');
  }).join('\r\n');
  if (AK.DEMO) { bildir(ms.length + ' satırlık Excel dosyası hazır. Önizlemede dosya indirilemez; gerçek panelde iner.', null, null, 5000); return; }
  var url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
  var a = document.createElement('a'); a.href = url; a.download = 'akilli-kurye-' + Y.bas + '_' + Y.bit + '.csv';
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(function () { URL.revokeObjectURL(url); }, 4000);
}

/* ================================================================= */
/* Excel'den vardiya aktarma                                          */
/* ================================================================= */
var EX = { satirlar: null, dosya: '', bicim: '' };
var XLSX_YOL = '../ortak/xlsx.core.min.js';
function excelAc() {
  var hb = haftaBasi(Y.v.gun || isGunu());
  EX.satirlar = null;
  modalAc('<h2>Excel\'den vardiya aktar</h2><p class="soluk">Dosyan şu iki biçimden biri olabilir. Kurye adı ya da telefonu eşleşir; aynı kurye, gün ve saatteki vardiya tekrar eklenmez.</p>' +
    '<div class="bicimler"><div class="bicim"><b>1. Liste</b><span>Her satır bir vardiya:</span><code>Kurye | Tarih | Başlangıç | Bitiş | Restoran | Not</code></div>' +
    '<div class="bicim"><b>2. Haftalık tablo</b><span>Satırlarda kuryeler, sütunlarda günler; hücrede saat aralığı. Boş ya da "İzin" yazan hücre atlanır.</span><code>Kurye | Pazartesi | Salı | … → 10:00-18:00</code>' +
    '<span class="not-kucuk" style="margin:6px 0 0">Sütunda sadece gün adı varsa seçili haftaya (' + esc(tarihGoster(hb)) + ') yerleşir.</span></div>' +
    '<div class="bicim"><b>3. Günlük kadro</b><span>En üstte tarih, altında saat, isim ve işletme. Saati olmayan satırlar (yedek listesi) atlanır. O günün eski vardiyalarını değiştirebilirsin.</span><code>17.12.2026 → SAAT | İSİM SOYİSİM | İŞLETME</code></div></div>' +
    '<div class="iki mt"><button class="btn ikincil" type="button" data-is="sablon">' + IK.indir + 'Örnek şablon</button>' +
    '<button class="btn sari" type="button" data-is="excelSec">' + IK.yukle + 'Excel dosyası seç</button></div>' +
    '<input type="file" id="excelInput" accept=".xlsx,.xls,.csv,.ods" class="gizli">' +
    '<div id="exSonuc"></div>', { genis: true });
  document.getElementById('excelInput').addEventListener('change', function (e) { var f = e.target.files && e.target.files[0]; if (f) excelOku(f); });
  betikYukle(XLSX_YOL).catch(function () { /* dosya seçilince tekrar denenir */ });
}
function excelOku(f) {
  var el = document.getElementById('exSonuc');
  el.innerHTML = '<div class="yukleniyor"><span class="donuyor"></span> ' + esc(f.name) + ' okunuyor…</div>';
  betikYukle(XLSX_YOL).then(function () { return f.arrayBuffer(); }).then(function (buf) {
    var wb = XLSX.read(buf, { type: 'array', raw: true }), sonuc = null, sd = (wb.Workbook && wb.Workbook.Sheets) || [];
    // Gizli sayfalar atlanır; ekranda görünen ilk sayfa esas alınır (eski "aktar" sayfaları karışmasın)
    for (var i = 0; i < wb.SheetNames.length && !sonuc; i++) {
      if (sd[i] && sd[i].Hidden) continue;
      var aoa = XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[i]], { header: 1, raw: true, defval: '' });
      var r = excelCoz(aoa);
      if (r && r.satirlar.length) sonuc = r;
    }
    if (!sonuc || !sonuc.satirlar.length) throw new Error('Dosyada vardiya bulunamadı. Başlık satırında "Kurye" ve "Tarih" sütunları, gün sütunları ya da en üstte tarih ve altında SAAT / İSİM sütunları olmalı.');
    EX.satirlar = sonuc.satirlar; EX.dosya = f.name; EX.bicim = sonuc.bicim; EX.sil = []; EX.degistir = false;
    excelOnizle();
  }).catch(function (e) { el.innerHTML = '<div class="hata-mesaj">' + esc(hataMetni(e)) + '</div>'; });
}
function exMetin(x) { return String(x == null ? '' : x).trim(); }
function exSade(x) {
  return exMetin(x).toLocaleLowerCase('tr').replace(/ı/g, 'i').replace(/ş/g, 's').replace(/ğ/g, 'g').replace(/ü/g, 'u')
    .replace(/ö/g, 'o').replace(/ç/g, 'c').replace(/[̀-ͯ]/g, '').replace(/\s+/g, ' ').trim();
}
var EX_AYLAR = ['ocak', 'subat', 'mart', 'nisan', 'mayis', 'haziran', 'temmuz', 'agustos', 'eylul', 'ekim', 'kasim', 'aralik'];
function exGecerli(y, a, g) {
  if (y < 2000 || y > 2100 || a < 1 || a > 12 || g < 1 || g > 31) return '';
  var t = y + '-' + iki(a) + '-' + iki(g);
  return tarihStr(tarihMs(t)) === t ? t : '';
}
function exYil(a) { var b = tarihStr(), y = +b.slice(0, 4), m = +b.slice(5, 7); return (m === 12 && a === 1) ? y + 1 : (m === 1 && a === 12 ? y - 1 : y); }
/** Tarih: Excel gün sayısı, 2026-12-15, 15.12.2026, 15/12, 15 Aralık */
function exTarih(x) {
  if (typeof x === 'number') return x > 30000 && x < 80000 ? tarihStr(Date.UTC(1899, 11, 30) + Math.floor(x) * 86400000) : '';
  var s = exSade(x), m;
  if ((m = /(\d{4})-(\d{1,2})-(\d{1,2})/.exec(s))) return exGecerli(+m[1], +m[2], +m[3]);
  if ((m = /(\d{1,2})[.\/-](\d{1,2})[.\/-](\d{2,4})/.exec(s))) return exGecerli(m[3].length === 2 ? 2000 + +m[3] : +m[3], +m[2], +m[1]);
  if ((m = /(\d{1,2})[.\/](\d{1,2})(?![\d.\/])/.exec(s)) && !/:/.test(s)) return exGecerli(exYil(+m[2]), +m[2], +m[1]);
  if ((m = /(\d{1,2})\s+([a-z]+)(?:\s+(\d{4}))?/.exec(s))) {
    var ay = EX_AYLAR.indexOf(m[2]) + 1;
    if (ay) return exGecerli(m[3] ? +m[3] : exYil(ay), ay, +m[1]);
  }
  return '';
}
function exGunAdi(x) {
  var s = exSade(x);
  var l = [['pazartesi', 0], ['pzt', 0], ['sali', 1], ['carsamba', 2], ['car', 2], ['persembe', 3], ['per', 3], ['cumartesi', 5], ['cmt', 5], ['cts', 5], ['cuma', 4], ['cum', 4], ['pazar', 6], ['paz', 6], ['sal', 1]];
  for (var i = 0; i < l.length; i++) if (s === l[i][0] || s.indexOf(l[i][0] + ' ') === 0 || s.indexOf(l[i][0] + '.') === 0) return l[i][1];
  return -1;
}
/** Saat: 0,4166 (Excel), 10, "10:00", "10.30" */
function exSaat(x) {
  if (typeof x === 'number') {
    if (x >= 0 && x < 1) { var dk = Math.round(x * 1440) % 1440; return iki(Math.floor(dk / 60)) + ':' + iki(dk % 60); }
    if (x >= 1 && x <= 24 && Math.floor(x) === x) return iki(x % 24) + ':00';
    if (x > 1 && x < 80000) return exSaat(x - Math.floor(x));
    return '';
  }
  var m = /^(\d{1,2})(?:[:.](\d{2}))?$/.exec(exMetin(x));
  if (!m || +m[1] > 24 || (m[2] && +m[2] > 59)) return '';
  return iki(+m[1] % 24) + ':' + (m[2] || '00');
}
/** Saat aralığı: "10:00-18:00", "10-18", "10.00 – 18.00" */
function exAralik(x) {
  var s = exMetin(x);
  if (!s || /izin|off|bos|yok|tatil|rapor/.test(exSade(s))) return null;
  var m = /(\d{1,2}(?:[:.]\d{2})?)\s*(?:-|–|—|\/|ile|a|to)\s*(\d{1,2}(?:[:.]\d{2})?)/i.exec(s);
  if (!m) return { hata: 'saat aralığı okunamadı: ' + s };
  var b = exSaat(m[1]), e = exSaat(m[2]);
  return b && e ? { bas: b, bit: e } : { hata: 'saat aralığı okunamadı: ' + s };
}
function exTel(x) { var t = String(x == null ? '' : x).replace(/\D/g, ''); if (t.length === 10 && t.charAt(0) === '5') t = '0' + t; if (t.length === 12 && t.indexOf('90') === 0) t = '0' + t.slice(2); return /^05\d{9}$/.test(t) ? t : ''; }
function kuryeEsle(ad, tel) {
  var ks = Y.veri.kuryeler.filter(function (k) { return k.durum !== 'Pasif'; });
  var aktif = ks.filter(function (k) { return k.durum === 'Aktif'; }), diger = ks.filter(function (k) { return k.durum !== 'Aktif'; });
  var t = exTel(tel) || exTel(ad);
  function telle(l) { return l.filter(function (k) { return k.tel === t || k.tel2 === t; })[0]; }
  if (t) { var kt = telle(aktif) || telle(diger); if (kt) return kt; }
  var s = exSade(String(ad == null ? '' : ad).replace(/\([^)]*\)/g, ' '));
  if (!s) return null;
  function bul(l, ikiYon) {
    var tam = l.filter(function (k) { return exSade(k.ad) === s; });
    if (tam.length) return tam.length === 1 ? tam[0] : null;
    var bas = l.filter(function (k) { var a = exSade(k.ad); return a.indexOf(s + ' ') === 0 || (ikiYon && s.indexOf(a + ' ') === 0); });
    return bas.length === 1 ? bas[0] : null;
  }
  return bul(aktif, true) || bul(diger, false);
}
function excelCoz(aoa) {
  var hb = haftaBasi(Y.v.gun || isGunu());
  for (var r = 0; r < Math.min(12, aoa.length); r++) {
    var bas = aoa[r].map(exSade);
    var bul = function (re) { for (var j = 0; j < bas.length; j++) if (re.test(bas[j])) return j; return -1; };
    var c = { kurye: bul(/kurye|ad[i]? ?soyad|^ad$|^adi$|isim|personel|calisan/), tel: bul(/tel|gsm|cep|numara/), tarih: bul(/tarih/),
      bas: bul(/^bas|baslangic|giris|start/), bit: bul(/^bit|bitis|cikis|end/), saat: bul(/saat|vardiya|mesai|aralik/), not: bul(/not|aciklama|bolge/),
      rest: bul(/restoran|isletme|magaza|sube|dukkan/) };
    // 1. Liste biçimi
    if (c.tarih >= 0 && (c.kurye >= 0 || c.tel >= 0) && ((c.bas >= 0 && c.bit >= 0) || c.saat >= 0)) {
      var l = [];
      for (var i = r + 1; i < aoa.length; i++) {
        var row = aoa[i];
        if (!row || row.every(function (x) { return exMetin(x) === ''; })) continue;
        var ad = c.kurye >= 0 ? row[c.kurye] : '', k = kuryeEsle(ad, c.tel >= 0 ? row[c.tel] : '');
        var o = { satir: i + 1, ad: exMetin(ad) || exMetin(row[c.tel]), k: k, tarih: exTarih(row[c.tarih]), not: c.not >= 0 ? exMetin(row[c.not]) : '' };
        exRestoran(o, c.rest >= 0 ? row[c.rest] : '');
        if (c.bas >= 0 && c.bit >= 0 && exMetin(row[c.bas]) !== '') { o.bas = exSaat(row[c.bas]); o.bit = exSaat(row[c.bit]); }
        else if (c.saat >= 0) { var ar = exAralik(row[c.saat]); if (!ar) continue; if (ar.hata) o.hata = ar.hata; else { o.bas = ar.bas; o.bit = ar.bit; } }
        exKontrol(o);
        l.push(o);
      }
      return { bicim: 'liste', satirlar: l };
    }
    // 2. Haftalık tablo
    var gunler = [];
    aoa[r].forEach(function (h, j) {
      var t = exTarih(h), g = t ? -1 : exGunAdi(h);
      if (t) gunler.push({ j: j, t: t }); else if (g >= 0) gunler.push({ j: j, t: gunEkle(hb, g) });
    });
    if (gunler.length >= 2) {
      var kk = c.kurye >= 0 ? c.kurye : 0, l2 = [];
      if (gunler.some(function (g) { return g.j === kk; })) kk = c.tel >= 0 ? c.tel : -1;
      if (kk < 0) continue;
      for (var i2 = r + 1; i2 < aoa.length; i2++) {
        var row2 = aoa[i2];
        if (!row2 || exMetin(row2[kk]) === '') continue;
        var k2 = kuryeEsle(row2[kk], c.tel >= 0 ? row2[c.tel] : '');
        gunler.forEach(function (g) {
          var ar2 = exAralik(row2[g.j]);
          if (!ar2) return;
          var o2 = { satir: i2 + 1, ad: exMetin(row2[kk]), k: k2, tarih: g.t, not: '' };
          if (ar2.hata) o2.hata = ar2.hata; else { o2.bas = ar2.bas; o2.bit = ar2.bit; }
          exRestoran(o2, c.rest >= 0 ? row2[c.rest] : '');
          exKontrol(o2);
          l2.push(o2);
        });
      }
      return { bicim: 'haftalık', satirlar: l2 };
    }
    // 3. Günlük kadro: en üstte tarih (ör. "17.12.2026"), altında SAAT | İSİM SOYİSİM | İŞLETME
    if (c.saat >= 0 && (c.kurye >= 0 || c.tel >= 0) && c.tarih < 0) {
      var gt = '';
      for (var u = r - 1; u >= 0 && !gt; u--) for (var j3 = 0; j3 < (aoa[u] || []).length && !gt; j3++) gt = exTarih(aoa[u][j3]);
      if (!gt) continue;
      var l3 = [];
      for (var i3 = r + 1; i3 < aoa.length; i3++) {
        var row3 = aoa[i3];
        if (!row3) continue;
        var ar3 = exAralik(row3[c.saat]);
        if (!ar3) continue; // saati olmayan satır (ör. sarı yedek listesi) vardiya değildir
        var ad3 = c.kurye >= 0 ? exMetin(row3[c.kurye]).replace(/\s*\([^)]*\)\s*/g, ' ').trim() : '';
        var o3 = { satir: i3 + 1, ad: ad3, k: kuryeEsle(ad3, c.tel >= 0 ? row3[c.tel] : ''), tarih: gt, not: c.not >= 0 ? exMetin(row3[c.not]) : '' };
        if (ar3.hata) o3.hata = ar3.hata; else { o3.bas = ar3.bas; o3.bit = ar3.bit; }
        exRestoran(o3, c.rest >= 0 ? row3[c.rest] : '');
        exKontrol(o3);
        l3.push(o3);
      }
      return { bicim: 'günlük kadro', satirlar: l3 };
    }
  }
  return null;
}
/** Excel'deki restoran adını sistemdeki restoranla eşleştirir */
function exRestoran(o, ad) {
  var s = exSade(ad);
  if (!s) return;
  var l = Y.veri.restoranlar || [];
  var r = l.filter(function (x) { return exSade(x.ad) === s; })[0];
  if (!r) { var b = l.filter(function (x) { return exSade(x.ad).indexOf(s) === 0 || s.indexOf(exSade(x.ad)) === 0; }); if (b.length === 1) r = b[0]; }
  if (r) o.r = r; else o.hata = 'restoran bulunamadı: ' + exMetin(ad);
}
function exKontrol(o) {
  if (o.hata) return;
  if (!o.k) o.hata = o.ad ? 'uygulamada yok: önce Kuryeler\'den ekle' : 'isim yok (açık vardiya)';
  else if (o.k.durum === 'Ayrıldı') o.hata = '"' + o.k.ad + '" ayrıldı görünüyor: aynı kişiyse Kuryeler\'den aktif yap';
  else if (o.k.durum !== 'Aktif') o.hata = 'kurye henüz onaylanmadı';
  else if (!o.tarih) o.hata = 'tarih okunamadı';
  else if (!o.bas || !o.bit) o.hata = 'saat okunamadı';
  else if (o.bas === o.bit) o.hata = 'başlangıç ve bitiş aynı';
}
function excelOnizle() {
  var l = EX.satirlar, iyi = l.filter(function (o) { return !o.hata; }), kotu = l.length - iyi.length;
  var gun = {}; iyi.forEach(function (o) { gun[o.tarih] = 1; });
  var gunler = Object.keys(gun).sort();
  var h = '<div class="ayrac"></div><div class="b-bas"><h3 style="margin:0">' + esc(EX.dosya) + ' <span class="soluk" style="font-weight:500">· ' + EX.bicim + ' biçimi</span></h3></div>' +
    '<div class="istat uc" style="margin-top:10px"><div class="kutu sari"><div class="e">Aktarılacak</div><div class="d">' + iyi.length + '</div><div class="a">vardiya</div></div>' +
    '<div class="kutu"><div class="e">Tarih</div><div class="d" style="font-size:15px;white-space:normal;line-height:1.25">' + (gunler.length ? esc(tarihGoster(gunler[0]) + (gunler.length > 1 ? ' – ' + tarihGoster(gunler[gunler.length - 1]) : '')) : '—') + '</div><div class="a">' + gunler.length + ' gün</div></div>' +
    '<div class="kutu' + (kotu ? ' vurgu' : '') + '"><div class="e">Hatalı satır</div><div class="d">' + kotu + '</div><div class="a">aktarılmaz</div></div></div>';
  h += '<div class="tablo-kap" style="max-height:340px;overflow:auto"><table><thead><tr><th>Satır</th><th>Kurye</th><th>Tarih</th><th>Saat</th><th>Durum</th></tr></thead><tbody>' +
    l.slice(0, 300).map(function (o) {
      return '<tr' + (o.hata ? ' style="background:#FFF5F5"' : '') + '><td>' + o.satir + '</td><td>' + esc(o.k ? o.k.ad : o.ad || '—') + (o.r ? '<br><small class="soluk">' + esc(o.r.ad) + '</small>' : '') + '</td><td>' + esc(o.tarih ? tarihGoster(o.tarih) + ' ' + GUN_K[haftaGunu(o.tarih)] : '—') + '</td>' +
        '<td>' + esc(o.bas && o.bit ? o.bas + '–' + o.bit : '—') + '</td><td>' + (o.hata ? '<span class="chip c-red">' + esc(o.hata) + '</span>' : '<span class="chip c-onay">Hazır</span>') + '</td></tr>';
    }).join('') + '</tbody></table></div>' + (l.length > 300 ? '<p class="not-kucuk">İlk 300 satır gösteriliyor.</p>' : '');
  h += '<div id="exDegistir"></div>';
  h += iyi.length ? '<button class="btn sari mt" id="exAktarBtn" data-is="excelAktar">' + IK.tik + iyi.length + ' vardiyayı aktar</button>' : '<div class="hata-mesaj">Aktarılabilecek satır yok. Kurye adlarını ve saatleri kontrol et.</div>';
  h += '<div id="exHata"></div>';
  document.getElementById('exSonuc').innerHTML = h;
  if (iyi.length) exEskiYukle();
}
/** Dosyadaki günlerde, dosyadaki restoranların uygulamadaki eski vardiyalarını bulur (değiştirme seçeneği). */
function exEskiYukle() {
  var kapsam = {};
  EX.satirlar.forEach(function (o) { if (o.tarih && o.r) (kapsam[o.tarih] = kapsam[o.tarih] || {})[o.r.id] = 1; });
  var gl = Object.keys(kapsam).sort(), el = document.getElementById('exDegistir');
  if (!el || !gl.length || gl.length > 31) return;
  el.innerHTML = '<div class="yukleniyor" style="padding:10px 0"><span class="donuyor"></span> Bu günlerdeki mevcut vardiyalar kontrol ediliyor…</div>';
  var istek = EX.istek = {};
  api('vardiyaListe', token(), gl[0], gl[gl.length - 1]).then(function (r) {
    if (EX.istek !== istek || !document.getElementById('exDegistir')) return;
    var z = simdi(), yeni = {}, sil = [], ayni = 0, diger = {};
    EX.satirlar.forEach(function (o) { if (!o.hata) yeni[[o.k.id, o.tarih, o.bas, o.bit, o.r ? o.r.id : ''].join('|')] = 1; });
    (r.vardiyalar || []).forEach(function (v) {
      var kp = kapsam[v.tarih];
      if (!kp) return;
      if (!kp[v.restoranId]) { if (v.restoran) diger[v.restoran] = (diger[v.restoran] || 0) + 1; return; }
      if (yeni[[v.kuryeId, v.tarih, v.bas, v.bit, v.restoranId].join('|')]) { ayni++; return; }
      if (v.mesai || v.basMs <= z) return; // başlamış ya da geçmiş vardiyaya dokunulmaz
      sil.push(v);
    });
    EX.sil = sil; EX.degistir = sil.length > 0 && EX.bicim === 'günlük kadro';
    exDegistirCiz(ayni, diger);
  }).catch(function () {
    if (EX.istek !== istek) return;
    EX.sil = []; EX.degistir = false;
    var e = document.getElementById('exDegistir'); if (e) e.innerHTML = '<p class="not-kucuk">Mevcut vardiyalar okunamadı; aktarım sadece yeni vardiya ekler.</p>';
  });
}
function exDegistirCiz(ayni, diger) {
  var el = document.getElementById('exDegistir'), s = EX.sil, h = '';
  if (!el) return;
  if (s.length) {
    h += '<label class="ex-degistir"><input type="checkbox" id="exDegistirK"' + (EX.degistir ? ' checked' : '') + '><span><b>Eski vardiyaları kaldır</b>' +
      'Bu günlerde dosyadaki restoranlarda olup dosyada olmayan <b>' + s.length + ' vardiya</b> silinir. Böylece gelmeyecek kişilere uyarı ve arama gitmez.</span></label>' +
      '<details class="ex-sil"><summary>Silinecekleri gör</summary><ul>' + s.map(function (v) {
        return '<li><b>' + esc(v.kurye || 'Açık vardiya') + '</b> · ' + esc(tarihGoster(v.tarih) + ' ' + v.bas + '–' + v.bit) + ' · ' + esc(v.restoran) + '</li>';
      }).join('') + '</ul></details>';
  }
  if (ayni) h += '<p class="not-kucuk">' + ayni + ' vardiya uygulamada zaten aynen var, olduğu gibi kalır.</p>';
  var dr = Object.keys(diger);
  if (dr.length && s.length) h += '<p class="not-kucuk">Dosyada olmayan restoranlara dokunulmaz: ' + esc(dr.map(function (k) { return k + ' (' + diger[k] + ')'; }).join(', ')) + '</p>';
  el.innerHTML = h;
  var k = document.getElementById('exDegistirK');
  if (k) k.addEventListener('change', function () { EX.degistir = k.checked; exButon(); });
  exButon();
}
function exButon() {
  var b = document.getElementById('exAktarBtn'); if (!b) return;
  var n = EX.satirlar.filter(function (o) { return !o.hata; }).length, s = EX.degistir ? (EX.sil || []).length : 0;
  b.innerHTML = IK.tik + n + ' vardiyayı aktar' + (s ? ', ' + s + ' eskisini kaldır' : '');
}
function excelAktar(btn) {
  var iyi = EX.satirlar.filter(function (o) { return !o.hata; });
  var b = mesgul(btn, 'Aktarılıyor…');
  var sil = EX.degistir && EX.sil ? EX.sil.map(function (v) { return v.id; }) : [];
  (sil.length ? api('vardiyaSil', token(), sil) : Promise.resolve(0)).then(function (silinen) {
    EX.sil = []; EX.degistir = false;
    return api('vardiyaEkleToplu', token(), iyi.map(function (o) { return { kuryeId: o.k.id, tarih: o.tarih, bas: o.bas, bit: o.bit, not: o.not, restoranId: o.r ? o.r.id : '' }; }))
      .then(function (r) { r.silinen = silinen; return r; });
  }).then(function (r) {
    modalKapat();
    var ilk = iyi.map(function (o) { return o.tarih; }).sort()[0];
    Y.v.gun = ilk; Y.v.veri = null;
    bildir(r.eklenen + ' vardiya aktarıldı' + (r.silinen ? ', ' + r.silinen + ' eski vardiya kaldırıldı' : '') + (r.atlanan ? ', ' + r.atlanan + ' tanesi zaten vardı' : '') + (r.hatali.length ? ', ' + r.hatali.length + ' hatalı' : '') + '.', null, null, 5000);
    if (Y.sekme !== 'vardiya') Y.sekme = 'vardiya';
    ciz(); vardiyaYukle(); yukle(true);
  }).catch(function (er) { b(); if (!hataIsle(er, false)) hataGoster(document.getElementById('exHata'), er); });
}
function sablonIndir() {
  var hb = gunEkle(haftaBasi(Y.v.gun || isGunu()), 7);
  var ks = Y.veri.kuryeler.filter(function (k) { return k.durum === 'Aktif'; }).slice(0, 8);
  if (!ks.length) ks = [{ ad: 'Ahmet Yılmaz', tel: '05551112233' }];
  var rs = Y.veri.restoranlar || [];
  function rAd(k) { var r = rs.filter(function (x) { return x.id === k.restoranId; })[0] || rs[0]; return r ? r.ad : ''; }
  var liste = [['Kurye', 'Telefon', 'Tarih', 'Başlangıç', 'Bitiş', 'Restoran', 'Not']];
  ks.forEach(function (k, i) {
    for (var g = 0; g < 5; g++) liste.push([k.ad, telGoster(k.tel), tarihGoster2(gunEkle(hb, g)), i % 2 ? '14:00' : '10:00', i % 2 ? '22:00' : '18:00', rAd(k), '']);
  });
  var haftalik = [['Kurye', 'Restoran'].concat(GUNLER.map(function (g, i) { return g + ' ' + tarihGoster2(gunEkle(hb, i)); }))];
  ks.forEach(function (k, i) { haftalik.push([k.ad, rAd(k)].concat(GUNLER.map(function (g, j) { return j === 6 ? 'İzin' : (i % 2 ? '14:00-22:00' : '10:00-18:00'); }))); });
  if (AK.DEMO) { bildir('Önizlemede dosya indirilemez. Gerçek panelde "vardiya-sablonu.xlsx" iner: Liste ve Haftalık olmak üzere iki sayfa.', null, null, 6000); return; }
  betikYukle(XLSX_YOL).then(function () {
    var wb = XLSX.utils.book_new();
    var s1 = XLSX.utils.aoa_to_sheet(liste), s2 = XLSX.utils.aoa_to_sheet(haftalik);
    s1['!cols'] = [{ wch: 20 }, { wch: 15 }, { wch: 12 }, { wch: 10 }, { wch: 10 }, { wch: 24 }, { wch: 20 }];
    s2['!cols'] = [{ wch: 20 }, { wch: 24 }].concat(GUNLER.map(function () { return { wch: 22 }; }));
    XLSX.utils.book_append_sheet(wb, s1, 'Liste');
    XLSX.utils.book_append_sheet(wb, s2, 'Haftalık');
    XLSX.writeFile(wb, 'vardiya-sablonu.xlsx');
  }).catch(function (e) { bildir(hataMetni(e)); });
}
function tarihGoster2(t) { return t.slice(8, 10) + '.' + t.slice(5, 7) + '.' + t.slice(0, 4); }

/* ================================================================= */
/* Performans (10 üzerinden)                                          */
/* ================================================================= */
function performansYukle() {
  var an = Y.bas + '|' + Y.bit;
  Y.perf = Y.perf || {};
  if (Y.perf.anahtar === an && (Y.perf.veri || Y.perf.yukleniyor)) return;
  Y.perf.anahtar = an; Y.perf.yukleniyor = true; Y.perf.veri = null;
  api('performansListe', token(), Y.bas, Y.bit).then(function (r) {
    if (Y.perf.anahtar !== an) return;
    Y.perf.veri = r; Y.perf.yukleniyor = false;
    if (Y.sekme === 'rapor' && Y.raporGorunum === 'performans' && !modalAcik()) ciz();
  }).catch(function (e) { Y.perf.yukleniyor = false; if (!hataIsle(e, false)) bildir(hataMetni(e)); });
}
function performansSayfa() {
  var p = Y.perf && Y.perf.anahtar === Y.bas + '|' + Y.bit ? Y.perf.veri : null;
  if (!p) { setTimeout(performansYukle, 0); return '<div class="yukleniyor"><span class="donuyor"></span></div>'; }
  var a = Y.veri.ayar, l = p.kuryeler;
  var h = '<div class="perf-ust"><div class="kutu perf-takim">' + puanHalka(p.takim.ortalama, 76) + '<div><div class="e">Takım ortalaması</div><div class="d" style="font-size:20px">' +
    esc(seviyeAdi(p.takim.ortalama)) + '</div><div class="a">' + p.takim.kurye + ' kurye · ' + (p.takim.paketSaat || 0).toLocaleString('tr-TR') + ' paket/saat</div></div></div>' +
    '<div class="kutu"><div class="e">Puan nasıl hesaplanır?</div><div class="a" style="font-size:12.5px;line-height:1.55;margin-top:6px">' +
    'Devam %' + a.pDevam + ' · Dakiklik %' + a.pDakik + ' · Disiplin %' + a.pDisiplin + ' · Uyarılara cevap %' + a.pIletisim + ' · Verim %' + a.pVerim +
    '<br><button class="metin-btn" data-is="sekme" data-s="ayar" style="font-size:12.5px">Ağırlıkları değiştir</button></div></div></div>';
  if (!l.length) return h + '<div class="kart bos-mesaj">' + IK.kullanicilar + 'Bu tarihlerde puanlanacak vardiya yok.</div>';
  h += '<div class="perf-izgara">' + l.map(function (x) {
    var k = kurye(x.id) || { id: x.id, ad: x.ad };
    return '<button class="perf-kart" data-is="perfDetay" data-id="' + esc(x.id) + '"><div class="pk-bas"><span class="sira">' + x.sira + '</span>' + avatar(k, 40) +
      '<div class="pk-ad"><b>' + esc(x.ad) + '</b><span class="chip" style="background:' + puanRenk(x.puan) + ';color:#fff">' + esc(x.seviye) + '</span> ' + trendHtml(x.puan, x.onceki) + '</div>' +
      puanHalka(x.puan, 62) + '</div>' + bilesenlerHtml(x, false) + '</button>';
  }).join('') + '</div>';
  return h;
}
function seviyeAdi(p) { return p === null || p === undefined ? '–' : p >= 9 ? 'Mükemmel' : p >= 7.5 ? 'İyi' : p >= 6 ? 'Orta' : 'Zayıf'; }
function performansDetayAc(id) {
  var k = kurye(id) || { id: id, ad: '' };
  modalAc('<div class="yukleniyor"><span class="donuyor"></span></div>', { genis: true });
  api('performansDetay', token(), id, Y.bas, Y.bit).then(function (r) {
    var x = r.kurye;
    if (!x) { modalAc('<h2>' + esc(k.ad) + '</h2><p class="soluk">Bu tarihlerde puan yok.</p>'); return; }
    var on = puanOnerileri(x);
    modalAc('<div class="perf-detay-bas">' + avatar(k, 48) + '<div><h2 style="margin:0;padding:0">' + esc(x.ad) + '</h2><p class="soluk" style="margin:2px 0 0">' + esc(aralikMetni(r.bas, r.bit)) +
      ' · ' + x.sira + '. / ' + r.takim.kurye + ' kurye</p>' + trendHtml(x.puan, x.onceki) + '</div>' + puanHalka(x.puan, 84) + '</div>' +
      bilesenlerHtml(x, true) + '<h3 class="mt">Gün gün</h3>' + gunlukGrafikHtml(r.gunluk) +
      (on.length ? '<div class="oneri"><b>Gelişmesi gerekenler</b><ul>' + on.map(function (t) { return '<li>' + esc(t) + '</li>'; }).join('') + '</ul></div>' : ''), { genis: true });
  }).catch(function (e) { modalKapat(); if (!hataIsle(e, false)) bildir(hataMetni(e)); });
}

/* ================================================================= */
/* Disiplin raporu: eksiler gün gün                                    */
/* ================================================================= */
var OLAY_AD = { gelmedi: 'Gelmedi', gec: 'Geç giriş', erken: 'Erken çıkış', terk: 'İzinsiz terk', uzak: 'Uzun süre uzak', cevapsiz: 'Uyarıya cevapsız', konumyok: 'Konum yok' };
var OLAY_RENK = { gelmedi: 'c-red', gec: 'c-turuncu', erken: 'c-red', terk: 'c-red', uzak: 'c-bekliyor', cevapsiz: 'c-bekliyor', konumyok: 'c-pasif' };
function olaylarAralik() { return (Y.veri.olaylar || []).filter(function (o) { return o.tarih >= Y.bas && o.tarih <= Y.bit; }); }
function olayChip(o, kisa) {
  var c = o.durum === 'Sayılmaz' ? 'c-pasif' : OLAY_RENK[o.tur] || 'c-pasif';
  var t = (o.tur === 'erken' && o.durum === 'Sayılmaz' ? 'İzinli erken çıkış' : OLAY_AD[o.tur] || o.baslik) + (o.dakika && (o.tur === 'gec' || o.tur === 'erken') ? ' ' + o.dakika + ' dk' : '');
  return '<span class="chip ' + c + '"' + (o.durum === 'Sayılmaz' ? ' style="text-decoration:line-through"' : '') + '>' + esc(kisa ? t : t) + '</span>' +
    (o.kesinti && !kisa && o.durum !== 'Sayılmaz' ? '<span class="chip c-red">⚖ ' + esc(o.kesinti) + '</span>' : '');
}
function disiplinSayfa() {
  var d = Y.veri, l = olaylarAralik();
  var f = Y.dsp || (Y.dsp = { kurye: '', tur: '' });
  var eksi = l.filter(function (o) { return o.durum === 'Eksi'; });
  function say(t) { return eksi.filter(function (o) { return o.tur === t; }).length; }
  var gecDk = eksi.filter(function (o) { return o.tur === 'gec'; }).reduce(function (a, o) { return a + o.dakika; }, 0);
  var uyari = l.filter(function (o) { return o.durum === 'Uyarı'; }).length;
  var h = '<div class="istat genis">' +
    '<div class="kutu' + (say('gelmedi') ? ' vurgu' : '') + '"><div class="e">Vardiyaya gelmedi</div><div class="d">' + say('gelmedi') + '</div><div class="a">vardiya</div></div>' +
    '<div class="kutu"><div class="e">Geç giriş</div><div class="d">' + say('gec') + '</div><div class="a">toplam ' + sureF(gecDk) + '</div></div>' +
    '<div class="kutu' + (say('erken') + say('terk') ? ' sari' : '') + '"><div class="e">İzinsiz terk</div><div class="d">' + (say('erken') + say('terk')) + '</div><div class="a">' + say('erken') + ' erken çıkış · ' + say('terk') + ' uzaklaşma</div></div>' +
    '<div class="kutu"><div class="e">Uyarılar</div><div class="d">' + uyari + '</div><div class="a">uzak kalma, cevapsız, konum</div></div></div>';
  // Kurye bazında
  var g = {};
  l.forEach(function (o) {
    var x = g[o.kuryeId] = g[o.kuryeId] || { id: o.kuryeId, ad: o.kurye, gelmedi: 0, gec: 0, gecDk: 0, terk: 0, uyari: 0, eksi: 0 };
    if (o.durum === 'Uyarı') { x.uyari++; return; }
    if (o.durum !== 'Eksi') return;
    x.eksi++;
    if (o.tur === 'gelmedi') x.gelmedi++;
    else if (o.tur === 'gec') { x.gec++; x.gecDk += o.dakika; }
    else if (o.tur === 'erken' || o.tur === 'terk') x.terk++;
  });
  var gl = Object.keys(g).map(function (k) { return g[k]; }).sort(function (a, b) { return b.eksi - a.eksi || b.uyari - a.uyari; });
  h += '<h2>Kurye bazında</h2>';
  if (!gl.length) h += '<div class="kart bos-mesaj">' + IK.tikDaire + 'Bu tarihlerde eksi kayıt yok.</div>';
  else h += '<div class="tablo-kap"><table class="dsp-tablo"><thead><tr><th>Kurye</th><th class="sayi">Gelmedi</th><th class="sayi">Geç</th><th class="sayi">İzinsiz terk</th><th class="sayi">Uyarı</th><th class="sayi">Toplam eksi</th></tr></thead><tbody>' +
    gl.map(function (x) {
      return '<tr data-is="dspKurye" data-id="' + esc(x.id) + '" class="' + (f.kurye === x.id ? 'secili' : '') + '"><td class="ad">' + esc(x.ad) + '</td><td class="sayi">' + (x.gelmedi || '–') + '</td>' +
        '<td class="sayi">' + (x.gec ? x.gec + ' <small>(' + x.gecDk + ' dk)</small>' : '–') + '</td><td class="sayi">' + (x.terk || '–') + '</td><td class="sayi">' + (x.uyari || '–') + '</td>' +
        '<td class="sayi"><b' + (x.eksi ? ' style="color:var(--hata)"' : '') + '>' + x.eksi + '</b></td></tr>';
    }).join('') + '</tbody></table></div>';
  // Gün gün
  var kur = {}; l.forEach(function (o) { kur[o.kuryeId] = o.kurye; });
  h += '<div class="b-bas" style="margin-top:20px"><h2 style="margin:0">Gün gün</h2><div class="dugmeler">' +
    '<select id="dspKurye" aria-label="Kurye" style="width:auto;min-height:42px;font-size:14px"><option value="">Tüm kuryeler</option>' + Object.keys(kur).sort(function (a, b) { return kur[a].localeCompare(kur[b], 'tr'); }).map(function (id) {
      return '<option value="' + esc(id) + '"' + (f.kurye === id ? ' selected' : '') + '>' + esc(kur[id]) + '</option>';
    }).join('') + '</select>' +
    '<select id="dspTur" aria-label="Tür" style="width:auto;min-height:42px;font-size:14px"><option value="">Tüm türler</option>' + Object.keys(OLAY_AD).map(function (t) {
      return '<option value="' + t + '"' + (f.tur === t ? ' selected' : '') + '>' + OLAY_AD[t] + '</option>';
    }).join('') + '</select></div></div>';
  var sl = l.filter(function (o) { return (!f.kurye || o.kuryeId === f.kurye) && (!f.tur || o.tur === f.tur); })
    .sort(function (a, b) { return a.tarih === b.tarih ? (a.zaman < b.zaman ? 1 : -1) : (a.tarih < b.tarih ? 1 : -1); });
  if (!sl.length) return h + '<p class="soluk mt">Kayıt yok.</p>';
  var grup = '';
  sl.forEach(function (o) {
    if (o.tarih !== grup) {
      if (grup) h += '</div>';
      grup = o.tarih;
      var gunE = sl.filter(function (x) { return x.tarih === grup && x.durum === 'Eksi'; }).length;
      h += '<div class="grup-bas"><span>' + esc(tarihUzun(o.tarih)) + '</span><span>' + gunE + ' eksi</span></div><div class="liste">';
    }
    var k = kurye(o.kuryeId) || { id: o.kuryeId, ad: o.kurye };
    h += '<div class="k-satir olay' + (o.durum === 'Sayılmaz' ? ' sayilmaz' : '') + '">' + avatar(k) + '<div class="govde"><b>' + esc(o.kurye) + '</b>' +
      '<div class="chipler">' + olayChip(o) + (o.durum === 'Uyarı' ? '<span class="chip c-pasif">uyarı</span>' : '') + '</div>' +
      '<div class="alt">' + esc(o.aciklama) + (o.not ? '<br><i>Not: ' + esc(o.not) + '</i>' : '') + '</div></div>' +
      '<div class="sag">' + (o.durum === 'Eksi' ? '<button class="btn kucuk ikincil" data-is="olaySay" data-id="' + esc(o.id) + '" data-d="Sayılmaz">' + (o.tur === 'erken' ? 'İzin ver' : o.tur === 'terk' ? 'İptal et' : 'Sayma') + '</button>'
        : o.durum === 'Sayılmaz' ? '<button class="btn kucuk ikincil" data-is="olaySay" data-id="' + esc(o.id) + '" data-d="Eksi">Geri al</button>' : '') + '</div></div>';
  });
  h += '</div>';
  return h;
}
function disiplinCsv() {
  var l = olaylarAralik();
  var satir = [['Tarih', 'Kurye', 'Olay', 'Açıklama', 'Dakika', 'Durum', 'Yönetici notu', 'Kayıt zamanı']];
  l.slice().sort(function (a, b) { return a.tarih < b.tarih ? -1 : 1; }).forEach(function (o) { satir.push([o.tarih, o.kurye, o.baslik, o.aciklama, o.dakika, o.durum, o.not, o.zaman]); });
  var csv = '﻿' + satir.map(function (r) { return r.map(function (x) { var s = String(x == null ? '' : x); return /[;"\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; }).join(';'); }).join('\r\n');
  if (AK.DEMO) { bildir(l.length + ' satırlık disiplin raporu hazır. Önizlemede dosya indirilemez; gerçek panelde iner.', null, null, 5000); return; }
  var url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
  var a = document.createElement('a'); a.href = url; a.download = 'disiplin-' + Y.bas + '_' + Y.bit + '.csv';
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(function () { URL.revokeObjectURL(url); }, 4000);
}
/** Mesai/vardiyaya bağlı eksiler (onay kartı ve düzenleme penceresi) */
function mesaiOlaylari(m) { return (Y.veri.olaylar || []).filter(function (o) { return o.mesaiId === m.id || (m.vardiyaId && o.vardiyaId && o.vardiyaId === m.vardiyaId && o.tur !== 'gelmedi'); }); }
function uzakMetni(m) {
  if (m.sonMesafe === null || m.sonMesafe === undefined) return m.restoran ? 'Konum henüz gelmedi' : '';
  var a = Y.veri.ayar, uzakDk = m.uzakBas ? Math.round((simdi() - tarihMs(m.uzakBas.slice(0, 10), m.uzakBas.slice(11, 16))) / 60000) : 0;
  var t = 'Restorana ' + mesafeF(m.sonMesafe);
  if (m.terkZaman) return t + ' · İZİNSİZ TERK (' + m.terkZaman.slice(11) + ')';
  if (m.terkUyari && !m.terkCevap) return t + ' · ' + uzakDk + ' dk uzak · uyarıldı, cevap bekleniyor';
  if (uzakDk) return t + ' · ' + uzakDk + ' dk uzak' + (m.terkCevap ? ' · ' + m.terkCevap.slice(17) : '');
  return t;
}
function mesafeF(m) { return m >= 1000 ? (Math.round(m / 100) / 10).toLocaleString('tr-TR') + ' km' : Math.round(m) + ' m'; }

/* ================================================================= */
/* Restoranlar                                                        */
/* ================================================================= */
function restoran(id) { return (Y.veri.restoranlar || []).filter(function (r) { return r.id === id; })[0]; }
function haritaLink(r) { return 'https://www.google.com/maps/search/?api=1&query=' + r.enlem + ',' + r.boylam; }
function restoranSecenekleri(secili, bosEtiket) {
  return '<option value="">' + esc(bosEtiket) + '</option>' + (Y.veri.restoranlar || []).map(function (r) {
    return '<option value="' + esc(r.id) + '"' + (r.id === secili ? ' selected' : '') + '>' + esc(r.ad) + '</option>';
  }).join('');
}
function restoranSayfa() {
  var l = Y.veri.restoranlar || [], bugun = tarihStr(simdi());
  var h = '<div class="b-bas"><h1>Restoranlar</h1><div class="dugmeler"><button class="btn kucuk sari" data-is="rEkle">' + IK.arti + 'Restoran ekle</button></div></div>' +
    '';
  var atanacak = l.filter(function (r) { return !r.sefId; }).length;
  if (typeof seflerSayfa === 'function') {
    h += '<div class="sekme" style="max-width:420px"><button data-is="rGor" data-g="liste" class="' + (Y.rGor !== 'sef' ? 'aktif' : '') + '">Restoranlar</button>' +
      '<button data-is="rGor" data-g="sef" class="' + (Y.rGor === 'sef' ? 'aktif' : '') + '">Şefler' + (atanacak ? ' <span class="rz">' + atanacak + '</span>' : '') + '</button></div>';
    if (Y.rGor === 'sef') return h + seflerSayfa();
  }
  h += '<p class="soluk">Kurye, vardiyasının restoranına yakın değilse mesaiye başlayamaz. Restoranı vardiya eklerken ya da kuryenin kendi sayfasında (varsayılan restoran) seçersin.</p>';
  if (!l.length) return h + '<div class="kart bos-mesaj">' + IK.restoran + 'Henüz restoran yok.<br><button class="btn kucuk sari mt" data-is="rEkle">' + IK.arti + 'İlk restoranı ekle</button></div>';
  h += '<div class="restoran-izgara">' + l.map(function (r) {
    var kur = Y.veri.kuryeler.filter(function (k) { return k.restoranId === r.id && k.durum === 'Aktif'; }).length;
    var bv = (Y.veri.yakinVardiyalar || []).filter(function (v) { return v.restoranId === r.id && v.tarih === bugun; }).length;
    return '<div class="rkart restoran"><div class="bas"><div class="r-ikon">' + IK.restoran + '</div><b>' + esc(r.ad) + '</b>' +
      '<button class="ikon-btn" data-is="rDuzenle" data-id="' + esc(r.id) + '" aria-label="Düzenle">' + IK.kalem + '</button></div>' +
      (r.adres ? '<p class="soluk" style="margin:0 0 8px">' + esc(r.adres) + '</p>' : '') +
      '<div class="chipler" style="display:flex;gap:6px;flex-wrap:wrap"><span class="chip c-acik">Giriş ' + r.yaricap + ' m içinde</span>' +
      (r.ciftPaket ? '<span class="chip c-turuncu">Çift paket · ' + (r.ciftKm || 5) + ' km+</span>' : '') +
      '<span class="chip c-pasif">' + kur + ' kurye</span><span class="chip c-pasif">Bugün ' + bv + ' vardiya</span></div>' +
      '<div class="alt" style="justify-content:flex-start;gap:14px;border-top:0;padding-top:0"><button class="metin-btn" data-is="sefLinkAc" data-r="' + esc(r.id) + '">Şef linki</button>' +
      (r.sefId ? '<button class="metin-btn" data-is="rGor" data-g="sef">Şef: ' + esc((sefKurye(r) || {}).ad || r.sef) + '</button>' : '<button class="metin-btn kirmizi" data-is="sefAtaAc" data-r="' + esc(r.id) + '">' + IK.uyari + 'Şef ata</button>') + (r.acilis ? '<span class="soluk">' + esc(r.acilis + '–' + r.kapanis) + '</span>' : '') + '</div>' +
      '<div class="alt"><span class="soluk">' + r.enlem.toFixed(5) + ', ' + r.boylam.toFixed(5) + '</span><a class="metin-btn" href="' + esc(haritaLink(r)) + '" target="_blank" rel="noopener">Haritada aç</a></div></div>';
  }).join('') + '</div>';
  return h;
}
/** "41.0123, 28.9876" ya da Google Haritalar linkinden konum çıkarır */
function konumCoz(s) {
  s = String(s || '').trim();
  var m = /!3d(-?\d+\.\d+)!4d(-?\d+\.\d+)/.exec(s) || /@(-?\d+\.\d+),(-?\d+\.\d+)/.exec(s) || /[?&](?:q|query|ll|destination)=(-?\d+\.\d+)(?:,|%2C)\s*(-?\d+\.\d+)/i.exec(s) ||
    /(-?\d{1,2}\.\d{3,})\s*[,;\s]\s*(-?\d{1,3}\.\d{3,})/.exec(s);
  if (!m) return null;
  var a = parseFloat(m[1]), b = parseFloat(m[2]);
  if (!(a >= -90 && a <= 90 && b >= -180 && b <= 180)) return null;
  return { enlem: a, boylam: b };
}
function restoranFormu(id) {
  var r = id ? restoran(id) : null, yeni = !r;
  r = r || { ad: '', adres: '', enlem: '', boylam: '', yaricap: 10, not: '', ciftPaket: false, ciftKm: 5 };
  modalAc('<h2>' + (yeni ? 'Restoran ekle' : 'Restoranı düzenle') + '</h2><form id="fR" novalidate>' +
    '<label for="rAd">Restoran adı</label><input id="rAd" maxlength="80" value="' + esc(r.ad) + '" placeholder="Örnek: Burger Evi – Kadıköy">' +
    '<label for="rAdres">Adres</label><textarea id="rAdres" maxlength="250" placeholder="Mahalle, cadde, no, ilçe / il">' + esc(r.adres) + '</textarea>' +
    '<label for="rKonum">Konum</label><input id="rKonum" inputmode="decimal" autocomplete="off" value="' + (r.enlem !== '' ? r.enlem + ', ' + r.boylam : '') + '" placeholder="41.01234, 28.98765 ya da Google Haritalar linki">' +
    '<div class="konum-dugmeler"><button type="button" class="btn kucuk ikincil" data-is="rKonumum">' + IK.konum + 'Şu an buradayım</button>' +
    '<button type="button" class="btn kucuk ikincil" data-is="rAdrestenBul">' + IK.ara + 'Adresten bul</button>' +
    '<a class="btn kucuk ikincil" id="rHarita" target="_blank" rel="noopener" href="#">Haritada kontrol et</a></div>' +
    '<p class="not-kucuk" style="margin-top:6px">En doğrusu: Google Haritalar\'da restoranın kapısına uzun bas, üstte çıkan sayıları kopyalayıp buraya yapıştır.</p>' +
    '<div id="rKonumBilgi"></div>' +
    '<label for="rYaricap">Giriş mesafesi (metre)</label><input id="rYaricap" type="number" inputmode="numeric" min="5" max="1000" value="' + (r.yaricap || 10) + '">' +
    '<p class="not-kucuk" style="margin-top:6px">Kurye mesaiye başlarken restorana bu mesafeden yakın olmalı. Telefon konumu kapalı alanda 10-30 m sapabilir.</p>' +
    '<div class="ayrac"></div><label class="onay-kutu"><input type="checkbox" id="rCift"' + (r.ciftPaket ? ' checked' : '') + '><span><b>Bu restoranda çift paket yazılır</b>' +
    '<small>Uzak teslimatları restoran 2 paket sayıyorsa işaretle. Bu restoranda çalışan kurye mesai bitiminde çift paket sayısını da yazar; her çift paket 2 paket ödenir.</small></span></label>' +
    '<div id="rCiftKmKap"' + (r.ciftPaket ? '' : ' hidden') + '><label for="rCiftKm">Kaç km üstü çift sayılıyor?</label><input id="rCiftKm" type="number" inputmode="numeric" min="1" max="100" value="' + (r.ciftKm || 5) + '">' +
    '<p class="not-kucuk" style="margin-top:6px">Kuryeye bilgi olarak gösterilir (ör. "5 km üstü").</p></div>' +
    restoranEkHtml(r) +
    '<label for="rNot">Not <span class="soluk" style="font-weight:500">(isteğe bağlı)</span></label><input id="rNot" maxlength="200" value="' + esc(r.not) + '">' +
    '<button class="btn mt" type="submit">' + (yeni ? 'Restoranı ekle' : 'Kaydet') + '</button>' +
    (yeni ? '' : '<button class="btn kirmizi-cizgi mt8" type="button" data-is="rSil" data-id="' + esc(id) + '">' + IK.cop + 'Restoranı kaldır</button>') +
    '<div id="rHata"></div></form>');
  var inp = document.getElementById('rKonum');
  function guncelle() {
    var k = konumCoz(inp.value), a = document.getElementById('rHarita'), b = document.getElementById('rKonumBilgi');
    a.href = k ? haritaLink(k) : 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(val('rAdres') || val('rAd'));
    b.innerHTML = inp.value && !k ? '<div class="hata-mesaj" style="margin-top:8px">Konum okunamadı. "41.01234, 28.98765" şeklinde yaz ya da Google Haritalar linkini yapıştır.</div>'
      : k ? '<p class="not-kucuk" style="color:var(--yesil);font-weight:600;margin-top:6px">' + IK.tik.replace('<svg', '<svg width="13" height="13" style="vertical-align:-2px"') + ' Konum: ' + k.enlem.toFixed(6) + ', ' + k.boylam.toFixed(6) + '</p>' : '';
  }
  inp.addEventListener('input', guncelle);
  document.getElementById('rAdres').addEventListener('input', guncelle);
  document.getElementById('rCift').addEventListener('change', function () { document.getElementById('rCiftKmKap').hidden = !this.checked; });
  guncelle();
  document.getElementById('fR').addEventListener('submit', function (e) {
    e.preventDefault();
    var k = konumCoz(inp.value);
    if (!k) { hataGoster(document.getElementById('rHata'), new Error('Restoranın konumunu gir.')); return; }
    var b = mesgul(e.target.querySelector('button[type=submit]'), 'Kaydediliyor…');
    var ekR; try { ekR = restoranEkOku(); } catch (er0) { b(); hataGoster(document.getElementById('rHata'), er0); return; }
    api('restoranKaydet', token(), Object.assign(ekR, { id: id || '', ad: val('rAd'), adres: val('rAdres'), enlem: k.enlem, boylam: k.boylam, yaricap: val('rYaricap'), not: val('rNot'),
      ciftPaket: document.getElementById('rCift').checked, ciftKm: val('rCiftKm') })).then(function (x) {
      modalKapat(); bildir(x.ad + (yeni ? ' eklendi.' : ' kaydedildi.')); yukle(true);
    }).catch(function (er) { b(); if (!hataIsle(er, false)) hataGoster(document.getElementById('rHata'), er); });
  });
}
function konumumuKullan(el) {
  var inp = document.getElementById('rKonum');
  if (!navigator.geolocation) { bildir('Bu cihaz konum vermiyor. Konumu Google Haritalar\'dan yapıştır.'); return; }
  var b = mesgul(el, 'Konum alınıyor…'), en = null, bitti = false, izle;
  function son() {
    if (bitti) return; bitti = true; b(); try { navigator.geolocation.clearWatch(izle); } catch (e) { /* yoksay */ }
    if (!en) { bildir('Konum alınamadı. Konum izni ver ya da konumu Google Haritalar\'dan yapıştır.', null, null, 6000); return; }
    inp.value = en.lat.toFixed(6) + ', ' + en.lng.toFixed(6); inp.dispatchEvent(new Event('input'));
    bildir('Konum alındı (±' + Math.round(en.acc) + ' m).' + (en.acc > 20 ? ' Hassasiyet düşük; kapıda tekrar dene ya da haritadan yapıştır.' : ''), null, null, 6000);
  }
  setTimeout(son, 10000);
  try {
    izle = navigator.geolocation.watchPosition(function (p) {
      var k = { lat: p.coords.latitude, lng: p.coords.longitude, acc: p.coords.accuracy || 999 };
      if (!en || k.acc < en.acc) en = k;
      if (k.acc <= 10) son();
    }, function () { son(); }, { enableHighAccuracy: true, maximumAge: 0, timeout: 10000 });
  } catch (e) { son(); }
}

/* ================================================================= */
/* Ayarlar                                                            */
/* ================================================================= */
function ayarSayfa() {
  var a = Y.veri.ayar, kur = Y.veri.kuryeler.filter(function (k) { return k.durum === 'Aktif'; });
  function sayiAlan(id, et, v, min, max) { return '<div><label for="' + id + '">' + et + '</label><input id="' + id + '" type="number" inputmode="numeric" min="' + min + '" max="' + max + '" value="' + v + '"></div>'; }
  var h = '<div class="b-bas"><h1>Ayarlar</h1></div><div class="iki-kolon"><div>' +
    '<div class="kart"><form id="fAyar" novalidate><h2>Vardiya uyarıları</h2>' +
    '<p class="soluk">Kurye her uyarıda bir düğmeye basar. Basmazsa uyarı tekrarlar ve aşağıdaki arama ayarına göre aranır.</p>' +
    '<div class="uc-sutun">' + sayiAlan('aU1', '"Gördüm" (dk önce)', a.uyariDk, 5, 240) + sayiAlan('aU2', '"Geliyorum" (dk önce)', a.uyari2Dk, 2, 239) + sayiAlan('aU3', '"Vardım" (dk önce)', a.uyari3Dk, 1, 238) + '</div>' +
    '<div class="iki">' + sayiAlan('aTekrar', 'Cevap yoksa tekrar (dk)', a.tekrarDk, 1, 30) + sayiAlan('aTol', 'Geç kalma toleransı (dk)', a.tolerans, 0, 120) + '</div>' +
    '<div class="ayrac"></div><h2>Disiplin kuralları</h2>' +
    '<p class="soluk">Mesaideki kurye restorandan bu mesafeden uzakta bu kadar dakika kalırsa uyarılır. Uyarıya cevap vermez ve restorana yaklaşmazsa "vardiyayı izinsiz terk etti" yazılır. ' +
    'Vardiya bitmeden mesaiyi kapatan kurye, sen izin vermezsen yine izinsiz terk sayılır.</p>' +
    '<div class="iki">' + sayiAlan('aUzakM', 'Uzak sayılan mesafe (m)', a.uzakMesafe, 100, 20000) + sayiAlan('aUzakDk', 'Uzak kalma süresi (dk)', a.uzakDk, 10, 240) + '</div>' +
    '<div class="iki">' + sayiAlan('aCevapDk', 'Uyarıya cevap süresi (dk)', a.cevapDk, 5, 120) + sayiAlan('aErkenTol', 'Erken çıkış toleransı (dk)', a.erkenTol, 0, 120) + '</div>' +
    '<div class="iki">' + sayiAlan('aGunSaat', 'Ceza kesintisinde 1 gün (saat)', a.gunSaat || 10, 1, 24) + '<div style="align-self:end"><button type="button" class="btn kucuk ikincil" data-is="tkGit" data-b="cezaKurallari">' + IK.uyari + 'Ceza kuralları</button></div></div>' +
    '<div class="ayrac"></div><h2>İzin seçimi saatleri</h2>' +
    '<p class="soluk">Kuryeler izin gününü sadece bu saatlerde seçebilir (özel izin de). Kapalıyken uygulamada bir sonraki açılış ve geri sayım görünür; açıldığında takvimleri uyarır. Sen panelden her zaman izin ekleyebilirsin.' +
    (Y.veri.izinPencere ? '<br><b>' + esc(Y.veri.izinPencere.metin) + '</b>' : '') + '</p>' +
    '<div class="iki"><div><label for="aIzinGun">Açıldığı gün</label><select id="aIzinGun">' + ['Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi', 'Pazar'].map(function (g, i) {
      return '<option value="' + i + '"' + (+(a.izinGun === undefined ? 5 : a.izinGun) === i ? ' selected' : '') + '>' + g + '</option>'; }).join('') + '</select></div>' +
    '<div><label for="aIzinSaat">Açılış saati</label><input id="aIzinSaat" type="time" value="' + esc(a.izinSaat || '16:00') + '"></div></div>' +
    '<div class="iki">' + sayiAlan('aIzinSure', 'Kaç saat açık kalsın', a.izinSure || 4, 1, 72) + '<div></div></div>' +
    '<div class="ayrac"></div><h2>Mesainin otomatik kapanması</h2>' +
    '<p class="soluk">Vardiya bitince kuryeye "mesaini bitir" uyarısı gider. Bitirmezse mesai bu süre sonunda kendiliğinden kapanır; çıkış vardiya bitişi yazılır, kurye paket sayısını sonra girer. ' +
    'Vardiya bittikten sonra uzaklık ve izinsiz terk denetimi yapılmaz.</p>' +
    '<div class="iki">' + sayiAlan('aOtoDk', 'Vardiya bitince kaç dk sonra', a.otoKapatDk, 0, 240) + sayiAlan('aOtoSaat', 'Vardiyasız mesai sınırı (saat)', a.otoKapatSaat, 2, 23) + '</div>' +
    '<div class="ayrac"></div><h2>Performans puanı (10 üzerinden)</h2><p class="soluk">Puanı oluşturan beş başlığın ağırlığı (%). Toplamı 100 olmalı.</p>' +
    '<div class="uc-sutun">' + sayiAlan('aPDevam', 'Devam', a.pDevam, 0, 100) + sayiAlan('aPDakik', 'Dakiklik', a.pDakik, 0, 100) + sayiAlan('aPDisiplin', 'Disiplin', a.pDisiplin, 0, 100) + '</div>' +
    '<div class="iki">' + sayiAlan('aPIletisim', 'Uyarılara cevap', a.pIletisim, 0, 100) + sayiAlan('aPVerim', 'Verim (paket/saat)', a.pVerim, 0, 100) + '</div>' +
    '<div class="ayrac"></div><h2>Otomatik arama</h2>' +
    '<label>Kurye ne zaman aransın?</label><div class="liste-secenek">' + [['Kapalı', 'Arama yapılmaz, sadece uygulamada uyarı'], ['Cevap vermezse', 'Uyarıya düğmeyle cevap vermezse'], ['Her uyarıda', 'Cevap verse de her aşamada']].map(function (x) {
      return '<label><input type="radio" name="aArama" value="' + x[0] + '"' + (a.arama === x[0] ? ' checked' : '') + '>' + x[0] + '<small>' + x[1] + '</small></label>';
    }).join('') + '</div>' +
    '<div class="iki">' + sayiAlan('aBekle', 'Cevap için bekleme (dk)', a.aramaBekle, 0, 14) + '<div></div></div>' +
    '<p class="not-kucuk">Arama, Türkçe konuşan bir sesli asistanla yapılır: kuryeye vardiya saatini söyler, "geliyor musun?" diye sorar ve cevabı buraya işler ("Geliyorum", "Vardım" ya da "Gelemiyorum"). Gelemeyeceğini söyleyen kurye Bugün sekmesinde kırmızı görünür.</p>' +
    '<div class="ayrac"></div><h2>Firma</h2><label for="aFirma">Firma adı</label><input id="aFirma" maxlength="60" value="' + esc(a.firma) + '">' +
    '<label for="aDestek">Destek telefonu <span class="soluk" style="font-weight:500">(kurye uygulamasında görünür)</span></label><input id="aDestek" type="tel" inputmode="tel" value="' + esc(telGoster(a.destek)) + '" placeholder="05XX XXX XX XX">' +
    '<label for="aOdeme">İşletmelerin ödeme bilgisi <span class="soluk" style="font-weight:500">(işletme ekstresinde görünür: IBAN, alıcı adı…)</span></label><textarea id="aOdeme" rows="3" maxlength="300" placeholder="TR00 0000 0000 0000 0000 0000 00 – Alıcı adı">' + esc(a.odemeBilgi || '') + '</textarea>' +
    '<div class="ayrac"></div><h2>Yönetici şifresi</h2><label for="aSifre">Yeni şifre <span class="soluk" style="font-weight:500">(değiştirmeyeceksen boş bırak)</span></label><input id="aSifre" type="password" autocomplete="new-password">' +
    '<button class="btn mt" type="submit">Kaydet</button><div id="aHata"></div></form></div></div><div>';
  h += '<div class="kart"><div class="kart-bas"><h2>Arama bağlantısı</h2>' + (a.aramaHazir ? '<span class="chip c-onay">Bağlı</span>' : '<span class="chip c-pasif">Bağlı değil</span>') + '</div>' +
    '<p class="soluk">Otomatik arama için ElevenLabs sesli asistanı ve ona bağlı bir telefon hattı gerekir (Twilio numarası ya da Netgsm gibi bir SIP hat). Bilgiler tabloda görünmez, gizli saklanır.</p>' +
    '<form id="fArama" novalidate><label for="eKey">ElevenLabs API anahtarı</label><input id="eKey" type="password" autocomplete="off" placeholder="' + (a.aramaHazir ? 'Kayıtlı (değiştirmek için yaz)' : 'sk_…') + '">' +
    '<label for="eAgent">Sesli asistan kimliği (agent ID)</label><input id="eAgent" autocomplete="off" placeholder="' + (a.aramaHazir ? 'Kayıtlı' : 'agent_…') + '">' +
    '<label for="eNum">Telefon numarası kimliği (phone number ID)</label><input id="eNum" autocomplete="off" placeholder="' + (a.aramaHazir ? 'Kayıtlı' : 'phnum_…') + '">' +
    '<label>Hat türü</label><div class="secenek">' + [['twilio', 'Twilio'], ['sip', 'SIP hat (Netgsm vb.)']].map(function (x) {
      return '<label><input type="radio" name="eHat" value="' + x[0] + '"' + ((a.elevenHat || 'twilio') === x[0] ? ' checked' : '') + '><span>' + x[1] + '</span></label>';
    }).join('') + '</div>' +
    '<button class="btn ikincil mt" type="submit">Bağlantıyı kaydet</button>' + (a.aramaHazir ? '<button class="btn kirmizi-cizgi mt8" type="button" data-is="aramaSil">Bağlantıyı kaldır</button>' : '') +
    '<div id="eHata"></div></form>' +
    '<div class="ayrac"></div><h3>Deneme araması</h3><div class="link-kutu"><select id="tKurye" aria-label="Aranacak kurye">' + kur.map(function (k) { return '<option value="' + esc(k.id) + '">' + esc(k.ad) + '</option>'; }).join('') + '</select>' +
    '<button class="btn kucuk" data-is="testArama" style="min-height:50px">' + IK.tel + 'Ara</button></div></div>';
  h += '<div class="kart"><h2>Genel müdür linki</h2><p class="soluk">Tüm işletmelerin bugünkü kadrosunu, kimin geldiğini ve eksikleri canlı gösteren, girişsiz açılan sayfa. Restoran şefleri için her restoranın kendi linki Restoranlar sekmesinde.</p>' +
    '<button class="btn ikincil" data-is="sefLinkAc" data-gm="1">Genel müdür linkini göster</button></div>';
  h += '<div class="kart"><h2>Kurye uygulaması linki</h2><p class="soluk">Kuryelerine bu linki gönder. Telefonlarında açıp kayıt olurlar.</p>' +
    '<div class="link-kutu"><input id="lnk" readonly value="' + esc(kuryeLinki()) + '"><button class="ikon-btn" data-is="kopyala" aria-label="Kopyala">' + IK.kopya + '</button></div></div>';
  if (AK.DEMO) h += '<div class="kart"><h2>Önizleme verileri</h2><p class="soluk">Örnek kuryeleri, vardiyaları ve mesaileri bugüne göre baştan oluşturur.</p><button class="btn ikincil" data-is="demoSifirla">' + IK.yenile + 'Örnek verileri sıfırla</button></div>';
  h += '</div></div>';
  setTimeout(function () {
    var f = document.getElementById('fAyar'); if (!f) return;
    f.addEventListener('submit', function (e) {
      e.preventDefault();
      var b = mesgul(f.querySelector('button[type=submit]'), 'Kaydediliyor…');
      api('ayarKaydet', token(), { uyariDk: val('aU1'), uyari2Dk: val('aU2'), uyari3Dk: val('aU3'), tekrarDk: val('aTekrar'), tolerans: val('aTol'),
        arama: (document.querySelector('input[name=aArama]:checked') || {}).value, aramaBekle: val('aBekle'),
        uzakMesafe: val('aUzakM'), uzakDk: val('aUzakDk'), cevapDk: val('aCevapDk'), erkenTol: val('aErkenTol'), gunSaat: val('aGunSaat'), izinGun: val('aIzinGun'), izinSaat: val('aIzinSaat'), izinSure: val('aIzinSure'), otoKapatDk: val('aOtoDk'), otoKapatSaat: val('aOtoSaat'),
        pDevam: val('aPDevam'), pDakik: val('aPDakik'), pDisiplin: val('aPDisiplin'), pIletisim: val('aPIletisim'), pVerim: val('aPVerim'),
        firma: val('aFirma'), destek: val('aDestek'), odemeBilgi: (document.getElementById('aOdeme') || {}).value || '', sifre: document.getElementById('aSifre').value })
        .then(function () { bildir('Ayarlar kaydedildi.'); if (Y.perf) Y.perf.anahtar = ''; yukle(true); })
        .catch(function (er) { b(); if (!hataIsle(er, false)) hataGoster(document.getElementById('aHata'), er); });
    });
    var g = document.getElementById('fArama');
    g.addEventListener('submit', function (e) {
      e.preventDefault();
      var hat = (document.querySelector('input[name=eHat]:checked') || {}).value;
      if (!a.aramaHazir && !(val('eKey') && val('eAgent') && val('eNum'))) { hataGoster(document.getElementById('eHata'), new Error('Üç bilgiyi de yaz.')); return; }
      var b = mesgul(g.querySelector('button[type=submit]'), 'Kaydediliyor…');
      api('ayarKaydet', token(), { elevenKey: val('eKey'), elevenAgent: val('eAgent'), elevenNumara: val('eNum'), elevenHat: hat })
        .then(function () { bildir('Arama bağlantısı kaydedildi.'); yukle(true); })
        .catch(function (er) { b(); if (!hataIsle(er, false)) hataGoster(document.getElementById('eHata'), er); });
    });
  }, 0);
  return h;
}

/* ================================================================= */
/* Olaylar                                                            */
/* ================================================================= */
/* İzinsiz terki iptal etme ve yanlışlıkla bitirilen mesaiyi yeniden açma (iki dokunuşla) */
function ikiDokunus(el, soru) {
  if (el.getAttribute('data-onay') === '1') return true;
  var eski = el.innerHTML; el.setAttribute('data-onay', '1'); el.innerHTML = soru;
  setTimeout(function () { if (document.body.contains(el) && el.getAttribute('data-onay') === '1') { el.removeAttribute('data-onay'); el.innerHTML = eski; } }, 5000);
  return false;
}
eylemleriBagla({
  terkIptal: function (el) {
    if (!ikiDokunus(el, 'Terk iptal edilsin mi? Tekrar dokun')) return;
    var b = mesgul(el, 'Geri alınıyor…');
    api('terkIptal', token(), el.getAttribute('data-id')).then(function (m) {
      modalKapat(); bildir(m.kurye + ' vardiyaya geri alındı; izinsiz terk eksi sayılmayacak. Uzaklık takibi baştan başladı.', null, null, 5000); yukle(true);
    }).catch(function (e) { b(); if (!hataIsle(e, false)) bildir(hataMetni(e)); });
  },
  mYenidenAc: function (el) {
    if (!ikiDokunus(el, 'Mesai yeniden açılsın mı? Tekrar dokun')) return;
    var b = mesgul(el, 'Açılıyor…');
    api('mesaiYenidenAc', token(), el.getAttribute('data-id')).then(function (m) {
      modalKapat(); bildir(m.kurye + ' yeniden mesaide (giriş ' + m.giris.slice(11) + '). Mesaiyi bitirince paket sayısını kendisi yazacak.', null, null, 6000); yukle(true);
    }).catch(function (e) { b(); var h = document.getElementById('mHata'); if (!hataIsle(e, false)) { if (h) hataGoster(h, e); else bildir(hataMetni(e)); } });
  }
});
eylemleriBagla({
  modalKapat: modalKapat,
  yenile: function () { hepsiniYenile(); },
  cikis: oturumBitti,
  sekme: function (el) {
    Y.sekme = el.getAttribute('data-s'); modalKapat(); ciz(); window.scrollTo(0, 0);
    if (Y.sekme === 'vardiya') vardiyaYukle();
  },
  aralik: function (el) {
    aralikAyarla(el.getAttribute('data-a'));
    if (Y.aralik === 'ozel') { ciz(); return; }
    ciz(); yukle(true);
  },
  ozelUygula: function () { aralikAyarla('ozel', val('rBas'), val('rBit')); ciz(); yukle(true); },
  // vardiyalar
  vGun: function (el) { vGunSec(gunKaydir(Y.v.gun, el)); },
  vEkleAc: function (el) { vardiyaEkleAc(el.getAttribute('data-t'), el.getAttribute('data-r')); },
  kgAcGun: function () { if (Y.v.veri) kadroGonderAc(Y.v.gun, Y.v.veri.vardiyalar); },
  vSablon: function (el) { document.getElementById('vBas').value = el.getAttribute('data-b'); document.getElementById('vBit').value = el.getAttribute('data-e'); vOzetGuncelle(); },
  vTumKurye: function () { var l = document.querySelectorAll('input[name=vk]'), hepsi = Array.prototype.every.call(l, function (x) { return x.checked; }); l.forEach(function (x) { x.checked = !hepsi; }); vOzetGuncelle(); },
  vTumGun: function () { var l = document.querySelectorAll('input[name=vg]'), hepsi = Array.prototype.every.call(l, function (x) { return x.checked; }); l.forEach(function (x) { x.checked = !hepsi; }); vOzetGuncelle(); },
  vDuzenle: function (el) { vardiyaDuzenle(el.getAttribute('data-id')); },
  vSil: function (el) {
    var id = el.getAttribute('data-id');
    if (el.getAttribute('data-onay') !== '1') { el.setAttribute('data-onay', '1'); el.innerHTML = IK.cop + 'Silmek için tekrar dokun'; return; }
    var b = mesgul(el, 'Siliniyor…');
    api('vardiyaSil', token(), [id]).then(function () { modalKapat(); bildir('Vardiya silindi.'); vardiyaYukle(); yukle(true); })
      .catch(function (er) { b(); if (!hataIsle(er, false)) bildir(hataMetni(er)); });
  },
  vKopyala: function (el) {
    var hedef = Y.v.hafta || haftaBasi(tarihStr()), kaynak = gunEkle(hedef, -7);
    if (el.getAttribute('data-onay') !== '1') {
      el.setAttribute('data-onay', '1'); el.innerHTML = IK.kopya + tarihGoster(kaynak) + ' haftası bu haftaya kopyalansın mı? Dokun';
      setTimeout(function () { if (document.body.contains(el)) { el.removeAttribute('data-onay'); el.innerHTML = IK.kopya + 'Geçen haftayı kopyala'; } }, 5000);
      return;
    }
    var b = mesgul(el, 'Kopyalanıyor…');
    api('vardiyaKopyala', token(), kaynak, hedef).then(function (r) {
      b(); bildir(r.eklenen + ' vardiya kopyalandı' + (r.atlanan ? ', ' + r.atlanan + ' tanesi atlandı' : '') + '.'); vardiyaYukle(); yukle(true);
    }).catch(function (er) { b(); if (!hataIsle(er, false)) bildir(hataMetni(er)); });
  },
  // mesailer
  mGun: function (el) { mGunSec(gunKaydir(Y.mGun, el)); },
  mGeriAl: function (el) {
    var m = mesaiBul(el.getAttribute('data-id')), b = mesgul(el, '');
    api('mesaiGuncelle', token(), m.id, { durum: 'Onaylandı' }).then(function (r) { MG_ON = {}; bildir(m.kurye + ' · ' + tl(r.toplam) + ' geri alındı, kazancına işlendi.'); hepsiniYenile(); })
      .catch(function (er) { b(); if (!hataIsle(er, false)) bildir(hataMetni(er)); });
  },
  mReddet: function (el) {
    if (el.getAttribute('data-onay') !== '1') { el.setAttribute('data-onay', '1'); el.textContent = 'Emin misin? Dokun'; return; }
    var m = mesaiBul(el.getAttribute('data-id')), b = mesgul(el, '');
    api('mesaiGuncelle', token(), m.id, { durum: 'Reddedildi' }).then(function () { MG_ON = {}; bildir('Mesai reddedildi.'); hepsiniYenile(); })
      .catch(function (er) { b(); if (!hataIsle(er, false)) bildir(hataMetni(er)); });
  },
  mDuzenle: function (el) { mesaiDuzenle(el.getAttribute('data-id')); },
  mKaydet: function (el) { mesaiKaydet(el.getAttribute('data-d'), el); },
  odemeTek: function (el) {
    var b = mesgul(el, 'Kaydediliyor…');
    api('odemeIsaretle', token(), [el.getAttribute('data-id')], el.getAttribute('data-o') === '1').then(function () { modalKapat(); bildir('Ödeme durumu güncellendi.'); hepsiniYenile(); })
      .catch(function (er) { b(); if (!hataIsle(er, false)) bildir(hataMetni(er)); });
  },
  odeme: function (el) {
    if (el.getAttribute('data-onay') !== '1') { el.setAttribute('data-onay', '1'); el.innerHTML = IK.cuzdan + tl(+el.getAttribute('data-t')) + ' ödendi mi? Dokun'; return; }
    var b = mesgul(el, 'Kaydediliyor…');
    api('odemeIsaretle', token(), el.getAttribute('data-ids').split(','), true).then(function (n) { bildir(el.getAttribute('data-ad') + ': ' + n + ' mesai ödendi olarak işaretlendi.'); hepsiniYenile(); })
      .catch(function (er) { b(); if (!hataIsle(er, false)) bildir(hataMetni(er)); });
  },
  csv: csvIndir,
  dspCsv: disiplinCsv,
  perfDetay: function (el) { performansDetayAc(el.getAttribute('data-id')); },
  raporGorunum: function (el) { Y.raporGorunum = el.getAttribute('data-g'); ciz(); },
  dspAc: function () { Y.sekme = 'rapor'; Y.raporGorunum = 'disiplin'; aralikAyarla('bugun'); ciz(); window.scrollTo(0, 0); yukle(true); },
  dspKurye: function (el) { Y.dsp = Y.dsp || {}; var id = el.getAttribute('data-id'); Y.dsp.kurye = Y.dsp.kurye === id ? '' : id; ciz(); },
  olaySay: function (el) {
    var b = mesgul(el, ''), dur = el.getAttribute('data-d');
    api('olayGuncelle', token(), el.getAttribute('data-id'), { durum: dur }).then(function (o) {
      bildir(dur === 'Sayılmaz' ? (o.tur === 'erken' ? 'Erken çıkışa izin verildi.' : o.tur === 'terk' ? 'İzinsiz terk iptal edildi; mesaisi açıksa kurye vardiyaya geri alındı.' : 'Bu kayıt eksi sayılmayacak.') : 'Kayıt yeniden eksi sayılıyor.');
      (Y.veri.olaylar || []).forEach(function (x) { if (x.id === o.id) { x.durum = o.durum; x.baslik = o.baslik; } });
      ciz();
    }).catch(function (er) { b(); if (!hataIsle(er, false)) bildir(hataMetni(er)); });
  },
  terkSaati: function (el) { var i = document.getElementById('mCikis'); if (i) { i.value = el.getAttribute('data-s'); i.dispatchEvent(new Event('input', { bubbles: true })); } },
  excelAc: excelAc,
  excelSec: function () { document.getElementById('excelInput').click(); },
  excelAktar: function (el) { excelAktar(el); },
  sablon: sablonIndir,
  rEkle: function () { restoranFormu(null); },
  rDuzenle: function (el) { restoranFormu(el.getAttribute('data-id')); },
  rKonumum: function (el) { konumumuKullan(el); },
  rAdrestenBul: function (el) {
    var b = mesgul(el, 'Aranıyor…');
    api('adresBul', token(), val('rAdres')).then(function (r) {
      b(); var inp = document.getElementById('rKonum'); inp.value = r.enlem.toFixed(6) + ', ' + r.boylam.toFixed(6); inp.dispatchEvent(new Event('input'));
      bildir(r.kesin ? 'Adres bulundu.' : 'Adres yaklaşık bulundu. "Haritada kontrol et" ile kapıyı doğrula.', null, null, 6000);
    }).catch(function (er) { b(); if (!hataIsle(er, false)) bildir(hataMetni(er), null, null, 6000); });
  },
  rSil: function (el) {
    if (el.getAttribute('data-onay') !== '1') { el.setAttribute('data-onay', '1'); el.textContent = 'Kaldırılsın mı? Dokun'; return; }
    var b = mesgul(el, 'Kaldırılıyor…');
    api('restoranKaydet', token(), { id: el.getAttribute('data-id'), sil: true }).then(function () { modalKapat(); bildir('Restoran kaldırıldı.'); yukle(true); })
      .catch(function (er) { b(); if (!hataIsle(er, false)) bildir(hataMetni(er)); });
  },
  adinaBaslat: function (el) {
    if (el.getAttribute('data-onay') !== '1') { el.setAttribute('data-onay', '1'); el.textContent = 'Konum kontrolü olmadan başlatılsın mı? Dokun'; return; }
    var b = mesgul(el, 'Başlatılıyor…');
    api('yoneticiMesaiBaslat', token(), el.getAttribute('data-k')).then(function (m) { bildir(m.kurye + ' için mesai başlatıldı.'); hepsiniYenile(); })
      .catch(function (er) { b(); if (!hataIsle(er, false)) bildir(hataMetni(er)); });
  },
  testArama: function (el) {
    var b = mesgul(el, '');
    api('testArama', token(), val('tKurye')).then(function (r) { b(); bildir(r.mesaj, null, null, 5000); })
      .catch(function (er) { b(); if (!hataIsle(er, false)) bildir(hataMetni(er), null, null, 6000); });
  },
  aramaSil: function (el) {
    if (el.getAttribute('data-onay') !== '1') { el.setAttribute('data-onay', '1'); el.textContent = 'Kaldırılsın mı? Dokun'; return; }
    var b = mesgul(el, 'Kaldırılıyor…');
    api('ayarKaydet', token(), { aramaBaglantiSil: true }).then(function () { bildir('Arama bağlantısı kaldırıldı.'); yukle(true); })
      .catch(function (er) { b(); if (!hataIsle(er, false)) bildir(hataMetni(er)); });
  },
  // kuryeler
  kEkle: function () { kuryeDuzenle(null); },
  kDuzenle: function (el) { kuryeDuzenle(el.getAttribute('data-id')); },
  kReddet: function (el) {
    if (el.getAttribute('data-onay') !== '1') { el.setAttribute('data-onay', '1'); el.textContent = 'Kayıt reddedilsin mi? Dokun'; return; }
    var b = mesgul(el, 'Kaydediliyor…');
    api('kuryeKaydet', token(), { id: el.getAttribute('data-id'), durum: 'Pasif' }).then(function () { modalKapat(); bildir('Kayıt reddedildi.'); hepsiniYenile(); })
      .catch(function (er) { b(); if (!hataIsle(er, false)) bildir(hataMetni(er)); });
  },
  kPin: function (el) { pinSifirla(el.getAttribute('data-id')); },
  linkAc: linkAc,
  kopyala: function () {
    var el = document.getElementById('lnk'); if (!el) return;
    var ok = function () { bildir('Link kopyalandı.'); };
    try { navigator.clipboard.writeText(el.value).then(ok, function () { el.select(); bildir('Linki seçtim, kopyala.'); }); } catch (e) { el.select(); }
  },
  demoSifirla: function () { AK_DEMO.sifirla(); depo.sil(YT); Y.veri = null; Y.v.veri = null; bildir('Örnek veriler yenilendi. Şifre: 1234'); girisEkrani(); }
});
document.addEventListener('change', function (e) {
  if (e.target.id === 'vKurye') { Y.v.kurye = e.target.value; ciz(); }
  if (e.target.id === 'dspKurye' || e.target.id === 'dspTur') { Y.dsp = Y.dsp || {}; Y.dsp[e.target.id === 'dspKurye' ? 'kurye' : 'tur'] = e.target.value; ciz(); }
});
document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'visible' && token() && Y.veri) hepsiniYenile(); });
setInterval(function () {
  if (!Y.veri || modalAcik() || document.visibilityState !== 'visible') return;
  if (Date.now() - (Y.son || 0) > 60000) hepsiniYenile();
  else if (Y.sekme === 'canli') ciz();
}, 20000);
yukle();
