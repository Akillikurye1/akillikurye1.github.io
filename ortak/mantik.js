/**
 * Akıllı Kurye – iş mantığı.
 * Aynı kod hem Google Apps Script sunucusunda (Google Tablosu) hem de tarayıcıdaki
 * önizleme modunda çalışır. Veri katmanı DB nesnesidir (sunucuda Google Tablosu,
 * önizlemede tarayıcı hafızası).
 */
var AK_SURUM = 1;

/* ------------------------------------------------------------------ */
/* Tablo yapısı: [alan, sütun başlığı, tür (t: metin, n: sayı)]          */
/* ------------------------------------------------------------------ */
var SEMA = {
  kuryeler: { sayfa: 'Kuryeler', alanlar: [
    ['id', 'ID', 't'], ['ad', 'Ad Soyad', 't'], ['tel', 'Telefon', 't'], ['tel2', 'İkinci Telefon', 't'], ['arac', 'Araç Tipi', 't'], ['plaka', 'Plaka', 't'], ['restoranId', 'Varsayılan Restoran ID', 't'], ['durum', 'Durum', 't'],
    ['saatlik', 'Saatlik Ücret (TL)', 'n'], ['paketUcret', 'Paket Başı Ücret (TL)', 'n'], ['kayit', 'Kayıt Tarihi', 't'],
    ['not', 'Not', 't'], ['pinOzet', 'Şifre Özeti', 't'], ['tuz', 'Tuz', 't'], ['token', 'Oturum Anahtarı', 't'], ['tokenT', 'Oturum Tarihi', 't'], ['takvim', 'Takvim Anahtarı', 't'], ['adres', 'Ev Adresi', 't']] },
  vardiyalar: { sayfa: 'Vardiyalar', alanlar: [
    ['id', 'ID', 't'], ['kuryeId', 'Kurye ID', 't'], ['kurye', 'Kurye', 't'], ['tarih', 'Tarih', 't'],
    ['bas', 'Başlangıç', 't'], ['bit', 'Bitiş', 't'], ['restoranId', 'Restoran ID', 't'], ['restoran', 'Restoran', 't'], ['not', 'Not', 't'],
    ['gordu', 'Gördüm', 't'], ['geliyor', 'Geliyorum', 't'], ['vardi', 'Vardım', 't'], ['aramalar', 'Otomatik Aramalar', 't'], ['olusturma', 'Oluşturma', 't']] },
  mesailer: { sayfa: 'Mesailer', alanlar: [
    ['id', 'ID', 't'], ['kuryeId', 'Kurye ID', 't'], ['kurye', 'Kurye', 't'], ['tarih', 'Tarih', 't'],
    ['vardiyaId', 'Vardiya ID', 't'], ['vardiya', 'Vardiya', 't'], ['restoranId', 'Restoran ID', 't'], ['restoran', 'Restoran', 't'], ['gecikme', 'Geç Kalma (dk)', 'n'],
    ['giris', 'Giriş', 't'], ['cikis', 'Çıkış', 't'], ['sure', 'Süre (dk)', 'n'],
    ['bildirilenPaket', 'Kuryenin Yazdığı Paket', 'n'], ['paket', 'Paket', 'n'],
    ['saatlik', 'Saatlik Ücret', 'n'], ['paketUcret', 'Paket Ücreti', 'n'],
    ['saatKazanc', 'Saat Kazancı', 'n'], ['paketKazanc', 'Paket Kazancı', 'n'], ['toplam', 'Toplam Kazanç', 'n'],
    ['durum', 'Durum', 't'], ['onayZamani', 'Onay Zamanı', 't'], ['odeme', 'Ödeme', 't'], ['odemeZamani', 'Ödeme Tarihi', 't'],
    ['girisKonum', 'Giriş Konumu', 't'], ['girisMesafe', 'Restorana Uzaklık (m)', 't'],
    ['sonKonum', 'Son Konum', 't'], ['sonKonumZaman', 'Son Konum Zamanı', 't'], ['sonMesafe', 'Son Uzaklık (m)', 't'], ['uzakBas', 'Uzaklaşma Başlangıcı', 't'],
    ['terkUyari', 'Uzaklık Uyarısı', 't'], ['uyariMesafe', 'Uyarıdaki Uzaklık (m)', 't'], ['terkCevap', 'Uyarıya Cevap', 't'], ['terkZaman', 'İzinsiz Terk', 't'],
    ['erkenNeden', 'Erken Çıkış Nedeni', 't'], ['kuryeNot', 'Kurye Notu', 't'], ['not', 'Yönetici Notu', 't'],
    ['cift', 'Çift Paket', 'n'], ['bildirilenCift', 'Kuryenin Yazdığı Çift Paket', 'n'], ['otoKapandi', 'Otomatik Kapandı', 't'], ['paketBekliyor', 'Paket Sayısı Bekleniyor', 't']] },
  restoranlar: { sayfa: 'Restoranlar', alanlar: [
    ['id', 'ID', 't'], ['ad', 'Restoran', 't'], ['adres', 'Adres', 't'], ['enlem', 'Enlem', 'n'], ['boylam', 'Boylam', 'n'],
    ['yaricap', 'Giriş Mesafesi (m)', 'n'], ['durum', 'Durum', 't'], ['not', 'Not', 't'], ['olusturma', 'Oluşturma', 't'],
    ['ciftPaket', 'Çift Paket Yazılır', 't'], ['ciftKm', 'Çift Paket Mesafesi (km)', 'n']] },
  olaylar: { sayfa: 'Disiplin', alanlar: [
    ['id', 'ID', 't'], ['tarih', 'Tarih', 't'], ['zaman', 'Kayıt Zamanı', 't'], ['kuryeId', 'Kurye ID', 't'], ['kurye', 'Kurye', 't'], ['tur', 'Tür', 't'],
    ['baslik', 'Olay', 't'], ['aciklama', 'Açıklama', 't'], ['dakika', 'Dakika', 'n'], ['durum', 'Durum', 't'], ['not', 'Yönetici Notu', 't'],
    ['vardiyaId', 'Vardiya ID', 't'], ['mesaiId', 'Mesai ID', 't'], ['anahtar', 'Anahtar', 't']] }
};

var AYAR_TANIM = [
  ['sifre', 'Yönetici şifresi', '1234'],
  ['firma', 'Firma adı', 'Akıllı Kurye'],
  ['destek', 'Destek telefonu', ''],
  ['uyariDk', '1. uyarı: "Gördüm" (vardiyadan kaç dk önce)', 45],
  ['uyari2Dk', '2. uyarı: "Geliyorum" (kaç dk önce)', 30],
  ['uyari3Dk', '3. uyarı: "Vardım" (kaç dk önce)', 15],
  ['tekrarDk', 'Cevap gelmezse uyarı kaç dakikada bir tekrarlansın', 5],
  ['tolerans', 'Geç kalma toleransı (dk)', 5],
  ['arama', 'Otomatik arama (Kapalı / Cevap vermezse / Her uyarıda)', 'Cevap vermezse'],
  ['aramaBekle', 'Cevap vermezse kaç dk sonra arasın', 3],
  ['uzakMesafe', 'Mesaide "uzak" sayılan mesafe (m)', 1000],
  ['uzakDk', 'Bu kadar dk uzak kalırsa uyar (dk)', 45],
  ['cevapDk', 'Uyarıya bu kadar dk cevap vermezse izinsiz terk (dk)', 15],
  ['erkenTol', 'Erken çıkış toleransı (dk)', 10],
  ['otoKapatDk', 'Vardiya bitince mesai kaç dk sonra kendiliğinden kapansın', 30],
  ['otoKapatSaat', 'Vardiyasız mesai kaç saat sonra kendiliğinden kapansın', 12],
  ['pDevam', 'Performans ağırlığı: devam (%)', 30],
  ['pDakik', 'Performans ağırlığı: dakiklik (%)', 20],
  ['pDisiplin', 'Performans ağırlığı: disiplin (%)', 20],
  ['pIletisim', 'Performans ağırlığı: uyarılara cevap (%)', 10],
  ['pVerim', 'Performans ağırlığı: verim / paket-saat (%)', 20]
];
var ASAMA_SIRA = ['gordu', 'geliyor', 'vardi'];
var ARAMA_MODLARI = ['Kapalı', 'Cevap vermezse', 'Her uyarıda'];

var KD = { BEKLIYOR: 'Onay bekliyor', AKTIF: 'Aktif', PASIF: 'Pasif' };
var MD = { ACIK: 'Mesaide', BEKLIYOR: 'Onay bekliyor', ONAY: 'Onaylandı', RED: 'Reddedildi' };
var OD = { YOK: 'Ödenmedi', VAR: 'Ödendi' };
var ARACLAR = ['Motosiklet', 'Otomobil', 'Bisiklet', 'Yaya'];

/* ------------------------------------------------------------------ */
/* Tarayıcıdan çağrılabilen işlemler                                     */
/* ------------------------------------------------------------------ */
var AK_API = {
  ping: function () { return { surum: AK_SURUM, zaman: simdi_() }; },
  // kurye
  kuryeKayit: kuryeKayit, kuryeGiris: kuryeGiris, kuryeDurum: kuryeDurum, kuryeGecmis: kuryeGecmis,
  mesaiBaslat: mesaiBaslat, mesaiBitir: mesaiBitir, paketYaz: paketYaz, vardiyaOnay: vardiyaOnay, kuryePinDegistir: kuryePinDegistir,
  // yönetim
  yoneticiGiris: yoneticiGiris, yoneticiVeri: yoneticiVeri, vardiyaListe: vardiyaListe, vardiyaEkle: vardiyaEkle,
  vardiyaEkleToplu: vardiyaEkleToplu, vardiyaGuncelle: vardiyaGuncelle, vardiyaSil: vardiyaSil, vardiyaKopyala: vardiyaKopyala, testArama: testArama,
  mesaiGuncelle: mesaiGuncelle, topluOnayla: topluOnayla, odemeIsaretle: odemeIsaretle,
  kuryeKaydet: kuryeKaydet, kuryePinSifirla: kuryePinSifirla, ayarKaydet: ayarKaydet,
  restoranKaydet: restoranKaydet, adresBul: adresBul, yoneticiMesaiBaslat: yoneticiMesaiBaslat,
  konumGonder: konumGonder, uzakCevap: uzakCevap, olayListe: olayListe, olayGuncelle: olayGuncelle,
  performansListe: performansListe, performansDetay: performansDetay, kuryePerformans: kuryePerformans
};

/* ================================================================== */
/* Kurye                                                               */
/* ================================================================== */
function kuryeKayit(f) {
  f = f || {};
  var ad = alan_(f.ad, 60), tel = telDuzelt_(f.tel), tel2 = telDuzelt_(f.tel2), pin = String(f.pin || '').trim();
  var arac = ARACLAR.indexOf(f.arac) >= 0 ? f.arac : ARACLAR[0];
  if (ad.length < 3 || ad.indexOf(' ') < 0) throw new Error('Adını ve soyadını yaz.');
  if (!tel) throw new Error('Telefon numarasını 05XX XXX XX XX şeklinde yaz.');
  if (!tel2) throw new Error('Ulaşabileceğimiz ikinci numarayı 05XX XXX XX XX şeklinde yaz.');
  if (tel2 === tel) throw new Error('İkinci numara kendi numarandan farklı olmalı.');
  var adres = alan_(f.adres, 250);
  if (adres.length < 10) throw new Error('Oturduğun evin açık adresini yaz (mahalle, sokak, kapı no, ilçe).');
  var plaka = plakaDuzelt_(f.plaka, arac);
  pinKontrol_(pin);
  if (DB.tum('kuryeler').some(function (k) { return k.tel === tel; })) throw new Error('Bu numarayla kayıt zaten var. Giriş yap.');
  var tuz = rastgele_(12), token = rastgele_(32), z = simdi_();
  DB.ekle('kuryeler', { id: yeniId_('K'), ad: ad, tel: tel, tel2: tel2, arac: arac, plaka: plaka, durum: KD.BEKLIYOR, saatlik: 0, paketUcret: 0,
    kayit: trZaman_(z), not: '', pinOzet: sha256_(tuz + pin), tuz: tuz, token: token, tokenT: trZaman_(z), adres: adres });
  return { token: token };
}

function kuryeGiris(telGirdi, pin) {
  var tel = telDuzelt_(telGirdi);
  if (!tel) throw new Error('Telefon numarasını 05XX XXX XX XX şeklinde yaz.');
  var k = DB.tum('kuryeler').filter(function (x) { return x.tel === tel; })[0];
  if (k && !k.pinOzet && typeof ilkSifre_ === 'function') k = ilkSifre_(k, pin);
  if (k && !k.pinOzet) throw new Error('Şifren henüz oluşturulmadı. İlk girişte şifre olarak 1234 yaz.');
  if (!k || sha256_(k.tuz + String(pin || '').trim()) !== k.pinOzet) throw new Error('Telefon ya da şifre hatalı.');
  if (k.durum === KD.PASIF || k.durum === 'Ayrıldı') throw new Error('Hesabın kapalı. Yöneticinle görüş.');
  var token = rastgele_(32);
  DB.guncelle('kuryeler', k.id, { token: token, tokenT: trZaman_(simdi_()) });
  return { token: token };
}

function kuryePinDegistir(token, eski, yeni) {
  var k = kuryeBul_(token);
  if (sha256_(k.tuz + String(eski || '').trim()) !== k.pinOzet) throw new Error('Mevcut şifre hatalı.');
  pinKontrol_(String(yeni || '').trim());
  var tuz = rastgele_(12);
  if (String(yeni).trim() === '1234') throw new Error('1234 dışında bir şifre seç.');
  DB.guncelle('kuryeler', k.id, { tuz: tuz, pinOzet: sha256_(tuz + String(yeni).trim()), sifreDegis: '' });
  return true;
}

