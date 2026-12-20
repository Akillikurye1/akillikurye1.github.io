/**
 * Akıllı Kurye – ek bölümler 2 (Aralık 2026)
 * - Günlük kadro: Drive'daki "Günlük Kadro" tablosuyla vardiyaları eşitleyen ortak mantık (tablo okuma/yazma sunucuda: sunucu/kadro.js)
 * - Restoran bazlı haftalık hakediş, işletme ekstresi (KDV hariç / dahil) ve tahsilat, toplu "ödendi"
 * ekler.js'ten sonra yüklenir; hem sunucuda hem önizlemede çalışır.
 */

/* ------------------------------------------------------------------ */
/* Tablolar                                                             */
/* ------------------------------------------------------------------ */
SEMA.restoranlar.alanlar = SEMA.restoranlar.alanlar.concat([
  ['isSaatlik', 'İşletme Saatlik (KDV hariç)', 't'], ['isPaket', 'İşletme Paket (KDV hariç)', 't'], ['kdv', 'KDV %', 't'],
  ['isAnahtar', 'İşletme Ekstre Anahtarı', 't'], ['waGrup', 'WhatsApp Grubu', 't']]);
SEMA.hakedisler.alanlar = SEMA.hakedisler.alanlar.concat([['restoranId', 'Restoran ID', 't'], ['restoran', 'Restoran', 't']]);
SEMA.tahsilatlar = { sayfa: 'İşletme Tahsilat', alanlar: [
  ['id', 'ID', 't'], ['restoranId', 'Restoran ID', 't'], ['restoran', 'İşletme', 't'], ['bas', 'Hafta Başı', 't'], ['bit', 'Hafta Sonu', 't'],
  ['saat', 'Saat', 'n'], ['paket', 'Paket (çift dahil)', 'n'], ['haric', 'Tutar (KDV hariç)', 'n'], ['kdv', 'KDV (TL)', 'n'], ['dahil', 'Tutar (KDV dahil)', 'n'],
  ['durum', 'Ödeme', 't'], ['gonderim', 'Ekstre Gönderildi', 't'], ['alinma', 'Ödeme Alındı', 't'], ['not', 'Not', 't']] };
AYAR_TANIM.push(['odemeBilgi', 'İşletme ekstresinde ödeme bilgisi (ünvan, IBAN)', ''], ['isGunSaat', 'İş günü bu saatte başlar (gece vardiyaları önceki güne sayılır)', '05:00']);

var TAHSIL = { YOK: 'Alınmadı', VAR: 'Alındı' };
var KADRO_KAYNAK = 'Kadro';

Object.assign(AK_API, {
  kadroLinki: kadroLinki, hakedisRestoranlar: hakedisRestoranlar, odemeHepsi: odemeHepsi,
  isletmeLinki: isletmeLinki, isletmeEkstre: isletmeEkstre, tahsilatYaz: tahsilatYaz
});

/* ------------------------------------------------------------------ */
/* İş günü: gece yarısını geçen vardiyalar başladığı güne sayılır        */
/* ------------------------------------------------------------------ */
function isGunu_(ms, ay) {
  ay = ay || ayarlar_();
  var m = /^(\d{1,2}):(\d{2})$/.exec(String(ay.isGunSaat || '05:00')), dk = m ? +m[1] * 60 + +m[2] : 300;
  return trTarih_(ms - dk * 60000);
}

/* ------------------------------------------------------------------ */
/* Ayar ve yönetici verisi eklemeleri                                   */
/* ------------------------------------------------------------------ */
var ayarEk1_ = ayarEk_;
ayarEk_ = function (a) {
  ayarEk1_(a);
  if (a.odemeBilgi !== undefined) DB.ayarYaz('odemeBilgi', alan_(a.odemeBilgi, 300));
  if (a.isGunSaat !== undefined) DB.ayarYaz('isGunSaat', saatKontrol_(a.isGunSaat, 'İş günü başlangıcı'));
};
var yoneticiEk1_ = yoneticiEk_;
yoneticiEk_ = function (o, bugun) {
  yoneticiEk1_(o, bugun);
  var ay = ayarlar_();
  o.ayar.odemeBilgi = ay.odemeBilgi || ''; o.ayar.isGunSaat = ay.isGunSaat || '05:00';
  o.isGunu = isGunu_(simdi_(), ay);
  o.kadro = (DB.kadroUrl && DB.kadroUrl()) || '';
};
var restoranEk1_ = restoranEk_;
restoranEk_ = function (f, d) {
  restoranEk1_(f, d);
  ['isSaatlik', 'isPaket'].forEach(function (a) { if (f[a] !== undefined) d[a] = String(f[a]).trim() === '' ? '' : String(ucret_(f[a], 'İşletme ücreti')); });
  if (f.kdv !== undefined) d.kdv = String(f.kdv).trim() === '' ? '' : String(tamSayi_(f.kdv, 0, 50, 'KDV oranı'));
  if (f.waGrup !== undefined) d.waGrup = alan_(f.waGrup, 200);
};
var restoranOzetEk1_ = restoranOzetEk_;
restoranOzetEk_ = function (r, o) {
  restoranOzetEk1_(r, o);
  o.isSaatlik = r.isSaatlik || ''; o.isPaket = r.isPaket || ''; o.kdv = r.kdv || ''; o.waGrup = r.waGrup || ''; o.isLink = !!r.isAnahtar;
  return o;
};

