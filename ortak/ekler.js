/**
 * Akıllı Kurye – ek bölümler (eski "Saha Takip" tablosundan gelenler).
 * İzin sistemi, gün içi değişiklik ve joker, ceza kuralları ve puantaj, işe alım, ödemeler,
 * ekipman ve risk, işletme saatleri, şef linki, toplu şifre.
 * mantik.js'ten sonra yüklenir; hem sunucuda hem önizlemede çalışır.
 */

/* ------------------------------------------------------------------ */
/* Tablolar                                                             */
/* ------------------------------------------------------------------ */
// Dördüncü öğe: giriş türü (tarih, saat, tel, kurye, restoran, uzun) – genel kayıt ekranları ve doğrulama için
SEMA.kuryeler.alanlar = SEMA.kuryeler.alanlar.concat([
  ['tip', 'Çalışma Tipi', 't'], ['rol', 'Rol', 't'], ['basTarih', 'Başlama Tarihi', 't', 'tarih'], ['cikisTarih', 'Çıkış Tarihi', 't', 'tarih'],
  ['cikisNeden', 'Çıkış Nedeni', 't'], ['dogum', 'Doğum Tarihi', 't', 'tarih'], ['bolge', 'Bölge', 't'], ['canta', 'Çanta Tipi', 't'], ['fatura', 'Fatura', 't'],
  ['p1', 'P1 Belgesi', 't'], ['motor', 'Motor Marka / Model', 't'], ['acilKisi', 'Acil Durum Kişisi', 't'], ['kanGrubu', 'Kan Grubu', 't'], ['iban', 'IBAN', 't'],
  ['sabitIzin', 'Sabit İzin Günü', 't'], ['izinNot', 'İzin Notu', 't'], ['ekRestoranId', 'Ek Restoran ID', 't'], ['tekrarAlinir', 'Tekrar Alınır mı', 't'],
  ['ucretNot', 'Anlaşılan Ücret (not)', 't'], ['musaitlikNot', 'Çalışma Saatleri / Müsaitlik', 't'], ['basvuruTarih', 'Başvuru Tarihi', 't', 'tarih'],
  ['arama1', '1. Gün Araması', 't'], ['arama3', '3. Gün Araması', 't'], ['arama10', '10. Gün Araması', 't'], ['aramaNot', 'Arama Notu', 't'], ['eskiNo', 'Eski Tablo No', 't'], ['sifreDegis', 'Şifre Değiştirmeli', 't']]);
SEMA.vardiyalar.alanlar = SEMA.vardiyalar.alanlar.concat([['durum', 'Durum', 't'], ['kaynak', 'Kaynak', 't']]);
SEMA.restoranlar.alanlar = SEMA.restoranlar.alanlar.concat([
  ['kurallar', 'Kurallar', 't'], ['yetkili', 'Yetkili', 't'], ['yetkiliTel', 'Yetkili Telefon', 't'], ['sef', 'Şef', 't'], ['sefTel', 'Şef Telefon', 't'],
  ['hedef', 'Hedef Kadro (Pzt..Paz)', 't'], ['acilis', 'Açılış', 't'], ['kapanis', 'Kapanış', 't'], ['saatKurali', 'Saat Dilimi Kuralları', 't'],
  ['izinKota', 'İzin Kotası (Pzt..Paz)', 't'], ['kotaKapat', 'Kadro Eksikse İzin Kapalı', 't'], ['hakSaatlik', 'Kurye Saatlik (işletmeye özel)', 't'],
  ['hakPaket', 'Kurye Paket – faturasız', 't'], ['hakPaketF', 'Kurye Paket – faturalı', 't'], ['girisKodu', 'Giriş Kodu', 't'], ['bolge', 'Bölge', 't'],
  ['sefAnahtar', 'Şef Linki Anahtarı', 't'], ['sefId', 'Şef Kurye ID', 't']]);
SEMA.olaylar.alanlar = SEMA.olaylar.alanlar.concat([
  ['restoran', 'İşletme', 't'], ['ciddiyet', 'Ciddiyet', 't'], ['islem', 'Yapılan İşlem', 't'], ['kesinti', 'Kesinti', 't'], ['kesintiSaat', 'Kesinti (saat)', 'n'],
  ['kesintiTL', 'Kesinti (TL)', 'n'], ['cezaAd', 'Uygulanan Kural', 't'], ['sefer', 'Kaçıncı Sefer', 'n'], ['takip', 'Takip Gerekli', 't'], ['takipTarih', 'Takip Tarihi', 't'], ['kapandi', 'Kapandı', 't']]);

SEMA.hakedisler = { sayfa: 'Hakediş Onayları', alanlar: [
  ['id', 'ID', 't'], ['kuryeId', 'Kurye ID', 't'], ['kurye', 'Kurye', 't', 'kurye'], ['bas', 'Hafta Başı', 't', 'tarih'], ['bit', 'Hafta Sonu', 't', 'tarih'],
  ['mesai', 'Mesai', 'n'], ['sure', 'Süre (dk)', 'n'], ['paket', 'Paket', 'n'], ['cift', 'Çift Paket', 'n'], ['brut', 'Brüt (TL)', 'n'], ['kesinti', 'Kesinti (TL)', 'n'],
  ['net', 'Net Hakediş (TL)', 'n'], ['durum', 'Kurye Onayı', 't'], ['gonderim', 'Gönderilme', 't'], ['cevap', 'Kurye Cevabı', 't'], ['neden', 'İtiraz Nedeni', 't'],
  ['yoneticiNot', 'Yönetici Notu', 't'], ['gecmis', 'Geçmiş', 't'], ['detay', 'Gün Gün (JSON)', 't']] };
SEMA.izinler = { sayfa: 'İzinler', alanlar: [
  ['id', 'ID', 't'], ['kuryeId', 'Kurye ID', 't'], ['kurye', 'Kurye', 't', 'kurye'], ['restoranId', 'Restoran ID', 't'], ['restoran', 'İşletme', 't'],
  ['tarih', 'İzin Günü', 't', 'tarih'], ['tur', 'Tür', 't'], ['neden', 'Açıklama', 't'], ['durum', 'Durum', 't'], ['talep', 'Talep Zamanı', 't'],
  ['karar', 'Karar Zamanı', 't'], ['kararNot', 'Karar Notu', 't'], ['kaynak', 'Kaynak', 't']] };
SEMA.degisiklikler = { sayfa: 'Gün İçi Değişiklik', alanlar: [
  ['id', 'ID', 't'], ['tarih', 'Tarih', 't', 'tarih'], ['restoranId', 'Restoran ID', 't'], ['restoran', 'İşletme', 't', 'restoran'], ['olay', 'Ne Oldu', 't'],
  ['neden', 'Neden', 't'], ['kuryeId', 'Kurye ID', 't'], ['kurye', 'Giden / Gelmeyen', 't', 'kurye'], ['saat', 'Ayrılış / Gelmeme Saati', 't', 'saat'],
  ['yerineId', 'Yerine Gelen ID', 't'], ['yerine', 'Yerine Gelen', 't'], ['yerineTip', 'Yerine Gelenin Tipi', 't'], ['bas', 'Başlama Saati', 't', 'saat'],
  ['bit', 'Bitiş Saati', 't', 'saat'], ['bosDk', 'Boşta Kalan (dk)', 'n'], ['durum', 'Durum', 't'], ['vardiyaId', 'Vardiya ID', 't'], ['yeniVardiyaId', 'Yeni Vardiya ID', 't'],
  ['ucretModeli', 'Ücret Modeli', 't'], ['not', 'Not', 't', 'uzun'], ['zaman', 'Kayıt Zamanı', 't']] };
SEMA.cezaKurallari = { sayfa: 'Ceza Kuralları', alanlar: [
  ['id', 'ID', 't'], ['ad', 'Kural', 't'], ['olay', 'Olay', 't'], ['esik', 'Eşik (geç dk / haftalık sayı)', 'n'], ['sefer', 'Kaçıncı Seferden İtibaren', 'n'],
  ['islem', 'Yapılacak İşlem', 't'], ['miktar', 'Kesinti Miktarı', 'n'], ['birim', 'Birim (saat / gün / TL)', 't'], ['durum', 'Durum', 't'], ['not', 'Not', 't']] };
SEMA.basvurular = { sayfa: 'Başvurular', alanlar: [
  ['id', 'ID', 't'], ['tarih', 'Başvuru Tarihi', 't', 'tarih'], ['ad', 'Ad Soyad', 't'], ['tel', 'Telefon', 't', 'tel'], ['dogum', 'Doğum Tarihi', 't', 'tarih'],
  ['ilce', 'Oturduğu İlçe', 't'], ['bolge', 'Çalışabileceği Bölgeler', 't'], ['uyruk', 'Uyruk', 't'], ['deneyim', 'Deneyim', 't', 'uzun'], ['kaynak', 'Kaynak', 't'],
  ['tip', 'Planlanan Çalışma Tipi', 't'], ['restoranId', 'Restoran ID', 't'], ['restoran', 'Başlayacağı Şube', 't', 'restoran'], ['fatura', 'Fatura Kesebilir mi', 't'],
  ['baslama', 'Planlanan Başlama', 't', 'tarih'], ['motor', 'Motor', 't'], ['ehliyet', 'Ehliyet', 't'], ['canta', 'Çanta', 't'], ['musaitlik', 'Müsaitlik / Saatler', 't'],
  ['sicil', 'Adli Sicil', 't'], ['durum', 'Durum', 't'], ['not', 'Not', 't', 'uzun'], ['kuryeId', 'Kurye ID', 't']] };
SEMA.ihtiyaclar = { sayfa: 'Açık İhtiyaç', alanlar: [
  ['id', 'ID', 't'], ['tarih', 'Açılış Tarihi', 't', 'tarih'], ['restoranId', 'Restoran ID', 't'], ['restoran', 'İşletme', 't', 'restoran'], ['tip', 'Pozisyon Tipi', 't'],
  ['kisi', 'Kişi Sayısı', 'n'], ['bas', 'Başlangıç', 't', 'saat'], ['bit', 'Bitiş', 't', 'saat'], ['ucretModeli', 'Ücret Modeli', 't'], ['ucret', 'Ücret / Prim', 't'],
  ['ek', 'Ek İmkan / Özel Şart', 't'], ['aciliyet', 'Aciliyet', 't'], ['durum', 'Durum', 't'], ['not', 'Not / İlan Metni', 't', 'uzun']] };
SEMA.musaitlik = { sayfa: 'Müsaitlik Bildirimleri', alanlar: [
  ['id', 'ID', 't'], ['zaman', 'Kayıt Zamanı', 't'], ['tarih', 'Gün', 't', 'tarih'], ['kuryeId', 'Kurye ID', 't'], ['ad', 'İsim', 't'], ['tel', 'Telefon', 't', 'tel'],
  ['bas', 'Başlangıç', 't', 'saat'], ['bit', 'Bitiş', 't', 'saat'], ['bolge', 'Bölge', 't'], ['kayit', 'Kayıt (Aday / Kurye)', 't'], ['motor', 'Motoru Var mı', 't'],
  ['canta', 'Çanta', 't'], ['durum', 'Durum', 't'], ['not', 'Not', 't']] };
SEMA.canta = { sayfa: 'Çanta Takip', alanlar: [
  ['id', 'ID', 't'], ['kuryeId', 'Kurye ID', 't'], ['kurye', 'Ad Soyad', 't', 'kurye'], ['restoran', 'Şube', 't'], ['tel', 'Telefon', 't', 'tel'], ['tip', 'Çanta Tipi', 't'],
  ['verilis', 'Veriliş Tarihi', 't', 'tarih'], ['ucret', 'Çanta Ücreti (TL)', 'n'], ['kesinti1', '1. Hafta Kesinti', 'n'], ['kesinti2', '2. Hafta Kesinti', 'n'],
  ['kesinti3', '3. Hafta Kesinti', 'n'], ['durum', 'Durum', 't'], ['not', 'Not', 't']] };
SEMA.subeYasak = { sayfa: 'Şube Yasakları', alanlar: [
  ['id', 'ID', 't'], ['kuryeId', 'Kurye ID', 't'], ['kurye', 'Kurye', 't', 'kurye'], ['restoranId', 'Restoran ID', 't'], ['restoran', 'Şube', 't', 'restoran'],
  ['neden', 'Neden', 't'], ['tarih', 'Eklenme Tarihi', 't', 'tarih'], ['durum', 'Durum', 't']] };
SEMA.subeGecmis = { sayfa: 'Şube Geçmişi', alanlar: [
  ['id', 'ID', 't'], ['tarih', 'Taşıma Tarihi', 't', 'tarih'], ['kuryeId', 'Kurye ID', 't'], ['kurye', 'Kurye', 't', 'kurye'], ['eski', 'Eski Şube', 't'], ['yeni', 'Yeni Şube', 't'],
  ['neden', 'Neden', 't'], ['not', 'Not', 't']] };
SEMA.ucretAnlasma = { sayfa: 'Ücret Anlaşma', alanlar: [
  ['id', 'ID', 't'], ['tarih', 'Tarih', 't', 'tarih'], ['kuryeId', 'Kurye ID', 't'], ['kurye', 'Kurye', 't', 'kurye'], ['restoranId', 'Restoran ID', 't'],
  ['restoran', 'İşletme (boşsa her yer)', 't', 'restoran'], ['saatlik', 'Saatlik (TL)', 'n'], ['paketUcret', 'Paket (TL, boşsa değişmez)', 't'], ['not', 'Not', 't'], ['zaman', 'Yazılma', 't']] };

AYAR_TANIM.push(['gunSaat', 'Ceza kesintisinde 1 gün kaç saat sayılsın', 10]);
AYAR_TANIM.push(['izinGun', 'İzin seçiminin açıldığı gün (0 Pzt … 5 Cmt, 6 Paz)', 5], ['izinSaat', 'İzin seçiminin açıldığı saat', '16:00'],
  ['izinSure', 'İzin seçimi kaç saat açık kalsın', 4]);