function kuryeDurum(token) {
  var k = kuryeBul_(token), z = simdi_(), ay = ayarlar_();
  var sonuc = { kurye: kuryeOzet_(k), ayar: acikAyar_(ay), zaman: z };
  // Telefon takvimi aboneliği: kuryeye özel, değişmeyen adres (yeni vardiyalar kendiliğinden eklenir)
  if (DB.servisUrl && k.durum === KD.AKTIF) {
    var tk = k.takvim;
    if (!tk) { tk = rastgele_(24); DB.guncelle('kuryeler', k.id, { takvim: tk }); }
    sonuc.takvimUrl = DB.servisUrl() + '?takvim=' + tk;
  }
  if (k.durum !== KD.AKTIF) { sonuc.bekliyor = true; return sonuc; }
  var bugun = trTarih_(z);
  var mes = DB.tum('mesailer').filter(function (m) { return m.kuryeId === k.id; });
  var acik = mes.filter(function (m) { return m.durum === MD.ACIK; })[0];
  var rhC = restoranHaritasi_();
  sonuc.acik = acik ? ciftBilgi_(mesaiOzet_(acik), rhC) : null;
  if (acik) sonuc.acik.otoKapanisMs = otoKapanisMs_(acik, ay);
  sonuc.paketBekleyen = mes.filter(function (m) { return m.paketBekliyor === 'Evet' && m.durum === MD.BEKLIYOR; })
    .map(function (m) { return ciftBilgi_(mesaiOzet_(m), rhC); });
  if (acik && acik.vardiyaId) {
    var av = DB.tum('vardiyalar').filter(function (x) { return x.id === acik.vardiyaId; })[0];
    if (av) { var avo = vardiyaOzet_(av); sonuc.acik.vardiyaBitMs = avo.bitMs; sonuc.acik.vardiyaBit = av.bit; }
  }
  var bt = { sure: 0, paket: 0, cift: 0, kazanc: 0, mesai: 0 };
  mes.forEach(function (m) {
    if (m.tarih !== bugun || m.durum === MD.RED || m.durum === MD.ACIK) return;
    bt.sure += sayi_(m.sure); bt.paket += sayi_(m.paket); bt.cift += sayi_(m.cift); bt.kazanc += sayi_(m.toplam); bt.mesai++;
  });
  bt.kazanc = yuvarla_(bt.kazanc);
  sonuc.bugun = bt;
  var mesaiVardiya = {};
  mes.forEach(function (m) { if (m.vardiyaId) mesaiVardiya[m.vardiyaId] = m; });
  var bas = gunEkle_(bugun, -1), bit = gunEkle_(bugun, 31);
  sonuc.vardiyalar = DB.tum('vardiyalar').filter(function (v) {
    return v.kuryeId === k.id && v.tarih >= bas && v.tarih <= bit;
  }).map(function (v) { return vardiyaOzet_(v, mesaiVardiya[v.id]); })
    .filter(function (v) { return v.bitMs > z - 6 * 3600000; })
    .sort(function (a, b) { return a.basMs - b.basMs; });
  // Kuryenin restoranları (vardiyalarındaki ve varsayılanı): ad, adres, konum
  var rh = restoranHaritasi_(), lazim = {};
  if (k.restoranId) lazim[k.restoranId] = 1;
  sonuc.vardiyalar.forEach(function (v) { if (v.restoranId) lazim[v.restoranId] = 1; });
  sonuc.restoranlar = {};
  Object.keys(lazim).forEach(function (id) { if (rh[id]) sonuc.restoranlar[id] = restoranOzet_(rh[id]); });
  sonuc.kurye.restoranId = k.restoranId || '';
  if (typeof kuryeEk_ === 'function') kuryeEk_(k, sonuc);
  return sonuc;
}

function kuryeGecmis(token, bas, bit) {
  var k = kuryeBul_(token), a = aralik_(bas, bit);
  var list = DB.tum('mesailer').filter(function (m) { return m.kuryeId === k.id && m.tarih >= a.bas && m.tarih <= a.bit; })
    .sort(function (x, y) { return x.giris < y.giris ? 1 : -1; });
  return { bas: a.bas, bit: a.bit, mesailer: list.map(mesaiOzet_), toplam: toplamlar_(list), ucret: { saatlik: sayi_(k.saatlik), paketUcret: sayi_(k.paketUcret) } };
}

function mesaiBaslat(token, konum, restoranId) {
  return kilitle_(function () {
    var k = aktifKurye_(token);
    return mesaiAc_(k, konum, false, false, restoranId);
  });
}

/** Yönetici, konumu tutmayan ya da telefonu sorunlu kurye adına mesai açar (konum kontrolü yapılmaz). */
function yoneticiMesaiBaslat(token, kuryeId) {
  yoneticiKontrol_(token);
  return kilitle_(function () {
    var k = kuryeHaritasi_()[kuryeId];
    if (!k || k.durum !== KD.AKTIF) throw new Error('Kurye bulunamadı ya da aktif değil.');
    return mesaiOzet_(mesaiAc_(k, null, true, true), true);
  });
}

function mesaiAc_(k, konum, yonetici, hamDon, secilen) {
  {
    var z = simdi_();
    var mes = DB.tum('mesailer');
    if (mes.some(function (m) { return m.kuryeId === k.id && m.durum === MD.ACIK; })) throw new Error('Zaten mesaidesin.');
    var bugun = trTarih_(z), joker = k.tip === 'Joker';
    // Joker ve yöneticinin izin verdiği kuryeler restoranı kendisi seçer
    secilen = String(secilen || '');
    if (secilen) {
      var izin = typeof secilebilirRestoranlar_ === 'function' ? secilebilirRestoranlar_(k, bugun) : null;
      if (!izin || izin.indexOf(secilen) < 0) throw new Error('Bu restoranda mesaiye başlayamazsın. Yöneticine sor.');
      if (typeof yasakKontrol_ === 'function') yasakKontrol_(k, restoranHaritasi_()[secilen]);
    }
    // Bu mesaiyi en yakın vardiyaya bağla (3 saat öncesinden vardiya bitimine kadar).
    // Restoran seçildiyse: joker hangi restoranda olursa olsun vardiyasını kullanır; diğerleri yalnız o restorandaki vardiyayı.
    var bagli = {};
    mes.forEach(function (m) { if (m.vardiyaId) bagli[m.vardiyaId] = true; });
    var en = null;
    DB.tum('vardiyalar').forEach(function (v) {
      if (v.kuryeId !== k.id || bagli[v.id] || v.durum || v.tarih < gunEkle_(bugun, -1) || v.tarih > gunEkle_(bugun, 1)) return;
      if (secilen && !joker && (v.restoranId || k.restoranId || '') !== secilen) return;
      var o = vardiyaOzet_(v);
      if (z < o.basMs - 3 * 3600000 || z > o.bitMs) return;
      if (!en || Math.abs(o.basMs - z) < Math.abs(en.basMs - z)) en = o;
    });
    // Konum kontrolü: seçilen restoran, yoksa vardiyanın restoranı, yoksa kuryenin varsayılan restoranı
    var rid = secilen || (en && en.restoranId) || k.restoranId || '', r = rid ? restoranHaritasi_()[rid] : null, mesafe = '';
    if (r && r.durum !== 'Pasif' && (sayi_(r.enlem) || sayi_(r.boylam))) {
      if (konumVar_(konum)) mesafe = Math.round(mesafe_(konum.lat, konum.lng, sayi_(r.enlem), sayi_(r.boylam)));
      if (!yonetici) {
        var sinir = sayi_(r.yaricap) || 10;
        if (mesafe === '') throw new Error('KONUM|Mesaiye başlamak için konumuna izin ver. ' + r.ad + ' restoranında olduğun kontrol ediliyor.');
        if (mesafe > sinir) {
          var hassas = konum.acc && konum.acc > sinir ? ' Konumun ±' + Math.round(konum.acc) + ' m hassasiyetle bulundu; kapıya yakın, açık bir yerde tekrar dene.' : '';
          throw new Error('UZAK|' + r.ad + ' restoranına ' + mesafeMetni_(mesafe) + ' uzaktasın. Mesaiye başlamak için restoranın ' + sinir + ' m yakınında olmalısın.' + hassas);
        }
      }
    }
    var uc = typeof ucretBul_ === 'function' ? ucretBul_(k, r, bugun) : { saatlik: sayi_(k.saatlik), paketUcret: sayi_(k.paketUcret) };
    var m = { id: yeniId_('M'), kuryeId: k.id, kurye: k.ad, tarih: bugun, vardiyaId: en ? en.id : '',
      vardiya: en ? tarihKisa_(en.tarih) + ' ' + en.bas + '–' + en.bit : '', restoranId: r ? r.id : '', restoran: r ? r.ad : '',
      gecikme: en ? Math.max(0, Math.round((z - en.basMs) / 60000)) : 0,
      giris: trZaman_(z), cikis: '', sure: 0, bildirilenPaket: 0, paket: 0,
      saatlik: uc.saatlik, paketUcret: uc.paketUcret, saatKazanc: 0, paketKazanc: 0, toplam: 0,
      durum: MD.ACIK, onayZamani: '', odeme: OD.YOK, odemeZamani: '', girisKonum: konumMetni_(konum), girisMesafe: mesafe === '' ? '' : String(mesafe),
      kuryeNot: '', not: yonetici ? 'Mesaiyi yönetici başlattı' : '' };
    DB.ekle('mesailer', m);
    // Joker vardiyasını başka restoranda kullandıysa vardiya o restorana geçer (kadro da öyle görünür)
    if (en && r && joker && en.restoranId !== r.id) DB.guncelle('vardiyalar', en.id, { restoranId: r.id, restoran: r.ad });
    if (en && m.gecikme > ayarlar_().tolerans) {
      olayYaz_({ tur: 'gec', tarih: en.tarih, kuryeId: k.id, kurye: k.ad, mesaiId: m.id, vardiyaId: en.id, dakika: m.gecikme,
        aciklama: 'Vardiya ' + en.bas + '\'de başlıyordu, ' + trSaat_(z) + '\'de girdi (' + m.gecikme + ' dk geç)' + (yonetici ? ', mesaiyi yönetici başlattı' : '') + '.' });
    }
    return hamDon ? m : mesaiOzet_(m);
  }
}

function mesaiBitir(token, paketGirdi, notGirdi, erkenNeden, ciftGirdi) {
  return kilitle_(function () {
    var k = aktifKurye_(token), z = simdi_(), ay = ayarlar_();
    var m = DB.tum('mesailer').filter(function (x) { return x.kuryeId === k.id && x.durum === MD.ACIK; })[0];
    if (!m) throw new Error('Açık mesain yok. Otomatik kapandıysa paket sayını ana sayfadan yaz.');
    var pc = paketCift_(m.restoranId, paketGirdi, ciftGirdi);
    // Biten mesai kendiliğinden onaylı sayılır; yönetici yalnız yanlışı düzeltir ya da reddeder
    var d = { cikis: trZaman_(z), bildirilenPaket: pc.paket, paket: pc.paket, bildirilenCift: pc.cift, cift: pc.cift, durum: MD.ONAY, onayZamani: trZaman_(z), kuryeNot: alan_(notGirdi, 300) };
    d.sure = Math.max(0, Math.round((z - zamanMs_(m.giris)) / 60000));
    // Vardiya bitmeden çıkış: yönetici izin vermezse "izinsiz terk" sayılır
    var v = m.vardiyaId ? DB.tum('vardiyalar').filter(function (x) { return x.id === m.vardiyaId; })[0] : null;
    if (v) {
      var vo = vardiyaOzet_(v), erken = Math.round((vo.bitMs - z) / 60000);
      if (erken > ay.erkenTol && k.tip === 'Joker') d.erkenNeden = 'Joker: vardiyayı erken bitirdi (ceza yok)';
      else if (erken > ay.erkenTol) {
        d.erkenNeden = alan_(erkenNeden, 300);
        olayYaz_({ tur: 'erken', tarih: m.tarih, kuryeId: k.id, kurye: k.ad, mesaiId: m.id, vardiyaId: v.id, dakika: erken,
          aciklama: 'Vardiya ' + v.bit + '\'de bitiyordu, ' + trSaat_(z) + '\'de çıktı (' + erken + ' dk erken). Neden: ' + (d.erkenNeden || 'yazmadı') + '. Yönetici izin vermezse izinsiz terk sayılır.' });
      }
    }
    hesapla_(m, d);
    return mesaiOzet_(DB.guncelle('mesailer', m.id, d));
  });
}