/* ------------------------------------------------------------------ */
/* Günlük kadro tablosu ↔ vardiyalar                                     */
/* ------------------------------------------------------------------ */
/** Ad karşılaştırması için sadeleştirme: küçük harf, Türkçe harfler düz, parantez içi (Şef, izinli…) atılır. */
function kadroSade_(s) {
  s = String(s == null ? '' : s).replace(/\([^)]*\)/g, ' ').replace(/İ/g, 'i').replace(/I/g, 'ı').toLowerCase();
  var a = 'çğıöşüâîû', b = 'cgiosuaiu';
  for (var i = 0; i < a.length; i++) s = s.split(a.charAt(i)).join(b.charAt(i));
  return s.replace(/[^a-z0-9]+/g, ' ').trim();
}
/** "11:00 - 21:00", "11.00-21.00", "11:00–21:00" → { bas, bit }; olmazsa null */
function kadroSaat_(x) {
  var m = /(\d{1,2})[:.](\d{2})\s*[-–—]\s*(\d{1,2})[:.](\d{2})/.exec(String(x == null ? '' : x));
  if (!m || +m[1] > 24 || +m[3] > 24 || +m[2] > 59 || +m[4] > 59) return null;
  var b = iki_(+m[1] % 24) + ':' + m[2], e = iki_(+m[3] % 24) + ':' + m[4];
  return b === e ? null : { bas: b, bit: e };
}
function kadroKuryeBul_(ad, kur) {
  var s = kadroSade_(ad);
  if (!s) return null;
  var l = Object.keys(kur).map(function (id) { return kur[id]; }).filter(function (k) { return k.durum !== KD.PASIF && k.durum !== KD.BEKLIYOR; });
  function bul(liste, ikiYon) {
    var tam = liste.filter(function (k) { return kadroSade_(k.ad) === s; });
    if (tam.length) return tam.length === 1 ? tam[0] : null;
    var on = liste.filter(function (k) { var a = kadroSade_(k.ad); return a.indexOf(s + ' ') === 0 || (ikiYon && s.indexOf(a + ' ') === 0); });
    return on.length === 1 ? on[0] : null;
  }
  return bul(l.filter(aktifMi_), true) || bul(l.filter(function (k) { return !aktifMi_(k); }), false);
}
function kadroRestoranBul_(ad, rl) {
  var s = kadroSade_(ad);
  if (!s) return null;
  var tam = rl.filter(function (r) { return kadroSade_(r.ad) === s; });
  if (tam.length === 1) return tam[0];
  var ic = rl.filter(function (r) { var a = kadroSade_(r.ad); return a.indexOf(s) >= 0 || s.indexOf(a) >= 0; });
  if (ic.length === 1) return ic[0];
  // ortak kelime sayısı (ör. "Halkalı Maydonoz" ~ "Halkalı Maydanoz Döner")
  var kel = s.split(' '), en = null, enP = 1, iki = false;
  rl.forEach(function (r) {
    var a = kadroSade_(r.ad).split(' '), p = 0;
    kel.forEach(function (w) { if (w.length > 2 && a.some(function (x) { return x === w || (w.length > 4 && x.slice(0, 5) === w.slice(0, 5)); })) p++; });
    if (p > enP) { en = r; enP = p; iki = false; } else if (p === enP && p > 1) iki = true;
  });
  return en && !iki ? en : null;
}
function kadroAnahtar_(kuryeId, ad, bas, bit, rid) { return (kuryeId || (ad ? 'ad:' + kadroSade_(ad) : 'acik')) + '|' + bas + '|' + bit + '|' + (rid || ''); }

/**
 * Tablodaki bir günün satırlarını uygulamaya işler. Tablo esastır:
 * aynısı varsa dokunulmaz, yoksa eklenir; uygulamada olup tabloda olmayan ve mesaisi açılmamış vardiyalar silinir.
 * satirlar: [{ saat, ad, isletme }] (tablodaki yazılar). Dönüş: satır satır durum metni ve sayılar.
 */