KD.AYRILDI = 'Ayrıldı';
var IZIN = { BEKLIYOR: 'Bekliyor', ONAY: 'Onaylandı', RED: 'Reddedildi' };
var GUNLER = ['Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt', 'Paz'];
var GUN_UZUN = ['Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi', 'Pazar'];
var KURYE_TIPLERI = ['Sabit', 'Part time', 'Sabit part time', 'Günlükçü', 'Joker', 'Boşta'];
var VD = { GELMEYECEK: 'Gelmeyecek', IZINLI: 'İzinli', IPTAL: 'İptal' };
// vardiya kaynakları: şefin eklediği (listeden kurye) ve şefin adını yazdığı, uygulamada kayıtlı olmayan kişi
var VK = { SEF: 'Şef', KAYITSIZ: 'Kayıtsız' };
var DEG_DURUM = ['Aranıyor', 'Yerine bulundu', 'Bulunamadı', 'İptal'];
var HK = { BEKLIYOR: 'Onay bekliyor', ONAY: 'Onayladı', RED: 'İtiraz etti' };
OLAY.unuttu = 'Çıkışı unuttu (otomatik kapandı)';
OLAY.gecHafta = 'Haftada 3 kez 10 dk+ geç kalma';
OLAY.sikayet = 'Şikayet'; OLAY.kaza = 'Kaza'; OLAY.ekipman = 'Ekipman sorunu'; OLAY.disiplin = 'Disiplin';
OLAY.kavga = 'Kavga / tartışma'; OLAY.olumlu = 'Güzel geri bildirim'; OLAY.diger = 'Diğer';
var ELLE_OLAY = ['sikayet', 'kaza', 'ekipman', 'disiplin', 'kavga', 'gec', 'gelmedi', 'terk', 'olumlu', 'diger'];
var KURYE_EK = ['tip', 'rol', 'basTarih', 'cikisTarih', 'cikisNeden', 'dogum', 'bolge', 'canta', 'fatura', 'p1', 'motor', 'acilKisi', 'kanGrubu', 'iban',
  'sabitIzin', 'izinNot', 'ekRestoranId', 'tekrarAlinir', 'ucretNot', 'musaitlikNot', 'basvuruTarih'];
var VARSAYILAN_CEZA = [
  ['Habersiz işe gelmeme', 'gelmedi', 0, 1, 'Kesinti', 2, 'gün'],
  ['Vardiyayı izinsiz bırakma', 'terk', 0, 1, 'Kesinti', 2, 'gün'],
  ['Vardiyayı izinsiz bırakma', 'erken', 0, 1, 'Kesinti', 2, 'gün'],
  ['3 saatten fazla geç kalma', 'gec', 180, 1, 'Kesinti', 1, 'gün'],
  ['3 saatten fazla geç kalma', 'gec', 180, 2, 'İşten çıkarma', 0, 'gün'],
  ['Haftada 3 kez 10 dk+ geç kalma', 'gecHafta', 3, 1, 'Kesinti', 1, 'saat'],
  ['Haftada 3 kez 10 dk+ geç kalma', 'gecHafta', 3, 2, 'İşten çıkarma', 0, 'saat'],
  ['Kavga / tartışma', 'kavga', 0, 1, 'İşten çıkarma', 2, 'gün']];

Object.assign(AK_API, {
  izinTalep: izinTalep, izinIptal: izinIptal, musaitlikBildir: musaitlikBildir,
  izinListe: izinListe, izinKarar: izinKarar, izinEkle: izinEkle,
  gelmeyecek: gelmeyecek, birakti: birakti, yedekOner: yedekOner, yerineAta: yerineAta, acikVardiyaEkle: acikVardiyaEkle, vardiyaAta: vardiyaAta,
  cezaIsle: cezaIsle, puantaj: puantaj, kapsam: kapsam, riskListe: riskListe, yeniKuryeListe: yeniKuryeListe, aramaIsaretle: aramaIsaretle,
  topluSifre: topluSifre, sefLinki: sefLinki, gmLinki: gmLinki, sefVeri: sefVeri, sefAta: sefAta, sifreHepsine: sifreHepsine, kuryeYeniSifre: kuryeYeniSifre, sefYetki: sefYetki, sefVardiyaEkle: sefVardiyaEkle, sefVardiyaSil: sefVardiyaSil, hakedisDokum: hakedisDokum, hakedisListe: hakedisListe, hakedisGonder: hakedisGonder, hakedisCevap: hakedisCevap,
  kayitListe: kayitListe, kayitKaydet: kayitKaydet, kayitSil: kayitSil, basvuruIseAl: basvuruIseAl
});

/* ------------------------------------------------------------------ */
/* Ortak yardımcılar                                                    */
/* ------------------------------------------------------------------ */
function gunNo_(tarih) { return (new Date(zamanMs_(tarih + ' 12:00') + TR_OFSET).getUTCDay() + 6) % 7; } // 0 = Pzt
function haftaBasi_(tarih) { return gunEkle_(tarih, -gunNo_(tarih)); }
function dk_(s) { var p = String(s || '').split(':'); return (+p[0] || 0) * 60 + (+p[1] || 0); }
function dkSaat_(d) { d = ((d % 1440) + 1440) % 1440; return iki_(Math.floor(d / 60)) + ':' + iki_(d % 60); }
function jsonDizi_(s, n) { var a; try { a = JSON.parse(s || '[]'); } catch (e) { a = []; } return Array.isArray(a) ? a : []; }
/** "Her gün", "Pzt–Per", "Cum–Paz", "Cmt", "Pzt, Çar" → gün numaraları */
function gunlerCoz_(s) {
  s = String(s || '').trim();
  if (!s || /her\s*g[üu]n/i.test(s)) return [0, 1, 2, 3, 4, 5, 6];
  var out = [];
  s.split(/[,;]/).forEach(function (p) {
    var ab = p.split(/[–\-]/).map(function (x) { return GUNLER.indexOf(x.trim().slice(0, 3).replace(/^Car$/, 'Çar').replace(/^Cmt$/, 'Cmt')); });
    if (ab.length === 2 && ab[0] >= 0 && ab[1] >= 0) { for (var i = ab[0]; ; i = (i + 1) % 7) { out.push(i); if (i === ab[1]) break; } }
    else if (ab[0] >= 0) out.push(ab[0]);
  });
  return out;
}
function vardiyaGecerli_(v) { return (v.kuryeId || (v.kaynak === VK.KAYITSIZ && v.kurye)) && v.durum !== VD.IZINLI && v.durum !== VD.IPTAL && v.durum !== VD.GELMEYECEK; }
function kuryeBulAd_(id) { var k = id ? kuryeHaritasi_()[id] : null; return k || null; }
function restoranBulAd_(id) { var r = id ? restoranHaritasi_()[id] : null; return r && r.durum !== 'Pasif' ? r : null; }
function aktifMi_(k) { return k && k.durum === KD.AKTIF; }
function yasakli_(kuryeId, restoranId) {
  if (!kuryeId || !restoranId) return null;
  return DB.tum('subeYasak').filter(function (y) { return y.kuryeId === kuryeId && y.restoranId === restoranId && y.durum !== 'Kaldırıldı'; })[0] || null;
}
function yasakKontrol_(k, r) {
  var y = yasakli_(k && k.id, r && r.id);
  if (y) throw new Error(k.ad + ', ' + r.ad + ' şubesinde çalışamaz (şube yasağı' + (y.neden ? ': ' + y.neden : '') + ').');
}
/** Ücret: güne özel anlaşma > işletmeye özel kurye ücreti > kuryenin kendi ücreti */
function ucretBul_(k, r, tarih) {
  var s = sayi_(k.saatlik), p = sayi_(k.paketUcret);
  if (r) {
    if (String(r.hakSaatlik || '') !== '') s = sayi_(r.hakSaatlik);
    var rp = k.fatura === 'Faturalı' ? r.hakPaketF : r.hakPaket;
    if (String(rp || '') !== '') p = sayi_(rp);
  }
  var a = DB.tum('ucretAnlasma').filter(function (x) { return x.kuryeId === k.id && x.tarih === tarih && (!x.restoranId || (r && x.restoranId === r.id)); })
    .sort(function (x, y) { return (y.restoranId ? 1 : 0) - (x.restoranId ? 1 : 0); })[0];
  if (a) { if (sayi_(a.saatlik) > 0) s = sayi_(a.saatlik); if (String(a.paketUcret || '') !== '') p = sayi_(a.paketUcret); }
  return { saatlik: s, paketUcret: p, anlasma: !!a };
}

/* ------------------------------------------------------------------ */
/* Kurye: izin talebi ve müsaitlik                                     */
/* ------------------------------------------------------------------ */
function izinKotaDurum_(r, tarih, haric) {
  if (!r) return { kota: null, dolu: 0 };
  var kotalar = jsonDizi_(r.izinKota), g = gunNo_(tarih);
  var kota = kotalar.length === 7 && kotalar[g] !== null && kotalar[g] !== '' ? sayi_(kotalar[g]) : null;
  var kur = kuryeHaritasi_();
  var dolu = DB.tum('izinler').filter(function (x) {
    var k = kur[x.kuryeId];
    return x.id !== haric && x.tarih === tarih && x.durum !== IZIN.RED && (x.restoranId === r.id || (k && k.restoranId === r.id));
  }).length;
  if (kota !== null && r.kotaKapat === 'EVET') {
    var hedef = jsonDizi_(r.hedef)[g], aktif = Object.keys(kur).filter(function (id) { return aktifMi_(kur[id]) && kur[id].restoranId === r.id; }).length;
    if (hedef && aktif < sayi_(hedef)) return { kota: 0, dolu: dolu, kapali: true };
  }
  return { kota: kota, dolu: dolu };
}
function izinTalep(token, f) {
  return kilitle_(function () {
    var k = aktifKurye_(token); f = f || {};
    var tur = f.tur === 'Özel' ? 'Özel' : 'Haftalık', tarih = String(f.tarih || ''), bugun = trTarih_(simdi_()), p = izinPencere_(simdi_());
    if (!p.acik) throw new Error('İzin seçimi şu an kapalı. ' + izinPencereMetin_(p));
    if (!tarihMi_(tarih)) throw new Error('İzin gününü seç.');
    if (tur === 'Haftalık' && (tarih < p.haftaBas || tarih > p.haftaBit)) throw new Error('Haftalık izin günü sadece gelecek hafta için seçilir (' + tarihKisa_(p.haftaBas) + ' – ' + tarihKisa_(p.haftaBit) + ').');
    if (tarih < bugun) throw new Error('Geçmiş bir güne izin istenemez.');
    if (gunFarki_(bugun, tarih) > 60) throw new Error('En fazla 60 gün sonrası için izin istenebilir.');
    var neden = alan_(f.neden, 200);
    if (tur === 'Özel' && neden.length < 3) throw new Error('Özel izin için nedenini yaz (ör. düğün, hastalık).');
    var hepsi = DB.tum('izinler');
    if (hepsi.some(function (x) { return x.kuryeId === k.id && x.tarih === tarih && x.durum !== IZIN.RED; })) throw new Error('Bu gün için zaten izin talebin var.');
    var r = k.restoranId ? restoranHaritasi_()[k.restoranId] : null, durum = IZIN.BEKLIYOR, not = '';
    if (tur === 'Haftalık') {
      var hb = haftaBasi_(tarih);
      if (hepsi.some(function (x) { return x.kuryeId === k.id && x.tur === 'Haftalık' && x.durum !== IZIN.RED && haftaBasi_(x.tarih) === hb; })) throw new Error('Bu hafta için zaten haftalık izin günün var.');
      var kd = izinKotaDurum_(r, tarih);
      if (kd.kapali) throw new Error(r.ad + ' kadrosu eksik olduğu için bu hafta izin seçimi kapalı. Özel izin isteyebilirsin.');
      if (kd.kota !== null && kd.dolu >= kd.kota) throw new Error(GUNLER[gunNo_(tarih)] + ' günü ' + r.ad + ' izin kotası dolu (' + kd.kota + ' kişi). Başka bir gün seç.');
      durum = IZIN.ONAY; not = 'Otomatik onay (kota uygun)';
    }
    var z = trZaman_(simdi_());
    var iz = { id: yeniId_('I'), kuryeId: k.id, kurye: k.ad, restoranId: r ? r.id : '', restoran: r ? r.ad : '', tarih: tarih, tur: tur, neden: neden,
      durum: durum, talep: z, karar: durum === IZIN.ONAY ? z : '', kararNot: not, kaynak: 'Kurye' };
    DB.ekle('izinler', iz);
    if (durum === IZIN.ONAY) izinUygula_(iz, true);
    return iz;
  });
}
function izinIptal(token, id) {
  return kilitle_(function () {
    var k = aktifKurye_(token), iz = DB.tum('izinler').filter(function (x) { return x.id === id && x.kuryeId === k.id; })[0];
    if (!iz) throw new Error('İzin talebi bulunamadı.');
    if (iz.tarih < trTarih_(simdi_())) throw new Error('Geçmiş izin iptal edilemez.');
    if (!izinPencere_(simdi_()).acik) throw new Error('İzin seçimi kapalıyken iptal edilemez. Yöneticine haber ver.');
    if (iz.durum === IZIN.ONAY) izinUygula_(iz, false);
    DB.sil('izinler', [iz.id]);
    return true;
  });
}
/** Onaylanan izin: o günkü vardiyalar "İzinli" olur; geri alınırsa eski haline döner. */
function izinUygula_(iz, onay) {
  DB.tum('vardiyalar').forEach(function (v) {
    if (v.kuryeId !== iz.kuryeId || v.tarih !== iz.tarih) return;
    if (onay && !v.durum) DB.guncelle('vardiyalar', v.id, { durum: VD.IZINLI });
    if (!onay && v.durum === VD.IZINLI) DB.guncelle('vardiyalar', v.id, { durum: '' });
  });
}
function musaitlikBildir(token, f) {
  return kilitle_(function () {
    var k = aktifKurye_(token); f = f || {};
    if (!tarihMi_(f.tarih) || f.tarih < trTarih_(simdi_())) throw new Error('Müsait olduğun günü seç.');
    var bas = saatKontrol_(f.bas, 'Başlangıç'), bit = saatKontrol_(f.bit, 'Bitiş');
    var m = { id: yeniId_('Y'), zaman: trZaman_(simdi_()), tarih: f.tarih, kuryeId: k.id, ad: k.ad, tel: k.tel, bas: bas, bit: bit, bolge: k.bolge || '',
      kayit: 'Kurye', motor: '', canta: k.canta || '', durum: 'Aktif', not: alan_(f.not, 200) };
    DB.ekle('musaitlik', m);
    return m;
  });
}
/** kuryeDurum'a eklenir: kendi izinleri ve müsaitlik bildirimleri */
function kuryeEk_(k, sonuc) {
  var bugun = trTarih_(simdi_()), sinir = gunEkle_(bugun, -30);
  sonuc.izinler = DB.tum('izinler').filter(function (x) { return x.kuryeId === k.id && x.tarih >= sinir; })
    .sort(function (a, b) { return a.tarih < b.tarih ? 1 : -1; });
  sonuc.musaitlik = DB.tum('musaitlik').filter(function (x) { return x.kuryeId === k.id && x.tarih >= bugun && x.durum !== 'Kaldırıldı'; })
    .sort(function (a, b) { return a.tarih < b.tarih ? -1 : 1; });
  sonuc.kurye.tip = k.tip || ''; sonuc.kurye.sabitIzin = k.sabitIzin || ''; sonuc.kurye.sifreDegis = k.sifreDegis === 'Evet';
  var p = izinPencere_(simdi_()); p.metin = izinPencereMetin_(p); sonuc.izinPencere = p;
  sonuc.hakedisler = DB.tum('hakedisler').filter(function (x) { return x.kuryeId === k.id; }).sort(function (a, b) { return a.bas < b.bas ? 1 : -1; })
    .slice(0, 8).map(hakedisOzet_);
  var kur = kuryeHaritasi_();
  sonuc.sefRestoranlar = DB.tum('restoranlar').filter(function (r) { return r.durum !== 'Pasif' && sefIdBul_(r, kur) === k.id; }).map(function (r) {
    var a = r.sefAnahtar;
    if (!a) { a = rastgele_(20); DB.guncelle('restoranlar', r.id, { sefAnahtar: a }); }
    return { id: r.id, ad: r.ad, anahtar: a };
  });
  if (sonuc.vardiyalar) sonuc.vardiyalar = sonuc.vardiyalar.filter(function (v) { return v.durum !== VD.IPTAL && v.durum !== VD.GELMEYECEK; });
}