/** Otomatik kapanan mesainin paket sayısını kurye sonradan yazar. */
function paketYaz(token, id, paketGirdi, ciftGirdi, notGirdi) {
  return kilitle_(function () {
    var k = aktifKurye_(token);
    var m = DB.tum('mesailer').filter(function (x) { return x.id === id && x.kuryeId === k.id; })[0];
    if (!m) throw new Error('Mesai bulunamadı.');
    if (m.paketBekliyor !== 'Evet' || m.durum !== MD.BEKLIYOR) throw new Error('Bu mesainin paket sayısı zaten yazılmış.');
    var pc = paketCift_(m.restoranId, paketGirdi, ciftGirdi);
    var d = { bildirilenPaket: pc.paket, paket: pc.paket, bildirilenCift: pc.cift, cift: pc.cift, paketBekliyor: '', durum: MD.ONAY, onayZamani: trZaman_(simdi_()) };
    var not = alan_(notGirdi, 300);
    if (not) d.kuryeNot = not;
    hesapla_(m, d);
    return mesaiOzet_(DB.guncelle('mesailer', m.id, d));
  });
}
/** Paket ve çift paket girdisi. Çift paket yalnız yöneticinin seçtiği restoranlarda yazılır; her çift paket bir paket daha sayılır. */
function paketCift_(restoranId, paketGirdi, ciftGirdi) {
  var paket = tamSayi_(paketGirdi, 0, 999, 'Paket sayısı'), cift = 0;
  var r = restoranId ? restoranHaritasi_()[restoranId] : null;
  if (r && r.ciftPaket === 'Evet' && ciftGirdi !== undefined && ciftGirdi !== null && String(ciftGirdi).trim() !== '') {
    cift = tamSayi_(ciftGirdi, 0, 999, 'Çift paket sayısı');
    if (cift > paket) throw new Error('Çift paket sayısı, attığın paket sayısından fazla olamaz.');
  }
  return { paket: paket, cift: cift };
}
function ciftBilgi_(o, rh) {
  var r = o.restoranId ? rh[o.restoranId] : null;
  o.ciftPaket = !!(r && r.ciftPaket === 'Evet');
  o.ciftKm = r ? sayi_(r.ciftKm) : 0;
  return o;
}
/** Açık mesainin kendiliğinden kapanacağı an: vardiya bitişi + otoKapatDk, vardiyasız mesaide giriş + otoKapatSaat. */
function otoKapanisMs_(m, ay, vh) {
  var v = m.vardiyaId ? (vh ? vh[m.vardiyaId] : DB.tum('vardiyalar').filter(function (x) { return x.id === m.vardiyaId; })[0]) : null;
  if (v) return vardiyaOzet_(v).bitMs + sayi_(ay.otoKapatDk) * 60000;
  return zamanMs_(m.giris) + (sayi_(ay.otoKapatSaat) || 12) * 3600000;
}

/** Kurye uyarıya cevap verir: gordu (Gördüm), geliyor (Geliyorum), vardi (Vardım) */
function vardiyaOnay(token, vid, asama) {
  var k = kuryeBul_(token);
  if (ASAMA_SIRA.indexOf(asama) < 0) throw new Error('Geçersiz cevap.');
  var v = DB.tum('vardiyalar').filter(function (x) { return x.id === vid && x.kuryeId === k.id; })[0];
  if (!v) throw new Error('Vardiya bulunamadı.');
  var d = {};
  if (!v[asama]) d[asama] = trZaman_(simdi_());
  if (d[asama]) DB.guncelle('vardiyalar', v.id, d);
  return vardiyaOzet_(DB.tum('vardiyalar').filter(function (x) { return x.id === vid; })[0]);
}

/* ================================================================== */
/* Yönetim                                                             */
/* ================================================================== */
function yoneticiGiris(sifre) {
  var ay = ayarlar_();
  if (String(sifre || '') !== String(ay.sifre)) throw new Error('Şifre hatalı.');
  var token = rastgele_(32), z = simdi_();
  var liste = yoneticiOturumlar_().filter(function (o) { return z - o.z < 60 * 86400000; });
  liste.push({ t: token, z: z });
  DB.gizliYaz('yoneticiOturum', JSON.stringify(liste.slice(-15)));
  return { token: token };
}

function yoneticiVeri(token, bas, bit) {
  yoneticiKontrol_(token);
  var a = aralik_(bas, bit), z = simdi_(), ay = ayarlar_(), bugun = trTarih_(z);
  var mes = DB.tum('mesailer');
  var acikK = {};
  mes.forEach(function (m) { if (m.durum === MD.ACIK) acikK[m.kuryeId] = m.id; });
  var secili = mes.filter(function (m) {
    return (m.tarih >= a.bas && m.tarih <= a.bit) || m.durum === MD.ACIK || m.durum === MD.BEKLIYOR;
  }).sort(function (x, y) { return x.giris < y.giris ? 1 : -1; });
  var mesaiVardiya = {};
  mes.forEach(function (m) { if (m.vardiyaId) mesaiVardiya[m.vardiyaId] = m; });
  var yakin = DB.tum('vardiyalar').filter(function (v) { return v.tarih >= gunEkle_(bugun, -1) && v.tarih <= gunEkle_(bugun, 1); })
    .map(function (v) { return vardiyaOzet_(v, mesaiVardiya[v.id], true); })
    .sort(function (x, y) { return x.basMs - y.basMs; });
  var sonucY = {
    bas: a.bas, bit: a.bit, zaman: z,
    kuryeler: DB.tum('kuryeler').map(function (k) {
      var o = kuryeOzet_(k); o.mesaide = acikK[k.id] || ''; o.restoranId = k.restoranId || ''; return o;
    }).sort(function (x, y) { return x.ad.localeCompare(y.ad, 'tr'); }),
    mesailer: secili.map(function (m) { return mesaiOzet_(m, true); }),
    restoranlar: DB.tum('restoranlar').filter(function (r) { return r.durum !== 'Pasif'; }).map(restoranOzet_).sort(function (x, y) { return x.ad.localeCompare(y.ad, 'tr'); }),
    olaylar: DB.tum('olaylar').filter(function (o) { return (o.tarih >= a.bas && o.tarih <= a.bit) || o.tarih >= gunEkle_(bugun, -1); })
      .map(olayOzet_).sort(function (x, y) { return x.zaman < y.zaman ? 1 : -1; }),
    toplam: toplamlar_(mes.filter(function (m) { return m.tarih >= a.bas && m.tarih <= a.bit; })),
    yakinVardiyalar: yakin,
    ayar: (function () { var o = acikAyar_(ay); o.arama = ay.arama; o.aramaBekle = ay.aramaBekle; o.aramaHazir = aramaHazir_();
      o.elevenHat = DB.gizli('elevenHat') || 'twilio'; o.varsayilanSifre = String(ay.sifre) === '1234'; return o; })()
  };
  if (typeof yoneticiEk_ === 'function') yoneticiEk_(sonucY, bugun);
  return sonucY;
}

function vardiyaListe(token, bas, bit) {
  yoneticiKontrol_(token);
  var a = aralik_(bas, bit, 62);
  var mesaiVardiya = {};
  DB.tum('mesailer').forEach(function (m) { if (m.vardiyaId) mesaiVardiya[m.vardiyaId] = m; });
  return { bas: a.bas, bit: a.bit, vardiyalar: DB.tum('vardiyalar').filter(function (v) { return v.tarih >= a.bas && v.tarih <= a.bit; })
    .map(function (v) { return vardiyaOzet_(v, mesaiVardiya[v.id], true); })
    .sort(function (x, y) { return x.basMs - y.basMs || x.kurye.localeCompare(y.kurye, 'tr'); }) };
}

function vardiyaEkle(token, f) {
  yoneticiKontrol_(token);
  return kilitle_(function () {
    f = f || {};
    var bas = saatKontrol_(f.bas, 'Başlangıç'), bit = saatKontrol_(f.bit, 'Bitiş');
    if (bas === bit) throw new Error('Başlangıç ve bitiş aynı olamaz.');
    var kuryeler = kuryeHaritasi_();
    var ids = (f.kuryeIdler || []).filter(function (id) { return kuryeler[id]; });
    var tarihler = (f.tarihler || []).filter(tarihMi_);
    if (!ids.length) throw new Error('En az bir kurye seç.');
    if (!tarihler.length) throw new Error('En az bir gün seç.');
    if (ids.length * tarihler.length > 500) throw new Error('Tek seferde en fazla 500 vardiya eklenebilir.');
    var var_ = {};
    DB.tum('vardiyalar').forEach(function (v) { var_[v.kuryeId + '|' + v.tarih + '|' + v.bas] = true; });
    var eklenen = 0, atlanan = 0, z = trZaman_(simdi_()), not = alan_(f.not, 200), yeni = [], r = restoranBul_(f.restoranId);
    if (r && typeof yasakKontrol_ === 'function') ids.forEach(function (id) { yasakKontrol_(kuryeler[id], r); });
    ids.forEach(function (id) {
      tarihler.forEach(function (t) {
        if (var_[id + '|' + t + '|' + bas]) { atlanan++; return; }
        var_[id + '|' + t + '|' + bas] = true;
        yeni.push(yeniVardiya_(kuryeler[id], t, bas, bit, not, z, r));
        eklenen++;
      });
    });
    DB.ekleCok('vardiyalar', yeni);
    return { eklenen: eklenen, atlanan: atlanan };
  });
}

/** Excel'den aktarma: liste = [{ kuryeId, tarih, bas, bit, not }] */
function vardiyaEkleToplu(token, liste) {
  yoneticiKontrol_(token);
  if (!Array.isArray(liste) || !liste.length) throw new Error('Aktarılacak vardiya yok.');
  if (liste.length > 2000) throw new Error('Tek seferde en fazla 2000 vardiya aktarılabilir.');
  return kilitle_(function () {
    var kuryeler = kuryeHaritasi_(), var_ = {}, yeni = [], atlanan = 0, hatali = [], z = trZaman_(simdi_());
    DB.tum('vardiyalar').forEach(function (v) { var_[v.kuryeId + '|' + v.tarih + '|' + v.bas] = true; });
    liste.forEach(function (x, i) {
      try {
        var k = kuryeler[x && x.kuryeId];
        if (!k) throw new Error('kurye bulunamadı');
        if (!tarihMi_(x.tarih)) throw new Error('tarih hatalı');
        var bas = saatKontrol_(x.bas, 'Başlangıç'), bit = saatKontrol_(x.bit, 'Bitiş');
        if (bas === bit) throw new Error('başlangıç ve bitiş aynı');
        var an = k.id + '|' + x.tarih + '|' + bas;
        if (var_[an]) { atlanan++; return; }
        var_[an] = true;
        var r = x.restoranId ? restoranBul_(x.restoranId) : null;
        if (r && typeof yasakKontrol_ === 'function') yasakKontrol_(k, r);
        yeni.push(yeniVardiya_(k, x.tarih, bas, bit, alan_(x.not, 200), z, r));
      } catch (e) { hatali.push({ satir: i + 1, hata: e.message }); }
    });
    DB.ekleCok('vardiyalar', yeni);
    return { eklenen: yeni.length, atlanan: atlanan, hatali: hatali.slice(0, 50) };
  });
}

function vardiyaGuncelle(token, id, g) {
  yoneticiKontrol_(token);
  return kilitle_(function () {
    var v = DB.tum('vardiyalar').filter(function (x) { return x.id === id; })[0];
    if (!v) throw new Error('Vardiya bulunamadı.');
    g = g || {};
    var d = {};
    if (g.tarih !== undefined) { if (!tarihMi_(g.tarih)) throw new Error('Tarih hatalı.'); d.tarih = g.tarih; }
    if (g.bas !== undefined) d.bas = saatKontrol_(g.bas, 'Başlangıç');
    if (g.bit !== undefined) d.bit = saatKontrol_(g.bit, 'Bitiş');
    if (g.not !== undefined) d.not = alan_(g.not, 200);
    if (g.restoranId !== undefined) { var r = restoranBul_(g.restoranId); d.restoranId = r ? r.id : ''; d.restoran = r ? r.ad : ''; }
    if (g.kuryeId !== undefined && g.kuryeId !== v.kuryeId) {
      var k = kuryeHaritasi_()[g.kuryeId];
      if (!k) throw new Error('Kurye bulunamadı.');
      d.kuryeId = k.id; d.kurye = k.ad;
    }
    if ((d.bas || v.bas) === (d.bit || v.bit)) throw new Error('Başlangıç ve bitiş aynı olamaz.');
    if ((d.kuryeId || d.restoranId !== undefined) && typeof yasakKontrol_ === 'function') {
      var yk = kuryeHaritasi_()[d.kuryeId || v.kuryeId], yr = restoranHaritasi_()[d.restoranId !== undefined ? d.restoranId : v.restoranId];
      if (yk && yr) yasakKontrol_(yk, yr);
    }
    if (g.durum !== undefined) { if (['', 'İptal', 'İzinli', 'Gelmeyecek'].indexOf(g.durum) < 0) throw new Error('Geçersiz durum.'); d.durum = g.durum; }
    if (d.tarih || d.bas || d.kuryeId) { d.gordu = ''; d.geliyor = ''; d.vardi = ''; d.aramalar = ''; }
    return vardiyaOzet_(DB.guncelle('vardiyalar', id, d), null, true);
  });
}

function vardiyaSil(token, ids) {
  yoneticiKontrol_(token);
  return kilitle_(function () {
    var kume = kume_(ids);
    var sil = DB.tum('vardiyalar').filter(function (v) { return kume[v.id]; }).map(function (v) { return v.id; });
    DB.sil('vardiyalar', sil);
    return sil.length;
  });
}

function vardiyaKopyala(token, kaynakBas, hedefBas) {
  yoneticiKontrol_(token);
  if (!tarihMi_(kaynakBas) || !tarihMi_(hedefBas)) throw new Error('Tarih hatalı.');
  return kilitle_(function () {
    var fark = gunFarki_(kaynakBas, hedefBas), kaynakBit = gunEkle_(kaynakBas, 6);
    if (!fark) throw new Error('Aynı haftaya kopyalanamaz.');
    var hepsi = DB.tum('vardiyalar'), var_ = {}, kuryeler = kuryeHaritasi_();
    hepsi.forEach(function (v) { var_[v.kuryeId + '|' + v.tarih + '|' + v.bas] = true; });
    var yeni = [], atlanan = 0, z = trZaman_(simdi_());
    hepsi.forEach(function (v) {
      if (v.tarih < kaynakBas || v.tarih > kaynakBit) return;
      var k = kuryeler[v.kuryeId];
      if (!k || k.durum === KD.PASIF) { atlanan++; return; }
      var t = gunEkle_(v.tarih, fark), an = v.kuryeId + '|' + t + '|' + v.bas;
      if (var_[an]) { atlanan++; return; }
      var_[an] = true;
      yeni.push(yeniVardiya_(k, t, v.bas, v.bit, v.not || '', z, v.restoranId ? { id: v.restoranId, ad: v.restoran } : null));
    });
    DB.ekleCok('vardiyalar', yeni);
    return { eklenen: yeni.length, atlanan: atlanan };
  });
}