function kadroUygula_(tarih, satirlar) {
  if (!tarihMi_(tarih)) throw new Error('Tarih hatalı.');
  var kur = kuryeHaritasi_(), rl = DB.tum('restoranlar').filter(function (r) { return r.durum !== 'Pasif'; }), z = trZaman_(simdi_());
  var istenen = [], durumlar = [];
  (satirlar || []).forEach(function (s, i) {
    var saat = String(s.saat || '').trim(), ad = alan_(s.ad, 60), isl = alan_(s.isletme, 80);
    if (!saat) { durumlar[i] = ''; return; } // saat yoksa vardiya değil (ör. yedek listesi)
    var ar = kadroSaat_(saat);
    if (!ar) { durumlar[i] = 'Saat okunamadı (ör. 11:00 - 21:00)'; return; }
    var r = kadroRestoranBul_(isl, rl);
    if (!r) { durumlar[i] = isl ? 'İşletme bulunamadı: Restoranlar\'a ekle' : 'İşletme yazılmadı'; return; }
    var k = ad ? kadroKuryeBul_(ad, kur) : null, not = '';
    if (k && !aktifMi_(k)) { not = k.ad + ' ayrıldı görünüyor; kayıtsız eklendi'; k = null; }
    if (k && yasakli_(k.id, r.id)) { durumlar[i] = k.ad + ' bu şubede çalışamaz (şube yasağı)'; return; }
    istenen.push({ i: i, k: k, ad: k ? k.ad : ad, bas: ar.bas, bit: ar.bit, r: r });
    durumlar[i] = !ad ? 'Açık vardiya (kurye yazılmadı)' : k ? '✓' : (not || 'Uygulamada kayıtlı değil (kayıtsız)');
  });
  var mesaiV = {};
  DB.tum('mesailer').forEach(function (m) { if (m.vardiyaId) mesaiV[m.vardiyaId] = 1; });
  var mevcut = DB.tum('vardiyalar').filter(function (v) { return v.tarih === tarih; }), kul = {};
  var yeni = [], ayni = 0;
  istenen.forEach(function (x) {
    var an = kadroAnahtar_(x.k ? x.k.id : '', x.ad, x.bas, x.bit, x.r.id);
    var e = mevcut.filter(function (v) { return !kul[v.id] && kadroAnahtar_(v.kuryeId, v.kurye, v.bas, v.bit, v.restoranId) === an; })[0];
    if (e) { kul[e.id] = 1; ayni++; return; }
    var v = yeniVardiya_(x.k || { id: '', ad: x.ad }, tarih, x.bas, x.bit, '', z, x.r);
    v.durum = ''; v.kaynak = x.k ? KADRO_KAYNAK : (x.ad ? VK.KAYITSIZ : 'Açık');
    yeni.push(v);
  });
  var sil = mevcut.filter(function (v) { return !kul[v.id] && !mesaiV[v.id]; }).map(function (v) { return v.id; });
  if (sil.length) DB.sil('vardiyalar', sil);
  if (yeni.length) DB.ekleCok('vardiyalar', yeni);
  return { tarih: tarih, eklenen: yeni.length, silinen: sil.length, ayni: ayni, durumlar: durumlar };
}

/** Uygulamadaki bir günün vardiyaları, tabloya yazılacak satırlar olarak. sira: işletme adlarının tablodaki sırası (varsa korunur). */
function kadroSatirlari_(tarih, sira) {
  var kur = kuryeHaritasi_(), rh = restoranHaritasi_(), sefler = {};
  Object.keys(rh).forEach(function (id) { var s = sefIdBul_(rh[id], kur); if (s) sefler[id + '|' + s] = 1; });
  sira = sira || [];
  var l = DB.tum('vardiyalar').filter(function (v) { return v.tarih === tarih && v.durum !== 'İptal'; }).map(function (v) {
    var r = rh[v.restoranId], isl = r ? r.ad : (v.restoran || ''), ek = '';
    if (v.kuryeId && sefler[v.restoranId + '|' + v.kuryeId]) ek = ' (Şef)';
    else if (v.durum === 'İzinli') ek = ' (izinli)';
    else if (v.durum === 'Gelmeyecek') ek = ' (gelmeyecek)';
    var ad = v.kuryeId ? ((kur[v.kuryeId] || {}).ad || v.kurye) : (v.kurye || '');
    var si = sira.indexOf(kadroSade_(isl));
    return { saat: v.bas + ' - ' + v.bit, ad: ad ? ad + ek : '', isletme: isl, restoranId: v.restoranId || '', s: si < 0 ? 1000 : si, b: dk_(v.bas) < dk_('05:00') ? dk_(v.bas) + 1440 : dk_(v.bas),
      durum: v.kuryeId ? '✓' : ad ? 'Uygulamada kayıtlı değil (kayıtsız)' : 'Açık vardiya (kurye yazılmadı)' };
  });
  l.sort(function (a, b) { return a.s - b.s || (a.s === 1000 ? a.isletme.localeCompare(b.isletme, 'tr') : 0) || a.b - b.b || (a.ad ? 0 : 1) - (b.ad ? 0 : 1) || a.ad.localeCompare(b.ad, 'tr'); });
  return l.map(function (x) { return { saat: x.saat, ad: x.ad, isletme: x.isletme, restoranId: x.restoranId, durum: x.durum }; });
}
/** Tablodaki satır uygulamaya işlenemiyorsa nedeni (işlenebiliyorsa ''). Tablo yeniden yazılırken bu satırlar silinmez. */
function kadroIslenemez_(x, rl) {
  if (!String(x.saat || '').trim()) return '';
  if (!kadroSaat_(x.saat)) return 'Saat okunamadı (ör. 11:00 - 21:00)';
  if (!kadroRestoranBul_(x.isletme, rl)) return x.isletme ? 'İşletme bulunamadı: Restoranlar\'a ekle' : 'İşletme yazılmadı';
  return '';
}
function kadroLinki(token, tarih) {
  yoneticiKontrol_(token);
  return DB.kadroUrl ? DB.kadroUrl(tarihMi_(tarih) ? tarih : '') : null;
}