/* ------------------------------------------------------------------ */
/* Yönetici: izinler                                                    */
/* ------------------------------------------------------------------ */
function izinListe(token, bas, bit) {
  yoneticiKontrol_(token);
  var bugun = trTarih_(simdi_()), b = bas || gunEkle_(bugun, -14), s = bit || gunEkle_(bugun, 45);
  var l = DB.tum('izinler').filter(function (x) { return (x.tarih >= b && x.tarih <= s) || x.durum === IZIN.BEKLIYOR; })
    .sort(function (x, y) { return (x.durum === IZIN.BEKLIYOR ? 0 : 1) - (y.durum === IZIN.BEKLIYOR ? 0 : 1) || (x.tarih < y.tarih ? -1 : 1); });
  var rh = restoranHaritasi_();
  l.forEach(function (x) { var kd = izinKotaDurum_(rh[x.restoranId], x.tarih, x.id); x.kota = kd.kota; x.dolu = kd.dolu; });
  return { izinler: l, bekleyen: l.filter(function (x) { return x.durum === IZIN.BEKLIYOR; }).length };
}
function izinKarar(token, id, durum, not) {
  yoneticiKontrol_(token);
  return kilitle_(function () {
    var iz = DB.tum('izinler').filter(function (x) { return x.id === id; })[0];
    if (!iz) throw new Error('İzin bulunamadı.');
    if ([IZIN.ONAY, IZIN.RED, IZIN.BEKLIYOR].indexOf(durum) < 0) throw new Error('Geçersiz karar.');
    var y = DB.guncelle('izinler', id, { durum: durum, karar: trZaman_(simdi_()), kararNot: alan_(not, 200) });
    izinUygula_(iz, durum === IZIN.ONAY);
    return y;
  });
}
function izinEkle(token, f) {
  yoneticiKontrol_(token);
  return kilitle_(function () {
    f = f || {};
    var k = kuryeBulAd_(f.kuryeId);
    if (!k) throw new Error('Kuryeyi seç.');
    if (!tarihMi_(f.tarih)) throw new Error('İzin gününü seç.');
    var r = k.restoranId ? restoranHaritasi_()[k.restoranId] : null, z = trZaman_(simdi_());
    var iz = { id: yeniId_('I'), kuryeId: k.id, kurye: k.ad, restoranId: r ? r.id : '', restoran: r ? r.ad : '', tarih: f.tarih, tur: f.tur === 'Haftalık' ? 'Haftalık' : 'Özel',
      neden: alan_(f.neden, 200), durum: IZIN.ONAY, talep: z, karar: z, kararNot: 'Yönetici ekledi', kaynak: 'Yönetici' };
    DB.ekle('izinler', iz);
    izinUygula_(iz, true);
    return iz;
  });
}

/* ------------------------------------------------------------------ */
/* Gün içi değişiklik, joker ve açık vardiya                           */
/* ------------------------------------------------------------------ */
function vardiyaBul_(id) { var v = DB.tum('vardiyalar').filter(function (x) { return x.id === id; })[0]; if (!v) throw new Error('Vardiya bulunamadı.'); return v; }
function degisiklikYaz_(d) {
  var k = { id: yeniId_('G'), tarih: d.tarih, restoranId: d.restoranId || '', restoran: d.restoran || '', olay: d.olay, neden: d.neden || '', kuryeId: d.kuryeId || '',
    kurye: d.kurye || '', saat: d.saat || '', yerineId: '', yerine: '', yerineTip: '', bas: d.bas || '', bit: d.bit || '', bosDk: 0, durum: d.durum || 'Aranıyor',
    vardiyaId: d.vardiyaId || '', yeniVardiyaId: '', ucretModeli: '', not: alan_(d.not, 300), zaman: trZaman_(simdi_()) };
  DB.ekle('degisiklikler', k);
  return k;
}
/** Kurye bugün/ileride gelmeyecek: vardiya "Gelmeyecek" olur, gün içi değişiklik açılır; habersizse ceza işlenir. */
function gelmeyecek(token, vid, f) {
  yoneticiKontrol_(token);
  return kilitle_(function () {
    f = f || {};
    var v = vardiyaBul_(vid);
    if (!v.kuryeId) throw new Error('Bu vardiyada kurye yok.');
    if (v.durum === VD.GELMEYECEK) throw new Error('Bu vardiya zaten "gelmeyecek" işaretli.');
    var habersiz = !!f.habersiz, neden = habersiz ? 'Habersiz' : (alan_(f.neden, 80) || 'Diğer');
    DB.guncelle('vardiyalar', v.id, { durum: VD.GELMEYECEK });
    var dg = degisiklikYaz_({ tarih: v.tarih, restoranId: v.restoranId, restoran: v.restoran, olay: 'Gelmedi', neden: neden, kuryeId: v.kuryeId, kurye: v.kurye,
      saat: v.bas, bas: v.bas, bit: v.bit, vardiyaId: v.id, not: f.not, durum: f.yerineGerekmez ? 'İptal' : 'Aranıyor' });
    if (habersiz) olayYaz_({ tur: 'gelmedi', tarih: v.tarih, kuryeId: v.kuryeId, kurye: v.kurye, vardiyaId: v.id, restoran: v.restoran,
      aciklama: v.bas + '–' + v.bit + (v.restoran ? ' · ' + v.restoran : '') + ' · Habersiz gelmedi (panelden işaretlendi).', dakika: 0 });
    return { degisiklik: dg, vardiya: vardiyaOzet_(DB.tum('vardiyalar').filter(function (x) { return x.id === v.id; })[0], null, true) };
  });
}
/** Kurye vardiyayı bıraktı: açık mesai kapanır (paket sonra yazılır), izinsizse ceza işlenir. */
function birakti(token, kuryeId, f) {
  yoneticiKontrol_(token);
  return kilitle_(function () {
    f = f || {};
    var m = DB.tum('mesailer').filter(function (x) { return x.kuryeId === kuryeId && x.durum === MD.ACIK; })[0];
    if (!m) throw new Error('Kuryenin açık mesaisi yok.');
    var z = simdi_(), cikis = f.saat ? zamanGirdi_(f.saat, trTarih_(z), 'Ayrılış') : trZaman_(z);
    if (zamanMs_(cikis) > z) cikis = trZaman_(zamanMs_(cikis) - 86400000);
    if (zamanMs_(cikis) < zamanMs_(m.giris)) throw new Error('Ayrılış saati girişten önce olamaz.');
    var d = { cikis: cikis, sure: Math.round((zamanMs_(cikis) - zamanMs_(m.giris)) / 60000), durum: MD.BEKLIYOR, paketBekliyor: 'Evet',
      not: alan_((m.not ? m.not + ' · ' : '') + 'Vardiyayı ' + (f.izinli ? 'izinli' : 'izinsiz') + ' bıraktı', 300) };
    hesapla_(m, d);
    DB.guncelle('mesailer', m.id, d);
    var v = m.vardiyaId ? DB.tum('vardiyalar').filter(function (x) { return x.id === m.vardiyaId; })[0] : null;
    var dg = degisiklikYaz_({ tarih: m.tarih, restoranId: m.restoranId, restoran: m.restoran, olay: 'Gün içinde ayrıldı', neden: alan_(f.neden, 80) || 'Diğer',
      kuryeId: m.kuryeId, kurye: m.kurye, saat: cikis.slice(11), bas: cikis.slice(11), bit: v ? v.bit : '', vardiyaId: v ? v.id : '', not: f.not, durum: f.yerineGerekmez ? 'İptal' : 'Aranıyor' });
    if (!f.izinli) olayYaz_({ tur: 'terk', tarih: m.tarih, kuryeId: m.kuryeId, kurye: m.kurye, mesaiId: m.id, vardiyaId: m.vardiyaId, restoran: m.restoran,
      aciklama: cikis.slice(11) + '\'de vardiyayı izinsiz bıraktı (panelden işaretlendi)' + (f.neden ? ': ' + alan_(f.neden, 80) : '') + '.' });
    return { degisiklik: dg };
  });
}
/** Yerine gidebilecek kuryeler: joker / günlükçü önce, müsaitlik bildirenler, o işletmede çalışmış olanlar. */
function yedekOner(token, f) {
  yoneticiKontrol_(token);
  f = f || {};
  var tarih = f.tarih, bas = f.bas, bit = f.bit, rid = f.restoranId, haric = f.haric || '';
  if (f.vardiyaId) { var v = vardiyaBul_(f.vardiyaId); tarih = v.tarih; bas = bas || v.bas; bit = v.bit; rid = v.restoranId; haric = v.kuryeId; }
  if (f.degisiklikId) { var dg = DB.tum('degisiklikler').filter(function (x) { return x.id === f.degisiklikId; })[0]; if (dg) { tarih = dg.tarih; bas = bas || dg.bas || dg.saat; bit = bit || dg.bit; rid = dg.restoranId; haric = dg.kuryeId; } }
  if (!tarihMi_(tarih)) throw new Error('Tarih eksik.');
  var b = dk_(bas || '00:00'), s = dk_(bit || '23:59'); if (s <= b) s += 1440;
  var dolu = {};
  DB.tum('vardiyalar').forEach(function (v) {
    if (v.tarih !== tarih || !vardiyaGecerli_(v)) return;
    var vb = dk_(v.bas), vs = dk_(v.bit); if (vs <= vb) vs += 1440;
    if (vb < s && vs > b) dolu[v.kuryeId] = v.bas + '–' + v.bit + (v.restoran ? ' ' + v.restoran : '');
  });
  var izinli = {};
  DB.tum('izinler').forEach(function (x) { if (x.tarih === tarih && x.durum === IZIN.ONAY) izinli[x.kuryeId] = 1; });
  var musait = {};
  DB.tum('musaitlik').forEach(function (x) { if (x.tarih === tarih && x.durum !== 'Kaldırıldı' && x.kuryeId) musait[x.kuryeId] = x.bas + '–' + x.bit; });
  var gecmis = {}, sinir = gunEkle_(tarih, -60);
  DB.tum('mesailer').forEach(function (m) { if (m.restoranId === rid && m.tarih >= sinir) gecmis[m.kuryeId] = (gecmis[m.kuryeId] || 0) + 1; });
  var r = rid ? restoranHaritasi_()[rid] : null, g = gunNo_(tarih), puan = { Joker: 4, 'Günlükçü': 3, 'Boşta': 3, 'Part time': 2, 'Sabit part time': 1, Sabit: 0 };
  var l = DB.tum('kuryeler').filter(function (k) {
    return aktifMi_(k) && k.id !== haric && !izinli[k.id] && !dolu[k.id] && !yasakli_(k.id, rid) && k.sabitIzin !== GUNLER[g];
  }).map(function (k) {
    var p = (puan[k.tip] || 0) + (musait[k.id] ? 4 : 0) + (gecmis[k.id] ? 2 : 0) + (r && r.bolge && k.bolge && r.bolge.split(/[,;]/).some(function (x) { return x.trim() && k.bolge.indexOf(x.trim()) >= 0; }) ? 1 : 0);
    var neden = [k.tip || 'Tip yok'];
    if (musait[k.id]) neden.push('Müsait ' + musait[k.id]);
    if (gecmis[k.id]) neden.push('Burada ' + gecmis[k.id] + ' kez çalıştı');
    if (k.bolge) neden.push(k.bolge);
    return { id: k.id, ad: k.ad, tel: k.tel, tip: k.tip || '', puan: p, neden: neden.join(' · ') };
  }).sort(function (a, b2) { return b2.puan - a.puan || a.ad.localeCompare(b2.ad, 'tr'); });
  return { tarih: tarih, bas: bas, bit: bit, restoran: r ? r.ad : '', kuryeler: l.slice(0, 25) };
}
function yerineAta(token, f) {
  yoneticiKontrol_(token);
  return kilitle_(function () {
    f = f || {};
    var dg = DB.tum('degisiklikler').filter(function (x) { return x.id === f.degisiklikId; })[0];
    if (!dg) throw new Error('Değişiklik kaydı bulunamadı.');
    var k = kuryeBulAd_(f.kuryeId);
    if (!aktifMi_(k)) throw new Error('Yerine gidecek kuryeyi seç.');
    var r = dg.restoranId ? restoranHaritasi_()[dg.restoranId] : null;
    yasakKontrol_(k, r);
    var bas = saatKontrol_(f.bas || dg.bas || dg.saat, 'Başlangıç'), bit = saatKontrol_(f.bit || dg.bit, 'Bitiş');
    if (bas === bit) throw new Error('Başlangıç ve bitiş aynı olamaz.');
    var v = yeniVardiya_(k, dg.tarih, bas, bit, 'Yerine: ' + (dg.kurye || 'açık vardiya'), trZaman_(simdi_()), r);
    v.durum = ''; v.kaynak = 'Yerine';
    DB.ekle('vardiyalar', v);
    var bos = dg.saat ? dk_(bas) - dk_(dg.saat) : 0; if (bos < -720) bos += 1440; if (bos < 0) bos = 0;
    var y = DB.guncelle('degisiklikler', dg.id, { yerineId: k.id, yerine: k.ad, yerineTip: k.tip || '', bas: bas, bit: bit, bosDk: bos, durum: 'Yerine bulundu',
      yeniVardiyaId: v.id, ucretModeli: f.ucretModeli || dg.ucretModeli || '' });
    return { degisiklik: y, vardiya: vardiyaOzet_(v, null, true), kurye: { ad: k.ad, tel: k.tel } };
  });
}
/** Kuryesi henüz belli olmayan (açık) vardiya ekler. */
function acikVardiyaEkle(token, f) {
  yoneticiKontrol_(token);
  return kilitle_(function () {
    f = f || {};
    var bas = saatKontrol_(f.bas, 'Başlangıç'), bit = saatKontrol_(f.bit, 'Bitiş'), r = restoranBul_(f.restoranId);
    if (!r) throw new Error('Açık vardiya için restoran seç.');
    var tarihler = (f.tarihler || []).filter(tarihMi_), adet = tamSayi_(f.adet || 1, 1, 20, 'Kişi sayısı'), yeni = [], z = trZaman_(simdi_());
    if (!tarihler.length) throw new Error('En az bir gün seç.');
    tarihler.forEach(function (t) {
      for (var i = 0; i < adet; i++) {
        var v = yeniVardiya_({ id: '', ad: '' }, t, bas, bit, alan_(f.not, 200), z, r); v.durum = ''; v.kaynak = 'Açık'; yeni.push(v);
      }
    });
    DB.ekleCok('vardiyalar', yeni);
    return { eklenen: yeni.length };
  });
}
function vardiyaAta(token, vid, kuryeId) {
  yoneticiKontrol_(token);
  return kilitle_(function () {
    var v = vardiyaBul_(vid), k = kuryeBulAd_(kuryeId);
    if (!aktifMi_(k)) throw new Error('Kurye bulunamadı ya da aktif değil.');
    yasakKontrol_(k, v.restoranId ? restoranHaritasi_()[v.restoranId] : null);
    return vardiyaOzet_(DB.guncelle('vardiyalar', v.id, { kuryeId: k.id, kurye: k.ad, durum: '', gordu: '', geliyor: '', vardi: '', aramalar: '',
      kaynak: v.kaynak === VK.KAYITSIZ ? VK.SEF : v.kaynak }), null, true);
  });
}