/** Mesai düzenle / onayla / reddet. g: { giris, cikis ('SS:DD' ya da 'YYYY-AA-GG SS:DD'), paket, saatlik, paketUcret, not, durum } */
function mesaiGuncelle(token, id, g) {
  yoneticiKontrol_(token);
  return kilitle_(function () {
    var m = DB.tum('mesailer').filter(function (x) { return x.id === id; })[0];
    if (!m) throw new Error('Mesai bulunamadı.');
    g = g || {};
    var d = {}, z = simdi_();
    if (g.giris) d.giris = zamanGirdi_(g.giris, m.tarih, 'Giriş');
    if (g.cikis) {
      var gr = d.giris || m.giris, c = zamanGirdi_(g.cikis, gr.slice(0, 10), 'Çıkış');
      if (zamanMs_(c) <= zamanMs_(gr)) c = trZaman_(zamanMs_(c) + 86400000); // gece yarısını geçen mesai
      d.cikis = c;
    } else if (d.giris && m.cikis && zamanMs_(m.cikis) <= zamanMs_(d.giris)) throw new Error('Giriş, çıkıştan sonra olamaz.');
    if (d.giris) { d.tarih = d.giris.slice(0, 10); if (zamanMs_(d.giris) > z) throw new Error('Giriş saati ileride olamaz.'); }
    if (g.paket !== undefined && g.paket !== '') { d.paket = tamSayi_(g.paket, 0, 999, 'Paket sayısı'); d.paketBekliyor = ''; }
    if (g.cift !== undefined && g.cift !== '') d.cift = tamSayi_(g.cift, 0, 999, 'Çift paket sayısı');
    if (sayi_(d.cift !== undefined ? d.cift : m.cift) > sayi_(d.paket !== undefined ? d.paket : m.paket)) throw new Error('Çift paket sayısı, paket sayısından fazla olamaz.');
    if (g.saatlik !== undefined && g.saatlik !== '') d.saatlik = ucret_(g.saatlik, 'Saatlik ücret');
    if (g.paketUcret !== undefined && g.paketUcret !== '') d.paketUcret = ucret_(g.paketUcret, 'Paket ücreti');
    if (g.not !== undefined) d.not = alan_(g.not, 300);
    var cikis = d.cikis || m.cikis, giris = d.giris || m.giris;
    if (cikis) {
      if (zamanMs_(cikis) - zamanMs_(giris) > 24 * 3600000) throw new Error('Bir mesai 24 saatten uzun olamaz.');
      d.sure = Math.round((zamanMs_(cikis) - zamanMs_(giris)) / 60000);
      if (m.durum === MD.ACIK) { d.durum = MD.ONAY; d.onayZamani = trZaman_(z); if (d.paket === undefined) d.paket = sayi_(m.paket); }
    }
    if (g.durum) {
      if ([MD.ONAY, MD.RED, MD.BEKLIYOR].indexOf(g.durum) < 0) throw new Error('Geçersiz durum.');
      if (!cikis) throw new Error('Önce mesainin çıkış saatini gir.');
      d.durum = g.durum;
      d.onayZamani = g.durum === MD.BEKLIYOR ? '' : trZaman_(z);
      if (g.durum !== MD.ONAY && m.odeme === OD.VAR) { d.odeme = OD.YOK; d.odemeZamani = ''; }
    }
    hesapla_(m, d);
    return mesaiOzet_(DB.guncelle('mesailer', id, d), true);
  });
}

function topluOnayla(token, ids) {
  yoneticiKontrol_(token);
  return kilitle_(function () {
    var kume = kume_(ids), n = 0, z = trZaman_(simdi_());
    DB.tum('mesailer').forEach(function (m) {
      if (!kume[m.id] || m.durum !== MD.BEKLIYOR) return;
      var d = { durum: MD.ONAY, onayZamani: z };
      hesapla_(m, d);
      DB.guncelle('mesailer', m.id, d); n++;
    });
    return n;
  });
}

function odemeIsaretle(token, ids, odendi) {
  yoneticiKontrol_(token);
  return kilitle_(function () {
    var kume = kume_(ids), n = 0, z = trZaman_(simdi_());
    DB.tum('mesailer').forEach(function (m) {
      if (!kume[m.id] || m.durum !== MD.ONAY) return;
      DB.guncelle('mesailer', m.id, odendi === false ? { odeme: OD.YOK, odemeZamani: '' } : { odeme: OD.VAR, odemeZamani: trZaman_(simdi_()) });
      n++;
    });
    return n;
  });
}

/** Kurye ekle / düzenle. Yeni kayıtlar burada ücretleri yazılıp onaylanır. */
function kuryeKaydet(token, f) {
  yoneticiKontrol_(token);
  return kilitle_(function () {
    f = f || {};
    var hepsi = DB.tum('kuryeler');
    var k = f.id ? hepsi.filter(function (x) { return x.id === f.id; })[0] : null;
    if (f.id && !k) throw new Error('Kurye bulunamadı.');
    var d = {};
    if (f.ad !== undefined) { d.ad = alan_(f.ad, 60); if (d.ad.length < 3) throw new Error('Ad soyad yaz.'); }
    if (f.tel !== undefined) {
      d.tel = telDuzelt_(f.tel);
      if (!d.tel) throw new Error('Telefon numarasını 05XX XXX XX XX şeklinde yaz.');
      if (hepsi.some(function (x) { return x.tel === d.tel && (!k || x.id !== k.id); })) throw new Error('Bu numarayla başka bir kurye var.');
    }
    if (f.arac !== undefined) d.arac = ARACLAR.indexOf(f.arac) >= 0 ? f.arac : ARACLAR[0];
    if (f.tel2 !== undefined) {
      d.tel2 = f.tel2 === '' ? '' : telDuzelt_(f.tel2);
      if (f.tel2 !== '' && !d.tel2) throw new Error('İkinci numarayı 05XX XXX XX XX şeklinde yaz.');
    }
    if (f.plaka !== undefined) d.plaka = plakaDuzelt_(f.plaka, d.arac || (k && k.arac), true);
    if (f.adres !== undefined) d.adres = alan_(f.adres, 250);
    if (f.restoranId !== undefined) { var rr = restoranBul_(f.restoranId); d.restoranId = rr ? rr.id : ''; }
    if (f.saatlik !== undefined) d.saatlik = ucret_(f.saatlik, 'Saatlik ücret');
    if (f.paketUcret !== undefined) d.paketUcret = ucret_(f.paketUcret, 'Paket başı ücret');
    if (f.not !== undefined) d.not = alan_(f.not, 200);
    if (f.durum !== undefined) {
      if ([KD.AKTIF, KD.PASIF, KD.BEKLIYOR, 'Ayrıldı'].indexOf(f.durum) < 0) throw new Error('Geçersiz durum.');
      d.durum = f.durum;
    }
    if (typeof kuryeEkAlanlar_ === 'function') kuryeEkAlanlar_(f, d, k);
    var son = {};
    [k || {}, d].forEach(function (o) { for (var x in o) son[x] = o[x]; });
    if (son.durum === KD.AKTIF && !(sayi_(son.saatlik) > 0 || sayi_(son.paketUcret) > 0)) {
      throw new Error('Kuryeyi onaylamak için saatlik ücretini ya da paket başı ücretini yaz.');
    }
    if (!k) {
      if (!d.ad || !d.tel) throw new Error('Ad soyad ve telefon gerekli.');
      var pin = String(f.pin || '').trim();
      pinKontrol_(pin);
      var tuz = rastgele_(12);
      son = { id: yeniId_('K'), ad: d.ad, tel: d.tel, tel2: d.tel2 || '', arac: d.arac || ARACLAR[0], plaka: d.plaka || '', restoranId: d.restoranId || '', durum: d.durum || KD.AKTIF,
        saatlik: d.saatlik || 0, paketUcret: d.paketUcret || 0, kayit: trZaman_(simdi_()), not: d.not || '',
        pinOzet: sha256_(tuz + pin), tuz: tuz, token: '', tokenT: '', adres: d.adres || '' };
      if (son.durum === KD.AKTIF && !(son.saatlik > 0 || son.paketUcret > 0)) throw new Error('Saatlik ücret ya da paket başı ücret yaz.');
      if (typeof KURYE_EK !== 'undefined') KURYE_EK.forEach(function (a) { if (d[a] !== undefined) son[a] = d[a]; });
      DB.ekle('kuryeler', son);
      return kuryeOzet_(son);
    }
    if (d.durum === KD.PASIF || d.durum === 'Ayrıldı') { d.token = ''; d.tokenT = ''; }
    var yeni = DB.guncelle('kuryeler', k.id, d);
    if (typeof kuryeEkSonra_ === 'function') kuryeEkSonra_(k, d, f);
    if (d.ad && d.ad !== k.ad) {
      DB.tum('vardiyalar').forEach(function (v) { if (v.kuryeId === k.id) DB.guncelle('vardiyalar', v.id, { kurye: d.ad }); });
    }
    return kuryeOzet_(yeni);
  });
}

function kuryePinSifirla(token, id, pin) {
  yoneticiKontrol_(token);
  pin = String(pin || '').trim();
  pinKontrol_(pin);
  var k = DB.tum('kuryeler').filter(function (x) { return x.id === id; })[0];
  if (!k) throw new Error('Kurye bulunamadı.');
  var tuz = rastgele_(12);
  DB.guncelle('kuryeler', id, { tuz: tuz, pinOzet: sha256_(tuz + pin), token: '', tokenT: '' });
  return true;
}

function ayarKaydet(token, a) {
  yoneticiKontrol_(token);
  a = a || {};
  if (a.sifre !== undefined && a.sifre !== '') {
    if (String(a.sifre).length < 4) throw new Error('Şifre en az 4 karakter olmalı.');
    DB.ayarYaz('sifre', String(a.sifre));
  }
  if (a.firma !== undefined) DB.ayarYaz('firma', alan_(a.firma, 60) || 'Akıllı Kurye');
  if (a.destek !== undefined) DB.ayarYaz('destek', a.destek ? (telDuzelt_(a.destek) || alan_(a.destek, 20)) : '');
  var u1 = a.uyariDk !== undefined ? tamSayi_(a.uyariDk, 5, 240, '1. uyarı') : null;
  var u2 = a.uyari2Dk !== undefined ? tamSayi_(a.uyari2Dk, 2, 239, '2. uyarı') : null;
  var u3 = a.uyari3Dk !== undefined ? tamSayi_(a.uyari3Dk, 1, 238, '3. uyarı') : null;
  var ay = ayarlar_();
  if (!((u1 || ay.uyariDk) > (u2 || ay.uyari2Dk) && (u2 || ay.uyari2Dk) > (u3 || ay.uyari3Dk))) throw new Error('Uyarı süreleri sırayla azalmalı (örneğin 45, 30, 15).');
  if (u1) DB.ayarYaz('uyariDk', u1);
  if (u2) DB.ayarYaz('uyari2Dk', u2);
  if (u3) DB.ayarYaz('uyari3Dk', u3);
  if (a.tekrarDk !== undefined) DB.ayarYaz('tekrarDk', tamSayi_(a.tekrarDk, 1, 30, 'Tekrar süresi'));
  if (a.tolerans !== undefined) DB.ayarYaz('tolerans', tamSayi_(a.tolerans, 0, 120, 'Geç kalma toleransı'));
  if (a.arama !== undefined) { if (ARAMA_MODLARI.indexOf(a.arama) < 0) throw new Error('Geçersiz arama ayarı.'); DB.ayarYaz('arama', a.arama); }
  if (a.aramaBekle !== undefined) DB.ayarYaz('aramaBekle', tamSayi_(a.aramaBekle, 0, 14, 'Arama bekleme süresi'));
  if (a.uzakMesafe !== undefined) DB.ayarYaz('uzakMesafe', tamSayi_(a.uzakMesafe, 100, 20000, 'Uzak mesafe'));
  if (a.uzakDk !== undefined) DB.ayarYaz('uzakDk', tamSayi_(a.uzakDk, 10, 240, 'Uzak kalma süresi'));
  if (a.cevapDk !== undefined) DB.ayarYaz('cevapDk', tamSayi_(a.cevapDk, 5, 120, 'Cevap süresi'));
  if (a.erkenTol !== undefined) DB.ayarYaz('erkenTol', tamSayi_(a.erkenTol, 0, 120, 'Erken çıkış toleransı'));
  if (a.otoKapatDk !== undefined) DB.ayarYaz('otoKapatDk', tamSayi_(a.otoKapatDk, 0, 240, 'Otomatik kapanış süresi'));
  if (a.otoKapatSaat !== undefined) DB.ayarYaz('otoKapatSaat', tamSayi_(a.otoKapatSaat, 2, 23, 'Vardiyasız mesai sınırı'));
  if (a.gunSaat !== undefined) DB.ayarYaz('gunSaat', tamSayi_(a.gunSaat, 1, 24, 'Kesintide bir gün'));
  if (a.pDevam !== undefined) {
    var pw = PUAN_BILESEN.map(function (b) { return tamSayi_(a[b[1]], 0, 100, 'Ağırlık'); });
    if (pw.reduce(function (x, y) { return x + y; }, 0) !== 100) throw new Error('Performans ağırlıklarının toplamı 100 olmalı.');
    PUAN_BILESEN.forEach(function (b, i) { DB.ayarYaz(b[1], pw[i]); });
  }
  // Arama hizmeti bilgileri tabloda görünmez, gizli saklanır
  [['elevenKey', 200], ['elevenAgent', 100], ['elevenNumara', 100]].forEach(function (x) {
    if (a[x[0]]) DB.gizliYaz(x[0], alan_(a[x[0]], x[1]));
  });
  if (a.elevenHat !== undefined) DB.gizliYaz('elevenHat', a.elevenHat === 'sip' ? 'sip' : 'twilio');
  if (a.aramaBaglantiSil) ['elevenKey', 'elevenAgent', 'elevenNumara'].forEach(function (x) { DB.gizliYaz(x, ''); });
  if (typeof ayarEk_ === 'function') ayarEk_(a);
  if (DB.tetikKur) DB.tetikKur();
  return true;
}