/* ------------------------------------------------------------------ */
/* Restoran bazlı hakediş                                               */
/* ------------------------------------------------------------------ */
// hakedisHesap_ restorana göre süzebilsin (rid boşsa eskisi gibi tüm işletmeler)
var hakedisHesapAsil_ = hakedisHesap_;
function hakedisHesapR_(bas, bit, rid) {
  if (!rid) return hakedisHesapAsil_(bas, bit);
  var r = restoranHaritasi_()[rid], ad = r ? kadroSade_(r.ad) : '';
  var tumM = DB.tum, mes = tumM('mesailer').filter(function (m) { return m.restoranId === rid; });
  var ol = tumM('olaylar').filter(function (o) { return o.restoran && kadroSade_(o.restoran) === ad; });
  DB.tum = function (t) { return t === 'mesailer' ? mes : t === 'olaylar' ? ol : tumM(t); };
  try { return hakedisHesapAsil_(bas, bit); } finally { DB.tum = tumM; }
}
hakedisHesap_ = hakedisHesapR_;
function hkAnahtar_(x) { return x.kuryeId + '|' + (x.restoranId || ''); }
var hakedisOzet1_ = hakedisOzet_;
hakedisOzet_ = function (x) { var o = hakedisOzet1_(x); o.restoranId = x.restoranId || ''; o.restoran = x.restoran || ''; return o; };

// Yönetici listesi: restoran verilirse sadece o işletmedeki mesailer ve o işletmenin hakediş kayıtları
hakedisListe = function (token, bas, bit, rid) {
  yoneticiKontrol_(token);
  var a = aralik_(bas, bit, 31); rid = rid || '';
  var g = hakedisHesap_(a.bas, a.bit, rid), kayit = {};
  DB.tum('hakedisler').forEach(function (x) { if (x.bas === a.bas && x.bit === a.bit && (x.restoranId || '') === rid) kayit[x.kuryeId] = x; });
  Object.keys(kayit).forEach(function (id) { if (!g[id]) g[id] = { kuryeId: id, ad: kayit[id].kurye, tip: '', mesai: 0, sure: 0, paket: 0, cift: 0, brut: 0, kesinti: 0, net: 0, bekleyen: 0, acik: 0, gunler: [] }; });
  var odeme = {};
  DB.tum('mesailer').forEach(function (m) {
    if (m.tarih < a.bas || m.tarih > a.bit || (rid && m.restoranId !== rid) || m.durum !== MD.ONAY) return;
    var o = odeme[m.kuryeId] = odeme[m.kuryeId] || { odendi: 0, odenmedi: 0 };
    if (m.odeme === OD.VAR) o.odendi += sayi_(m.toplam); else o.odenmedi += sayi_(m.toplam);
  });
  var l = Object.keys(g).map(function (id) {
    var o = g[id], k = kayit[id], od = odeme[id] || { odendi: 0, odenmedi: 0 };
    return { kuryeId: id, ad: o.ad, tip: o.tip, mesai: o.mesai, sure: o.sure, paket: o.paket, cift: o.cift, brut: o.brut, kesinti: o.kesinti, net: o.net, bekleyen: o.bekleyen, acik: o.acik,
      gunSayisi: (o.gunler || []).length, odendi: yuvarla_(od.odendi), odenmedi: yuvarla_(od.odenmedi),
      kayit: k ? hakedisOzet_(k) : null, degisti: !!k && Math.abs(sayi_(k.net) - o.net) > 0.009 };
  }).sort(function (p, q) { return p.ad.localeCompare(q.ad, 'tr'); });
  var say = function (f) { return l.filter(f).length; };
  var sonuc = { bas: a.bas, bit: a.bit, restoranId: rid, satirlar: l, ozet: {
    kurye: l.length, gonderilmedi: say(function (x) { return !x.kayit; }), bekliyor: say(function (x) { return x.kayit && x.kayit.durum === HK.BEKLIYOR; }),
    onay: say(function (x) { return x.kayit && x.kayit.durum === HK.ONAY; }), itiraz: say(function (x) { return x.kayit && x.kayit.durum === HK.RED; }),
    eksik: say(function (x) { return x.bekleyen || x.acik; }) } };
  if (rid) {
    var r = restoranHaritasi_()[rid];
    sonuc.restoran = r ? restoranOzet_(r) : null;
    sonuc.isletme = r ? isletmeHesap_(r, a.bas, a.bit) : null;
    sonuc.tahsilat = tahsilatBul_(rid, a.bas);
  }
  return sonuc;
};
AK_API.hakedisListe = hakedisListe;