/* ------------------------------------------------------------------ */
/* Ceza kuralları                                                       */
/* ------------------------------------------------------------------ */
function cezaKurallari_() {
  var l = DB.tum('cezaKurallari').filter(function (c) { return c.durum !== 'Pasif'; });
  return l;
}
/** Yeni olay yazılınca çağrılır: kurala uyuyorsa kaçıncı sefer olduğunu sayar, kesintiyi işler. */
function cezaUygula_(o) {
  if (!o || o.durum === OLAY_SAYILMAZ || o.durum === OLAY_UYARI) return o;
  var kurallar = cezaKurallari_();
  if (!kurallar.length) return o;
  var tum = DB.tum('olaylar'), oMs = zamanMs_(o.tarih + ' 12:00');
  // Haftada N kez 10 dk+ geç kalma: ayrı olay olarak yazılır, kendi kuralı işlenir
  if (o.tur === 'gec' && sayi_(o.dakika) >= 10) {
    var hb = haftaBasi_(o.tarih);
    kurallar.filter(function (c) { return c.olay === 'gecHafta'; }).slice(0, 1).forEach(function (c) {
      var say = tum.filter(function (x) { return x.kuryeId === o.kuryeId && x.tur === 'gec' && sayi_(x.dakika) >= 10 && x.durum !== OLAY_SAYILMAZ && haftaBasi_(x.tarih) === hb; }).length;
      if (say === Math.max(1, sayi_(c.esik))) olayYaz_({ tur: 'gecHafta', tarih: o.tarih, kuryeId: o.kuryeId, kurye: o.kurye, ek: hb, restoran: o.restoran,
        aciklama: hb.slice(8) + '.' + hb.slice(5, 7) + ' haftasında ' + say + '. kez 10 dk\'dan fazla geç kaldı.' });
    });
  }
  var uygun = kurallar.filter(function (c) { return c.olay === o.tur && (o.tur !== 'gec' || sayi_(o.dakika) >= sayi_(c.esik)); });
  if (!uygun.length) return o;
  var gruplar = {};
  uygun.forEach(function (c) { (gruplar[c.ad] = gruplar[c.ad] || []).push(c); });
  var ay = ayarlar_(), sonuc = [];
  Object.keys(gruplar).forEach(function (ad) {
    var onceki = tum.filter(function (x) {
      return x.id !== o.id && x.kuryeId === o.kuryeId && x.cezaAd && x.cezaAd.split(' · ').indexOf(ad) >= 0 && x.durum !== OLAY_SAYILMAZ &&
        Math.abs(zamanMs_(x.tarih + ' 12:00') - oMs) <= 30 * 86400000;
    }).length;
    var n = onceki + 1;
    var c = gruplar[ad].filter(function (x) { return sayi_(x.sefer) <= n; }).sort(function (a, b) { return sayi_(b.sefer) - sayi_(a.sefer); })[0];
    if (c) sonuc.push({ c: c, n: n });
  });
  if (!sonuc.length) return o;
  var d = { cezaAd: '', islem: '', kesinti: '', kesintiSaat: 0, kesintiTL: 0, sefer: 0 };
  sonuc.forEach(function (s) {
    var c = s.c, m = sayi_(c.miktar), b = c.birim || 'gün';
    var metin = c.islem === 'Kesinti' || m ? (m ? m + ' ' + b : '') : '';
    d.cezaAd += (d.cezaAd ? ' · ' : '') + c.ad;
    d.islem += (d.islem ? ' · ' : '') + c.islem;
    d.kesinti += (d.kesinti ? ' · ' : '') + (metin ? metin + ' – ' : '') + c.ad + (s.n > 1 ? ' (' + s.n + '. sefer)' : '') + (c.islem && c.islem !== 'Kesinti' ? ' · ' + c.islem : '');
    if (b === 'saat') d.kesintiSaat += m; else if (b === 'gün') d.kesintiSaat += m * (sayi_(ay.gunSaat) || 10); else d.kesintiTL += m;
    d.sefer = Math.max(d.sefer, s.n);
  });
  var y = DB.guncelle('olaylar', o.id, d);
  for (var x in d) o[x] = d[x];
  return y;
}
/** Elle olay / ceza işleme (şikayet, kaza, kavga...). Kural varsa kesinti kendiliğinden hesaplanır. */
function cezaIsle(token, f) {
  yoneticiKontrol_(token);
  return kilitle_(function () {
    f = f || {};
    var k = kuryeBulAd_(f.kuryeId);
    if (!k) throw new Error('Kuryeyi seç.');
    if (ELLE_OLAY.indexOf(f.tur) < 0) throw new Error('Olay türünü seç.');
    var tarih = tarihMi_(f.tarih) ? f.tarih : trTarih_(simdi_());
    var o = olayYaz_({ tur: f.tur, tarih: tarih, kuryeId: k.id, kurye: k.ad, ek: rastgele_(6), dakika: sayi_(f.dakika), restoran: f.restoran || '',
      aciklama: alan_(f.aciklama, 300) || OLAY[f.tur], durum: f.tur === 'olumlu' ? OLAY_SAYILMAZ : (f.durum || OLAY_SAYILIR) });
    var d = {};
    if (f.ciddiyet) d.ciddiyet = alan_(f.ciddiyet, 30);
    if (f.islem && !o.islem) d.islem = alan_(f.islem, 80);
    if (f.kesinti && !o.kesinti) d.kesinti = alan_(f.kesinti, 80);
    if (f.takip) { d.takip = 'Evet'; d.takipTarih = tarihMi_(f.takipTarih) ? f.takipTarih : ''; }
    if (Object.keys(d).length) o = DB.guncelle('olaylar', o.id, d);
    return olayOzet_(o);
  });
}

/* ------------------------------------------------------------------ */
/* Puantaj                                                              */
/* ------------------------------------------------------------------ */
function puantaj(token, bas, bit) {
  yoneticiKontrol_(token);
  var a = aralik_(bas, bit, 62), kur = kuryeHaritasi_(), g = {};
  function kayit(id, ad) {
    var k = kur[id] || {};
    return g[id] = g[id] || { kuryeId: id, ad: k.ad || ad, tip: k.tip || '', fatura: k.fatura || '', restoran: '', gunler: {}, sure: 0, paket: 0, cift: 0, kazanc: 0,
      gec: 0, erken: 0, unuttu: 0, gelmedi: 0, terk: 0, kesintiSaat: 0, kesintiTL: 0, cezalar: [], saatlik: sayi_(k.saatlik) };
  }
  DB.tum('mesailer').forEach(function (m) {
    if (m.tarih < a.bas || m.tarih > a.bit || m.durum === MD.RED || m.durum === MD.ACIK) return;
    var x = kayit(m.kuryeId, m.kurye);
    x.gunler[m.tarih] = 1; x.sure += sayi_(m.sure); x.paket += sayi_(m.paket); x.cift += sayi_(m.cift); x.kazanc += sayi_(m.toplam);
    if (m.otoKapandi) x.unuttu++;
    if (m.restoran && x.restoran.indexOf(m.restoran) < 0) x.restoran += (x.restoran ? ', ' : '') + m.restoran;
    if (sayi_(m.saatlik)) x.saatlik = sayi_(m.saatlik);
  });
  DB.tum('olaylar').forEach(function (o) {
    if (o.tarih < a.bas || o.tarih > a.bit || o.durum === OLAY_SAYILMAZ) return;
    var x = kayit(o.kuryeId, o.kurye);
    if (o.tur === 'gec') x.gec++;
    else if (o.tur === 'erken') x.erken++;
    else if (o.tur === 'gelmedi') x.gelmedi++;
    else if (o.tur === 'terk') x.terk++;
    if (o.kesinti) { x.cezalar.push(o.tarih.slice(8) + '.' + o.tarih.slice(5, 7) + ' ' + o.kesinti); x.kesintiSaat += sayi_(o.kesintiSaat); x.kesintiTL += sayi_(o.kesintiTL); }
  });
  var l = Object.keys(g).map(function (id) {
    var x = g[id];
    x.gun = Object.keys(x.gunler).length; delete x.gunler;
    x.kazanc = yuvarla_(x.kazanc);
    x.kesintiTutar = yuvarla_(x.kesintiSaat * x.saatlik + x.kesintiTL);
    x.net = yuvarla_(x.kazanc - x.kesintiTutar);
    return x;
  }).sort(function (p, q) { return p.ad.localeCompare(q.ad, 'tr'); });
  return { bas: a.bas, bit: a.bit, satirlar: l };
}