/* ================================================================== */
/* Takvim beslemesi (telefon takvimi abone olur)                       */
/* ================================================================== */
function takvimIcs_(anahtar) {
  anahtar = String(anahtar || '');
  var k = anahtar.length >= 16 ? DB.tum('kuryeler').filter(function (x) { return x.takvim === anahtar; })[0] : null;
  var ay = ayarlar_(), z = simdi_(), bugun = trTarih_(z), list = [];
  if (k && k.durum === KD.AKTIF) {
    list = DB.tum('vardiyalar').filter(function (v) { return v.kuryeId === k.id && !v.durum && v.tarih >= gunEkle_(bugun, -7) && v.tarih <= gunEkle_(bugun, 60); })
      .map(function (v) { return vardiyaOzet_(v); });
  }
  function ut(ms) { var d = new Date(ms); return d.getUTCFullYear() + iki_(d.getUTCMonth() + 1) + iki_(d.getUTCDate()) + 'T' + iki_(d.getUTCHours()) + iki_(d.getUTCMinutes()) + '00Z'; }
  function temiz(s) { return String(s || '').replace(/[\\;,]/g, ' ').replace(/[\r\n]+/g, ' '); }
  var dkler = [ay.uyariDk, ay.uyari2Dk, ay.uyari3Dk, 0].filter(function (x, i, l) { return l.indexOf(x) === i; });
  var s = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Akilli Kurye//Vardiya//TR', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH',
    'X-WR-CALNAME:' + temiz(ay.firma) + ' vardiyalarım', 'X-WR-TIMEZONE:Europe/Istanbul', 'REFRESH-INTERVAL;VALUE=DURATION:PT15M', 'X-PUBLISHED-TTL:PT15M'];
  list.forEach(function (v) {
    s.push('BEGIN:VEVENT', 'UID:' + v.id + '@akillikurye', 'DTSTAMP:' + ut(z), 'DTSTART:' + ut(v.basMs), 'DTEND:' + ut(v.bitMs),
      'SUMMARY:' + temiz(ay.firma) + ' vardiyası', 'DESCRIPTION:' + v.bas + '-' + v.bit + (v.not ? ' · ' + temiz(v.not) : ''));
    dkler.forEach(function (dk) {
      s.push('BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:' + (dk ? 'Vardiyana ' + dk + ' dk kaldı' : 'Vardiyan başlıyor'), 'TRIGGER:-PT' + dk + 'M', 'END:VALARM');
    });
    s.push('END:VEVENT');
  });
  if (typeof takvimEk_ === 'function') takvimEk_(s, k, ut, temiz, ay, z);
  s.push('END:VCALENDAR');
  return s.join('\r\n');
}

/* ================================================================== */
/* Disiplin: eksi durumların günlük kaydı                              */
/* ================================================================== */
var OLAY = {
  gelmedi: 'Vardiyaya gelmedi', gec: 'Geç giriş', erken: 'Erken çıkış (izinsiz terk)', terk: 'Vardiyayı izinsiz terk etti',
  uzak: 'Restorandan uzun süre uzak kaldı', cevapsiz: 'Vardiya uyarılarına cevap vermedi', konumyok: 'Konum paylaşmadı'
};
var OLAY_SAYILIR = 'Eksi', OLAY_SAYILMAZ = 'Sayılmaz', OLAY_UYARI = 'Uyarı';

/** Aynı olay iki kez yazılmaz (anahtar: tür + vardiya/mesai). */
function olayYaz_(o, var_) {
  var an = o.tur + '|' + (o.mesaiId || o.vardiyaId || o.tarih + o.kuryeId) + (o.ek ? '|' + o.ek : '');
  var mevcut = var_ || {};
  if (!var_) DB.tum('olaylar').forEach(function (x) { mevcut[x.anahtar] = x; });
  if (mevcut[an]) return mevcut[an];
  var z = simdi_();
  var kayit = { id: yeniId_('O'), anahtar: an, tarih: o.tarih || trTarih_(z), zaman: trZaman_(z), kuryeId: o.kuryeId, kurye: o.kurye, tur: o.tur,
    baslik: OLAY[o.tur] || o.tur, aciklama: alan_(o.aciklama, 300), dakika: Math.max(0, Math.round(sayi_(o.dakika))), vardiyaId: o.vardiyaId || '', mesaiId: o.mesaiId || '',
    durum: o.durum || OLAY_SAYILIR, not: '', restoran: o.restoran || '' };
  DB.ekle('olaylar', kayit);
  mevcut[an] = kayit;
  if (typeof cezaUygula_ === 'function') cezaUygula_(kayit);
  return kayit;
}
function olayOzet_(o) {
  return { id: o.id, tarih: o.tarih, zaman: o.zaman, kuryeId: o.kuryeId, kurye: o.kurye, tur: o.tur, baslik: o.baslik, aciklama: o.aciklama,
    dakika: sayi_(o.dakika), vardiyaId: o.vardiyaId, mesaiId: o.mesaiId, durum: o.durum, not: o.not || '',
    restoran: o.restoran || '', ciddiyet: o.ciddiyet || '', islem: o.islem || '', kesinti: o.kesinti || '', kesintiSaat: sayi_(o.kesintiSaat), kesintiTL: sayi_(o.kesintiTL),
    cezaAd: o.cezaAd || '', sefer: sayi_(o.sefer), takip: o.takip || '', takipTarih: o.takipTarih || '', kapandi: o.kapandi || '' };
}

/** Kurye mesaideyken konumunu gönderir (uygulama açıkken birkaç dakikada bir). */
function konumGonder(token, konum) {
  var k = aktifKurye_(token);
  if (!konumVar_(konum)) return { tamam: false };
  return kilitle_(function () {
    var m = DB.tum('mesailer').filter(function (x) { return x.kuryeId === k.id && x.durum === MD.ACIK; })[0];
    if (!m) return { tamam: false };
    var z = simdi_(), ay = ayarlar_(), r = m.restoranId ? restoranHaritasi_()[m.restoranId] : null;
    var d = { sonKonum: konumMetni_(konum), sonKonumZaman: trZaman_(z) };
    if (r) {
      var mesafe = Math.round(mesafe_(konum.lat, konum.lng, sayi_(r.enlem), sayi_(r.boylam)));
      d.sonMesafe = String(mesafe);
      if (mesafe > ay.uzakMesafe) { if (!m.uzakBas) d.uzakBas = trZaman_(z); }
      else if (m.uzakBas) {
        d.uzakBas = '';
        if (m.terkUyari && !m.terkCevap) d.terkCevap = trZaman_(z) + ' döndü';
      }
    }
    DB.guncelle('mesailer', m.id, d);
    return { tamam: true, mesafe: d.sonMesafe ? +d.sonMesafe : null };
  });
}

/** Kurye "uzun süredir uzaktasın" uyarısına cevap verir: teslimat | donuyor */
function uzakCevap(token, tip) {
  var k = aktifKurye_(token);
  return kilitle_(function () {
    var m = DB.tum('mesailer').filter(function (x) { return x.kuryeId === k.id && x.durum === MD.ACIK; })[0];
    if (!m || !m.terkUyari) return false;
    var z = trZaman_(simdi_());
    // Cevap verince süre yeniden başlar: uzak kalmaya devam ederse bir süre sonra yeniden sorulur
    DB.guncelle('mesailer', m.id, { terkCevap: z + (tip === 'donuyor' ? ' dönüyorum' : ' teslimattayım'), terkUyari: '', uzakBas: m.uzakBas ? z : '' });
    var ol = DB.tum('olaylar').filter(function (o) { return o.tur === 'uzak' && o.mesaiId === m.id; });
    ol.forEach(function (o) { if (o.aciklama.indexOf('Cevap:') < 0) DB.guncelle('olaylar', o.id, { aciklama: alan_(o.aciklama + ' Cevap: ' + (tip === 'donuyor' ? 'Restorana dönüyorum' : 'Teslimattayım') + ' (' + z.slice(11) + ')', 300) }); });
    return true;
  });
}

/**
 * Zamanlayıcı (5 dk) ve her istekte: gelmeyenler, cevapsızlar, uzun süre uzak kalanlar ve izinsiz terk.
 * Kural: restorandan uzakMesafe'den (1 km) fazla uzakta uzakDk (45 dk) kalan kurye uyarılır; uyarıya cevapDk (15 dk)
 * içinde cevap vermez, hâlâ uzaktaysa ve restorana yaklaşmıyorsa "vardiyayı izinsiz terk etti" yazılır.
 */
function disiplinDenetim_() {
  var ay = ayarlar_(), z = simdi_();
  return kilitle_(function () {
    var bugun = trTarih_(z), kur = kuryeHaritasi_(), var_ = {}, n = 0, bagli = {};
    DB.tum('olaylar').forEach(function (x) { var_[x.anahtar] = x; });
    var mes = DB.tum('mesailer');
    mes.forEach(function (m) { if (m.vardiyaId) bagli[m.vardiyaId] = m; });
    // Onay adımı yok: paket sayısı yazılmış her biten mesai onaylı sayılır (eski bekleyenler de)
    mes.forEach(function (m) {
      if (m.durum !== MD.BEKLIYOR || m.paketBekliyor === 'Evet') return;
      var od = { durum: MD.ONAY, onayZamani: trZaman_(z) };
      hesapla_(m, od);
      DB.guncelle('mesailer', m.id, od);
      m.durum = MD.ONAY;
    });
    // Vardiyalar: gelmedi ve uyarılara cevapsız
    DB.tum('vardiyalar').forEach(function (v) {
      if (v.tarih < gunEkle_(bugun, -2) || v.tarih > bugun || !v.kuryeId || v.durum) return;
      var o = vardiyaOzet_(v), k = kur[v.kuryeId];
      if (!k || o.basMs > z) return;
      var aramalar = aramaListe_(v.aramalar), gelemiyor = aramalar.some(function (a) { return a.cevap === 'gelemiyor'; });
      var olusturma = v.olusturma ? zamanMs_(v.olusturma) : 0;
      if (!v.gordu && !v.geliyor && !v.vardi && (!olusturma || o.basMs - olusturma >= ay.uyariDk * 60000) && (!bagli[v.id] || zamanMs_(bagli[v.id].giris) > o.basMs)) {
        if (z - o.basMs >= ay.tolerans * 60000 || bagli[v.id]) {
          olayYaz_({ tur: 'cevapsiz', tarih: v.tarih, kuryeId: v.kuryeId, kurye: v.kurye, vardiyaId: v.id, aciklama: v.bas + '–' + v.bit + ' vardiyası için "Gördüm / Geliyorum / Vardım" demedi.', durum: OLAY_UYARI }, var_);
        }
      }
      if (!bagli[v.id] && o.bitMs < z) {
        olayYaz_({ tur: 'gelmedi', tarih: v.tarih, kuryeId: v.kuryeId, kurye: v.kurye, vardiyaId: v.id,
          aciklama: v.bas + '–' + v.bit + (v.restoran ? ' · ' + v.restoran : '') + (gelemiyor ? ' · Telefonda gelemeyeceğini söyledi.' : ''), dakika: Math.round((o.bitMs - o.basMs) / 60000) }, var_);
      }
    });
    // Açık mesailer: otomatik kapanış, uzak kalma ve terk
    var vh = {};
    DB.tum('vardiyalar').forEach(function (v) { vh[v.id] = v; });
    mes.forEach(function (m) {
      if (m.durum !== MD.ACIK) return;
      var d = {}, gm = zamanMs_(m.giris), vo = m.vardiyaId && vh[m.vardiyaId] ? vardiyaOzet_(vh[m.vardiyaId]) : null;
      if (z >= otoKapanisMs_(m, ay, vh)) {
        // Kurye mesaiyi bitirmeyi unuttu: çıkış vardiya bitişi (vardiyasızsa üst sınır) yazılır, paket sayısı sonradan girilir
        var cMs = vo ? Math.max(vo.bitMs, gm) : gm + (sayi_(ay.otoKapatSaat) || 12) * 3600000;
        var dk = { cikis: trZaman_(cMs), sure: Math.max(0, Math.round((cMs - gm) / 60000)), durum: MD.BEKLIYOR, otoKapandi: trZaman_(z), paketBekliyor: 'Evet',
          bildirilenPaket: 0, paket: 0, bildirilenCift: 0, cift: 0 };
        hesapla_(m, dk);
        DB.guncelle('mesailer', m.id, dk);
        olayYaz_({ tur: 'unuttu', tarih: m.tarih, kuryeId: m.kuryeId, kurye: m.kurye, mesaiId: m.id, vardiyaId: m.vardiyaId, restoran: m.restoran, durum: OLAY_UYARI,
          aciklama: 'Mesaiyi bitirmedi; ' + trSaat_(z) + '\'de otomatik kapandı, çıkış ' + dk.cikis.slice(11) + ' yazıldı.' }, var_);
        return;
      }
      if (vo && z > vo.bitMs) return; // vardiya bitti: uzaklık ve terk denetimi yapılmaz
      if (m.restoranId) {
        var sonKonum = m.sonKonumZaman ? zamanMs_(m.sonKonumZaman) : gm;
        if (z - sonKonum >= ay.uzakDk * 60000 && z - gm >= ay.uzakDk * 60000) {
          olayYaz_({ tur: 'konumyok', tarih: m.tarih, kuryeId: m.kuryeId, kurye: m.kurye, mesaiId: m.id, vardiyaId: m.vardiyaId,
            aciklama: (m.sonKonumZaman ? 'Son konum ' + m.sonKonumZaman.slice(11) + '. ' : 'Mesai boyunca konum gelmedi. ') + 'Uygulama kapalı ya da konum izni yok.', durum: OLAY_UYARI }, var_);
        }
        var uzakMs = m.uzakBas ? z - zamanMs_(m.uzakBas) : 0;
        if (m.uzakBas && !m.terkUyari && !m.terkZaman && uzakMs >= ay.uzakDk * 60000) {
          d.terkUyari = trZaman_(z); d.terkCevap = ''; d.uyariMesafe = m.sonMesafe || '';
          olayYaz_({ tur: 'uzak', tarih: m.tarih, kuryeId: m.kuryeId, kurye: m.kurye, mesaiId: m.id, ek: m.uzakBas, vardiyaId: m.vardiyaId,
            aciklama: Math.round(uzakMs / 60000) + ' dk restorandan uzak (' + mesafeMetni_(sayi_(m.sonMesafe)) + '). Kurye uyarıldı.', dakika: uzakMs / 60000, durum: OLAY_UYARI }, var_);
        }
        if (m.terkUyari && !m.terkCevap && !m.terkZaman && z - zamanMs_(m.terkUyari) >= ay.cevapDk * 60000) {
          var simdiM = sayi_(m.sonMesafe), uyariM = sayi_(m.uyariMesafe), yaklasmiyor = !m.uyariMesafe || simdiM >= uyariM - 200;
          // Terk için uyarıdan SONRA gelmiş bir konum gerekir: konum gelmiyorsa (uygulama kapalı) eski konuma bakıp terk yazılmaz, "konum yok" uyarısı kalır
          var tazeKonum = m.sonKonumZaman && zamanMs_(m.sonKonumZaman) > zamanMs_(m.terkUyari);
          if (simdiM > ay.uzakMesafe && yaklasmiyor && tazeKonum) {
            d.terkZaman = trZaman_(z);
            olayYaz_({ tur: 'terk', tarih: m.tarih, kuryeId: m.kuryeId, kurye: m.kurye, mesaiId: m.id, vardiyaId: m.vardiyaId,
              aciklama: 'Uyarıya ' + ay.cevapDk + ' dk cevap vermedi, restorana ' + mesafeMetni_(simdiM) + ' uzakta ve yaklaşmıyor. Uzaklaşma: ' + (m.uzakBas || '').slice(11) + '.',
              dakika: m.uzakBas ? (z - zamanMs_(m.uzakBas)) / 60000 : 0 }, var_);
            n++;
          }
        }
      }
      if (Object.keys(d).length) DB.guncelle('mesailer', m.id, d);
    });
    return { olay: n };
  });
}