hakedisGonder = function (token, bas, bit, kuryeIdler, not, rid) {
  yoneticiKontrol_(token);
  return kilitle_(function () { return hakedisGonder_(bas, bit, kuryeIdler, not, rid); });
};
AK_API.hakedisGonder = hakedisGonder;
var hakedisGonder1_ = hakedisGonder_;
hakedisGonder_ = function (bas, bit, kuryeIdler, not, rid) {
  if (!rid) return hakedisGonder1_(bas, bit, kuryeIdler, not);
  var r = restoranHaritasi_()[rid];
  if (!r) throw new Error('Restoran bulunamadı.');
  // Aynı işlemi restoran süzgeciyle yapar: hakediş tablosunda yalnız bu işletmenin kayıtları görünür, yeni kayıt işletmeyle yazılır
  var tumH = DB.tum, ekleH = DB.ekle, hk = DB.tum('hakedisler').filter(function (x) { return (x.restoranId || '') === rid; });
  var a = aralik_(bas, bit, 31);
  DB.tum = function (t) { return t === 'hakedisler' ? hk : tumH(t); };
  DB.ekle = function (t, o) { if (t === 'hakedisler') { o.restoranId = r.id; o.restoran = r.ad; } return ekleH(t, o); };
  var eski = hakedisHesap_;
  try {
    hakedisHesap_ = function (b, e) { return hakedisHesapR_(b, e, rid); };
    return hakedisGonder1_(a.bas, a.bit, kuryeIdler, not);
  } finally { DB.tum = tumH; DB.ekle = ekleH; hakedisHesap_ = eski; }
};

/** Haftanın restoran restoran özeti: kuryeler, saat, paket, kurye hakedişi, işletmeden alınacak, onay ve ödeme durumu. */
function hakedisRestoranlar(token, bas, bit) {
  yoneticiKontrol_(token);
  var a = aralik_(bas, bit, 31), rh = restoranHaritasi_(), g = {};
  DB.tum('mesailer').forEach(function (m) {
    if (m.tarih < a.bas || m.tarih > a.bit || m.durum === MD.RED || !m.restoranId) return;
    var o = g[m.restoranId] = g[m.restoranId] || { kuryeler: {}, sure: 0, paket: 0, cift: 0, kuryeTutar: 0, bekleyen: 0, acik: 0, odenmedi: 0, odendi: 0 };
    o.kuryeler[m.kuryeId] = 1;
    if (m.durum === MD.ACIK) { o.acik++; return; }
    if (m.durum === MD.BEKLIYOR) o.bekleyen++;
    o.sure += sayi_(m.sure); o.paket += sayi_(m.paket); o.cift += sayi_(m.cift); o.kuryeTutar += sayi_(m.toplam);
    if (m.durum === MD.ONAY) { if (m.odeme === OD.VAR) o.odendi += sayi_(m.toplam); else o.odenmedi += sayi_(m.toplam); }
  });
  var hk = {};
  DB.tum('hakedisler').forEach(function (x) {
    if (x.bas !== a.bas || x.bit !== a.bit || !x.restoranId) return;
    var o = hk[x.restoranId] = hk[x.restoranId] || { bekliyor: 0, onay: 0, itiraz: 0 };
    if (x.durum === HK.BEKLIYOR) o.bekliyor++; else if (x.durum === HK.ONAY) o.onay++; else if (x.durum === HK.RED) o.itiraz++;
  });
  var l = Object.keys(g).filter(function (id) { return rh[id]; }).map(function (id) {
    var o = g[id], r = rh[id], h = hk[id] || { bekliyor: 0, onay: 0, itiraz: 0 }, n = Object.keys(o.kuryeler).length;
    return { id: id, ad: r.ad, kurye: n, sure: o.sure, paket: o.paket, cift: o.cift, kuryeTutar: yuvarla_(o.kuryeTutar), bekleyen: o.bekleyen, acik: o.acik,
      odendi: yuvarla_(o.odendi), odenmedi: yuvarla_(o.odenmedi), onay: h, gonderilmedi: Math.max(0, n - h.bekliyor - h.onay - h.itiraz),
      isletme: isletmeHesap_(r, a.bas, a.bit), tahsilat: tahsilatBul_(id, a.bas) };
  }).sort(function (p, q) { return p.ad.localeCompare(q.ad, 'tr'); });
  var t = { kuryeTutar: 0, haric: 0, dahil: 0, alinan: 0 };
  l.forEach(function (x) { t.kuryeTutar += x.kuryeTutar; t.haric += x.isletme.haric; t.dahil += x.isletme.dahil; if (x.tahsilat && x.tahsilat.durum === TAHSIL.VAR) t.alinan += x.isletme.dahil; });
  Object.keys(t).forEach(function (k) { t[k] = yuvarla_(t[k]); });
  return { bas: a.bas, bit: a.bit, restoranlar: l, toplam: t };
}