/* ------------------------------------------------------------------ */
/* İşletme saatleri, en az kurye ve hedef kadro                         */
/* ------------------------------------------------------------------ */
function kapsam_(tarih) {
  var g = gunNo_(tarih), kur = kuryeHaritasi_(), vl = DB.tum('vardiyalar').filter(function (v) { return v.tarih === tarih; });
  var izinGun = {};
  DB.tum('izinler').forEach(function (x) { if (x.tarih === tarih && x.durum === IZIN.ONAY) izinGun[x.kuryeId] = 1; });
  return DB.tum('restoranlar').filter(function (r) { return r.durum !== 'Pasif'; }).map(function (r) {
    var benim = vl.filter(function (v) { return v.restoranId === r.id; });
    var gecerli = benim.filter(vardiyaGecerli_);
    var eksik = [];
    jsonDizi_(r.saatKurali).forEach(function (c) {
      if (gunlerCoz_(c.g).indexOf(g) < 0) return;
      var b = dk_(c.b), s = dk_(c.s), n = sayi_(c.n); if (s <= b) s += 1440;
      var parca = null;
      for (var t = b; t < s; t += 30) {
        var say = gecerli.filter(function (v) { var vb = dk_(v.bas), vs = dk_(v.bit); if (vs <= vb) vs += 1440; return vb <= t && vs >= t + 30; }).length;
        if (say < n) { if (parca && parca.var === say && parca.s === t) parca.s = t + 30; else { parca = { b: t, s: t + 30, var: say, gerek: n }; eksik.push(parca); } }
        else parca = null;
      }
    });
    var hedef = sayi_(jsonDizi_(r.hedef)[g]), kadro = Object.keys(kur).filter(function (id) { return aktifMi_(kur[id]) && kur[id].restoranId === r.id; }).length;
    var uyari = benim.filter(function (v) { return v.kuryeId && !v.durum && (izinGun[v.kuryeId] || (kur[v.kuryeId] && kur[v.kuryeId].sabitIzin === GUNLER[g])); })
      .map(function (v) { return v.kurye + ' izinli ama vardiyada (' + v.bas + '–' + v.bit + ')'; });
    var acik = benim.filter(function (v) { return !v.kuryeId && !v.durum && v.kaynak !== VK.KAYITSIZ; }).length;
    return { restoranId: r.id, ad: r.ad, planli: gecerli.length, acik: acik, hedef: hedef, kadro: kadro,
      eksik: eksik.map(function (p) { return { bas: dkSaat_(p.b), bit: dkSaat_(p.s), var: p.var, gerek: p.gerek }; }), uyari: uyari,
      gelmeyecek: benim.filter(function (v) { return v.durum === VD.GELMEYECEK; }).length };
  });
}
function kapsam(token, tarih) {
  yoneticiKontrol_(token);
  tarih = tarihMi_(tarih) ? tarih : trTarih_(simdi_());
  return { tarih: tarih, restoranlar: kapsam_(tarih) };
}

/* ------------------------------------------------------------------ */
/* Risk ve yeni kurye takibi                                            */
/* ------------------------------------------------------------------ */
function riskListe(token) {
  yoneticiKontrol_(token);
  var bugun = trTarih_(simdi_()), g7 = gunEkle_(bugun, -7), g30 = gunEkle_(bugun, -30), kur = kuryeHaritasi_(), s = {};
  function x(id, ad) { return s[id] = s[id] || { id: id, ad: (kur[id] || {}).ad || ad, tip: (kur[id] || {}).tip || '', ariza7: 0, ariza30: 0, gelmedi: 0, gec: 0, sikayet: 0, kaza: 0, terk: 0 }; }
  DB.tum('degisiklikler').forEach(function (d) {
    if (!d.kuryeId || d.tarih < g30 || !/ar[ıi]za/i.test(d.neden + ' ' + d.olay)) return;
    var r = x(d.kuryeId, d.kurye); r.ariza30++; if (d.tarih >= g7) r.ariza7++;
  });
  DB.tum('olaylar').forEach(function (o) {
    if (o.tarih < g30 || o.durum === OLAY_SAYILMAZ) return;
    var r = x(o.kuryeId, o.kurye);
    if (o.tur === 'gelmedi') r.gelmedi++; else if (o.tur === 'gec') r.gec++; else if (o.tur === 'sikayet') r.sikayet++;
    else if (o.tur === 'kaza') r.kaza++; else if (o.tur === 'terk' || o.tur === 'erken') r.terk++; else if (o.tur === 'ekipman') { r.ariza30++; if (o.tarih >= g7) r.ariza7++; }
  });
  var l = Object.keys(s).map(function (id) {
    var r = s[id], b = [];
    if (r.ariza7 >= 2) b.push('Sık arıza (7 günde ' + r.ariza7 + ')');
    else if (r.ariza30 >= 3) b.push('Sürekli arıza (30 günde ' + r.ariza30 + ')');
    if (r.gelmedi >= 2) b.push(r.gelmedi + ' kez gelmedi');
    if (r.gec >= 4) b.push(r.gec + ' kez geç kaldı');
    if (r.terk >= 1) b.push(r.terk + ' kez vardiyayı bıraktı');
    if (r.sikayet >= 2) b.push(r.sikayet + ' şikayet');
    if (r.kaza >= 1) b.push(r.kaza + ' kaza');
    r.bayrak = b; r.seviye = b.length >= 3 ? 'Yüksek' : b.length === 2 ? 'Orta' : 'Düşük';
    return r;
  }).filter(function (r) { return r.bayrak.length && (!kur[r.id] || kur[r.id].durum !== KD.AYRILDI); })
    .sort(function (a, b) { return b.bayrak.length - a.bayrak.length || a.ad.localeCompare(b.ad, 'tr'); });
  return { kuryeler: l };
}
function yeniKuryeListe(token) {
  yoneticiKontrol_(token);
  var bugun = trTarih_(simdi_()), sinir = gunEkle_(bugun, -14), rh = restoranHaritasi_();
  return { kuryeler: DB.tum('kuryeler').filter(function (k) { return aktifMi_(k) && (k.basTarih || k.kayit.slice(0, 10)) >= sinir; }).map(function (k) {
    var bas = k.basTarih || k.kayit.slice(0, 10), gun = gunFarki_(bas, bugun) + 1, bekleyen = '';
    [[1, 'arama1'], [3, 'arama3'], [10, 'arama10']].forEach(function (a) { if (!bekleyen && gun >= a[0] && !k[a[1]]) bekleyen = a[0] + '. gün araması'; });
    return { id: k.id, ad: k.ad, tel: k.tel, tip: k.tip || '', restoran: (rh[k.restoranId] || {}).ad || '', basTarih: bas, gun: gun,
      arama1: k.arama1 || '', arama3: k.arama3 || '', arama10: k.arama10 || '', aramaNot: k.aramaNot || '', bekleyen: bekleyen };
  }).sort(function (a, b) { return (b.bekleyen ? 1 : 0) - (a.bekleyen ? 1 : 0) || (a.basTarih < b.basTarih ? 1 : -1); }) };
}
function aramaIsaretle(token, kuryeId, gun, not) {
  yoneticiKontrol_(token);
  return kilitle_(function () {
    var k = kuryeBulAd_(kuryeId); if (!k) throw new Error('Kurye bulunamadı.');
    var alan = { 1: 'arama1', 3: 'arama3', 10: 'arama10' }[gun]; if (!alan) throw new Error('Geçersiz arama.');
    var d = {}; d[alan] = trZaman_(simdi_()) + (not ? ' · ' + alan_(not, 150) : '');
    if (not) d.aramaNot = alan_(not, 300);
    DB.guncelle('kuryeler', k.id, d);
    return true;
  });
}

/* ------------------------------------------------------------------ */
/* Toplu şifre ve şef linki                                             */
/* ------------------------------------------------------------------ */
function rakamSifre_() { var s = ''; while (s.length < 4) s += Math.floor(Math.random() * 10); return s.charAt(0) === '0' ? '1' + s.slice(1) : s; }
/** Şifresi olmayan aktif kuryelere 4 haneli şifre üretir. Şifreler yalnız bu cevapta görünür, tabloda özet olarak saklanır. */
function topluSifre(token, ids) {
  yoneticiKontrol_(token);
  return kilitle_(function () {
    var secili = Array.isArray(ids) && ids.length ? kume_(ids) : null, sonuc = [];
    DB.tum('kuryeler').forEach(function (k) {
      if (!aktifMi_(k)) return;
      if (secili ? !secili[k.id] : k.pinOzet) return;
      var pin = rakamSifre_(), tuz = rastgele_(12);
      DB.guncelle('kuryeler', k.id, { tuz: tuz, pinOzet: sha256_(tuz + pin), token: '', tokenT: '' });
      sonuc.push({ id: k.id, ad: k.ad, tel: k.tel, pin: pin });
    });
    return { kuryeler: sonuc.sort(function (a, b) { return a.ad.localeCompare(b.ad, 'tr'); }) };
  });
}
function sefLinki(token, restoranId, yenile) {
  yoneticiKontrol_(token);
  return kilitle_(function () {
    var r = restoranBul_(restoranId); if (!r) throw new Error('Restoran bulunamadı.');
    var a = r.sefAnahtar;
    if (!a || yenile) { a = rastgele_(20); DB.guncelle('restoranlar', r.id, { sefAnahtar: a }); }
    return { anahtar: a };
  });
}
function gmLinki(token, yenile) {
  yoneticiKontrol_(token);
  var a = DB.gizli('gmAnahtar');
  if (!a || yenile) { a = rastgele_(24); DB.gizliYaz('gmAnahtar', a); }
  return { anahtar: a };
}
/** Şef / genel müdür sayfası: giriş gerektirmez, anahtarla açılır; sadece bugünün ve yarının kadrosunu gösterir. */
function sefVeri(anahtar, tarih) {
  anahtar = String(anahtar || '');
  if (anahtar.length < 16) throw new Error('Link geçersiz.');
  var gm = DB.gizli('gmAnahtar') === anahtar, rl = DB.tum('restoranlar').filter(function (r) { return r.durum !== 'Pasif' && (gm || r.sefAnahtar === anahtar); });
  if (!rl.length) throw new Error('Link geçersiz ya da yenilenmiş. Yöneticiden yeni link iste.');
  var z = simdi_(), bugun = trTarih_(z), t = tarihMi_(tarih) && gunFarki_(bugun, tarih) >= -1 && gunFarki_(bugun, tarih) <= SEF_GUN ? tarih : bugun;
  var kur = kuryeHaritasi_(), ay = ayarlar_();
  var mes = {};
  DB.tum('mesailer').forEach(function (m) { if (m.vardiyaId) mes[m.vardiyaId] = m; });
  var kap = {};
  kapsam_(t).forEach(function (k) { kap[k.restoranId] = k; });
  return { firma: ay.firma, tarih: t, bugun: bugun, gm: gm, zaman: z, restoranlar: rl.map(function (r) {
    var sid = sefIdBul_(r, kur);
    var vl = DB.tum('vardiyalar').filter(function (v) { return v.restoranId === r.id && v.tarih === t && v.durum !== VD.IPTAL; })
      .map(function (v) {
        var o = vardiyaOzet_(v), m = mes[v.id], d = '';
        if (!v.kuryeId && v.kaynak === VK.KAYITSIZ) d = 'Uygulamada kayıtlı değil';
        else if (!v.kuryeId) d = 'Açık – kurye aranıyor';
        else if (v.durum === VD.IZINLI) d = 'İzinli';
        else if (v.durum === VD.GELMEYECEK) d = 'Gelmeyecek';
        else if (m) d = m.durum === MD.ACIK ? 'Mesaide (giriş ' + m.giris.slice(11) + (sayi_(m.gecikme) > ay.tolerans ? ', ' + m.gecikme + ' dk geç' : '') + ')' : 'Çıktı ' + (m.cikis || '').slice(11);
        else if (o.basMs > z) d = 'Bekleniyor';
        else if (o.bitMs < z) d = 'Gelmedi';
        else d = 'Gelmedi – ' + Math.round((z - o.basMs) / 60000) + ' dk geçti';
        return { kurye: v.kurye || '', tel: v.kuryeId && kur[v.kuryeId] ? kur[v.kuryeId].tel : '', bas: v.bas, bit: v.bit, durum: d, yerine: v.kaynak === 'Yerine', not: v.not || '', sef: !!sid && v.kuryeId === sid,
          id: v.id, sefEkledi: (v.kaynak === VK.SEF || v.kaynak === VK.KAYITSIZ) && !m, kayitsiz: !v.kuryeId && v.kaynak === VK.KAYITSIZ };
      }).sort(function (a, b) { return a.bas < b.bas ? -1 : 1; });
    var k = kap[r.id] || {};
    return { id: r.id, ad: r.ad, adres: r.adres || '', vardiyalar: vl, eksik: k.eksik || [], hedef: k.hedef || 0, sef: sid && kur[sid] ? kur[sid].ad : '' };
  }) };
}