function olayListe(token, bas, bit) {
  yoneticiKontrol_(token);
  var a = aralik_(bas, bit);
  return { bas: a.bas, bit: a.bit, olaylar: DB.tum('olaylar').filter(function (o) { return o.tarih >= a.bas && o.tarih <= a.bit; })
    .map(olayOzet_).sort(function (x, y) { return x.zaman < y.zaman ? 1 : -1; }) };
}
/** Yönetici bir eksiyi saymayabilir (ör. erken çıkışa izin verdi) ya da geri sayabilir. */
function olayGuncelle(token, id, g) {
  yoneticiKontrol_(token);
  return kilitle_(function () {
    var o = DB.tum('olaylar').filter(function (x) { return x.id === id; })[0];
    if (!o) throw new Error('Kayıt bulunamadı.');
    g = g || {};
    var d = {};
    if (g.durum !== undefined) {
      if ([OLAY_SAYILIR, OLAY_SAYILMAZ, OLAY_UYARI].indexOf(g.durum) < 0) throw new Error('Geçersiz durum.');
      d.durum = g.durum;
      if (o.tur === 'erken') d.baslik = g.durum === OLAY_SAYILMAZ ? 'Erken çıkış (izinli)' : OLAY.erken;
    }
    if (g.not !== undefined) d.not = alan_(g.not, 200);
    return olayOzet_(DB.guncelle('olaylar', id, d));
  });
}

/* ================================================================== */
/* Performans puanı (10 üzerinden)                                     */
/* ================================================================== */
var PUAN_BILESEN = [['devam', 'pDevam'], ['dakiklik', 'pDakik'], ['disiplin', 'pDisiplin'], ['iletisim', 'pIletisim'], ['verim', 'pVerim']];
/** Puanlar 10 üzerinden, bir ondalıkla (ör. 9.4) */
function seviye_(p) { return p === null ? '' : p >= 9 ? 'Mükemmel' : p >= 7.5 ? 'İyi' : p >= 6 ? 'Orta' : 'Zayıf'; }

/**
 * Bir tarih aralığı için kurye puanları.
 * devam: biten vardiyalardan kaçına geldi (her gelmeme ayrıca -10) · dakiklik: tolerans üstü her geç dakika 4 puan düşer
 * disiplin: her izinsiz terk / izinsiz erken çıkış 30, her uzak kalma ya da konum uyarısı 8 puan düşer
 * iletişim: "Gördüm / Geliyorum / Vardım" uyarılarına cevap oranı · verim: paket/saat, takım ortalaması = 80 puan
 */
function performansHesapla_(bas, bit, sadece, takimPs) {
  var ay = ayarlar_(), z = simdi_();
  var vardiyalar = DB.tum('vardiyalar').filter(function (v) { return v.kuryeId && v.durum !== 'İzinli' && v.durum !== 'İptal' && v.kaynak !== 'Arşiv' && v.tarih >= bas && v.tarih <= bit && (!sadece || v.kuryeId === sadece); });
  var tumMes = DB.tum('mesailer'), mesaiVardiya = {};
  tumMes.forEach(function (m) { if (m.vardiyaId && m.durum !== MD.RED) mesaiVardiya[m.vardiyaId] = m; });
  var mes = tumMes.filter(function (m) { return m.tarih >= bas && m.tarih <= bit && m.durum !== MD.RED && m.durum !== MD.ACIK; });
  var ol = DB.tum('olaylar').filter(function (o) { return o.tarih >= bas && o.tarih <= bit && o.durum !== OLAY_SAYILMAZ; });
  var g = {};
  function kayit(id, ad) {
    return g[id] = g[id] || { id: id, ad: ad, planli: 0, gelinen: 0, gecSayisi: 0, gecDk: 0, dakikToplam: 0, dakikN: 0, terk: 0, uyari: 0,
      asama: 0, asamaN: 0, paket: 0, sureDk: 0 };
  }
  vardiyalar.forEach(function (v) {
    var o = vardiyaOzet_(v), m = mesaiVardiya[v.id];
    if (o.basMs > z) return;
    if (o.bitMs > z && !m) return; // devam eden vardiya: henüz gelmedi sayılmaz
    var x = kayit(v.kuryeId, v.kurye);
    x.planli++;
    if (m) {
      x.gelinen++;
      var gec = sayi_(m.gecikme);
      if (gec > ay.tolerans) { x.gecSayisi++; x.gecDk += gec; }
      x.dakikToplam += gec <= ay.tolerans ? 100 : Math.max(0, 100 - (gec - ay.tolerans) * 4); x.dakikN++;
    }
    var olusturma = v.olusturma ? zamanMs_(v.olusturma) : 0;
    if (!olusturma || o.basMs - olusturma >= ay.uyariDk * 60000) {
      var a = v.vardi ? 3 : v.geliyor ? 2 : v.gordu ? 1 : 0;
      if (m && zamanMs_(m.giris) <= o.basMs - ay.uyari3Dk * 60000) a = 3; // erkenden gelip başladıysa tam puan
      x.asama += a; x.asamaN += 3;
    }
  });
  mes.forEach(function (m) {
    var x = kayit(m.kuryeId, m.kurye);
    if (m.paketBekliyor === 'Evet') return;
    x.paket += sayi_(m.paket) + sayi_(m.cift); x.sureDk += sayi_(m.sure);
  });
  ol.forEach(function (o) {
    var x = kayit(o.kuryeId, o.kurye);
    if (o.durum === OLAY_SAYILIR && (o.tur === 'terk' || o.tur === 'erken')) x.terk++;
    else if (o.durum === OLAY_UYARI && (o.tur === 'uzak' || o.tur === 'konumyok')) x.uyari++;
  });
  // Takım verimi (en az 1 saat çalışanlar)
  if (takimPs === undefined) {
    var tp = 0, ts = 0;
    Object.keys(g).forEach(function (id) { if (g[id].sureDk >= 60) { tp += g[id].paket; ts += g[id].sureDk; } });
    takimPs = ts ? tp / (ts / 60) : 0;
  }
  var agirlik = {};
  PUAN_BILESEN.forEach(function (b) { agirlik[b[0]] = sayi_(ay[b[1]]); });
  var kuryeler = kuryeHaritasi_();
  return { takimPs: takimPs, liste: Object.keys(g).map(function (id) {
    var x = g[id], b = {};
    var veriVar = x.planli > 0 || x.sureDk > 0;
    b.devam = x.planli ? Math.max(0, Math.round(x.gelinen / x.planli * 100 - 10 * (x.planli - x.gelinen))) : null; // her gelmeme ayrıca 10 puan
    b.dakiklik = x.dakikN ? Math.round(x.dakikToplam / x.dakikN) : null;
    b.disiplin = veriVar ? Math.max(0, 100 - 30 * x.terk - 8 * x.uyari) : null;
    b.iletisim = x.asamaN ? Math.round(x.asama / x.asamaN * 100) : null;
    var ps = x.sureDk >= 30 ? x.paket / (x.sureDk / 60) : null;
    b.verim = ps !== null && takimPs > 0 ? Math.round(Math.max(0, Math.min(100, 80 * ps / takimPs))) : null;
    var top = 0, w = 0;
    PUAN_BILESEN.forEach(function (bb) { if (b[bb[0]] !== null && agirlik[bb[0]] > 0) { top += b[bb[0]] * agirlik[bb[0]]; w += agirlik[bb[0]]; } });
    var puan = w ? Math.round(top / w) / 10 : null; // 10 üzerinden
    PUAN_BILESEN.forEach(function (bb) { if (b[bb[0]] !== null) b[bb[0]] = Math.round(b[bb[0]]) / 10; });
    var k = kuryeler[id];
    return { id: id, ad: k ? k.ad : x.ad, durum: k ? k.durum : '', puan: puan, seviye: seviye_(puan), bilesen: b,
      detay: { planli: x.planli, gelinen: x.gelinen, gelmedi: x.planli - x.gelinen, gecSayisi: x.gecSayisi, gecDk: x.gecDk, terk: x.terk, uyari: x.uyari,
        cevapOrani: x.asamaN ? Math.round(x.asama / x.asamaN * 100) : null, paket: x.paket, sureDk: x.sureDk,
        paketSaat: ps === null ? null : Math.round(ps * 10) / 10, takimPaketSaat: Math.round(takimPs * 10) / 10 } };
  }) };
}
function performansAralik_(bas, bit, sadece) {
  var a = aralik_(bas, bit, 400), gun = gunFarki_(a.bas, a.bit) + 1;
  var simdiki = performansHesapla_(a.bas, a.bit);
  var onceki = performansHesapla_(gunEkle_(a.bas, -gun), gunEkle_(a.bas, -1));
  var oh = {};
  onceki.liste.forEach(function (x) { oh[x.id] = x.puan; });
  var liste = simdiki.liste.filter(function (x) { return x.puan !== null && x.durum !== KD.PASIF; })
    .sort(function (x, y) { return y.puan - x.puan || x.ad.localeCompare(y.ad, 'tr'); });
  liste.forEach(function (x, i) { x.sira = i + 1; x.onceki = oh[x.id] === undefined ? null : oh[x.id]; });
  var ort = liste.length ? Math.round(liste.reduce(function (s, x) { return s + x.puan; }, 0) / liste.length * 10) / 10 : null;
  var sonuc = { bas: a.bas, bit: a.bit, kuryeler: liste, takim: { ortalama: ort, kurye: liste.length, paketSaat: Math.round(simdiki.takimPs * 10) / 10 } };
  if (sadece) {
    sonuc.kurye = liste.filter(function (x) { return x.id === sadece; })[0] || null;
    // Günlük puan (en çok 31 gün), verim takımın aralık ortalamasına göre
    var gunluk = [], t = gun > 31 ? gunEkle_(a.bit, -30) : a.bas;
    for (; t <= a.bit; t = gunEkle_(t, 1)) {
      var p = performansHesapla_(t, t, sadece, simdiki.takimPs).liste.filter(function (x) { return x.id === sadece; })[0];
      gunluk.push({ tarih: t, puan: p ? p.puan : null });
    }
    sonuc.gunluk = gunluk;
  }
  return sonuc;
}
function performansListe(token, bas, bit) { yoneticiKontrol_(token); return performansAralik_(bas, bit); }
function performansDetay(token, kuryeId, bas, bit) { yoneticiKontrol_(token); return performansAralik_(bas, bit, kuryeId); }
function kuryePerformans(token, bas, bit) {
  var k = aktifKurye_(token), r = performansAralik_(bas, bit, k.id);
  return { bas: r.bas, bit: r.bit, kurye: r.kurye, gunluk: r.gunluk, toplam: r.takim.kurye, takimOrtalama: r.takim.ortalama };
}