/** İşletmeden alınacak: saat × işletme saatlik + (paket + çift) × işletme paket; KDV ayrı. */
function isletmeHesap_(r, bas, bit, detay) {
  var ss = sayi_(r.isSaatlik), sp = sayi_(r.isPaket), kdvO = String(r.kdv || '') === '' ? 20 : sayi_(r.kdv), kur = kuryeHaritasi_();
  var o = { saatlik: ss, paketUcret: sp, kdvOran: kdvO, ucretYok: !ss && !sp, sure: 0, paket: 0, cift: 0, bekleyen: 0, mesai: 0 };
  var gun = {}, ky = {};
  DB.tum('mesailer').forEach(function (m) {
    if (m.restoranId !== r.id || m.tarih < bas || m.tarih > bit || m.durum === MD.RED || m.durum === MD.ACIK) return;
    if (m.durum === MD.BEKLIYOR) o.bekleyen++;
    o.mesai++; o.sure += sayi_(m.sure); o.paket += sayi_(m.paket); o.cift += sayi_(m.cift);
    if (detay) {
      var g = gun[m.tarih] = gun[m.tarih] || { t: m.tarih, kurye: {}, sure: 0, paket: 0, cift: 0 };
      g.kurye[m.kuryeId] = 1; g.sure += sayi_(m.sure); g.paket += sayi_(m.paket); g.cift += sayi_(m.cift);
      var k = ky[m.kuryeId] = ky[m.kuryeId] || { ad: (kur[m.kuryeId] || {}).ad || m.kurye, gun: {}, sure: 0, paket: 0, cift: 0 };
      k.gun[m.tarih] = 1; k.sure += sayi_(m.sure); k.paket += sayi_(m.paket); k.cift += sayi_(m.cift);
    }
  });
  o.saatTutar = yuvarla_(o.sure / 60 * ss); o.paketTutar = yuvarla_((o.paket + o.cift) * sp);
  o.haric = yuvarla_(o.saatTutar + o.paketTutar); o.kdv = yuvarla_(o.haric * kdvO / 100); o.dahil = yuvarla_(o.haric + o.kdv);
  if (detay) {
    o.gunler = Object.keys(gun).sort().map(function (t) { var g = gun[t]; return { t: t, kurye: Object.keys(g.kurye).length, sure: g.sure, paket: g.paket, cift: g.cift }; });
    o.kuryeler = Object.keys(ky).map(function (id) { var k = ky[id]; return { ad: k.ad, gun: Object.keys(k.gun).length, sure: k.sure, paket: k.paket, cift: k.cift }; })
      .sort(function (a, b) { return a.ad.localeCompare(b.ad, 'tr'); });
  }
  return o;
}
function tahsilatBul_(rid, bas) {
  var x = DB.tum('tahsilatlar').filter(function (t) { return t.restoranId === rid && t.bas === bas; })[0];
  return x ? { id: x.id, durum: x.durum || TAHSIL.YOK, gonderim: x.gonderim || '', alinma: x.alinma || '', dahil: sayi_(x.dahil), not: x.not || '' } : null;
}

/** Haftada bu restoranda onaylanmış ve ödenmemiş tüm mesailer tek dokunuşla "Ödendi" (odendi=false geri alır). */
function odemeHepsi(token, bas, bit, rid, odendi) {
  yoneticiKontrol_(token);
  var a = aralik_(bas, bit, 62);
  return kilitle_(function () {
    var n = 0, tutar = 0, bekleyen = 0, z = trZaman_(simdi_());
    DB.tum('mesailer').forEach(function (m) {
      if (m.tarih < a.bas || m.tarih > a.bit || (rid && m.restoranId !== rid)) return;
      if (m.durum === MD.BEKLIYOR || m.durum === MD.ACIK) { bekleyen++; return; }
      if (m.durum !== MD.ONAY) return;
      if (odendi === false) { if (m.odeme === OD.VAR) { DB.guncelle('mesailer', m.id, { odeme: OD.YOK, odemeZamani: '' }); n++; } return; }
      if (m.odeme === OD.VAR) return;
      DB.guncelle('mesailer', m.id, { odeme: OD.VAR, odemeZamani: z }); n++; tutar += sayi_(m.toplam);
    });
    return { isaretlenen: n, tutar: yuvarla_(tutar), bekleyen: bekleyen };
  });
}