/* ------------------------------------------------------------------ */
/* Genel kayıt tabloları (işe alım, çanta, yasaklar, ücret anlaşması...) */
/* ------------------------------------------------------------------ */
var KAYIT_TABLO = ['basvurular', 'ihtiyaclar', 'musaitlik', 'canta', 'subeYasak', 'subeGecmis', 'ucretAnlasma', 'cezaKurallari', 'degisiklikler', 'izinler'];
function kayitTablo_(t) { if (KAYIT_TABLO.indexOf(t) < 0 || !SEMA[t]) throw new Error('Geçersiz tablo.'); return SEMA[t]; }
function kayitListe(token, tablo, bas, bit) {
  yoneticiKontrol_(token);
  var s = kayitTablo_(tablo), tarihli = s.alanlar.some(function (a) { return a[0] === 'tarih'; });
  var l = DB.tum(tablo);
  if (tarihli && (bas || bit)) l = l.filter(function (x) { return (!bas || x.tarih >= bas) && (!bit || x.tarih <= bit); });
  return { kayitlar: l.sort(function (a, b) { return String(b.tarih || b.zaman || '') < String(a.tarih || a.zaman || '') ? -1 : 1; }) };
}
function kayitKaydet(token, tablo, f) {
  yoneticiKontrol_(token);
  return kilitle_(function () {
    var s = kayitTablo_(tablo); f = f || {};
    var var_ = f.id ? DB.tum(tablo).filter(function (x) { return x.id === f.id; })[0] : null;
    if (f.id && !var_) throw new Error('Kayıt bulunamadı.');
    var d = {}, kur = null, rh = null;
    s.alanlar.forEach(function (a) {
      var ad = a[0], v = f[ad];
      if (ad === 'id' || v === undefined) return;
      var tur = a[3] || (a[2] === 'n' ? 'sayi' : 'metin');
      if (tur === 'sayi') d[ad] = v === '' ? 0 : sayi_(v);
      else if (tur === 'tarih') { if (v && !tarihMi_(v)) throw new Error(a[1] + ' hatalı.'); d[ad] = v || ''; }
      else if (tur === 'saat') d[ad] = v ? saatKontrol_(v, a[1]) : '';
      else if (tur === 'tel') d[ad] = v ? (telDuzelt_(v) || alan_(v, 20)) : '';
      else if (tur === 'kurye') return; // ad kuryeId'den gelir
      else if (tur === 'restoran') return;
      else d[ad] = alan_(v, tur === 'uzun' ? 1000 : 300);
    });
    if (f.kuryeId !== undefined) {
      kur = kuryeHaritasi_(); var k = kur[f.kuryeId];
      if (f.kuryeId && !k) throw new Error('Kurye bulunamadı.');
      d.kuryeId = k ? k.id : '';
      var kAlan = s.alanlar.filter(function (a) { return a[3] === 'kurye'; })[0];
      if (kAlan) d[kAlan[0]] = k ? k.ad : (f[kAlan[0]] !== undefined ? alan_(f[kAlan[0]], 80) : '');
      if (tablo === 'musaitlik' && k) { d.ad = k.ad; if (!d.tel) d.tel = k.tel; }
    }
    if (f.restoranId !== undefined) {
      rh = restoranHaritasi_(); var r = rh[f.restoranId];
      d.restoranId = r ? r.id : '';
      var rAlan = s.alanlar.filter(function (a) { return a[3] === 'restoran'; })[0];
      if (rAlan) d[rAlan[0]] = r ? r.ad : '';
    }
    var son = {}; [var_ || {}, d].forEach(function (o) { for (var x in o) son[x] = o[x]; });
    kayitKontrol_(tablo, son);
    if (!var_) {
      son.id = yeniId_({ basvurular: 'B', ihtiyaclar: 'H', musaitlik: 'Y', canta: 'C', subeYasak: 'S', subeGecmis: 'T', ucretAnlasma: 'U', cezaKurallari: 'Z', degisiklikler: 'G', izinler: 'I' }[tablo]);
      if (s.alanlar.some(function (a) { return a[0] === 'zaman'; }) && !son.zaman) son.zaman = trZaman_(simdi_());
      if (s.alanlar.some(function (a) { return a[0] === 'tarih'; }) && !son.tarih && tablo !== 'cezaKurallari') son.tarih = trTarih_(simdi_());
      DB.ekle(tablo, son);
      return son;
    }
    return DB.guncelle(tablo, var_.id, d);
  });
}
function kayitKontrol_(t, x) {
  if (t === 'basvurular') { if (alan_(x.ad).length < 3) throw new Error('Adayın adını yaz.'); if (!x.durum) x.durum = 'Yeni'; }
  if (t === 'ihtiyaclar') { if (!x.restoran) throw new Error('İşletmeyi seç.'); if (!x.durum) x.durum = 'Açık'; }
  if (t === 'musaitlik') { if (!x.ad) throw new Error('İsmi yaz.'); if (!tarihMi_(x.tarih)) throw new Error('Günü seç.'); if (!x.durum) x.durum = 'Aktif'; }
  if (t === 'canta') { if (!x.kurye) throw new Error('Kuryeyi seç.'); if (!x.durum) x.durum = 'Çanta verilecek'; }
  if (t === 'subeYasak') { if (!x.kuryeId || !x.restoranId) throw new Error('Kurye ve şubeyi seç.'); if (!x.durum) x.durum = 'Aktif'; }
  if (t === 'subeGecmis') { if (!x.kurye) throw new Error('Kuryeyi seç.'); }
  if (t === 'ucretAnlasma') { if (!x.kuryeId) throw new Error('Kuryeyi seç.'); if (!tarihMi_(x.tarih)) throw new Error('Günü seç.'); if (!(sayi_(x.saatlik) > 0) && String(x.paketUcret || '') === '') throw new Error('Saatlik ücreti yaz.'); }
  if (t === 'cezaKurallari') {
    if (alan_(x.ad).length < 3) throw new Error('Kuralın adını yaz.');
    if (!OLAY[x.olay]) throw new Error('Kuralın hangi olayda işleyeceğini seç.');
    if (['saat', 'gün', 'TL'].indexOf(x.birim) < 0) x.birim = 'gün';
    if (!x.durum) x.durum = 'Aktif';
  }
  if (t === 'degisiklikler') { if (!tarihMi_(x.tarih)) throw new Error('Tarihi seç.'); if (!x.olay) throw new Error('Ne olduğunu seç.'); if (!x.durum) x.durum = 'Aranıyor'; }
}
function kayitSil(token, tablo, id) {
  yoneticiKontrol_(token);
  kayitTablo_(tablo);
  return kilitle_(function () { DB.sil(tablo, [id]); return true; });
}
/** Başvurudan kurye oluşturur; giriş şifresi bir kez gösterilir. */
function basvuruIseAl(token, id, f) {
  yoneticiKontrol_(token);
  var b = DB.tum('basvurular').filter(function (x) { return x.id === id; })[0];
  if (!b) throw new Error('Başvuru bulunamadı.');
  if (b.kuryeId) throw new Error('Bu aday zaten kurye olarak eklendi.');
  f = f || {};
  var pin = rakamSifre_();
  var k = kuryeKaydet(token, { ad: b.ad, tel: f.tel || b.tel, restoranId: f.restoranId || b.restoranId || '', saatlik: f.saatlik, paketUcret: f.paketUcret,
    durum: 'Aktif', pin: pin, tip: f.tip || b.tip || 'Sabit', bolge: b.bolge || b.ilce || '', dogum: b.dogum || '', basTarih: trTarih_(simdi_()), basvuruTarih: b.tarih || '',
    fatura: b.fatura === 'Evet' ? 'Faturalı' : b.fatura === 'Hayır' ? 'Faturasız' : '', canta: b.canta || '', motor: b.motor || '' });
  kilitle_(function () { DB.guncelle('basvurular', b.id, { durum: 'İşe alındı', kuryeId: k.id }); });
  return { kurye: k, pin: pin };
}

/* ------------------------------------------------------------------ */
/* mantik.js içinden çağrılan kancalar                                 */
/* ------------------------------------------------------------------ */
/** kuryeKaydet: ek alanlar, "Ayrıldı" durumu, şube geçmişi */
function kuryeEkAlanlar_(f, d, k) {
  KURYE_EK.forEach(function (a) {
    if (f[a] === undefined) return;
    var v = alan_(f[a], a === 'musaitlikNot' || a === 'izinNot' || a === 'ucretNot' ? 300 : 120);
    if ((a === 'basTarih' || a === 'cikisTarih' || a === 'dogum' || a === 'basvuruTarih') && v && !tarihMi_(v)) throw new Error('Tarih hatalı: ' + a);
    if (a === 'tip' && v && KURYE_TIPLERI.indexOf(v) < 0) throw new Error('Geçersiz çalışma tipi.');
    if (a === 'sabitIzin' && v && GUNLER.indexOf(v) < 0) throw new Error('Sabit izin günü Pzt…Paz olmalı.');
    d[a] = v;
  });
  if (d.durum === KD.AYRILDI && !(d.cikisTarih || (k && k.cikisTarih))) d.cikisTarih = trTarih_(simdi_());
}
function kuryeEkSonra_(k, d, f) {
  if (k && d.restoranId !== undefined && d.restoranId !== (k.restoranId || '')) {
    var rh = restoranHaritasi_();
    DB.ekle('subeGecmis', { id: yeniId_('T'), tarih: trTarih_(simdi_()), kuryeId: k.id, kurye: d.ad || k.ad, eski: (rh[k.restoranId] || {}).ad || '',
      yeni: (rh[d.restoranId] || {}).ad || '', neden: alan_(f.subeNeden, 80) || 'Panelden', not: '' });
  }
}
function kuryeOzetEk_(k, o) {
  KURYE_EK.forEach(function (a) { o[a] = k[a] || ''; });
  o.sifreVar = !!k.pinOzet; o.sifreDegis = k.sifreDegis === 'Evet';
  o.arama1 = k.arama1 || ''; o.arama3 = k.arama3 || ''; o.arama10 = k.arama10 || '';
  return o;
}
function restoranEk_(f, d) {
  ['kurallar', 'yetkili', 'sef', 'acilis', 'kapanis', 'girisKodu', 'bolge'].forEach(function (a) { if (f[a] !== undefined) d[a] = alan_(f[a], a === 'kurallar' ? 3000 : 120); });
  ['yetkiliTel', 'sefTel'].forEach(function (a) { if (f[a] !== undefined) d[a] = f[a] ? (telDuzelt_(f[a]) || alan_(f[a], 20)) : ''; });
  if (f.acilis) saatKontrol_(f.acilis, 'Açılış');
  if (f.kapanis) saatKontrol_(f.kapanis, 'Kapanış');
  ['hakSaatlik', 'hakPaket', 'hakPaketF'].forEach(function (a) { if (f[a] !== undefined) d[a] = String(f[a]).trim() === '' ? '' : String(ucret_(f[a], 'Kurye ücreti')); });
  ['hedef', 'izinKota'].forEach(function (a) {
    if (f[a] === undefined) return;
    var l = Array.isArray(f[a]) ? f[a] : jsonDizi_(f[a]);
    d[a] = l.length ? JSON.stringify(GUNLER.map(function (g, i) { return l[i] === '' || l[i] === null || l[i] === undefined ? null : tamSayi_(l[i], 0, 99, 'Sayı'); })) : '';
  });
  if (f.kotaKapat !== undefined) d.kotaKapat = f.kotaKapat === true || f.kotaKapat === 'EVET' ? 'EVET' : '';
  if (f.saatKurali !== undefined) {
    var kl = Array.isArray(f.saatKurali) ? f.saatKurali : jsonDizi_(f.saatKurali);
    d.saatKurali = JSON.stringify(kl.filter(function (c) { return c && c.b && c.s; }).map(function (c) {
      return { g: alan_(c.g, 30) || 'Her gün', b: saatKontrol_(c.b, 'Kural başlangıcı'), s: saatKontrol_(c.s, 'Kural bitişi'), n: tamSayi_(c.n, 1, 50, 'En az kurye') };
    }));
  }
}
function restoranOzetEk_(r, o) {
  ['kurallar', 'yetkili', 'yetkiliTel', 'sef', 'sefTel', 'acilis', 'kapanis', 'kotaKapat', 'hakSaatlik', 'hakPaket', 'hakPaketF', 'girisKodu', 'bolge'].forEach(function (a) { o[a] = r[a] || ''; });
  o.hedef = jsonDizi_(r.hedef); o.izinKota = jsonDizi_(r.izinKota); o.saatKurali = jsonDizi_(r.saatKurali); o.sefLink = !!r.sefAnahtar;
  o.sefId = sefIdBul_(r, kuryeHaritasi_());
  return o;
}
/** Kurulumda (tablo boşsa) varsayılan ceza kuralları */
function cezaVarsayilan_() {
  if (DB.tum('cezaKurallari').length) return 0;
  DB.ekleCok('cezaKurallari', VARSAYILAN_CEZA.map(function (c, i) {
    return { id: 'Z' + (i + 1), ad: c[0], olay: c[1], esik: c[2], sefer: c[3], islem: c[4], miktar: c[5], birim: c[6], durum: 'Aktif', not: '' };
  }));
  return VARSAYILAN_CEZA.length;
}
/** yoneticiVeri'ye eklenir: bekleyen izinler, gün içi değişiklikler, bugünün kapsam uyarıları */
function yoneticiEk_(o, bugun) {
  o.izinBekleyen = DB.tum('izinler').filter(function (x) { return x.durum === IZIN.BEKLIYOR; }).length;
  o.degisiklikler = DB.tum('degisiklikler').filter(function (x) { return x.tarih >= gunEkle_(bugun, -1); })
    .sort(function (a, b) { return a.zaman < b.zaman ? 1 : -1; });
  o.kapsam = kapsam_(bugun);
  o.sifresiz = DB.tum('kuryeler').filter(function (k) { return aktifMi_(k) && !k.pinOzet; }).length;
  var ay = ayarlar_(), p = izinPencere_(simdi_(), ay);
  o.ayar.gunSaat = ay.gunSaat; o.ayar.izinGun = ay.izinGun; o.ayar.izinSaat = ay.izinSaat; o.ayar.izinSure = ay.izinSure;
  p.metin = izinPencereMetin_(p); o.izinPencere = p;
  o.hakedisItiraz = DB.tum('hakedisler').filter(function (x) { return x.durum === HK.RED; }).length;
  var bgn = trTarih_(simdi_());
  o.kayitsizVardiya = DB.tum('vardiyalar').filter(function (v) { return v.kaynak === VK.KAYITSIZ && !v.kuryeId && !v.durum && v.tarih >= bgn; })
    .map(function (v) { return { id: v.id, kurye: v.kurye, kuryeId: '', kaynak: v.kaynak, tarih: v.tarih, bas: v.bas, bit: v.bit, restoran: v.restoran, restoranId: v.restoranId }; });
}