/* ================================================================== */
/* Otomatik arama                                                      */
/* ================================================================== */
function aramaHazir_() { return !!(DB.gizli('elevenKey') && DB.gizli('elevenAgent') && DB.gizli('elevenNumara')); }
function asamalar_(ay) {
  return [{ k: 'gordu', dk: ay.uyariDk }, { k: 'geliyor', dk: ay.uyari2Dk }, { k: 'vardi', dk: ay.uyari3Dk }];
}
function asamaOnayli_(v, k) {
  for (var i = ASAMA_SIRA.indexOf(k); i >= 0 && i < ASAMA_SIRA.length; i++) if (v[ASAMA_SIRA[i]]) return true;
  return false;
}
function aramaListe_(s) { try { var l = JSON.parse(s || '[]'); return Array.isArray(l) ? l : []; } catch (e) { return []; } }

/**
 * Zamanlayıcı her 5 dakikada bir çalıştırır: vardiyası yaklaşan ve uyarıya cevap vermeyen kuryeyi arar,
 * önceki aramaların cevaplarını (gördüm / geliyorum / vardım / gelemiyorum) toplar.
 */
function aramaKontrol_() {
  var ay = ayarlar_(), z = simdi_();
  return kilitle_(function () {
    var bugun = trTarih_(z), bagli = {}, kur = kuryeHaritasi_(), as = asamalar_(ay), n = 0, hazir = aramaHazir_();
    DB.tum('mesailer').forEach(function (m) { if (m.vardiyaId) bagli[m.vardiyaId] = 1; });
    DB.tum('vardiyalar').forEach(function (v) {
      if (v.tarih < gunEkle_(bugun, -1) || v.tarih > gunEkle_(bugun, 1) || !v.kuryeId || v.durum) return;
      var o = vardiyaOzet_(v), dk = (o.basMs - z) / 60000, kayit = aramaListe_(v.aramalar), d = {}, degisti = false;
      // Önceki aramaların sonucu
      kayit.forEach(function (a) {
        if (!a.c || a.bitti || !DB.aramaSonuc) return;
        var s = DB.aramaSonuc(a.c);
        if (!s) return;
        a.bitti = 1; a.s = s.durum; if (s.cevap) a.cevap = s.cevap; if (s.not) a.not = s.not; degisti = true;
        if (ASAMA_SIRA.indexOf(s.cevap) >= 0 && !v[s.cevap]) d[s.cevap] = trZaman_(z) + ' telefon';
      });
      var aramaVar = ay.arama !== 'Kapalı' && !bagli[v.id] && o.bitMs > z && dk <= ay.uyariDk && dk > -60;
      if (aramaVar) {
        var kod = null, gecen = 0;
        if (dk <= -ay.tolerans) { kod = 'basla'; gecen = -dk; }
        else if (dk > 0) {
          as.forEach(function (s) { if (dk <= s.dk) { kod = s.k; gecen = s.dk - dk; } });
          if (kod && (asamaOnayli_(v, kod) || d[kod])) kod = null;
        }
        if (kod && !kayit.some(function (a) { return a.a === kod; }) && (ay.arama === 'Her uyarıda' || gecen >= ay.aramaBekle)) {
          var k = kur[v.kuryeId];
          if (k && k.tel) {
            var sonuc = hazir && DB.arama ? DB.arama(k, o, kod, Math.max(0, Math.round(dk)), ay) : null;
            kayit.push({ a: kod, z: trSaat_(z), c: (sonuc && sonuc.id) || '', s: !sonuc ? (DB.arama && DB.arama.onizleme ? 'arandı (önizleme)' : 'arama bağlantısı yok') : sonuc.hata ? 'hata: ' + sonuc.hata : 'arandı' });
            if (sonuc && !sonuc.id) kayit[kayit.length - 1].bitti = 1;
            degisti = true; n++;
          }
        }
      }
      if (degisti) d.aramalar = JSON.stringify(kayit.slice(-10));
      if (Object.keys(d).length) DB.guncelle('vardiyalar', v.id, d);
    });
    return { arama: n };
  });
}

function testArama(token, kuryeId) {
  yoneticiKontrol_(token);
  var k = kuryeHaritasi_()[kuryeId];
  if (!k) throw new Error('Kurye bulunamadı.');
  var z = simdi_() + 30 * 60000, ay = ayarlar_();
  var v = { bas: trSaat_(z), bit: trSaat_(z + 8 * 3600000), tarih: trTarih_(z) };
  if (DB.arama && DB.arama.onizleme) return { mesaj: 'Önizlemede gerçek arama yapılmaz. Kurulumda ' + telGoster_(k.tel) + ' aranır.' };
  if (!aramaHazir_()) throw new Error('Önce arama bağlantısı bilgilerini kaydet.');
  var r = DB.arama(k, v, 'test', 30, ay);
  if (r.hata) throw new Error('Arama başlatılamadı: ' + r.hata);
  return { mesaj: telGoster_(k.tel) + ' aranıyor.' };
}
function telGoster_(t) { return t.slice(0, 4) + ' ' + t.slice(4, 7) + ' ' + t.slice(7, 9) + ' ' + t.slice(9); }

/* ================================================================== */
/* Yardımcılar                                                         */
/* ================================================================== */
function ayarlar_() {
  var ham = DB.ayar(), o = {};
  AYAR_TANIM.forEach(function (t) {
    var v = ham[t[0]];
    o[t[0]] = (v === undefined || v === null || v === '') ? t[2] : v;
    if (typeof t[2] === 'number') o[t[0]] = (o[t[0]] === 0 || o[t[0]] === '0') ? 0 : (sayi_(o[t[0]]) || t[2]);
  });
  return o;
}
function acikAyar_(ay) { return { firma: ay.firma, destek: ay.destek, uyariDk: ay.uyariDk, uyari2Dk: ay.uyari2Dk, uyari3Dk: ay.uyari3Dk, tekrarDk: ay.tekrarDk, tolerans: ay.tolerans,
  uzakMesafe: ay.uzakMesafe, uzakDk: ay.uzakDk, cevapDk: ay.cevapDk, erkenTol: ay.erkenTol, otoKapatDk: ay.otoKapatDk, otoKapatSaat: ay.otoKapatSaat, gunSaat: ay.gunSaat,
  pDevam: ay.pDevam, pDakik: ay.pDakik, pDisiplin: ay.pDisiplin, pIletisim: ay.pIletisim, pVerim: ay.pVerim }; }
function yeniVardiya_(k, t, bas, bit, not, z, r) {
  return { id: yeniId_('V'), kuryeId: k.id, kurye: k.ad, tarih: t, bas: bas, bit: bit, restoranId: r ? r.id : '', restoran: r ? r.ad : '', not: not || '',
    gordu: '', geliyor: '', vardi: '', aramalar: '', olusturma: z };
}

/* --- Restoranlar --- */
function restoranHaritasi_() { var h = {}; DB.tum('restoranlar').forEach(function (r) { h[r.id] = r; }); return h; }
function restoranBul_(id) {
  if (!id) return null;
  var r = restoranHaritasi_()[id];
  if (!r || r.durum === 'Pasif') throw new Error('Restoran bulunamadı.');
  return r;
}
function restoranOzet_(r) {
  var o = { id: r.id, ad: r.ad, adres: r.adres || '', enlem: sayi_(r.enlem), boylam: sayi_(r.boylam), yaricap: sayi_(r.yaricap) || 10, durum: r.durum || 'Aktif', not: r.not || '',
    ciftPaket: r.ciftPaket === 'Evet', ciftKm: sayi_(r.ciftKm) };
  return typeof restoranOzetEk_ === 'function' ? restoranOzetEk_(r, o) : o;
}
/** İki konum arası mesafe (metre) */
function mesafe_(a1, o1, a2, o2) {
  var R = 6371000, r = Math.PI / 180, da = (a2 - a1) * r, dO = (o2 - o1) * r;
  var x = Math.sin(da / 2) * Math.sin(da / 2) + Math.cos(a1 * r) * Math.cos(a2 * r) * Math.sin(dO / 2) * Math.sin(dO / 2);
  return 2 * R * Math.atan2(Math.sqrt(x), Math.sqrt(1 - x));
}
function mesafeMetni_(m) { return m >= 1000 ? (Math.round(m / 100) / 10).toString().replace('.', ',') + ' km' : Math.round(m) + ' m'; }
function restoranKaydet(token, f) {
  yoneticiKontrol_(token);
  return kilitle_(function () {
    f = f || {};
    var var_ = f.id ? DB.tum('restoranlar').filter(function (x) { return x.id === f.id; })[0] : null;
    if (f.id && !var_) throw new Error('Restoran bulunamadı.');
    if (f.sil) {
      DB.guncelle('restoranlar', var_.id, { durum: 'Pasif' });
      return true;
    }
    var ad = alan_(f.ad, 80), adres = alan_(f.adres, 250), lat = sayi_(f.enlem), lng = sayi_(f.boylam);
    if (ad.length < 2) throw new Error('Restoran adını yaz.');
    if (!lat || !lng || lat < -90 || lat > 90 || lng < -180 || lng > 180) throw new Error('Restoranın konumunu gir (örnek: 41.0123, 28.9876).');
    var yaricap = f.yaricap === undefined || f.yaricap === '' ? 10 : tamSayi_(f.yaricap, 5, 1000, 'Giriş mesafesi');
    var adCakisma = DB.tum('restoranlar').some(function (x) { return x.durum !== 'Pasif' && x.ad.toLocaleLowerCase('tr') === ad.toLocaleLowerCase('tr') && (!var_ || x.id !== var_.id); });
    if (adCakisma) throw new Error('Bu isimde bir restoran zaten var.');
    var cift = f.ciftPaket === true || f.ciftPaket === 'Evet';
    var ciftKm = cift ? (f.ciftKm === undefined || f.ciftKm === '' ? 5 : tamSayi_(f.ciftKm, 1, 100, 'Çift paket mesafesi')) : (var_ ? sayi_(var_.ciftKm) : 0);
    var d = { ad: ad, adres: adres, enlem: Math.round(lat * 1e6) / 1e6, boylam: Math.round(lng * 1e6) / 1e6, yaricap: yaricap, not: alan_(f.not, 200), durum: 'Aktif',
      ciftPaket: cift ? 'Evet' : '', ciftKm: ciftKm };
    if (typeof restoranEk_ === 'function') restoranEk_(f, d);
    if (!var_) {
      d.id = yeniId_('R'); d.olusturma = trZaman_(simdi_());
      DB.ekle('restoranlar', d);
      return restoranOzet_(d);
    }
    var yeni = DB.guncelle('restoranlar', var_.id, d);
    if (d.ad !== var_.ad) DB.tum('vardiyalar').forEach(function (v) { if (v.restoranId === var_.id) DB.guncelle('vardiyalar', v.id, { restoran: d.ad }); });
    return restoranOzet_(yeni);
  });
}
/** Adresten konum bulur (sunucuda Google Haritalar ile). */
function adresBul(token, adres) {
  yoneticiKontrol_(token);
  adres = alan_(adres, 250);
  if (adres.length < 5) throw new Error('Önce adresi yaz.');
  if (!DB.adresBul) throw new Error('Önizlemede adresten konum bulunamaz. Konumu Google Haritalar\'dan kopyalayıp yapıştır.');
  var r = DB.adresBul(adres);
  if (!r) throw new Error('Adres bulunamadı. Konumu Google Haritalar\'dan kopyalayıp yapıştır.');
  return r;
}

function kuryeBul_(token) {
  if (!token) throw new Error('OTURUM');
  var k = DB.tum('kuryeler').filter(function (x) { return x.token && x.token === token; })[0];
  if (!k) throw new Error('OTURUM');
  if (k.durum === KD.PASIF) throw new Error('OTURUM');
  return k;
}
function aktifKurye_(token) {
  var k = kuryeBul_(token);
  if (k.durum !== KD.AKTIF) throw new Error('Hesabın henüz onaylanmadı.');
  return k;
}
function yoneticiOturumlar_() { try { return JSON.parse(DB.gizli('yoneticiOturum') || '[]') || []; } catch (e) { return []; } }
function yoneticiKontrol_(token) {
  var z = simdi_();
  if (!token || !yoneticiOturumlar_().some(function (o) { return o.t === token && z - o.z < 60 * 86400000; })) throw new Error('OTURUM');
}
function kuryeHaritasi_() { var h = {}; DB.tum('kuryeler').forEach(function (k) { h[k.id] = k; }); return h; }