/* ------------------------------------------------------------------ */
/* İşletme ekstresi (link) ve tahsilat                                  */
/* ------------------------------------------------------------------ */
function isletmeLinki(token, rid, yenile) {
  yoneticiKontrol_(token);
  return kilitle_(function () {
    var r = restoranBul_(rid); if (!r) throw new Error('Restoran bulunamadı.');
    var k = r.isAnahtar;
    if (!k || yenile) { k = rastgele_(22); DB.guncelle('restoranlar', r.id, { isAnahtar: k }); }
    return k;
  });
}
/** Linki olan işletme kendi haftalık ekstresini görür (giriş gerekmez). */
function isletmeEkstre(anahtar, bas) {
  anahtar = String(anahtar || '');
  var r = anahtar.length >= 16 ? DB.tum('restoranlar').filter(function (x) { return x.durum !== 'Pasif' && x.isAnahtar === anahtar; })[0] : null;
  if (!r) throw new Error('Link geçersiz ya da yenilenmiş. İşletmenize gönderilen son linki açın.');
  var bugun = trTarih_(simdi_()), hb = tarihMi_(bas) ? haftaBasi_(bas) : gunEkle_(haftaBasi_(bugun), -7), he = gunEkle_(hb, 6), ay = ayarlar_();
  var o = isletmeHesap_(r, hb, he, true), t = tahsilatBul_(r.id, hb);
  // Aynı linkten son 8 haftanın listesi
  var haftalar = [];
  for (var i = 0; i < 8; i++) { var b = gunEkle_(haftaBasi_(bugun), -7 * i); haftalar.push(b); }
  return { restoran: r.ad, bas: hb, bit: he, firma: ay.firma, odemeBilgi: ay.odemeBilgi || '', destek: ay.destek || '', hesap: o,
    tahsilat: t ? { durum: t.durum, alinma: t.alinma } : { durum: TAHSIL.YOK, alinma: '' }, haftalar: haftalar, zaman: simdi_() };
}
/** Tahsilat durumu: durum 'Alındı' | 'Alınmadı', gonderildi: true ise ekstrenin gönderildiği zaman yazılır. */
function tahsilatYaz(token, rid, bas, durum, gonderildi) {
  yoneticiKontrol_(token);
  if (!tarihMi_(bas)) throw new Error('Hafta hatalı.');
  return kilitle_(function () {
    var r = restoranBul_(rid); if (!r) throw new Error('Restoran bulunamadı.');
    var hb = haftaBasi_(bas), he = gunEkle_(hb, 6), o = isletmeHesap_(r, hb, he), z = trZaman_(simdi_());
    var d = { restoran: r.ad, saat: Math.round(o.sure / 6) / 10, paket: o.paket + o.cift, haric: o.haric, kdv: o.kdv, dahil: o.dahil };
    if (durum !== undefined && durum !== null && durum !== '') {
      if ([TAHSIL.YOK, TAHSIL.VAR].indexOf(durum) < 0) throw new Error('Geçersiz durum.');
      d.durum = durum; d.alinma = durum === TAHSIL.VAR ? z : '';
    }
    if (gonderildi) d.gonderim = z;
    var x = DB.tum('tahsilatlar').filter(function (t) { return t.restoranId === r.id && t.bas === hb; })[0];
    if (x) DB.guncelle('tahsilatlar', x.id, d);
    else { d.id = yeniId_('TH'); d.restoranId = r.id; d.bas = hb; d.bit = he; if (!d.durum) d.durum = TAHSIL.YOK; d.not = ''; DB.ekle('tahsilatlar', d); }
    return tahsilatBul_(r.id, hb);
  });
}

/* ------------------------------------------------------------------ */
/* Joker ve birden fazla restoranda çalışan kuryeler                    */
/* ------------------------------------------------------------------ */
// 3. restoran (2. restoran mevcut "Ek Restoran ID" alanı)
SEMA.kuryeler.alanlar = SEMA.kuryeler.alanlar.concat([['ekRestoranId2', '3. Restoran ID', 't']]);
KURYE_EK.push('ekRestoranId2');
/** Kuryenin mesaiye başlarken seçebileceği restoranlar (id listesi).
 *  Joker: bütün aktif restoranlar. Yöneticinin 2./3. restoran yazdığı kurye: kendi restoranı, ek restoranları ve bugünkü vardiyalarının restoranları.
 *  Diğerleri: null (restoran vardiyadan gelir, seçim yok). Şube yasağı olan restoran listede olmaz. */
function secilebilirRestoranlar_(k, bugun) {
  var rh = restoranHaritasi_(), aktif = function (id) { return id && rh[id] && rh[id].durum !== 'Pasif' && !yasakli_(k.id, id); };
  if (k.tip === 'Joker') return Object.keys(rh).filter(aktif).sort(function (a, b) { return rh[a].ad.localeCompare(rh[b].ad, 'tr'); });
  if (!k.ekRestoranId && !k.ekRestoranId2) return null;
  var l = [k.restoranId, k.ekRestoranId, k.ekRestoranId2];
  bugun = bugun || trTarih_(simdi_());
  DB.tum('vardiyalar').forEach(function (v) { if (v.kuryeId === k.id && (v.tarih === bugun || v.tarih === gunEkle_(bugun, -1)) && v.restoranId) l.push(v.restoranId); });
  var g = {};
  return l.filter(function (id) { if (!aktif(id) || g[id]) return false; g[id] = 1; return true; });
}
/** Kurye ekranına giden restoran bilgisi: yalnız kuryenin işine yarayanlar (işletme ücretleri, yetkili telefonu vb. gitmez) */
var KURYE_RESTORAN_ALAN = ['id', 'ad', 'adres', 'enlem', 'boylam', 'yaricap', 'durum', 'ciftPaket', 'ciftKm', 'kurallar', 'acilis', 'kapanis'];
function kuryeRestoran_(r) { var o = restoranOzet_(r), s = {}; KURYE_RESTORAN_ALAN.forEach(function (a) { if (o[a] !== undefined) s[a] = o[a]; }); return s; }
var kuryeEk2_ = kuryeEk_;
kuryeEk_ = function (k, sonuc) {
  kuryeEk2_(k, sonuc);
  var rh = restoranHaritasi_(), sec = secilebilirRestoranlar_(k);
  sonuc.secilebilir = sec;
  if (sec) sec.forEach(function (id) { sonuc.restoranlar[id] = 1; });
  var temiz = {};
  Object.keys(sonuc.restoranlar || {}).forEach(function (id) { if (rh[id]) temiz[id] = kuryeRestoran_(rh[id]); });
  sonuc.restoranlar = temiz;
};