/* ------------------------------------------------------------------ */
/* İzin seçim penceresi (varsayılan: her Cumartesi 16:00, 4 saat)      */
/* ------------------------------------------------------------------ */
/** Açıksa şu anki pencereyi, kapalıysa bir sonrakini verir. haftaBas–haftaBit: izin seçilen hafta. */
function izinPencere_(z, ay) {
  ay = ay || ayarlar_();
  var g = Math.min(6, Math.max(0, Math.round(sayi_(ay.izinGun))));
  var m = /^(\d{1,2}):(\d{2})$/.exec(String(ay.izinSaat || '').trim()), saat = m && +m[1] < 24 && +m[2] < 60 ? iki_(+m[1]) + ':' + m[2] : '16:00';
  var sureSaat = Math.min(72, Math.max(1, sayi_(ay.izinSure) || 4)), sure = sureSaat * 3600000;
  var bugun = trTarih_(z), basT = gunEkle_(bugun, -((gunNo_(bugun) - g + 7) % 7)), bas = zamanMs_(basT + ' ' + saat);
  if (bas > z) { basT = gunEkle_(basT, -7); bas = zamanMs_(basT + ' ' + saat); }
  var acik = z < bas + sure;
  if (!acik) { basT = gunEkle_(basT, 7); bas = zamanMs_(basT + ' ' + saat); }
  var hb = gunEkle_(haftaBasi_(basT), 7);
  return { acik: acik, bas: bas, bit: bas + sure, haftaBas: hb, haftaBit: gunEkle_(hb, 6), gun: g, saat: saat, bitSaat: trSaat_(bas + sure), sureSaat: sureSaat };
}
function izinPencereMetin_(p) {
  return 'İzin seçimi her ' + GUN_UZUN[p.gun] + ' ' + p.saat + ' – ' + p.bitSaat + ' arası açık. ' +
    (p.acik ? 'Şu an açık, ' + p.bitSaat + ' itibarıyla kapanır.' : 'Sonraki açılış: ' + tarihKisa_(trTarih_(p.bas)) + ' ' + GUN_UZUN[p.gun] + ' ' + p.saat + '.');
}
function ayarEk_(a) {
  if (a.izinGun !== undefined) DB.ayarYaz('izinGun', tamSayi_(a.izinGun, 0, 6, 'İzin günü'));
  if (a.izinSaat !== undefined) DB.ayarYaz('izinSaat', saatKontrol_(a.izinSaat, 'İzin açılış'));
  if (a.izinSure !== undefined) DB.ayarYaz('izinSure', tamSayi_(a.izinSure, 1, 72, 'İzin açık kalma süresi'));
}
/** Kuryenin takvimine her hafta "İzin seçimi açık" etkinliği ve hatırlatması eklenir. */
function takvimEk_(s, k, ut, temiz, ay, z) {
  if (!k || k.durum !== KD.AKTIF) return;
  var p = izinPencere_(z, ay);
  for (var i = 0; i < 4; i++) {
    var b = p.bas + i * 7 * 86400000, hb = gunEkle_(p.haftaBas, i * 7);
    s.push('BEGIN:VEVENT', 'UID:izin-' + trTarih_(b) + '@akillikurye', 'DTSTAMP:' + ut(z), 'DTSTART:' + ut(b), 'DTEND:' + ut(b + p.sureSaat * 3600000),
      'SUMMARY:İzin seçimi açık (' + p.bitSaat + ' kapanır)', 'DESCRIPTION:' + temiz(tarihKisa_(hb) + ' – ' + tarihKisa_(gunEkle_(hb, 6)) + ' haftasının izin gününü uygulamadan seç'),
      'BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:İzin seçimi açıldı', 'TRIGGER:-PT0M', 'END:VALARM', 'END:VEVENT');
  }
}

/* ------------------------------------------------------------------ */
/* Şefler: her restorana bir şef kurye                                  */
/* ------------------------------------------------------------------ */
function adNorm_(s) { return String(s || '').replace(/\(\s*şef[^)]*\)/gi, '').replace(/\(\s*ŞEF[^)]*\)/g, '').toLocaleLowerCase('tr').replace(/\s+/g, ' ').trim(); }
/** Restoranın şef kuryesi: atanmışsa sefId, eski kayıtlarda sadece ad yazılıysa aynı adlı tek aktif kurye. */
function sefIdBul_(r, kur) {
  if (!r) return '';
  if (r.sefId) return kur[r.sefId] ? r.sefId : '';
  var ad = adNorm_(r.sef);
  if (!ad) return '';
  var l = Object.keys(kur).filter(function (id) { return aktifMi_(kur[id]) && adNorm_(kur[id].ad) === ad; });
  return l.length === 1 ? l[0] : '';
}
function sefAta(token, restoranId, kuryeId) {
  yoneticiKontrol_(token);
  return kilitle_(function () {
    var r = restoranBul_(restoranId); if (!r) throw new Error('Restoran bulunamadı.');
    var kur = kuryeHaritasi_(), eski = sefIdBul_(r, kur), k = kuryeId ? kur[kuryeId] : null, z = trTarih_(simdi_());
    if (kuryeId && !k) throw new Error('Kurye bulunamadı.');
    if (k && !aktifMi_(k)) throw new Error(k.ad + ' aktif değil. Önce kuryeyi aktif yap.');
    var d = { sefId: k ? k.id : '', sef: k ? k.ad : '', sefTel: k ? k.tel : '' };
    if (k && !r.sefAnahtar) d.sefAnahtar = rastgele_(20);
    DB.guncelle('restoranlar', r.id, d);
    if (k) {
      var kd = {};
      if (k.rol !== 'Şef') kd.rol = 'Şef';
      if (!k.restoranId) kd.restoranId = r.id;
      if (Object.keys(kd).length) DB.guncelle('kuryeler', k.id, kd);
      if (eski !== k.id) DB.ekle('subeGecmis', { id: yeniId_('T'), tarih: z, kuryeId: k.id, kurye: k.ad, eski: '', yeni: r.ad, neden: 'Şef olarak atandı', not: '' });
    }
    if (eski && eski !== (k ? k.id : '') && kur[eski]) {
      var baska = DB.tum('restoranlar').some(function (x) { return x.id !== r.id && x.durum !== 'Pasif' && sefIdBul_(x, kur) === eski; });
      if (!baska && kur[eski].rol === 'Şef') DB.guncelle('kuryeler', eski, { rol: '' });
      DB.ekle('subeGecmis', { id: yeniId_('T'), tarih: z, kuryeId: eski, kurye: kur[eski].ad, eski: r.ad, yeni: '', neden: 'Şeflikten alındı', not: '' });
    }
    return restoranOzet_(restoranBul_(r.id));
  });
}

/* ------------------------------------------------------------------ */
/* Haftalık hakediş dökümü (Excel)                                      */
/* ------------------------------------------------------------------ */
/** Seçilen tarihlerdeki kapanmış mesailer gün gün, ceza kesintileri ve kurye ödeme bilgileri. */
function hakedisDokum(token, bas, bit) {
  yoneticiKontrol_(token);
  var a = aralik_(bas, bit, 62), kur = kuryeHaritasi_(), rh = restoranHaritasi_(), ay = ayarlar_(), saatlik = {}, acik = 0;
  var ml = DB.tum('mesailer').filter(function (m) {
    if (m.tarih < a.bas || m.tarih > a.bit || m.durum === MD.RED) return false;
    if (m.durum === MD.ACIK) { acik++; return false; }
    return true;
  }).sort(function (x, y) { return x.giris < y.giris ? -1 : 1; }).map(function (m) {
    if (sayi_(m.saatlik)) saatlik[m.kuryeId] = sayi_(m.saatlik);
    return { id: m.id, kuryeId: m.kuryeId, kurye: m.kurye, tarih: m.tarih, giris: m.giris, cikis: m.cikis || '', restoranId: m.restoranId || '', restoran: m.restoran || '', sure: sayi_(m.sure), paket: sayi_(m.paket),
      cift: sayi_(m.cift), saatlik: sayi_(m.saatlik), paketUcret: sayi_(m.paketUcret), saatKazanc: sayi_(m.saatKazanc), paketKazanc: sayi_(m.paketKazanc),
      toplam: sayi_(m.toplam), durum: m.durum, odeme: m.odeme || OD.YOK, oto: m.otoKapandi ? 1 : 0, paketBekliyor: m.paketBekliyor === 'Evet' ? 1 : 0 };
  });
  var kl = DB.tum('olaylar').filter(function (o) { return o.tarih >= a.bas && o.tarih <= a.bit && o.durum !== OLAY_SAYILMAZ && o.kesinti; })
    .sort(function (x, y) { return x.tarih < y.tarih ? -1 : 1; }).map(function (o) {
      var k = kur[o.kuryeId] || {}, s = saatlik[o.kuryeId] || sayi_(k.saatlik);
      return { kuryeId: o.kuryeId, kurye: o.kurye || k.ad || '', tarih: o.tarih, restoran: o.restoran || '', olay: OLAY[o.tur] || o.tur || '', kesinti: o.kesinti, saat: sayi_(o.kesintiSaat), tl: sayi_(o.kesintiTL),
        saatlik: s, tutar: yuvarla_(sayi_(o.kesintiSaat) * s + sayi_(o.kesintiTL)) };
    });
  var ids = {}, onaylar = {};
  ml.forEach(function (m) { ids[m.kuryeId] = 1; }); kl.forEach(function (x) { ids[x.kuryeId] = 1; });
  DB.tum('hakedisler').forEach(function (x) {
    if (x.bas === a.bas && x.bit === a.bit) onaylar[x.kuryeId] = x.durum + (x.durum === HK.RED && x.neden ? ': ' + x.neden : x.cevap ? ' (' + x.cevap + ')' : '');
  });
  var kuryeler = Object.keys(ids).map(function (id) {
    var k = kur[id] || {}, ad = k.ad || (ml.filter(function (m) { return m.kuryeId === id; })[0] || kl.filter(function (x) { return x.kuryeId === id; })[0] || {}).kurye || id;
    return { id: id, ad: ad, tel: k.tel || '', iban: k.iban || '', tip: k.tip || '', fatura: k.fatura || '', saatlik: sayi_(k.saatlik), paketUcret: sayi_(k.paketUcret),
      restoran: (rh[k.restoranId] || {}).ad || '', onay: onaylar[id] || '' };
  }).sort(function (x, y) { return x.ad.localeCompare(y.ad, 'tr'); });
  return { bas: a.bas, bit: a.bit, firma: ay.firma, mesailer: ml, kesintiler: kl, kuryeler: kuryeler, acik: acik };
}