function kuryeOzet_(k) {
  var o = { id: k.id, ad: k.ad, tel: k.tel, tel2: k.tel2 || '', arac: k.arac, plaka: k.plaka || '', adres: k.adres || '', durum: k.durum, saatlik: sayi_(k.saatlik), paketUcret: sayi_(k.paketUcret), kayit: k.kayit, not: k.not || '' };
  return typeof kuryeOzetEk_ === 'function' ? kuryeOzetEk_(k, o) : o;
}
function vardiyaOzet_(v, m, yonetim) {
  var basMs = zamanMs_(v.tarih + ' ' + v.bas), bitMs = zamanMs_(v.tarih + ' ' + v.bit);
  if (bitMs <= basMs) bitMs += 86400000;
  var o = { id: v.id, tarih: v.tarih, bas: v.bas, bit: v.bit, basMs: basMs, bitMs: bitMs, not: v.not || '', restoranId: v.restoranId || '', restoran: v.restoran || '',
    gordu: v.gordu || '', geliyor: v.geliyor || '', vardi: v.vardi || '', durum: v.durum || '', kaynak: v.kaynak || '' };
  if (yonetim) { o.kuryeId = v.kuryeId; o.kurye = v.kurye; o.aramalar = aramaListe_(v.aramalar); }
  if (m) o.mesai = { id: m.id, durum: m.durum, giris: m.giris.slice(11), cikis: m.cikis ? m.cikis.slice(11) : '', gecikme: sayi_(m.gecikme) };
  return o;
}
function mesaiOzet_(m, yonetim) {
  var o = { id: m.id, tarih: m.tarih, giris: m.giris, cikis: m.cikis, girisMs: zamanMs_(m.giris), cikisMs: m.cikis ? zamanMs_(m.cikis) : 0,
    sure: sayi_(m.sure), paket: sayi_(m.paket), bildirilenPaket: sayi_(m.bildirilenPaket), saatlik: sayi_(m.saatlik), paketUcret: sayi_(m.paketUcret),
    saatKazanc: sayi_(m.saatKazanc), paketKazanc: sayi_(m.paketKazanc), toplam: sayi_(m.toplam), durum: m.durum, odeme: m.odeme || OD.YOK,
    vardiya: m.vardiya || '', restoran: m.restoran || '', girisMesafe: m.girisMesafe === '' || m.girisMesafe === undefined ? null : sayi_(m.girisMesafe),
    gecikme: sayi_(m.gecikme), kuryeNot: m.kuryeNot || '', not: m.not || '',
    sonMesafe: m.sonMesafe === '' || m.sonMesafe === undefined ? null : sayi_(m.sonMesafe), sonKonumZaman: m.sonKonumZaman || '',
    uzakBas: m.uzakBas || '', terkUyari: m.terkUyari || '', terkCevap: m.terkCevap || '', terkZaman: m.terkZaman || '', erkenNeden: m.erkenNeden || '',
    restoranId: m.restoranId || '', cift: sayi_(m.cift), bildirilenCift: sayi_(m.bildirilenCift), otoKapandi: m.otoKapandi || '', paketBekliyor: m.paketBekliyor === 'Evet' };
  if (yonetim) { o.kuryeId = m.kuryeId; o.kurye = m.kurye; o.vardiyaId = m.vardiyaId || ''; o.girisKonum = m.girisKonum || ''; o.onayZamani = m.onayZamani || ''; o.odemeZamani = m.odemeZamani || ''; }
  return o;
}
/** Kazancı yeniden hesaplar; d (değişiklikler) nesnesine yazar. */
function hesapla_(m, d) {
  function al(x) { return d[x] !== undefined ? d[x] : m[x]; }
  var durum = al('durum');
  if (durum === MD.ACIK) return d;
  var sure = sayi_(al('sure')), paket = sayi_(al('paket')), saatlik = sayi_(al('saatlik')), pu = sayi_(al('paketUcret'));
  if (durum === MD.RED) { d.saatKazanc = 0; d.paketKazanc = 0; d.toplam = 0; return d; }
  d.saatKazanc = yuvarla_(sure / 60 * saatlik);
  d.paketKazanc = yuvarla_((paket + sayi_(al('cift'))) * pu); // her çift paket bir paket daha sayılır
  d.toplam = yuvarla_(d.saatKazanc + d.paketKazanc);
  return d;
}
function toplamlar_(list) {
  var t = { mesai: 0, sure: 0, paket: 0, cift: 0, onayli: 0, bekleyen: 0, odenen: 0, odenmemis: 0, red: 0, saatKazanc: 0, paketKazanc: 0 };
  list.forEach(function (m) {
    if (m.durum === MD.RED) { t.red++; return; }
    if (m.durum === MD.ACIK) return;
    t.mesai++; t.sure += sayi_(m.sure); t.paket += sayi_(m.paket); t.cift += sayi_(m.cift);
    t.saatKazanc += sayi_(m.saatKazanc); t.paketKazanc += sayi_(m.paketKazanc);
    if (m.durum === MD.ONAY) {
      t.onayli += sayi_(m.toplam);
      if (m.odeme === OD.VAR) t.odenen += sayi_(m.toplam); else t.odenmemis += sayi_(m.toplam);
    } else t.bekleyen += sayi_(m.toplam);
  });
  ['onayli', 'bekleyen', 'odenen', 'odenmemis', 'saatKazanc', 'paketKazanc'].forEach(function (x) { t[x] = yuvarla_(t[x]); });
  return t;
}

/* --- zaman (Türkiye UTC+3, yaz saati yok) --- */
var TR_OFSET = 3 * 3600000;
function simdi_() { return DB.simdi ? DB.simdi() : Date.now(); }
function iki_(n) { return (n < 10 ? '0' : '') + n; }
function trTarih_(ms) { var d = new Date(ms + TR_OFSET); return d.getUTCFullYear() + '-' + iki_(d.getUTCMonth() + 1) + '-' + iki_(d.getUTCDate()); }
function trSaat_(ms) { var d = new Date(ms + TR_OFSET); return iki_(d.getUTCHours()) + ':' + iki_(d.getUTCMinutes()); }
function trZaman_(ms) { return trTarih_(ms) + ' ' + trSaat_(ms); }
function zamanMs_(s) {
  var m = /^(\d{4})-(\d{2})-(\d{2})(?:[ T](\d{1,2}):(\d{2}))?/.exec(String(s || ''));
  if (!m) return 0;
  return Date.UTC(+m[1], +m[2] - 1, +m[3], +(m[4] || 0), +(m[5] || 0)) - TR_OFSET;
}
function tarihMi_(t) { return /^\d{4}-\d{2}-\d{2}$/.test(String(t || '')) && trTarih_(zamanMs_(t)) === t; }
function gunEkle_(t, n) { return trTarih_(zamanMs_(t + ' 12:00') + n * 86400000); }
function gunFarki_(a, b) { return Math.round((zamanMs_(b + ' 12:00') - zamanMs_(a + ' 12:00')) / 86400000); }
function tarihKisa_(t) { var p = String(t).split('-'); return p[2] + '.' + p[1]; }
function saatKontrol_(s, ad) {
  var m = /^(\d{1,2})[:.](\d{2})$/.exec(String(s || '').trim());
  if (!m || +m[1] > 23 || +m[2] > 59) throw new Error(ad + ' saatini SS:DD şeklinde yaz.');
  return iki_(+m[1]) + ':' + m[2];
}
function zamanGirdi_(s, tarih, ad) {
  s = String(s || '').trim();
  if (/^\d{4}-\d{2}-\d{2}[ T]\d{1,2}[:.]\d{2}$/.test(s)) {
    var t = s.slice(0, 10);
    if (!tarihMi_(t)) throw new Error(ad + ' tarihi hatalı.');
    return t + ' ' + saatKontrol_(s.slice(11), ad);
  }
  return tarih + ' ' + saatKontrol_(s, ad);
}
function aralik_(bas, bit, maksGun) {
  var b = tarihMi_(bas) ? bas : trTarih_(simdi_()), e = tarihMi_(bit) ? bit : b;
  if (b > e) { var x = b; b = e; e = x; }
  if (gunFarki_(b, e) > (maksGun || 400)) throw new Error('Tarih aralığı çok uzun.');
  return { bas: b, bit: e };
}

/* --- metin ve sayı --- */
function alan_(v, max) { return String(v === undefined || v === null ? '' : v).replace(/[\u0000-\u001f]/g, ' ').trim().replace(/\s+/g, ' ').slice(0, max || 200); }
function sayi_(v) { var n = Number(String(v === undefined || v === null ? '' : v).replace(',', '.')); return isFinite(n) ? n : 0; }
function yuvarla_(n) { return Math.round((Number(n) || 0) * 100) / 100; }
function tamSayi_(v, min, max, ad) {
  var s = String(v === undefined || v === null ? '' : v).trim();
  if (!/^\d+$/.test(s)) throw new Error(ad + ' için tam sayı yaz.');
  var n = Number(s);
  if (n < min || n > max) throw new Error(ad + ' ' + min + ' ile ' + max + ' arasında olmalı.');
  return n;
}
function ucret_(v, ad) {
  var s = String(v === undefined || v === null ? '' : v).trim().replace(',', '.');
  if (s === '') return 0;
  var n = Number(s);
  if (!isFinite(n) || n < 0 || n > 100000) throw new Error(ad + ' geçerli bir tutar olmalı.');
  return yuvarla_(n);
}
function telDuzelt_(t) {
  var d = String(t || '').replace(/\D/g, '');
  if (d.indexOf('90') === 0 && d.length === 12) d = '0' + d.slice(2);
  if (d.length === 10 && d.charAt(0) === '5') d = '0' + d;
  return /^05\d{9}$/.test(d) ? d : '';
}
function pinKontrol_(pin) { if (!/^\d{4,6}$/.test(pin)) throw new Error('Şifre 4-6 rakamdan oluşmalı.'); }
/** Plaka: "34abc123" → "34 ABC 123". Bisiklet ve yaya için zorunlu değil. */
function plakaDuzelt_(p, arac, bosOlabilir) {
  var s = String(p || '').toUpperCase().replace(/[^0-9A-Z]/g, '');
  if (!s) {
    if (bosOlabilir || arac === 'Bisiklet' || arac === 'Yaya') return '';
    throw new Error('Aracının plakasını yaz (örnek: 34 ABC 123).');
  }
  var m = /^(\d{2})([A-Z]{1,3})(\d{2,5})$/.exec(s);
  if (!m || +m[1] < 1 || +m[1] > 81) throw new Error('Plaka geçersiz görünüyor. Örnek: 34 ABC 123');
  return m[1] + ' ' + m[2] + ' ' + m[3];
}
function konumVar_(k) { return !!k && typeof k.lat === 'number' && typeof k.lng === 'number' && isFinite(k.lat) && isFinite(k.lng) && (k.lat !== 0 || k.lng !== 0); }
function konumMetni_(k) {
  if (!konumVar_(k)) return '';
  return Number(k.lat).toFixed(5) + ',' + Number(k.lng).toFixed(5);
}
function kume_(ids) { var h = {}; (ids || []).forEach(function (i) { h[i] = true; }); return h; }
function yeniId_(onek) { return onek + simdi_().toString(36).toUpperCase().slice(-6) + rastgele_(4).toUpperCase(); }
function rastgele_(n) {
  if (DB.rastgele) return DB.rastgele(n);
  var s = '', h = 'abcdefghijkmnpqrstuvwxyz23456789';
  for (var i = 0; i < n; i++) s += h.charAt(Math.floor(Math.random() * h.length));
  return s;
}
function kilitle_(fn) { return DB.kilitle ? DB.kilitle(fn) : fn(); }

/* SHA-256 (yalnızca ASCII metin) */
function sha256_(ascii) {
  function rr(v, a) { return (v >>> a) | (v << (32 - a)); }
  var mw = Math.pow(2, 32), r = '', w = [], al = ascii.length * 8, i, j;
  var h = sha256_.h, k = sha256_.k;
  if (!h) {
    h = sha256_.h = []; k = sha256_.k = [];
    var ip = {}, pl = 0;
    for (var c = 2; pl < 64; c++) {
      if (!ip[c]) {
        for (i = 0; i < 313; i += c) ip[i] = c;
        h[pl] = (Math.pow(c, 0.5) * mw) | 0; k[pl++] = (Math.pow(c, 1 / 3) * mw) | 0;
      }
    }
  }
  ascii += '\x80';
  while (ascii.length % 64 - 56) ascii += '\x00';
  for (i = 0; i < ascii.length; i++) {
    j = ascii.charCodeAt(i);
    if (j >> 8) throw new Error('Geçersiz karakter.');
    w[i >> 2] |= j << ((3 - i) % 4) * 8;
  }
  w[w.length] = ((al / mw) | 0); w[w.length] = al;
  var hash = h.slice(0, 8);
  for (j = 0; j < w.length;) {
    var ww = w.slice(j, j += 16), oh = hash;
    hash = hash.slice(0, 8);
    for (i = 0; i < 64; i++) {
      var w15 = ww[i - 15], w2 = ww[i - 2], a = hash[0], e = hash[4];
      var t1 = hash[7] + (rr(e, 6) ^ rr(e, 11) ^ rr(e, 25)) + ((e & hash[5]) ^ ((~e) & hash[6])) + k[i] +
        (ww[i] = (i < 16) ? ww[i] : (ww[i - 16] + (rr(w15, 7) ^ rr(w15, 18) ^ (w15 >>> 3)) + ww[i - 7] + (rr(w2, 17) ^ rr(w2, 19) ^ (w2 >>> 10))) | 0);
      var t2 = (rr(a, 2) ^ rr(a, 13) ^ rr(a, 22)) + ((a & hash[1]) ^ (a & hash[2]) ^ (hash[1] & hash[2]));
      hash = [(t1 + t2) | 0].concat(hash);
      hash[4] = (hash[4] + t1) | 0;
    }
    for (i = 0; i < 8; i++) hash[i] = (hash[i] + oh[i]) | 0;
  }
  for (i = 0; i < 8; i++) for (j = 3; j + 1; j--) { var b = (hash[i] >> (j * 8)) & 255; r += ((b < 16) ? 0 : '') + b.toString(16); }
  return r;
}