/* ------------------------------------------------------------------ */
/* Yönetici düzeltmeleri: izinsiz terki iptal et, bitirilen mesaiyi aç  */
/* ------------------------------------------------------------------ */
AK_API.terkIptal = terkIptal;
AK_API.mesaiYenidenAc = mesaiYenidenAc;
var TERK_TEMIZ = { terkZaman: '', terkUyari: '', terkCevap: '', uzakBas: '', uyariMesafe: '' };
/** Bir mesai için yazılmış eksi kayıtları (erken çıkış, izinsiz terk) "sayılmaz" yapar */
function olaySayma_(mesaiId, turler, not) {
  var n = 0;
  DB.tum('olaylar').forEach(function (o) {
    if (o.mesaiId !== mesaiId || turler.indexOf(o.tur) < 0 || o.durum !== OLAY_SAYILIR) return;
    var d = { durum: OLAY_SAYILMAZ, not: alan_(not, 200) };
    if (o.tur === 'erken') d.baslik = 'Erken çıkış (izinli)';
    DB.guncelle('olaylar', o.id, d); n++;
  });
  return n;
}
function mesaiBulY_(id) {
  var m = DB.tum('mesailer').filter(function (x) { return x.id === id; })[0];
  if (!m) throw new Error('Mesai bulunamadı.');
  return m;
}
/** Yanlışlıkla bitirilen mesaiyi yeniden açar: kurye mesaide sayılır, çıkışı ve paket sayısını mesai bitince kendisi yazar. */
function mesaiYenidenAc_(m) {
  if (m.durum === MD.ACIK) return m;
  if (m.odeme === OD.VAR) throw new Error('Ödemesi yapılmış mesai yeniden açılamaz.');
  if (m.tarih < gunEkle_(trTarih_(simdi_()), -1)) throw new Error('Yalnız bugünün ya da dünün mesaisi yeniden açılabilir.');
  var ac = DB.tum('mesailer').filter(function (x) { return x.kuryeId === m.kuryeId && x.durum === MD.ACIK; })[0];
  if (ac) throw new Error((m.kurye || 'Kurye') + ' şu an başka bir mesaide (giriş ' + String(ac.giris).slice(11) + '). Yanlış açıldıysa önce onu reddet, sonra tekrar dene.');
  var d = { durum: MD.ACIK, cikis: '', sure: 0, paket: 0, cift: 0, bildirilenPaket: 0, bildirilenCift: 0, saatKazanc: 0, paketKazanc: 0, toplam: 0,
    onayZamani: '', otoKapandi: '', paketBekliyor: '', erkenNeden: '' };
  Object.keys(TERK_TEMIZ).forEach(function (a) { d[a] = ''; });
  DB.guncelle('mesailer', m.id, d);
  olaySayma_(m.id, ['erken', 'terk'], 'Yönetici mesaiyi yeniden açtı');
  return mesaiBulY_(m.id);
}
function mesaiYenidenAc(token, id) {
  yoneticiKontrol_(token);
  return kilitle_(function () { return mesaiOzet_(mesaiYenidenAc_(mesaiBulY_(id)), true); });
}
/** İzinsiz terki iptal eder ve kuryeyi vardiyaya geri alır: eksi sayılmaz, uzaklık takibi baştan başlar. Mesai kapandıysa yeniden açılır. */
function terkIptal(token, id) {
  yoneticiKontrol_(token);
  return kilitle_(function () {
    var m = mesaiBulY_(id);
    if (m.durum !== MD.ACIK) m = mesaiYenidenAc_(m);
    DB.guncelle('mesailer', m.id, TERK_TEMIZ);
    olaySayma_(m.id, ['terk'], 'Yönetici terki iptal etti, kurye vardiyaya geri alındı');
    return mesaiOzet_(mesaiBulY_(m.id), true);
  });
}
// Disiplin listesinde izinsiz terk "Sayma" yapılınca kurye de vardiyaya geri alınır (mesai açıksa)
var olayGuncelle2_ = olayGuncelle;
olayGuncelle = function (token, id, g) {
  var r = olayGuncelle2_(token, id, g);
  if (r && r.tur === 'terk' && g && g.durum === OLAY_SAYILMAZ && r.mesaiId) {
    kilitle_(function () { var m = DB.tum('mesailer').filter(function (x) { return x.id === r.mesaiId; })[0]; if (m && m.durum === MD.ACIK && m.terkZaman) DB.guncelle('mesailer', m.id, TERK_TEMIZ); });
  }
  return r;
};
AK_API.olayGuncelle = olayGuncelle;