/* ------------------------------------------------------------------ */
/* Haftalık hakediş: yönetici doğrular → kurye onaylar ya da itiraz eder */
/* ------------------------------------------------------------------ */
/** Aralıktaki her kuryenin hakedişi: gün gün saat / paket / TL, kesintiler, onay bekleyen ve açık mesai sayısı. */
function hakedisHesap_(bas, bit) {
  var kur = kuryeHaritasi_(), g = {};
  function x(id, ad) {
    var k = kur[id] || {};
    return g[id] = g[id] || { kuryeId: id, ad: k.ad || ad || id, tip: k.tip || '', mesai: 0, sure: 0, paket: 0, cift: 0, brut: 0, kesinti: 0, bekleyen: 0, acik: 0,
      gunler: {}, kesintiler: [], saatlik: sayi_(k.saatlik) };
  }
  DB.tum('mesailer').filter(function (m) { return m.tarih >= bas && m.tarih <= bit && m.durum !== MD.RED; })
    .sort(function (p, q) { return p.giris < q.giris ? -1 : 1; }).forEach(function (m) {
      var o = x(m.kuryeId, m.kurye);
      if (m.durum === MD.ACIK) { o.acik++; return; }
      if (m.durum === MD.BEKLIYOR) o.bekleyen++;
      var gn = o.gunler[m.tarih] = o.gunler[m.tarih] || { t: m.tarih, sure: 0, paket: 0, cift: 0, toplam: 0, restoran: '' };
      gn.sure += sayi_(m.sure); gn.paket += sayi_(m.paket); gn.cift += sayi_(m.cift); gn.toplam = yuvarla_(gn.toplam + sayi_(m.toplam));
      if (m.restoran && gn.restoran.indexOf(m.restoran) < 0) gn.restoran += (gn.restoran ? ', ' : '') + m.restoran;
      o.mesai++; o.sure += sayi_(m.sure); o.paket += sayi_(m.paket); o.cift += sayi_(m.cift); o.brut = yuvarla_(o.brut + sayi_(m.toplam));
      if (sayi_(m.saatlik)) o.saatlik = sayi_(m.saatlik);
    });
  DB.tum('olaylar').filter(function (o) { return o.tarih >= bas && o.tarih <= bit && o.durum !== OLAY_SAYILMAZ && o.kesinti; })
    .sort(function (p, q) { return p.tarih < q.tarih ? -1 : 1; }).forEach(function (ol) {
      var o = x(ol.kuryeId, ol.kurye);
      o.kesintiler.push({ t: ol.tarih, metin: ol.kesinti, saat: sayi_(ol.kesintiSaat), tl: sayi_(ol.kesintiTL) });
    });
  Object.keys(g).forEach(function (id) {
    var o = g[id];
    o.kesintiler.forEach(function (k) { k.tutar = yuvarla_(k.saat * o.saatlik + k.tl); o.kesinti = yuvarla_(o.kesinti + k.tutar); });
    o.net = yuvarla_(o.brut - o.kesinti);
    o.gunler = Object.keys(o.gunler).sort().map(function (t) { return o.gunler[t]; });
  });
  return g;
}
function hakedisOzet_(x) {
  var d = {}; try { d = JSON.parse(x.detay || '{}') || {}; } catch (e) { d = {}; }
  return { id: x.id, kuryeId: x.kuryeId, kurye: x.kurye, bas: x.bas, bit: x.bit, mesai: sayi_(x.mesai), sure: sayi_(x.sure), paket: sayi_(x.paket), cift: sayi_(x.cift),
    brut: sayi_(x.brut), kesinti: sayi_(x.kesinti), net: sayi_(x.net), durum: x.durum, gonderim: x.gonderim || '', cevap: x.cevap || '', neden: x.neden || '',
    yoneticiNot: x.yoneticiNot || '', gecmis: x.gecmis || '', gunler: d.gunler || [], kesintiler: d.kesintiler || [] };
}
/** Yönetici ekranı: haftadaki kuryeler, güncel hakediş ve kurye onay durumu. */
function hakedisListe(token, bas, bit) {
  yoneticiKontrol_(token);
  var a = aralik_(bas, bit, 31), g = hakedisHesap_(a.bas, a.bit), kayit = {};
  DB.tum('hakedisler').forEach(function (x) { if (x.bas === a.bas && x.bit === a.bit) kayit[x.kuryeId] = x; });
  Object.keys(kayit).forEach(function (id) { if (!g[id]) g[id] = { kuryeId: id, ad: kayit[id].kurye, tip: '', mesai: 0, sure: 0, paket: 0, cift: 0, brut: 0, kesinti: 0, net: 0, bekleyen: 0, acik: 0 }; });
  var l = Object.keys(g).map(function (id) {
    var o = g[id], k = kayit[id];
    return { kuryeId: id, ad: o.ad, tip: o.tip, mesai: o.mesai, sure: o.sure, paket: o.paket, cift: o.cift, brut: o.brut, kesinti: o.kesinti, net: o.net, bekleyen: o.bekleyen, acik: o.acik,
      kayit: k ? hakedisOzet_(k) : null, degisti: !!k && Math.abs(sayi_(k.net) - o.net) > 0.009 };
  }).sort(function (p, q) { return p.ad.localeCompare(q.ad, 'tr'); });
  var say = function (f) { return l.filter(f).length; };
  return { bas: a.bas, bit: a.bit, satirlar: l, ozet: {
    kurye: l.length, gonderilmedi: say(function (x) { return !x.kayit; }), bekliyor: say(function (x) { return x.kayit && x.kayit.durum === HK.BEKLIYOR; }),
    onay: say(function (x) { return x.kayit && x.kayit.durum === HK.ONAY; }), itiraz: say(function (x) { return x.kayit && x.kayit.durum === HK.RED; }),
    eksik: say(function (x) { return x.bekleyen || x.acik; }) } };
}
/** Doğrulanan haftayı kuryelerin onayına gönderir. Mesaisi onaylanmamış ya da açık olan kurye atlanır. */
function hakedisGonder(token, bas, bit, kuryeIdler, not) {
  yoneticiKontrol_(token);
  return kilitle_(function () { return hakedisGonder_(bas, bit, kuryeIdler, not); });
}
function hakedisGonder_(bas, bit, kuryeIdler, not) {
  {
    var a = aralik_(bas, bit, 31), g = hakedisHesap_(a.bas, a.bit), z = trZaman_(simdi_()), secili = Array.isArray(kuryeIdler) && kuryeIdler.length ? kume_(kuryeIdler) : null;
    var mevcut = {}; DB.tum('hakedisler').forEach(function (x) { if (x.bas === a.bas && x.bit === a.bit) mevcut[x.kuryeId] = x; });
    var sonuc = { gonderilen: 0, eksik: [], zatenOnayli: 0, zatenBekliyor: 0 };
    not = alan_(not, 300);
    Object.keys(g).forEach(function (id) {
      var o = g[id], k = mevcut[id];
      if (secili && !secili[id]) return;
      if (!o.mesai && !o.kesintiler.length) return;
      if (o.bekleyen || o.acik) { sonuc.eksik.push({ ad: o.ad, bekleyen: o.bekleyen, acik: o.acik }); return; }
      var ayni = k && Math.abs(sayi_(k.net) - o.net) < 0.01;
      if (ayni && k.durum === HK.ONAY) { sonuc.zatenOnayli++; return; }
      if (ayni && k.durum === HK.BEKLIYOR) { sonuc.zatenBekliyor++; return; }
      if (ayni && k.durum === HK.RED && !secili) return; // itiraz: yönetici tek tek bakıp gönderir
      var d = { kurye: o.ad, mesai: o.mesai, sure: o.sure, paket: o.paket, cift: o.cift, brut: o.brut, kesinti: o.kesinti, net: o.net, durum: HK.BEKLIYOR,
        gonderim: z, cevap: '', neden: '', yoneticiNot: not, detay: JSON.stringify({ gunler: o.gunler, kesintiler: o.kesintiler }) };
      if (k) {
        d.gecmis = alan_(((k.gecmis ? k.gecmis + '\n' : '') + (k.durum === HK.RED ? k.cevap + ' itiraz: ' + k.neden + ' → ' : '') + z + ' tekrar gönderildi (net ' + o.net + ' TL)' + (not ? ' – ' + not : '')), 3000);
        DB.guncelle('hakedisler', k.id, d);
      } else {
        d.id = yeniId_('HK'); d.kuryeId = id; d.bas = a.bas; d.bit = a.bit; d.gecmis = z + ' gönderildi (net ' + o.net + ' TL)';
        DB.ekle('hakedisler', d);
      }
      sonuc.gonderilen++;
    });
    return sonuc;
  }
}
/** Kurye haftalık hakedişini onaylar ya da nedenini yazıp itiraz eder. */
function hakedisCevap(token, id, onay, neden) {
  return kilitle_(function () {
    var k = aktifKurye_(token), x = DB.tum('hakedisler').filter(function (h) { return h.id === id && h.kuryeId === k.id; })[0];
    if (!x) throw new Error('Hakediş bulunamadı.');
    if (x.durum !== HK.BEKLIYOR) throw new Error(x.durum === HK.ONAY ? 'Bu hakedişi zaten onayladın.' : 'İtirazın yöneticine iletildi; düzeltip tekrar gönderince yeniden bakabilirsin.');
    neden = alan_(neden, 500);
    if (!onay && neden.length < 5) throw new Error('Hatanın nedenini yaz (hangi gün, ne eksik ya da fazla).');
    var z = trZaman_(simdi_());
    DB.guncelle('hakedisler', x.id, onay ? { durum: HK.ONAY, cevap: z, neden: '' } : { durum: HK.RED, cevap: z, neden: neden });
    return hakedisOzet_(DB.tum('hakedisler').filter(function (h) { return h.id === x.id; })[0]);
  });
}

/* ------------------------------------------------------------------ */
/* Şef vardiya ekler (şef ekranı, şefin kendi telefonunda girişliyken)  */
/* ------------------------------------------------------------------ */
var SEF_GUN = 6; // şef bugünden itibaren kaç gün sonrasına kadar vardiya ekleyip görebilir
function sefRestoranAnahtar_(k, anahtar) {
  anahtar = String(anahtar || '');
  var r = anahtar.length >= 16 ? DB.tum('restoranlar').filter(function (x) { return x.durum !== 'Pasif' && x.sefAnahtar === anahtar; })[0] : null;
  if (!r || sefIdBul_(r, kuryeHaritasi_()) !== k.id) throw new Error('Bu restoranın şefi değilsin; vardiya ekleyemezsin.');
  return r;
}
function ortusur_(b1, s1, b2, s2) {
  var a = dk_(b1), b = dk_(s1), c = dk_(b2), d = dk_(s2);
  if (b <= a) b += 1440; if (d <= c) d += 1440;
  return a < d && c < b;
}
/** Şef ekranı şefin kendi telefonunda açıldıysa ekleme yetkisi ve seçilebilecek kuryeler (önce kendi ekibi). */
function sefYetki(token, anahtar) {
  var k;
  try { k = aktifKurye_(token); } catch (e) { return { yetkili: false }; }
  var r;
  try { r = sefRestoranAnahtar_(k, anahtar); } catch (e) { return { yetkili: false }; }
  var kur = kuryeHaritasi_(), rh = restoranHaritasi_(), son = gunEkle_(trTarih_(simdi_()), -30), ekip = {};
  DB.tum('vardiyalar').forEach(function (v) { if (v.restoranId === r.id && v.kuryeId && v.tarih >= son) ekip[v.kuryeId] = 1; });
  var l = Object.keys(kur).filter(function (id) { return aktifMi_(kur[id]) && !yasakli_(id, r.id); }).map(function (id) {
    var x = kur[id];
    return { id: id, ad: x.ad, tip: x.tip || '', ekip: x.restoranId === r.id || !!ekip[id], restoran: (rh[x.restoranId] || {}).ad || '' };
  }).sort(function (a, b) { return (b.ekip ? 1 : 0) - (a.ekip ? 1 : 0) || a.ad.localeCompare(b.ad, 'tr'); });
  return { yetkili: true, restoranId: r.id, restoran: r.ad, sef: k.ad, gun: SEF_GUN, kuryeler: l };
}
/** Şef vardiya ekler: listeden kurye seçer ya da listede olmayan kişinin adını yazar. */
function sefVardiyaEkle(token, anahtar, f) {
  return kilitle_(function () {
    var k = aktifKurye_(token), r = sefRestoranAnahtar_(k, anahtar); f = f || {};
    var bugun = trTarih_(simdi_()), t = String(f.tarih || '');
    if (!tarihMi_(t) || t < bugun || gunFarki_(bugun, t) > SEF_GUN) throw new Error('Bugünden itibaren en fazla ' + SEF_GUN + ' gün sonrası için vardiya ekleyebilirsin.');
    var bas = saatKontrol_(f.bas, 'Başlangıç'), bit = saatKontrol_(f.bit, 'Bitiş');
    if (bas === bit) throw new Error('Başlangıç ve bitiş aynı olamaz.');
    var kur = kuryeHaritasi_(), z = trZaman_(simdi_()), not = alan_(f.not, 150), v;
    if (f.kuryeId) {
      var c = kur[f.kuryeId];
      if (!aktifMi_(c)) throw new Error('Kurye bulunamadı ya da aktif değil.');
      yasakKontrol_(c, r);
      var cak = DB.tum('vardiyalar').filter(function (x) {
        return x.kuryeId === c.id && x.tarih === t && x.durum !== VD.IPTAL && x.durum !== VD.GELMEYECEK && ortusur_(x.bas, x.bit, bas, bit);
      })[0];
      if (cak) throw new Error(c.ad + ' o saatlerde zaten vardiyada: ' + (cak.restoran || '') + ' ' + cak.bas + '–' + cak.bit + '.');
      v = yeniVardiya_(c, t, bas, bit, '', z, r);
      v.kaynak = VK.SEF;
    } else {
      var ad = alan_(f.ad, 60).replace(/\s+/g, ' ').trim();
      if (ad.length < 3) throw new Error('Kuryeyi listeden seç ya da adını soyadını yaz.');
      v = yeniVardiya_({ id: '', ad: ad }, t, bas, bit, '', z, r);
      v.kuryeId = ''; v.kaynak = VK.KAYITSIZ;
    }
    v.not = 'Şef ' + k.ad + ' ekledi' + (v.kuryeId ? '' : ' (uygulamada kayıtlı değil)') + (not ? ' · ' + not : '');
    DB.ekle('vardiyalar', v);
    return Object.assign(vardiyaOzet_(v), { kuryeId: v.kuryeId, kurye: v.kurye });
  });
}
/** Şef kendi eklediği, henüz başlamamış vardiyayı iptal eder. */
function sefVardiyaSil(token, anahtar, vid) {
  return kilitle_(function () {
    var k = aktifKurye_(token), r = sefRestoranAnahtar_(k, anahtar), v = vardiyaBul_(vid);
    if (v.restoranId !== r.id || (v.kaynak !== VK.SEF && v.kaynak !== VK.KAYITSIZ)) throw new Error('Sadece şef olarak eklediğin vardiyaları silebilirsin.');
    if (DB.tum('mesailer').some(function (m) { return m.vardiyaId === v.id; })) throw new Error('Kurye bu vardiyada mesaiye başlamış; silinemez.');
    DB.guncelle('vardiyalar', v.id, { durum: VD.IPTAL, not: alan_((v.not || '') + ' · şef iptal etti', 200) });
    return true;
  });
}

/* ------------------------------------------------------------------ */
/* Ortak ilk şifre: 1234 ile girer, ilk girişte kendi şifresini belirler */
/* ------------------------------------------------------------------ */
var ILK_PIN = '1234';
/** Şifresi hiç oluşturulmamış kurye 1234 ile girebilir; şifresini değiştirmesi zorunlu olur. */
function ilkSifre_(k, pin) {
  if (!k || k.pinOzet || String(pin || '').trim() !== ILK_PIN) return k;
  var tuz = rastgele_(12);
  return DB.guncelle('kuryeler', k.id, { tuz: tuz, pinOzet: sha256_(tuz + ILK_PIN), sifreDegis: 'Evet' });
}
/** Yönetici: aktif kuryelerin hepsinin şifresi 1234 olur; her biri ilk girişte kendi şifresini belirler. Açık oturumlar kapanmaz. */
function sifreHepsine(token) {
  yoneticiKontrol_(token);
  return kilitle_(function () {
    var n = 0;
    DB.tum('kuryeler').forEach(function (k) {
      if (!aktifMi_(k)) return;
      var tuz = rastgele_(12);
      DB.guncelle('kuryeler', k.id, { tuz: tuz, pinOzet: sha256_(tuz + ILK_PIN), sifreDegis: 'Evet' });
      n++;
    });
    return { kurye: n, sifre: ILK_PIN };
  });
}
/** Kurye ilk girişte (ya da şifresi 1234'e çekildiyse) kendi şifresini belirler. */
function kuryeYeniSifre(token, yeni) {
  return kilitle_(function () {
    var k = kuryeBul_(token);
    if (k.sifreDegis !== 'Evet') throw new Error('Şifreni Hesabım → Şifre değiştir bölümünden değiştirebilirsin.');
    yeni = String(yeni || '').trim();
    pinKontrol_(yeni);
    if (yeni === ILK_PIN) throw new Error('1234 dışında bir şifre seç.');
    var tuz = rastgele_(12);
    DB.guncelle('kuryeler', k.id, { tuz: tuz, pinOzet: sha256_(tuz + yeni), sifreDegis: '' });
    return true;
  });
}
