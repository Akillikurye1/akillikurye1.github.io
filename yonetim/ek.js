/* Akıllı Kurye – yönetim paneli ek bölümleri: Takip sekmesi, gün içi değişiklik, joker, işletme mesajları, puantaj, şef linki, toplu şifre */
Y.tk = { bolum: 'izin', veri: {}, yukleniyor: '' };
Y.kf = { durum: 'Aktif', tip: '' };

/* ================================================================= */
/* Genel form alanları                                                */
/* ================================================================= */
var SECENEK = {
  canta: ['', 'Küçük Çanta', 'Büyük Çanta', 'Kendi çantası'], fatura: ['', 'Faturalı', 'Faturasız'], evetHayir: ['', 'Evet', 'Hayır'],
  cikis: ['', 'Kendi isteğiyle', 'Devamsızlık', 'Başka firmaya geçti', 'Kaza / sağlık', 'İşten çıkarıldı', 'Diğer'],
  kan: ['', '0 Rh+', '0 Rh-', 'A Rh+', 'A Rh-', 'B Rh+', 'B Rh-', 'AB Rh+', 'AB Rh-'],
  degOlay: ['Gelmedi', 'Geç kaldı', 'Gün içinde ayrıldı', 'İşletme ek kurye istedi', 'Destek kurye', 'Diğer'],
  degNeden: ['Habersiz', 'Motor arızası', 'Hastalandı', 'Akraba rahatsızlığı', 'Kaza / sağlık', 'İşletme talebi', 'İzinli', 'Ekipman sorunu', 'Diğer']
};
function alanHtml(a, v) {
  var id = 'gf_' + a[0], tur = a[2] || 'metin', et = '<label for="' + id + '">' + esc(a[1]) + '</label>';
  v = v === undefined || v === null ? '' : v;
  if (tur === 'uzun') return et + '<textarea id="' + id + '" maxlength="1000">' + esc(v) + '</textarea>';
  if (tur === 'secim') return et + '<select id="' + id + '">' + (a[3] || []).map(function (o) { return '<option' + (String(o) === String(v) ? ' selected' : '') + ' value="' + esc(o) + '">' + esc(o || '—') + '</option>'; }).join('') + '</select>';
  if (tur === 'kurye') return et + '<select id="' + id + '"><option value="">— Kurye seç —</option>' + Y.veri.kuryeler.filter(function (k) { return k.durum !== 'Ayrıldı' || k.id === v; })
    .map(function (k) { return '<option value="' + esc(k.id) + '"' + (k.id === v ? ' selected' : '') + '>' + esc(k.ad) + (k.tip ? ' · ' + esc(k.tip) : '') + '</option>'; }).join('') + '</select>';
  if (tur === 'restoran') return et + '<select id="' + id + '">' + restoranSecenekleri(v || '', a[3] || 'Seçilmedi') + '</select>';
  var tip = { tarih: 'date', saat: 'time', tel: 'tel', sayi: 'number' }[tur] || 'text';
  return et + '<input id="' + id + '" type="' + tip + '"' + (tur === 'sayi' ? ' inputmode="decimal" step="any"' : '') + ' value="' + esc(tur === 'tel' && v ? telGoster(v) : v) + '">';
}
function alanOku(alanlar) { var f = {}; alanlar.forEach(function (a) { var el = document.getElementById('gf_' + a[0]); if (el) f[a[0]] = el.value.trim(); }); return f; }
function wa(tel, metin) { return tel ? waLink(tel, metin) : 'https://wa.me/?text=' + encodeURIComponent(metin); }
function tarihK(t) { return t ? t.slice(8, 10) + '.' + t.slice(5, 7) : ''; }

/* ================================================================= */
/* Takip sekmesi                                                      */
/* ================================================================= */
var TAKIP_BOLUM = [['izin', 'İzinler'], ['gunici', 'Gün içi'], ['basvurular', 'Başvurular'], ['ihtiyaclar', 'Açık ihtiyaç'], ['yeni', 'Yeni kuryeler'],
  ['musaitlik', 'Müsaitlik'], ['canta', 'Çanta'], ['risk', 'Risk'], ['subeYasak', 'Şube yasakları'], ['subeGecmis', 'Şube geçmişi'],
  ['ucretAnlasma', 'Güne özel ücret'], ['cezaKurallari', 'Ceza kuralları']];
var TABLO_UI = {
  basvurular: { tekil: 'başvuru', bas: function (x) { return x.ad; }, alt: function (x) { return [x.tel && telGoster(x.tel), x.ilce, x.tip, x.restoran, x.kaynak].filter(Boolean).join(' · '); },
    chip: function (x) { return [x.durum, x.durum === 'İşe alındı' ? 'c-onay' : x.durum === 'Olumsuz' ? 'c-red' : 'c-bekliyor']; },
    alanlar: [['ad', 'Ad soyad'], ['tel', 'Telefon', 'tel'], ['tarih', 'Başvuru tarihi', 'tarih'], ['dogum', 'Doğum tarihi', 'tarih'], ['ilce', 'Oturduğu ilçe'], ['bolge', 'Çalışabileceği bölgeler'],
      ['uyruk', 'Uyruk'], ['kaynak', 'Kaynak', 'secim', ['', 'Form', 'WhatsApp', 'Yemeksepeti', 'Tavsiye', 'Diğer']], ['tip', 'Planlanan çalışma tipi', 'secim', [''].concat(KURYE_TIPLERI)],
      ['restoranId', 'Başlayacağı şube', 'restoran'], ['fatura', 'Fatura kesebilir mi', 'secim', SECENEK.evetHayir], ['baslama', 'Planlanan başlama', 'tarih'], ['motor', 'Motor'],
      ['ehliyet', 'Ehliyet'], ['canta', 'Çanta', 'secim', ['', 'Var', 'Yok']], ['musaitlik', 'Müsaitlik / saatler'], ['sicil', 'Adli sicil'], ['deneyim', 'Deneyim', 'uzun'],
      ['durum', 'Durum', 'secim', ['Yeni', 'Arandı', 'Görüşüldü', 'Deneme', 'İşe alındı', 'Olumsuz']], ['not', 'Not', 'uzun']] },
  ihtiyaclar: { tekil: 'ihtiyaç', bas: function (x) { return x.restoran + ' · ' + (x.kisi || 1) + ' ' + (x.tip || 'kurye'); },
    alt: function (x) { return [x.bas && x.bas + '–' + x.bit, x.ucretModeli, x.ucret, x.ek, 'açılış ' + tarihK(x.tarih)].filter(Boolean).join(' · '); },
    chip: function (x) { return [x.durum + (x.aciliyet === 'Acil' && x.durum === 'Açık' ? ' · Acil' : ''), x.durum === 'Doldu' ? 'c-onay' : x.durum === 'İptal' ? 'c-pasif' : x.aciliyet === 'Acil' ? 'c-red' : 'c-turuncu']; },
    alanlar: [['restoranId', 'İşletme', 'restoran'], ['tip', 'Pozisyon tipi', 'secim', KURYE_TIPLERI], ['kisi', 'Kişi sayısı', 'sayi'], ['bas', 'Başlangıç', 'saat'], ['bit', 'Bitiş', 'saat'],
      ['ucretModeli', 'Ücret modeli', 'secim', ['', 'Saatlik + paket', 'Paket garantili', 'Sabit ücret (saatlik)', 'Sabit ücret (günlük)', 'Sadece paket başı']], ['ucret', 'Ücret / prim'],
      ['ek', 'Ek imkan / özel şart'], ['aciliyet', 'Aciliyet', 'secim', ['Normal', 'Acil', 'Planlı']], ['durum', 'Durum', 'secim', ['Açık', 'Görüşülüyor', 'Doldu', 'İptal']],
      ['tarih', 'Açılış tarihi', 'tarih'], ['not', 'Not / ilan metni', 'uzun']] },
  musaitlik: { tekil: 'müsaitlik', bas: function (x) { return x.ad; }, alt: function (x) { return [tarihUzun(x.tarih).split(',')[0] + ' ' + x.bas + '–' + x.bit, x.bolge, x.kayit, x.tel && telGoster(x.tel)].filter(Boolean).join(' · '); },
    chip: function (x) { return [x.durum, x.durum === 'Aktif' ? 'c-acik' : 'c-pasif']; },
    alanlar: [['kuryeId', 'Kurye (kayıtlıysa)', 'kurye'], ['ad', 'İsim (aday ise)'], ['tel', 'Telefon', 'tel'], ['tarih', 'Gün', 'tarih'], ['bas', 'Başlangıç', 'saat'], ['bit', 'Bitiş', 'saat'],
      ['bolge', 'Bölge'], ['kayit', 'Kayıt', 'secim', ['Kurye', 'Aday']], ['motor', 'Motoru var mı', 'secim', SECENEK.evetHayir], ['canta', 'Çanta', 'secim', SECENEK.canta],
      ['durum', 'Durum', 'secim', ['Aktif', 'Kaldırıldı']], ['not', 'Not']] },
  canta: { tekil: 'çanta kaydı', bas: function (x) { return x.kurye; }, alt: function (x) {
      var kes = (+x.kesinti1 || 0) + (+x.kesinti2 || 0) + (+x.kesinti3 || 0);
      return [x.tip, x.verilis && 'verildi ' + tarihK(x.verilis), x.ucret ? 'ücret ' + tl(x.ucret) : '', kes ? 'kesilen ' + tl(kes) + ' · kalan ' + tl(Math.max(0, (+x.ucret || 0) - kes)) : ''].filter(Boolean).join(' · ');
    }, chip: function (x) { return [x.durum, /bitti|ödendi|iade/i.test(x.durum) ? 'c-onay' : 'c-turuncu']; },
    alanlar: [['kuryeId', 'Kurye', 'kurye'], ['restoran', 'Şube'], ['tel', 'Telefon', 'tel'], ['tip', 'Çanta tipi', 'secim', SECENEK.canta], ['verilis', 'Veriliş tarihi', 'tarih'],
      ['ucret', 'Çanta ücreti (TL)', 'sayi'], ['kesinti1', '1. hafta kesinti', 'sayi'], ['kesinti2', '2. hafta kesinti', 'sayi'], ['kesinti3', '3. hafta kesinti', 'sayi'],
      ['durum', 'Durum', 'secim', ['Çanta verilecek', 'Verildi', 'Kesiliyor', 'Ödendi', 'İade edildi', 'Kendi çantası']], ['not', 'Not']] },
  subeYasak: { tekil: 'şube yasağı', bas: function (x) { return x.kurye + ' ✕ ' + x.restoran; }, alt: function (x) { return [x.neden, tarihK(x.tarih)].filter(Boolean).join(' · '); },
    chip: function (x) { return [x.durum, x.durum === 'Aktif' ? 'c-red' : 'c-pasif']; },
    alanlar: [['kuryeId', 'Kurye', 'kurye'], ['restoranId', 'Şube', 'restoran'], ['neden', 'Neden'], ['tarih', 'Eklenme tarihi', 'tarih'], ['durum', 'Durum', 'secim', ['Aktif', 'Kaldırıldı']]] },
  subeGecmis: { tekil: 'şube geçişi', bas: function (x) { return x.kurye; }, alt: function (x) { return (x.eski || '—') + ' → ' + (x.yeni || '—') + (x.neden ? ' · ' + x.neden : '') + (x.not ? ' · ' + x.not : ''); },
    chip: function (x) { return [tarihK(x.tarih), 'c-pasif']; },
    alanlar: [['kuryeId', 'Kurye', 'kurye'], ['tarih', 'Taşıma tarihi', 'tarih'], ['eski', 'Eski şube'], ['yeni', 'Yeni şube'], ['neden', 'Neden'], ['not', 'Not']] },
  ucretAnlasma: { tekil: 'ücret anlaşması', bas: function (x) { return x.kurye + ' · ' + tl(x.saatlik) + '/saat' + (x.paketUcret !== '' && x.paketUcret !== undefined ? ' + ' + tl(x.paketUcret) + ' paket' : ''); },
    alt: function (x) { return [tarihUzun(x.tarih).split(',')[0], x.restoran || 'tüm işletmeler', x.not].filter(Boolean).join(' · '); }, chip: function (x) { return [x.tarih >= tarihStr(simdi()) ? 'Geçerli' : 'Geçti', x.tarih >= tarihStr(simdi()) ? 'c-acik' : 'c-pasif']; },
    alanlar: [['kuryeId', 'Kurye', 'kurye'], ['tarih', 'Gün', 'tarih'], ['restoranId', 'İşletme (boşsa her yer)', 'restoran', 'Tüm işletmeler'], ['saatlik', 'Saatlik ücret (TL)', 'sayi'],
      ['paketUcret', 'Paket ücreti (TL, boşsa değişmez)', 'sayi'], ['not', 'Not']] },
  cezaKurallari: { tekil: 'ceza kuralı', bas: function (x) { return x.ad; },
    alt: function (x) { return (OLAY[x.olay] || x.olay) + (x.esik ? ' · eşik ' + x.esik : '') + ' · ' + (+x.sefer > 1 ? x.sefer + '. seferden itibaren' : 'her sefer') + ' · ' + x.islem + (+x.miktar ? ' ' + x.miktar + ' ' + x.birim : ''); },
    chip: function (x) { return [x.durum, x.durum === 'Aktif' ? 'c-acik' : 'c-pasif']; },
    alanlar: [['ad', 'Kural adı'], ['olay', 'Hangi olayda', 'secim', ['gelmedi', 'terk', 'erken', 'gec', 'gecHafta', 'kavga', 'sikayet', 'kaza', 'ekipman', 'disiplin', 'unuttu', 'diger']],
      ['esik', 'Eşik (geç kalmada dakika, haftalıkta kaç kez)', 'sayi'], ['sefer', 'Kaçıncı seferden itibaren (1 = ilk)', 'sayi'], ['islem', 'Yapılacak işlem', 'secim', ['Kesinti', 'Sözlü uyarı', 'Yazılı uyarı', 'Savunma istendi', 'İşten çıkarma']],
      ['miktar', 'Kesinti miktarı', 'sayi'], ['birim', 'Birim', 'secim', ['gün', 'saat', 'TL']], ['durum', 'Durum', 'secim', ['Aktif', 'Pasif']], ['not', 'Not']] },
  degisiklikler: { tekil: 'gün içi değişiklik', bas: function (x) { return (x.kurye || 'Ek kurye') + (x.yerine ? ' → ' + x.yerine : ''); },
    alt: function (x) { return [tarihK(x.tarih), x.restoran, x.olay + (x.neden ? ' (' + x.neden + ')' : ''), x.saat && 'saat ' + x.saat, x.bas && x.yerine ? 'yerine ' + x.bas + '–' + x.bit : '', +x.bosDk ? x.bosDk + ' dk boş kaldı' : ''].filter(Boolean).join(' · '); },
    chip: function (x) { return [x.durum, x.durum === 'Yerine bulundu' ? 'c-onay' : x.durum === 'Aranıyor' ? 'c-red' : 'c-pasif']; },
    alanlar: [['tarih', 'Tarih', 'tarih'], ['restoranId', 'İşletme', 'restoran'], ['olay', 'Ne oldu', 'secim', SECENEK.degOlay], ['neden', 'Neden', 'secim', [''].concat(SECENEK.degNeden)],
      ['kuryeId', 'Giden / gelmeyen kurye', 'kurye'], ['saat', 'Ayrılış / gelmeme saati', 'saat'], ['yerine', 'Yerine gelen (adı)'], ['bas', 'Yerine gelenin başlama saati', 'saat'], ['bit', 'Bitiş saati', 'saat'],
      ['bosDk', 'Boşta kalan (dk)', 'sayi'], ['durum', 'Durum', 'secim', DEG_DURUM], ['not', 'Not', 'uzun']] }
};
function takipYukle(zorla) {
  var b = Y.tk.bolum;
  if (Y.tk.veri[b] && !zorla) return;
  Y.tk.yukleniyor = b;
  var bugun = tarihStr(simdi()), p;
  if (b === 'izin') p = api('izinListe', token());
  else if (b === 'gunici') p = api('kayitListe', token(), 'degisiklikler', gunEkle(bugun, -30), gunEkle(bugun, 7));
  else if (b === 'risk') p = api('riskListe', token());
  else if (b === 'yeni') p = api('yeniKuryeListe', token());
  else p = api('kayitListe', token(), b);
  p.then(function (r) { Y.tk.veri[b] = r; Y.tk.yukleniyor = ''; if (Y.sekme === 'takip' && !modalAcik()) ciz(); })
    .catch(function (e) { Y.tk.yukleniyor = ''; if (!hataIsle(e, false)) { Y.tk.veri[b] = { hata: hataMetni(e) }; if (Y.sekme === 'takip') ciz(); } });
}
function takipSayfa() {
  var b = Y.tk.bolum, r = Y.tk.veri[b], ui = TABLO_UI[b];
  var h = '<div class="b-bas"><h1>Takip</h1><div class="dugmeler">';
  if (b === 'izin') h += '<button class="btn kucuk sari" data-is="izinEkleAc">' + IK.arti + 'İzin ekle</button>';
  else if (b === 'cezaKurallari') h += '<button class="btn kucuk ikincil" data-is="cezaIsleAc">' + IK.uyari + 'Ceza / olay işle</button><button class="btn kucuk sari" data-is="kayitYeni">' + IK.arti + 'Kural ekle</button>';
  else if (b === 'gunici') h += '<button class="btn kucuk sari" data-is="kayitYeni" data-t="degisiklikler">' + IK.arti + 'Kayıt ekle</button>';
  else if (ui) h += '<button class="btn kucuk sari" data-is="kayitYeni">' + IK.arti + 'Ekle</button>';
  h += '</div></div><div class="filtre kaydir">' + TAKIP_BOLUM.map(function (x) {
    var rz = x[0] === 'izin' && Y.veri.izinBekleyen ? ' <span class="rz">' + Y.veri.izinBekleyen + '</span>' : '';
    return '<button class="on' + (b === x[0] ? ' aktif' : '') + '" data-is="tkBolum" data-b="' + x[0] + '">' + x[1] + rz + '</button>';
  }).join('') + '</div>';
  if (!r) { if (Y.tk.yukleniyor !== b) setTimeout(takipYukle, 0); return h + '<div class="yukleniyor"><span class="donuyor"></span></div>'; }
  if (r.hata) return h + '<div class="hata-mesaj">' + esc(r.hata) + '</div>';
  if (b === 'izin') return h + izinSayfa(r);
  if (b === 'gunici') return h + genelListe('degisiklikler', r.kayitlar);
  if (b === 'risk') return h + riskSayfa(r);
  if (b === 'yeni') return h + yeniKuryeSayfa(r);
  return h + genelListe(b, r.kayitlar);
}
function genelListe(t, l) {
  var ui = TABLO_UI[t];
  if (!l.length) return '<div class="kart bos-mesaj">' + IK.dosya + 'Henüz ' + ui.tekil + ' yok.</div>';
  return '<div class="liste">' + l.map(function (x) {
    var ch = ui.chip(x), ek = '';
    if (t === 'basvurular' && x.durum !== 'İşe alındı') ek = '<button class="btn kucuk sari mt8" data-is="iseAlAc" data-id="' + esc(x.id) + '">' + IK.tik + 'İşe al</button>';
    if (t === 'degisiklikler' && x.durum === 'Aranıyor') ek = '<button class="btn kucuk sari mt8" data-is="yedekAc" data-id="' + esc(x.id) + '">' + IK.kullanicilar + 'Yerine kurye bul</button>';
    return '<div class="k-satir tik" data-is="kayitAc" data-t="' + t + '" data-id="' + esc(x.id) + '"><div class="govde"><b>' + esc(ui.bas(x)) + '</b><div class="alt">' + esc(ui.alt(x)) + '</div>' +
      (ch && ch[0] ? '<div class="chipler"><span class="chip ' + ch[1] + '">' + esc(ch[0]) + '</span></div>' : '') + ek + '</div>' +
      (x.tel ? '<div class="sag"><a class="ikon-btn" href="' + esc(telLink(x.tel)) + '" aria-label="Ara" data-dur="1">' + IK.tel + '</a></div>' : '') + '</div>';
  }).join('') + '</div>';
}
function kayitFormu(t, x) {
  var ui = TABLO_UI[t], yeni = !x; x = x || {};
  modalAc('<h2>' + (yeni ? 'Yeni ' + ui.tekil : ui.tekil.charAt(0).toLocaleUpperCase('tr') + ui.tekil.slice(1)) + '</h2><form id="fGenel" novalidate>' +
    ui.alanlar.map(function (a) { return alanHtml(a, a[0] === 'kuryeId' ? x.kuryeId : a[0] === 'restoranId' ? x.restoranId : x[a[0]]); }).join('') +
    '<button class="btn mt" type="submit">' + (yeni ? 'Ekle' : 'Kaydet') + '</button>' +
    (yeni ? '' : '<button class="btn kirmizi-cizgi mt8" type="button" data-is="kayitSil" data-t="' + t + '" data-id="' + esc(x.id) + '">' + IK.cop + 'Sil</button>') +
    '<div id="gHata"></div></form>');
  document.getElementById('fGenel').addEventListener('submit', function (e) {
    e.preventDefault();
    var f = alanOku(ui.alanlar); if (!yeni) f.id = x.id;
    var b = mesgul(e.target.querySelector('button[type=submit]'), 'Kaydediliyor…');
    api('kayitKaydet', token(), t, f).then(function () { modalKapat(); bildir('Kaydedildi.'); takipYenile(t); })
      .catch(function (er) { b(); if (!hataIsle(er, false)) hataGoster(document.getElementById('gHata'), er); });
  });
}
function takipYenile(t) {
  var b = t === 'degisiklikler' ? 'gunici' : t;
  delete Y.tk.veri[b]; if (Y.sekme === 'takip') { Y.tk.bolum = Y.tk.bolum || b; takipYukle(true); }
  if (t === 'degisiklikler' || t === 'izinler') yukle(true);
}
/* --- İzinler --- */
function izinPencereBant() {
  var p = Y.veri && Y.veri.izinPencere;
  if (!p) return '';
  return '<div class="izin-bant' + (p.acik ? ' acik' : '') + '">' + IK.saat + '<div><b>' + (p.acik ? 'Kurye izin seçimi şu an açık' : 'Kurye izin seçimi kapalı') + '</b><span>' + esc(p.metin) +
    '</span></div><button class="metin-btn" data-is="sekme" data-s="ayar">Saatleri değiştir</button></div>';
}
function izinSayfa(r) {
  if (!r.izinler.length) return izinPencereBant() + '<div class="kart bos-mesaj">' + IK.takvim + 'İzin talebi yok. Kuryeler izin seçimi açıkken uygulamadan izin isteyebilir.</div>';
  return izinPencereBant() + '<div class="liste">' + r.izinler.map(function (x) {
    var c = x.durum === 'Onaylandı' ? 'c-onay' : x.durum === 'Reddedildi' ? 'c-red' : 'c-bekliyor';
    return '<div class="k-satir"><div class="govde"><b>' + esc(x.kurye) + '</b><div class="alt">' + esc(tarihUzun(x.tarih)) + (x.restoran ? ' · ' + esc(x.restoran) : '') +
      (x.neden ? ' · ' + esc(x.neden) : '') + '</div><div class="chipler"><span class="chip ' + c + '">' + esc(x.durum) + '</span><span class="chip c-pasif">' + esc(x.tur) + '</span>' +
      (x.kota !== null && x.kota !== undefined ? '<span class="chip ' + (x.dolu >= x.kota ? 'c-red' : 'c-pasif') + '">Kota ' + x.dolu + '/' + x.kota + '</span>' : '') +
      (x.kararNot ? '<span class="soluk" style="font-size:12.5px">' + esc(x.kararNot) + '</span>' : '') + '</div>' +
      (x.durum === 'Bekliyor' ? '<div class="dugmeler" style="margin-top:8px;display:flex;gap:8px"><button class="btn kucuk yesil" data-is="izinKarar" data-id="' + esc(x.id) + '" data-d="Onaylandı">' + IK.tik + 'Onayla</button>' +
        '<button class="btn kucuk kirmizi-cizgi" data-is="izinKarar" data-id="' + esc(x.id) + '" data-d="Reddedildi">Reddet</button></div>' :
        x.tarih >= tarihStr(simdi()) ? '<button class="metin-btn" style="font-size:13px" data-is="izinKarar" data-id="' + esc(x.id) + '" data-d="' + (x.durum === 'Onaylandı' ? 'Reddedildi' : 'Onaylandı') + '">' + (x.durum === 'Onaylandı' ? 'İzni geri al' : 'Yine de onayla') + '</button>' : '') +
      '</div></div>';
  }).join('') + '</div>';
}
function izinEkleAc() {
  var al = [['kuryeId', 'Kurye', 'kurye'], ['tarih', 'İzin günü', 'tarih'], ['tur', 'Tür', 'secim', ['Özel', 'Haftalık']], ['neden', 'Açıklama']];
  modalAc('<h2>İzin ekle</h2><form id="fIzin" novalidate>' + al.map(function (a) { return alanHtml(a, a[0] === 'tarih' ? tarihStr(simdi()) : ''); }).join('') +
    '<p class="not-kucuk" style="margin-top:6px">Eklenen izin onaylı olur; o günkü vardiyası "İzinli" görünür.</p><button class="btn mt" type="submit">İzni ekle</button><div id="gHata"></div></form>');
  document.getElementById('fIzin').addEventListener('submit', function (e) {
    e.preventDefault(); var b = mesgul(e.target.querySelector('button'), 'Kaydediliyor…');
    api('izinEkle', token(), alanOku(al)).then(function () { modalKapat(); bildir('İzin eklendi.'); takipYenile('izinler'); vardiyaYenileSessiz(); })
      .catch(function (er) { b(); if (!hataIsle(er, false)) hataGoster(document.getElementById('gHata'), er); });
  });
}
function vardiyaYenileSessiz() { Y.v.veri = null; if (Y.sekme === 'vardiya') vardiyaYukle(); }
/* --- Risk ve yeni kuryeler --- */
function riskSayfa(r) {
  if (!r.kuryeler.length) return '<div class="kart bos-mesaj">' + IK.onay + 'Son 30 günde risk işareti olan kurye yok.</div>';
  return '<p class="soluk">Son 30 gün: sık arıza (7 günde 2+), sürekli arıza (30 günde 3+), 2+ gelmeme, 4+ geç kalma, vardiya bırakma, şikayet, kaza.</p><div class="liste">' + r.kuryeler.map(function (x) {
    var k = kurye(x.id) || { id: x.id, ad: x.ad };
    return '<div class="k-satir tik" data-is="kDuzenle" data-id="' + esc(x.id) + '">' + avatar(k) + '<div class="govde"><b>' + esc(x.ad) + '</b><div class="chipler">' +
      '<span class="chip ' + (x.seviye === 'Yüksek' ? 'c-red' : x.seviye === 'Orta' ? 'c-turuncu' : 'c-bekliyor') + '">' + esc(x.seviye) + ' risk</span>' +
      x.bayrak.map(function (f) { return '<span class="chip c-pasif">' + esc(f) + '</span>'; }).join('') + '</div></div></div>';
  }).join('') + '</div>';
}
function yeniKuryeSayfa(r) {
  if (!r.kuryeler.length) return '<div class="kart bos-mesaj">' + IK.kullanici + 'Son 14 günde başlayan kurye yok.</div>';
  return '<p class="soluk">İlk 14 gündeki kuryeler. 1., 3. ve 10. günde arayıp memnuniyetini sor; notunu yaz.</p><div class="liste">' + r.kuryeler.map(function (x) {
    var k = kurye(x.id) || { id: x.id, ad: x.ad };
    return '<div class="k-satir">' + avatar(k) + '<div class="govde"><b>' + esc(x.ad) + '</b><div class="alt">' + esc([x.restoran, x.tip, x.gun + '. gün', 'başlama ' + tarihK(x.basTarih)].filter(Boolean).join(' · ')) + '</div>' +
      '<div class="chipler">' + [[1, x.arama1], [3, x.arama3], [10, x.arama10]].map(function (a) {
        return a[1] ? '<span class="chip c-onay" title="' + esc(a[1]) + '">' + a[0] + '. gün ✓</span>' : x.gun >= a[0] ? '<button class="chip c-red" data-is="aramaAc" data-id="' + esc(x.id) + '" data-g="' + a[0] + '">' + a[0] + '. gün ara</button>' : '<span class="chip c-pasif">' + a[0] + '. gün</span>';
      }).join('') + '</div>' + (x.aramaNot ? '<div class="alt">Not: ' + esc(x.aramaNot) + '</div>' : '') + '</div>' +
      '<div class="sag">' + araDugmeleri(k, 'Merhaba ' + x.ad.split(' ')[0] + ', Akıllı Kurye\'den arıyoruz. İlk günlerin nasıl geçiyor?') + '</div></div>';
  }).join('') + '</div>';
}
function aramaAc(id, gun) {
  var k = kurye(id) || {};
  modalAc('<h2>' + gun + '. gün araması</h2><p class="soluk">' + esc(k.ad || '') + ' · ' + esc(telGoster(k.tel || '')) + '</p><form id="fAr" novalidate><label for="arNot">Görüşme notu</label>' +
    '<textarea id="arNot" placeholder="Memnun mu, bir sorunu var mı?"></textarea><button class="btn mt" type="submit">' + IK.tik + 'Arandı olarak işaretle</button><div id="gHata"></div></form>');
  document.getElementById('fAr').addEventListener('submit', function (e) {
    e.preventDefault(); var b = mesgul(e.target.querySelector('button'), 'Kaydediliyor…');
    api('aramaIsaretle', token(), id, gun, val('arNot')).then(function () { modalKapat(); bildir('Kaydedildi.'); takipYenile('yeni'); })
      .catch(function (er) { b(); if (!hataIsle(er, false)) hataGoster(document.getElementById('gHata'), er); });
  });
}
/* --- İşe alım --- */
function iseAlAc(id) {
  var x = (Y.tk.veri.basvurular.kayitlar || []).filter(function (b) { return b.id === id; })[0]; if (!x) return;
  modalAc('<h2>İşe al: ' + esc(x.ad) + '</h2><form id="fIse" novalidate>' +
    alanHtml(['tel', 'Telefon', 'tel'], x.tel) + alanHtml(['restoranId', 'Şube', 'restoran'], x.restoranId) + alanHtml(['tip', 'Çalışma tipi', 'secim', KURYE_TIPLERI], x.tip || 'Sabit') +
    '<div class="iki"><div>' + alanHtml(['saatlik', 'Saatlik ücret (TL)', 'sayi'], 240) + '</div><div>' + alanHtml(['paketUcret', 'Paket başı (TL)', 'sayi'], 15) + '</div></div>' +
    '<p class="not-kucuk" style="margin-top:6px">Kurye kaydı açılır ve 4 haneli giriş şifresi oluşur; şifreyi WhatsApp\'tan gönderirsin.</p>' +
    '<button class="btn sari mt" type="submit">' + IK.tik + 'Kurye olarak ekle</button><div id="gHata"></div></form>');
  document.getElementById('fIse').addEventListener('submit', function (e) {
    e.preventDefault(); var b = mesgul(e.target.querySelector('button'), 'Ekleniyor…');
    api('basvuruIseAl', token(), id, alanOku([['tel'], ['restoranId'], ['tip'], ['saatlik'], ['paketUcret']])).then(function (r) {
      takipYenile('basvurular'); yukle(true);
      sifreListesiGoster([{ ad: r.kurye.ad, tel: r.kurye.tel, pin: r.pin }], 'Kurye eklendi');
    }).catch(function (er) { b(); if (!hataIsle(er, false)) hataGoster(document.getElementById('gHata'), er); });
  });
}
/* --- Ceza işleme --- */
function cezaIsleAc(kuryeId) {
  var al = [['kuryeId', 'Kurye', 'kurye'], ['tur', 'Olay', 'secim', ELLE_OLAY], ['tarih', 'Tarih', 'tarih'], ['dakika', 'Dakika (geç kalmada)', 'sayi'],
    ['ciddiyet', 'Ciddiyet', 'secim', ['', 'Düşük', 'Orta', 'Yüksek', 'Kritik']], ['aciklama', 'Ne oldu', 'uzun'], ['islem', 'Yapılan işlem (kural yoksa)', 'secim', ['', 'Sözlü uyarı', 'Yazılı uyarı', 'Kesinti', 'Savunma istendi', 'İşten çıkarma', 'İşlem yok']],
    ['kesinti', 'Kesinti (kural yoksa, ör. 1 gün)']];
  modalAc('<h2>Ceza / olay işle</h2><form id="fCeza" novalidate>' + al.map(function (a) { return alanHtml(a, a[0] === 'kuryeId' ? kuryeId : a[0] === 'tarih' ? tarihStr(simdi()) : ''); }).join('') +
    '<p class="not-kucuk" style="margin-top:6px">Bu olay için ceza kuralı varsa sistem kaçıncı sefer olduğunu sayar ve kesintiyi kendisi yazar.</p>' +
    '<select id="gf_turAd" hidden></select><button class="btn mt" type="submit">Kaydet</button><div id="gHata"></div></form>');
  var s = document.getElementById('gf_tur'); Array.prototype.forEach.call(s.options, function (o) { o.textContent = OLAY[o.value] || o.value; });
  document.getElementById('fCeza').addEventListener('submit', function (e) {
    e.preventDefault(); var b = mesgul(e.target.querySelector('button[type=submit]'), 'Kaydediliyor…');
    api('cezaIsle', token(), alanOku(al)).then(function (o) { modalKapat(); bildir(o.kesinti ? 'İşlendi: ' + o.kesinti : 'Olay kaydedildi.', null, null, 5000); yukle(true); })
      .catch(function (er) { b(); if (!hataIsle(er, false)) hataGoster(document.getElementById('gHata'), er); });
  });
}

/* ================================================================= */
/* Bugün: kadro durumu, gelmeyecek, bıraktı, yerine, işletmeye bilgi  */
/* ================================================================= */
function kapsamHtml() {
  var l = (Y.veri.kapsam || []).filter(function (r) { return r.eksik.length || r.uyari.length || r.acik || r.gelmeyecek || (r.hedef && r.kadro < r.hedef); });
  var h = '<div class="liste kapsam"><h3>Bugünün kadro durumu<button class="metin-btn" data-is="sabahAc" style="font-size:13px">🌞 Sabah kadro mesajı</button></h3>';
  if (!l.length) return h + '<div class="bos-mesaj" style="padding:16px">' + IK.onay + 'Tüm işletmelerde kadro tamam.</div></div>';
  return h + l.map(function (r) {
    var s = [];
    r.eksik.forEach(function (e) { s.push('<span class="chip c-red">' + e.bas + '–' + e.bit + ' eksik (' + e.var + '/' + e.gerek + ')</span>'); });
    if (r.acik) s.push('<span class="chip c-turuncu">' + r.acik + ' açık vardiya</span>');
    if (r.gelmeyecek) s.push('<span class="chip c-red">' + r.gelmeyecek + ' gelmeyecek</span>');
    if (r.hedef && r.kadro < r.hedef) s.push('<span class="chip c-bekliyor">Kadro ' + r.kadro + '/' + r.hedef + '</span>');
    r.uyari.forEach(function (u) { s.push('<span class="chip c-bekliyor">⛔ ' + esc(u) + '</span>'); });
    return '<div class="k-satir"><div class="govde"><b>' + esc(r.ad) + '</b><div class="chipler">' + s.join('') + '</div></div></div>';
  }).join('') + '</div>';
}
function degisiklikHtml() {
  var l = (Y.veri.degisiklikler || []).filter(function (x) { return x.tarih === tarihStr(simdi()); });
  if (!l.length) return '';
  var ui = TABLO_UI.degisiklikler;
  return '<div class="liste"><h3>Gün içi değişiklikler<button class="metin-btn" data-is="tkGit" data-b="gunici" style="font-size:13px">Tümü</button></h3>' + l.map(function (x) {
    var ch = ui.chip(x);
    return '<div class="k-satir"><div class="govde"><b>' + esc(ui.bas(x)) + '</b><div class="alt">' + esc([x.restoran, x.olay + (x.neden ? ' (' + x.neden + ')' : ''), x.saat].filter(Boolean).join(' · ')) + '</div>' +
      '<div class="chipler"><span class="chip ' + ch[1] + '">' + esc(ch[0]) + '</span></div>' +
      (x.durum === 'Aranıyor' ? '<button class="btn kucuk sari mt8" data-is="yedekAc" data-id="' + esc(x.id) + '">' + IK.kullanicilar + 'Yerine kurye bul</button>' : '') + '</div></div>';
  }).join('') + '</div>';
}
function vardiyaEylemHtml(t) {
  var v = t.v, z = simdi(), b = [];
  if (!v.kuryeId) b.push(['vAtaAc', 'Kurye ata', v.id]);
  else if (v.durum === 'Gelmeyecek') {
    var dg = (Y.veri.degisiklikler || []).filter(function (x) { return x.vardiyaId === v.id; })[0];
    if (dg && dg.durum === 'Aranıyor') b.push(['yedekAc', 'Yerine kurye bul', dg.id]);
  } else if (!v.durum) {
    if (v.mesai && v.mesai.durum === 'Mesaide') b.push(['biraktiAc', 'Bıraktı', v.kuryeId]);
    else if (!v.mesai && v.bitMs > z) b.push(['gelmeyecekAc', 'Gelmeyecek', v.id]);
  }
  var r = restoran(v.restoranId);
  if (v.kuryeId && r && (r.yetkiliTel || r.sefTel)) b.push(['isletmeAc', '📢 İşletmeye bilgi', v.id]);
  if (!b.length) return '';
  return '<div class="eylem-satir">' + b.map(function (x) { return '<button class="metin-btn" data-is="' + x[0] + '" data-id="' + esc(x[2]) + '">' + esc(x[1]) + '</button>'; }).join('') + '</div>';
}
function yvBul(id) {
  var f = function (v) { return v.id === id; };
  return (Y.veri.yakinVardiyalar || []).filter(f)[0] || vardiyaBul(id) || (Y.veri.kayitsizVardiya || []).filter(f)[0];
}
function gelmeyecekAc(id) {
  var v = yvBul(id); if (!v) return;
  modalAc('<h2>' + esc(v.kurye) + ' gelmeyecek</h2><p class="soluk">' + esc(tarihUzun(v.tarih) + ' · ' + v.bas + '–' + v.bit + (v.restoran ? ' · ' + v.restoran : '')) + '</p><form id="fGel" novalidate>' +
    '<label>Neden</label><div class="liste-secenek">' + SECENEK.degNeden.map(function (n, i) { return '<label><input type="radio" name="gNeden" value="' + esc(n) + '"' + (i ? '' : ' checked') + '>' + esc(n) + (n === 'Habersiz' ? '<small>ceza kuralı işler</small>' : '') + '</label>'; }).join('') + '</div>' +
    '<label class="onay-kutu"><input type="checkbox" id="gYerine" checked><span><b>Yerine kurye bulunacak</b><small>Joker ve günlükçülerden öneri listesi açılır.</small></span></label>' +
    '<label for="gNot">Not</label><input id="gNot" maxlength="200"><button class="btn kirmizi mt" type="submit">Gelmeyecek olarak işaretle</button><div id="gHata"></div></form>');
  document.getElementById('fGel').addEventListener('submit', function (e) {
    e.preventDefault();
    var n = (document.querySelector('input[name=gNeden]:checked') || {}).value, yer = document.getElementById('gYerine').checked;
    var b = mesgul(e.target.querySelector('button'), 'Kaydediliyor…');
    api('gelmeyecek', token(), id, { habersiz: n === 'Habersiz', neden: n, not: val('gNot'), yerineGerekmez: !yer }).then(function (r) {
      yukle(true); vardiyaYenileSessiz();
      if (yer) yedekAc(r.degisiklik.id, r.degisiklik); else { modalKapat(); bildir('İşaretlendi.'); }
    }).catch(function (er) { b(); if (!hataIsle(er, false)) hataGoster(document.getElementById('gHata'), er); });
  });
}
function biraktiAc(kuryeId) {
  var k = kurye(kuryeId) || {};
  modalAc('<h2>' + esc(k.ad || '') + ' vardiyayı bıraktı</h2><form id="fBir" novalidate><div class="iki"><div><label for="bSaat">Ayrılış saati</label><input id="bSaat" type="time" value="' + saatStr(simdi()) + '"></div>' +
    '<div>' + alanHtml(['neden', 'Neden', 'secim', SECENEK.degNeden.slice(1)], 'Motor arızası') + '</div></div>' +
    '<label class="onay-kutu"><input type="checkbox" id="bIzinli"><span><b>İzin vererek ayrıldı</b><small>İşaretlemezsen "vardiyayı izinsiz bıraktı" cezası işlenir.</small></span></label>' +
    '<label class="onay-kutu"><input type="checkbox" id="bYerine" checked><span><b>Yerine kurye bulunacak</b></span></label>' +
    '<button class="btn kirmizi mt" type="submit">Kaydet</button><div id="gHata"></div></form>');
  document.getElementById('fBir').addEventListener('submit', function (e) {
    e.preventDefault(); var yer = document.getElementById('bYerine').checked, b = mesgul(e.target.querySelector('button'), 'Kaydediliyor…');
    api('birakti', token(), kuryeId, { saat: val('bSaat'), neden: val('gf_neden'), izinli: document.getElementById('bIzinli').checked, yerineGerekmez: !yer }).then(function (r) {
      yukle(true); if (yer) yedekAc(r.degisiklik.id, r.degisiklik); else { modalKapat(); bildir('Kaydedildi.'); }
    }).catch(function (er) { b(); if (!hataIsle(er, false)) hataGoster(document.getElementById('gHata'), er); });
  });
}
function yedekAc(dgId, dg) {
  dg = dg || (Y.veri.degisiklikler || []).concat((Y.tk.veri.gunici || {}).kayitlar || []).filter(function (x) { return x.id === dgId; })[0] || {};
  modalAc('<h2>Yerine kim gidecek?</h2><p class="soluk">' + esc([dg.restoran, dg.kurye ? dg.kurye + ' yerine' : '', dg.tarih ? tarihUzun(dg.tarih).split(',')[0] : ''].filter(Boolean).join(' · ')) + '</p>' +
    '<div class="iki"><div><label for="yBas">Başlama</label><input id="yBas" type="time" value="' + esc(dg.bas || dg.saat || saatStr(simdi())) + '"></div><div><label for="yBit">Bitiş</label><input id="yBit" type="time" value="' + esc(dg.bit || '') + '"></div></div>' +
    '<div id="yListe" class="mt"><div class="yukleniyor"><span class="donuyor"></span></div></div>', { genis: true });
  api('yedekOner', token(), { degisiklikId: dgId }).then(function (r) {
    var el = document.getElementById('yListe'); if (!el) return;
    el.innerHTML = r.kuryeler.length ? '<p class="not-kucuk">Joker ve günlükçüler önce; o gün müsait olanlar ve bu işletmede çalışmış olanlar üstte. Şube yasağı ve izni olanlar listede yok.</p><div class="liste">' +
      r.kuryeler.map(function (k) {
        return '<div class="k-satir">' + avatar(k) + '<div class="govde"><b>' + esc(k.ad) + '</b><div class="alt">' + esc(k.neden) + '</div></div><div class="sag">' +
          '<a class="ikon-btn" href="' + esc(telLink(k.tel)) + '" aria-label="Ara">' + IK.tel + '</a><button class="btn kucuk sari" data-is="yerineAta" data-dg="' + esc(dgId) + '" data-k="' + esc(k.id) + '">Ata</button></div></div>';
      }).join('') + '</div>' : '<div class="bos-mesaj">Uygun kurye bulunamadı. Herkes ya vardiyada ya izinli.</div>';
  }).catch(function (e) { var el = document.getElementById('yListe'); if (el) el.innerHTML = '<div class="hata-mesaj">' + esc(hataMetni(e)) + '</div>'; });
}
function yerineAtaYap(dgId, kuryeId, btn) {
  var b = mesgul(btn, '…');
  api('yerineAta', token(), { degisiklikId: dgId, kuryeId: kuryeId, bas: val('yBas'), bit: val('yBit') }).then(function (r) {
    yukle(true); vardiyaYenileSessiz(); delete Y.tk.veri.gunici;
    var v = r.vardiya, rs = restoran(v.restoranId) || {}, k = kurye(kuryeId) || r.kurye;
    var m1 = 'Merhaba ' + k.ad.split(' ')[0] + ', bugün ' + (rs.ad || v.restoran) + ' ' + v.bas + '–' + v.bit + ' vardiyasına sen gidiyorsun.' + (rs.enlem ? ' Konum: https://maps.google.com/?q=' + rs.enlem + ',' + rs.boylam : '');
    var m2 = 'Merhaba, ' + (r.degisiklik.kurye ? r.degisiklik.kurye + ' yerine ' : '') + k.ad + ' ' + v.bas + '\'da geliyor. Bilginize.';
    modalAc('<h2>' + esc(k.ad) + ' atandı</h2><p class="soluk">' + esc(v.bas + '–' + v.bit + ' · ' + (rs.ad || '')) + '</p>' +
      '<a class="btn sari mt" target="_blank" rel="noopener" href="' + esc(wa(k.tel, m1)) + '">Kuryeye WhatsApp\'tan bildir</a>' +
      (rs.yetkiliTel || rs.sefTel ? '<a class="btn ikincil mt8" target="_blank" rel="noopener" href="' + esc(wa(rs.yetkiliTel || rs.sefTel, m2)) + '">İşletmeye bildir</a>' : '') +
      '<button class="btn ikincil mt8" data-is="modalKapat">Tamam</button>');
  }).catch(function (er) { b(); bildir(hataMetni(er), null, null, 5000); });
}
function isletmeAc(id) {
  var v = yvBul(id); if (!v) return;
  var r = restoran(v.restoranId) || {}, dg = (Y.veri.degisiklikler || []).filter(function (x) { return x.vardiyaId === v.id; })[0];
  var sablon = [['gec', 'Geç kalacak', 'Merhaba, ' + v.kurye + ' bugün ' + v.bas + ' vardiyasına yaklaşık {dk} dk geç gelecek. Bilginize.'],
    ['ulas', 'Ulaşamıyoruz', 'Merhaba, ' + v.kurye + '\'e şu an ulaşamıyoruz, ' + v.bas + ' vardiyası için takipteyiz. Gerekirse yerine kurye göndereceğiz.'],
    ['gelmez', 'Gelmeyecek', 'Merhaba, ' + v.kurye + ' bugün ' + v.bas + '–' + v.bit + ' vardiyasına gelemeyecek. Yerine kurye ayarlıyoruz.'],
    ['birakti', 'Ayrıldı', 'Merhaba, ' + v.kurye + ' vardiyadan ayrıldı. Yerine kurye ayarlıyoruz.']];
  if (dg && dg.yerine) sablon.push(['yerine', 'Yerine geliyor', 'Merhaba, ' + v.kurye + ' yerine ' + dg.yerine + ' ' + dg.bas + '\'da geliyor. Bilginize.']);
  var kime = [[r.yetkiliTel, 'Yetkili' + (r.yetkili ? ' (' + r.yetkili + ')' : '')], [r.sefTel, 'Şef' + (r.sef ? ' (' + r.sef + ')' : '')]].filter(function (x) { return x[0]; });
  modalAc('<h2>İşletmeye bilgi</h2><p class="soluk">' + esc(r.ad || v.restoran) + ' · ' + esc(v.kurye) + ' · ' + v.bas + '–' + v.bit + '</p>' +
    '<label>Mesaj</label><div class="liste-secenek">' + sablon.map(function (s, i) { return '<label><input type="radio" name="ibS" value="' + i + '"' + (i ? '' : ' checked') + '>' + esc(s[1]) + '</label>'; }).join('') + '</div>' +
    '<div id="ibDk"><label for="ibDkS">Kaç dk geç?</label><select id="ibDkS">' + [10, 15, 20, 30, 45, 60, 90].map(function (x) { return '<option>' + x + '</option>'; }).join('') + '</select></div>' +
    '<label for="ibMetin">Metin</label><textarea id="ibMetin" rows="4"></textarea>' +
    kime.map(function (x) { return '<a class="btn sari mt8 ib-gonder" target="_blank" rel="noopener" data-tel="' + esc(x[0]) + '" href="#">' + esc(x[1]) + '\'ye WhatsApp\'tan gönder</a>'; }).join(''));
  function guncelle() {
    var i = +(document.querySelector('input[name=ibS]:checked') || {}).value || 0, m = sablon[i][2].replace('{dk}', val('ibDkS'));
    document.getElementById('ibDk').hidden = sablon[i][0] !== 'gec';
    document.getElementById('ibMetin').value = m; linkler();
  }
  function linkler() { document.querySelectorAll('.ib-gonder').forEach(function (a) { a.href = wa(a.getAttribute('data-tel'), document.getElementById('ibMetin').value); }); }
  document.getElementById('modalIc').addEventListener('change', function (e) { if (e.target.name === 'ibS' || e.target.id === 'ibDkS') guncelle(); });
  document.getElementById('ibMetin').addEventListener('input', linkler);
  guncelle();
}
function sabahAc() {
  var bugun = tarihStr(simdi()), rl = (Y.veri.restoranlar || []).filter(function (r) { return (Y.veri.yakinVardiyalar || []).some(function (v) { return v.restoranId === r.id && v.tarih === bugun; }); });
  if (!rl.length) { bildir('Bugün vardiya yok.'); return; }
  modalAc('<h2>🌞 Sabah kadro mesajı</h2><label for="sbR">İşletme</label><select id="sbR">' + rl.map(function (r) { return '<option value="' + esc(r.id) + '">' + esc(r.ad) + '</option>'; }).join('') + '</select>' +
    '<label for="sbM">Mesaj</label><textarea id="sbM" rows="8"></textarea><div id="sbL"></div>');
  function ciz2() {
    var r = restoran(val('sbR')), vl = (Y.veri.yakinVardiyalar || []).filter(function (v) { return v.restoranId === r.id && v.tarih === bugun && v.kuryeId && v.durum !== 'İzinli' && v.durum !== 'Gelmeyecek'; })
      .sort(function (a, b) { return a.basMs - b.basMs; });
    document.getElementById('sbM').value = 'Günaydın 🌞 Bugün ' + r.ad + ' kuryelerimiz:\n' + vl.map(function (v) { var k = kurye(v.kuryeId) || {}; return v.bas + '–' + v.bit + ' ' + v.kurye + (k.tel ? ' (' + telGoster(k.tel) + ')' : ''); }).join('\n') + '\nİyi çalışmalar.';
    var kime = [[r.yetkiliTel, 'Yetkiliye'], [r.sefTel, 'Şefe']].filter(function (x) { return x[0]; });
    document.getElementById('sbL').innerHTML = (kime.length ? kime : [['', 'WhatsApp\'ta paylaş']]).map(function (x) {
      return '<a class="btn sari mt8" target="_blank" rel="noopener" href="' + esc(wa(x[0], document.getElementById('sbM').value)) + '">' + esc(x[1]) + (x[0] ? ' gönder' : '') + '</a>';
    }).join('');
  }
  document.getElementById('sbR').addEventListener('change', ciz2);
  document.getElementById('sbM').addEventListener('input', function () { document.querySelectorAll('#sbL a').forEach(function (a) { a.href = a.href.replace(/text=.*$/, 'text=' + encodeURIComponent(val('sbM'))); }); });
  ciz2();
}
/* --- Açık vardiya --- */
function acikVardiyaAc() {
  var hb = Y.v.gun || isGunu();
  modalAc('<h2>Açık vardiya ekle</h2><p class="soluk">Kuryesi henüz belli olmayan vardiya. Sonra kurye atarsın.</p><form id="fAcik" novalidate>' + alanHtml(['restoranId', 'Restoran', 'restoran']) +
    '<label>Günler</label><div class="secenek">' + [0, 1, 2, 3, 4, 5, 6].map(function (i) { var t = gunEkle(hb, i); return '<label><input type="checkbox" name="avg" value="' + t + '"' + (i ? '' : ' checked') + '><span>' + GUN_K[haftaGunu(t)] + ' ' + tarihGoster(t) + '</span></label>'; }).join('') + '</div>' +
    '<div class="uc-sutun"><div><label for="avB">Başlangıç</label><input id="avB" type="time" value="18:00"></div><div><label for="avS">Bitiş</label><input id="avS" type="time" value="23:00"></div><div><label for="avN">Kişi</label><input id="avN" type="number" min="1" max="20" value="1"></div></div>' +
    '<label for="avNot">Not</label><input id="avNot" maxlength="200"><button class="btn mt" type="submit">Ekle</button><div id="gHata"></div></form>');
  document.getElementById('fAcik').addEventListener('submit', function (e) {
    e.preventDefault(); var b = mesgul(e.target.querySelector('button'), 'Ekleniyor…');
    api('acikVardiyaEkle', token(), { restoranId: val('gf_restoranId'), tarihler: secilenler('avg'), bas: val('avB'), bit: val('avS'), adet: val('avN'), not: val('avNot') })
      .then(function (r) { modalKapat(); bildir(r.eklenen + ' açık vardiya eklendi.'); vardiyaYenileSessiz(); yukle(true); })
      .catch(function (er) { b(); if (!hataIsle(er, false)) hataGoster(document.getElementById('gHata'), er); });
  });
}
function vardiyaAtaAc(id) {
  var v = yvBul(id); if (!v) return;
  var kayitsiz = v.kaynak === 'Kayıtsız';
  modalAc('<h2>' + (kayitsiz ? 'Şefin yazdığı kişiyi kuryeye bağla' : 'Açık vardiyaya kurye ata') + '</h2><p class="soluk">' + esc(tarihUzun(v.tarih) + ' · ' + v.bas + '–' + v.bit + (v.restoran ? ' · ' + v.restoran : '')) + '</p>' +
    (kayitsiz ? '<div class="oneri" style="margin:0 0 12px">Şef bu vardiyaya <b>' + esc(v.kurye) + '</b> yazdı; uygulamada kayıtlı değil. Kayıtlıysa aşağıdan seç, değilse önce Kuryeler\'den ekle.</div>' : '') +
    '<div id="yListe"><div class="yukleniyor"><span class="donuyor"></span></div></div><button class="btn kirmizi-cizgi mt" data-is="vSil" data-id="' + esc(v.id) + '">' + IK.cop + 'Açık vardiyayı sil</button>', { genis: true });
  api('yedekOner', token(), { tarih: v.tarih, bas: v.bas, bit: v.bit, restoranId: v.restoranId }).then(function (r) {
    var el = document.getElementById('yListe'); if (!el) return;
    el.innerHTML = '<div class="liste">' + r.kuryeler.map(function (k) {
      return '<div class="k-satir">' + avatar(k) + '<div class="govde"><b>' + esc(k.ad) + '</b><div class="alt">' + esc(k.neden) + '</div></div><div class="sag"><button class="btn kucuk sari" data-is="vAta" data-v="' + esc(id) + '" data-k="' + esc(k.id) + '">Ata</button></div></div>';
    }).join('') + '</div>';
  });
}

/* ================================================================= */
/* Kuryeler: süzgeç, ek alanlar, toplu şifre                           */
/* ================================================================= */
function araSade(s) { return String(s || '').toLocaleLowerCase('tr').replace(/[ıi̇]/g, 'i').replace(/ş/g, 's').replace(/ğ/g, 'g').replace(/ü/g, 'u').replace(/ö/g, 'o').replace(/ç/g, 'c').replace(/\s+/g, ' ').trim(); }
function kuryeSuz(l) {
  var q = araSade(Y.kf.ara), qr = String(Y.kf.ara || '').replace(/\D/g, '');
  return l.filter(function (k) {
    if (q) { // arama varsa durum süzgeci aranmaz: ayrılanlar da bulunur
      var m = araSade(k.ad + ' ' + (k.plaka || '')), t = String(k.tel || '') + ' ' + String(k.tel2 || '');
      return m.indexOf(q) >= 0 || (qr.length >= 3 && t.replace(/\D/g, '').indexOf(qr.replace(/^0/, '')) >= 0);
    }
    if (Y.kf.durum === 'Aktif' && (k.durum === 'Ayrıldı' || k.durum === 'Pasif')) return false;
    if (Y.kf.durum === 'Ayrıldı' && k.durum !== 'Ayrıldı' && k.durum !== 'Pasif') return false;
    if (Y.kf.tip && k.tip !== Y.kf.tip) return false;
    return true;
  });
}
function kuryeSuzgecHtml() {
  var n = Y.veri.sifresiz || 0;
  return '<div class="uyari-bant" data-is="topluSifre" style="cursor:pointer">' + IK.kilit.replace('<svg', '<svg width="16" height="16" style="vertical-align:-3px"') + ' ' +
    (n ? n + ' aktif kurye henüz giriş yapmadı; ilk girişte <b>1234</b> yazıp kendi şifresini belirleyecek.' : 'Kurye şifreleri') + ' <b>Şifre işlemleri</b></div>' +
    '<div class="filtre kaydir">' + [['Aktif', 'Aktif'], ['Ayrıldı', 'Ayrılan / pasif'], ['', 'Tümü']].map(function (x) {
      return '<button class="on' + (Y.kf.durum === x[0] ? ' aktif' : '') + '" data-is="kfDurum" data-d="' + x[0] + '">' + x[1] + '</button>';
    }).join('') + '<select id="kfTip" aria-label="Çalışma tipi" style="width:auto;min-height:40px;font-size:14px"><option value="">Tüm tipler</option>' +
    KURYE_TIPLERI.map(function (t) { return '<option' + (Y.kf.tip === t ? ' selected' : '') + '>' + t + '</option>'; }).join('') + '</select></div>';
}
/** Kuryeler sekmesinin en üstündeki arama kutusu */
function kuryeAraHtml() {
  return '<div class="kurye-ara">' + IK.ara + '<input id="kfAra" type="search" placeholder="Kurye ara: ad, telefon ya da plaka" value="' + esc(Y.kf.ara || '') + '" autocomplete="off" aria-label="Kurye ara"></div>';
}
function kuryeChipEk(k) {
  var ekR = [k.ekRestoranId, k.ekRestoranId2].filter(Boolean).length;
  return (k.tip ? '<span class="chip ' + (k.tip === 'Joker' ? 'c-turuncu' : k.tip === 'Günlükçü' ? 'c-bekliyor' : 'c-pasif') + '">' + esc(k.tip) + '</span>' : '') +
    (ekR ? '<span class="chip c-acik">' + (ekR + 1) + ' restoran</span>' : '') +
    (k.rol ? '<span class="chip c-acik">' + esc(k.rol) + '</span>' : '') + (k.durum === 'Ayrıldı' ? '<span class="chip c-red">Ayrıldı' + (k.cikisTarih ? ' ' + tarihK(k.cikisTarih) : '') + '</span>' : '') +
    (k.durum === 'Aktif' && !k.sifreVar ? '<span class="chip c-bekliyor">İlk şifre 1234</span>' : '') +
    (k.durum === 'Aktif' && k.sifreVar && k.sifreDegis ? '<span class="chip c-bekliyor">Şifresi 1234, değiştirmedi</span>' : '');
}
var KURYE_EK_UI = [['tip', 'Çalışma tipi', 'secim', [''].concat(KURYE_TIPLERI)], ['rol', 'Rol', 'secim', ['', 'Şef']],
  ['ekRestoranId', '2. restoran (aynı gün burada da çalışabilir)', 'restoran'], ['ekRestoranId2', '3. restoran', 'restoran'], ['basTarih', 'Başlama tarihi', 'tarih'], ['basvuruTarih', 'Başvuru tarihi', 'tarih'],
  ['sabitIzin', 'Sabit izin günü', 'secim', [''].concat(GUNLER)], ['izinNot', 'İzin notu (kalıcı)'], ['bolge', 'Bölge'],
  ['musaitlikNot', 'Çalışma saatleri / müsaitlik'], ['ucretNot', 'Anlaşılan ücret (not)'], ['fatura', 'Fatura', 'secim', SECENEK.fatura], ['iban', 'IBAN'], ['canta', 'Çanta tipi', 'secim', SECENEK.canta],
  ['motor', 'Motor marka / model'], ['p1', 'P1 belgesi', 'secim', ['', 'Var', 'Yok']], ['dogum', 'Doğum tarihi', 'tarih'], ['kanGrubu', 'Kan grubu', 'secim', SECENEK.kan],
  ['acilKisi', 'Acil durum kişisi'], ['cikisTarih', 'Çıkış tarihi', 'tarih'], ['cikisNeden', 'Çıkış nedeni', 'secim', SECENEK.cikis], ['tekrarAlinir', 'Tekrar alınır mı', 'secim', SECENEK.evetHayir]];
function kuryeEkHtml(k) {
  k = k || {};
  var acik = k.tip === 'Joker' || k.ekRestoranId || k.ekRestoranId2;
  return '<details class="ek-alan"' + (acik ? ' open' : '') + '><summary>Çalışma tipi, joker, 2./3. restoran <small>izin günü, fatura, IBAN, çanta, acil durum…</small></summary>' +
    '<p class="not-kucuk" style="margin:4px 0 0">Joker: mesaiye başlarken restoranı kendisi seçer, vardiyasını cezasız erken bitirip aynı gün başka restoranda başlayabilir. ' +
    '2./3. restoran yazılan kurye aynı gün o restoranlarda da mesaiye başlayabilir.</p>' +
    KURYE_EK_UI.map(function (a) { return alanHtml(a, k[a[0]] || ''); }).join('') + '</details>';
}
function kuryeEkOku() { return alanOku(KURYE_EK_UI); }
function sifreListesiGoster(l, baslik) {
  var link = kuryeLinki();
  modalAc('<h2>' + esc(baslik || 'Giriş şifreleri') + '</h2><p class="soluk">Şifreler yalnız şimdi görünür; sonra tekrar görülemez. Her kuryeye WhatsApp\'tan gönder ya da listeyi kopyala.</p>' +
    '<button class="btn ikincil" data-is="sifreKopya">' + IK.kopya + 'Tüm listeyi kopyala</button><div class="liste mt">' + l.map(function (x) {
      var m = 'Merhaba ' + x.ad.split(' ')[0] + ', Akıllı Kurye uygulamasına giriş bilgilerin:\nLink: ' + link + '\nTelefon: ' + telGoster(x.tel) + '\nŞifre: ' + x.pin + '\nGiriş yaptıktan sonra Hesabım\'dan şifreni değiştirebilirsin.';
      return '<div class="k-satir"><div class="govde"><b>' + esc(x.ad) + '</b><div class="alt">' + esc(telGoster(x.tel)) + ' · şifre <b style="font-size:16px;letter-spacing:.08em">' + esc(x.pin) + '</b></div></div>' +
        '<div class="sag"><a class="btn kucuk sari" target="_blank" rel="noopener" href="' + esc(waLink(x.tel, m)) + '">WhatsApp</a></div></div>';
    }).join('') + '</div>', { genis: true });
  Y.sonSifreler = l;
}
function topluSifreAc() {
  modalAc('<h2>Kurye şifreleri</h2>' +
    '<h3>Herkes 1234 ile girsin</h3><p class="soluk">Tüm aktif kuryelerin şifresi 1234 olur. Her kurye girişte kendi şifresini belirlemeden uygulamayı kullanamaz. Kuryelere sadece linki ve "şifre 1234" demen yeter.</p>' +
    '<p class="not-kucuk">Kurye kendi şifresini belirleyene kadar telefon numarasını bilen herkes onun adına girebilir; kuryelerin ilk girişi hemen yapmasını iste.</p>' +
    '<button class="btn sari" data-is="sifreHepsine">' + IK.kilit + 'Hepsinin şifresi 1234 olsun</button>' +
    '<div class="ayrac"></div><h3>Ya da herkese ayrı şifre</h3><p class="soluk">Şifresi olmayan ' + (Y.veri.sifresiz || 0) + ' aktif kuryeye 4 haneli ayrı şifre oluşturulur; liste bir kez gösterilir.</p>' +
    '<button class="btn ikincil" data-is="topluSifreYap">Ayrı şifreler oluştur</button>');
}

/* ================================================================= */
/* Restoran: kurallar, şef, saatler, kota, ücret, şef linki           */
/* ================================================================= */
function kuralMetni(l) { return (l || []).map(function (c) { return c.g + ' ' + c.b + '-' + c.s + ' ' + c.n + ' kişi'; }).join('\n'); }
function kuralCoz(s) {
  return String(s || '').split('\n').map(function (x) { return x.trim(); }).filter(Boolean).map(function (x) {
    var m = /^(.*?)\s*(\d{1,2}[:.]\d{2})\s*[-–]\s*(\d{1,2}[:.]\d{2})\s*(\d+)/.exec(x);
    if (!m) throw new Error('Kural okunamadı: "' + x + '". Örnek: Her gün 11:00-21:00 3 kişi');
    return { g: m[1].trim() || 'Her gün', b: m[2].replace('.', ':'), s: m[3].replace('.', ':'), n: +m[4] };
  });
}
function gunlukHtml(ad, et, l) {
  return '<label>' + et + '</label><div class="gun-sayi">' + GUNLER.map(function (g, i) {
    return '<div><small>' + g + '</small><input id="' + ad + i + '" type="number" inputmode="numeric" min="0" max="99" value="' + (l && l[i] !== null && l[i] !== undefined ? l[i] : '') + '"></div>';
  }).join('') + '</div>';
}
function restoranEkHtml(r) {
  r = r || {};
  return '<details class="ek-alan"><summary>Kurallar, yetkili ve şef</summary>' +
    '<label for="reKural">Kurallar <span class="soluk" style="font-weight:500">(kurye görür; her satıra bir kural)</span></label><textarea id="reKural" rows="5">' + esc(r.kurallar || '') + '</textarea>' +
    '<div class="iki"><div><label for="reYet">Yetkili adı</label><input id="reYet" value="' + esc(r.yetkili || '') + '"></div><div><label for="reYetT">Yetkili telefon</label><input id="reYetT" type="tel" value="' + esc(r.yetkiliTel ? telGoster(r.yetkiliTel) : '') + '"></div></div>' +
    '<label>Şef</label><div class="sef-oku">' + (r.id ? (r.sefId ? '<b>' + esc(r.sef || '') + '</b><span>' + esc(r.sefTel ? telGoster(r.sefTel) : '') + '</span>' : '<b class="kirmizi-yazi">Şef atanacak</b>') +
      '<button type="button" class="btn kucuk ikincil" data-is="sefAtaAc" data-r="' + esc(r.id) + '">' + (r.sefId ? 'Değiştir' : 'Şef ata') + '</button>' : '<span>Restoranı kaydettikten sonra Restoranlar → Şefler\'den ata.</span>') + '</div>' +
    '<div class="iki"><div><label for="reBolge">Bölge</label><input id="reBolge" value="' + esc(r.bolge || '') + '"></div><div><label for="reKod">Giriş kodu</label><input id="reKod" value="' + esc(r.girisKodu || '') + '"></div></div></details>' +
    '<details class="ek-alan"><summary>Saatler, en az kurye ve hedef kadro</summary>' +
    '<div class="iki"><div><label for="reAc">Açılış</label><input id="reAc" type="time" value="' + esc(r.acilis || '') + '"></div><div><label for="reKap">Kapanış</label><input id="reKap" type="time" value="' + esc(r.kapanis || '') + '"></div></div>' +
    '<label for="reSK">Saat dilimi başına en az kurye <span class="soluk" style="font-weight:500">(her satıra bir kural)</span></label><textarea id="reSK" rows="3" placeholder="Her gün 11:00-21:00 3 kişi\nCum–Paz 18:00-01:00 6 kişi">' + esc(kuralMetni(r.saatKurali)) + '</textarea>' +
    gunlukHtml('reH', 'Hedef kadro (gün gün kişi)', r.hedef) + '</details>' +
    '<details class="ek-alan"><summary>İzin kotası</summary><p class="not-kucuk">Kuryeler haftalık izin gününü uygulamadan seçer; kota doluysa o gün seçilemez. Boş bırakılan gün sınırsız.</p>' +
    gunlukHtml('reK', 'Gün başına en fazla izinli kurye', r.izinKota) +
    '<label class="onay-kutu"><input type="checkbox" id="reKK"' + (r.kotaKapat === 'EVET' ? ' checked' : '') + '><span><b>Kadro hedefin altındaysa izin seçimi kapalı</b></span></label></details>' +
    '<details class="ek-alan"><summary>Bu işletmeye özel kurye ücreti</summary><p class="not-kucuk">Boş bırakırsan kuryenin kendi ücreti geçerli. Doldurursan bu işletmedeki tüm mesailerde bu ücret kullanılır (ör. sadece paket başı ödenen işletme).</p>' +
    '<div class="uc-sutun"><div><label for="reHS">Saatlik</label><input id="reHS" type="number" step="0.01" value="' + esc(r.hakSaatlik || '') + '"></div>' +
    '<div><label for="reHP">Paket (faturasız)</label><input id="reHP" type="number" step="0.01" value="' + esc(r.hakPaket || '') + '"></div>' +
    '<div><label for="reHPF">Paket (faturalı)</label><input id="reHPF" type="number" step="0.01" value="' + esc(r.hakPaketF || '') + '"></div></div></details>' +
    '<details class="ek-alan"' + (r.id && !r.isSaatlik && !r.isPaket ? '' : '') + '><summary>İşletmeden alınacak ücret ve WhatsApp grubu</summary><p class="not-kucuk">Haftalık işletme ekstresi bu ücretlerle hesaplanır: çalışılan saat × saatlik + paket × paket başı. KDV ayrıca eklenir.</p>' +
    '<div class="uc-sutun"><div><label for="reIS">Saatlik (KDV hariç)</label><input id="reIS" type="number" step="0.01" inputmode="decimal" value="' + esc(r.isSaatlik || '') + '"></div>' +
    '<div><label for="reIP">Paket başı (KDV hariç)</label><input id="reIP" type="number" step="0.01" inputmode="decimal" value="' + esc(r.isPaket || '') + '"></div>' +
    '<div><label for="reKDV">KDV %</label><input id="reKDV" type="number" step="1" min="0" max="50" inputmode="numeric" value="' + esc(r.kdv === undefined || r.kdv === '' ? '20' : r.kdv) + '"></div></div>' +
    '<label for="reWA">Yönetim WhatsApp grubunun adı <span class="soluk" style="font-weight:500">(kadro gönderirken hatırlatılır)</span></label><input id="reWA" maxlength="200" value="' + esc(r.waGrup || '') + '" placeholder="Ör. Mogaf Kayaşehir Yönetim"></details>';
}
function restoranEkOku() {
  function gl(ad) { return GUNLER.map(function (g, i) { return val(ad + i); }); }
  return { kurallar: (document.getElementById('reKural') || {}).value || '', yetkili: val('reYet'), yetkiliTel: val('reYetT'), bolge: val('reBolge'),
    girisKodu: val('reKod'), acilis: val('reAc'), kapanis: val('reKap'), saatKurali: kuralCoz((document.getElementById('reSK') || {}).value), hedef: gl('reH'), izinKota: gl('reK'),
    kotaKapat: document.getElementById('reKK').checked, hakSaatlik: val('reHS'), hakPaket: val('reHP'), hakPaketF: val('reHPF'),
    isSaatlik: val('reIS'), isPaket: val('reIP'), kdv: val('reKDV'), waGrup: val('reWA') };
}
function sefLinkUrl(a) { return location.href.replace(/[#?].*$/, '').replace(/yonetim\/.*$/, 'sef/') + '?k=' + a; }
function sefLinkAc(rid, gm) {
  var r = rid ? restoran(rid) : null;
  modalAc('<h2>' + (gm ? 'Genel müdür linki' : 'Şef linki · ' + esc(r.ad)) + '</h2><p class="soluk">' + (gm ? 'Tüm işletmelerin bugünkü kadrosunu canlı gösterir.' : 'Şef bu linkten bugünkü kadroyu, kimin geldiğini ve eksikleri görür. Giriş gerektirmez.') + '</p><div id="slK"><span class="donuyor"></span></div>');
  var p = gm ? api('gmLinki', token(), false) : api('sefLinki', token(), rid, false);
  function goster(a) {
    var u = sefLinkUrl(a), m = (gm ? 'Akıllı Kurye canlı kadro: ' : 'Merhaba, ' + r.ad + ' kurye kadrosunu buradan canlı görebilirsiniz: ') + u;
    document.getElementById('slK').innerHTML = '<input readonly value="' + esc(u) + '" onclick="this.select()">' +
      '<a class="btn sari mt8" target="_blank" rel="noopener" href="' + esc(wa(gm ? '' : r.sefTel || r.yetkiliTel, m)) + '">WhatsApp\'tan gönder</a>' +
      '<a class="btn ikincil mt8" target="_blank" rel="noopener" href="' + esc(u) + '">Aç</a>' +
      '<button class="btn kirmizi-cizgi mt8" data-is="sefYenile" data-r="' + esc(rid || '') + '" data-gm="' + (gm ? 1 : 0) + '">Linki yenile (eskisi çalışmaz)</button>';
  }
  p.then(function (x) { goster(x.anahtar); Y.sefGoster = goster; }).catch(function (e) { document.getElementById('slK').innerHTML = '<div class="hata-mesaj">' + esc(hataMetni(e)) + '</div>'; });
}

/* ================================================================= */
/* Raporlar: puantaj                                                  */
/* ================================================================= */
function puantajYukle() {
  var an = Y.bas + '|' + Y.bit;
  if (Y.pj && Y.pj.anahtar === an) return;
  Y.pj = { anahtar: an, yukleniyor: true };
  api('puantaj', token(), Y.bas, Y.bit).then(function (r) { if (Y.pj.anahtar !== an) return; Y.pj.veri = r; Y.pj.yukleniyor = false; if (Y.sekme === 'rapor' && Y.raporGorunum === 'puantaj' && !modalAcik()) ciz(); })
    .catch(function (e) { Y.pj.yukleniyor = false; Y.pj.hata = hataMetni(e); });
}
function puantajSayfa() {
  puantajYukle();
  if (!Y.pj || !Y.pj.veri) return Y.pj && Y.pj.hata ? '<div class="hata-mesaj">' + esc(Y.pj.hata) + '</div>' : '<div class="yukleniyor"><span class="donuyor"></span></div>';
  var l = Y.pj.veri.satirlar.filter(function (x) { return !Y.pjTip || x.tip === Y.pjTip; });
  var h = '<div class="filtre kaydir">' + [''].concat(KURYE_TIPLERI).map(function (t) { return '<button class="on' + ((Y.pjTip || '') === t ? ' aktif' : '') + '" data-is="pjTip" data-t="' + t + '">' + (t || 'Tüm kuryeler') + '</button>'; }).join('') + '</div>';
  if (!l.length) return h + '<div class="kart bos-mesaj">' + IK.cuzdan + 'Bu tarihlerde kayıt yok.</div>';
  var top = { kazanc: 0, kesinti: 0, net: 0 };
  l.forEach(function (x) { top.kazanc += x.kazanc; top.kesinti += x.kesintiTutar; top.net += x.net; });
  h += '<div class="istat genis"><div class="kutu sari"><div class="e">Hakediş (net)</div><div class="d">' + tl(top.net) + '</div><div class="a">' + l.length + ' kurye</div></div>' +
    '<div class="kutu"><div class="e">Brüt kazanç</div><div class="d">' + tl(top.kazanc) + '</div></div><div class="kutu"><div class="e">Ceza kesintisi</div><div class="d">' + tl(top.kesinti) + '</div></div></div>';
  h += '<div class="tablo-kap"><table class="mtablo"><thead><tr><th>Kurye</th><th class="sayi">Gün</th><th class="sayi">Saat</th><th class="sayi">Paket</th><th class="sayi">Geç</th><th class="sayi">Erken</th><th class="sayi">Unuttu</th><th class="sayi">Gelmedi</th><th class="sayi">Bıraktı</th><th>Kesinti / ceza</th><th class="sayi">Kazanç</th><th class="sayi">Net</th></tr></thead><tbody>' +
    l.map(function (x) {
      return '<tr><td class="ad">' + esc(x.ad) + (x.tip ? '<br><small class="soluk">' + esc(x.tip) + (x.fatura ? ' · ' + esc(x.fatura) : '') + '</small>' : '') + '</td><td class="sayi">' + x.gun + '</td><td class="sayi">' + saatF(x.sure) + '</td>' +
        '<td class="sayi">' + x.paket + (x.cift ? ' <small>+' + x.cift + 'ç</small>' : '') + '</td><td class="sayi">' + (x.gec || '') + '</td><td class="sayi">' + (x.erken || '') + '</td><td class="sayi">' + (x.unuttu || '') + '</td>' +
        '<td class="sayi">' + (x.gelmedi || '') + '</td><td class="sayi">' + (x.terk || '') + '</td><td style="max-width:260px;font-size:12.5px">' + esc(x.cezalar.join(' · ')) + (x.kesintiTutar ? '<br><b>−' + tl(x.kesintiTutar) + '</b>' : '') + '</td>' +
        '<td class="sayi">' + tl(x.kazanc) + '</td><td class="sayi"><b>' + tl(x.net) + '</b></td></tr>';
    }).join('') + '</tbody></table></div>';
  return h;
}
function puantajCsv() {
  if (!Y.pj || !Y.pj.veri) return;
  var satir = [['Kurye', 'Tip', 'Fatura', 'İşletme', 'Gün', 'Saat', 'Paket', 'Çift paket', 'Geç', 'Erken çıkış', 'Çıkış unutma', 'Gelmedi', 'İzinsiz bıraktı', 'Kesinti / ceza', 'Kesinti (TL)', 'Kazanç (TL)', 'Net (TL)']];
  Y.pj.veri.satirlar.forEach(function (x) { satir.push([x.ad, x.tip, x.fatura, x.restoran, x.gun, Math.round(x.sure / 6) / 10, x.paket, x.cift, x.gec, x.erken, x.unuttu, x.gelmedi, x.terk, x.cezalar.join(' · '), x.kesintiTutar, x.kazanc, x.net]); });
  var csv = '﻿' + satir.map(function (r) { return r.map(function (x) { var s = String(x == null ? '' : x); if (typeof x === 'number') s = s.replace('.', ','); return /[;"\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; }).join(';'); }).join('\r\n');
  if (AK.DEMO) { bildir(satir.length - 1 + ' satırlık puantaj hazır. Önizlemede dosya indirilemez; gerçek panelde iner.', null, null, 5000); return; }
  var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' })); a.download = 'puantaj-' + Y.bas + '-' + Y.bit + '.csv'; document.body.appendChild(a); a.click(); a.remove();
}

/* ================================================================= */
/* Eylemler                                                           */
/* ================================================================= */
eylemleriBagla({
  tkBolum: function (el) { Y.tk.bolum = el.getAttribute('data-b'); ciz(); },
  tkGit: function (el) { Y.sekme = 'takip'; Y.tk.bolum = el.getAttribute('data-b'); delete Y.tk.veri[Y.tk.bolum]; ciz(); window.scrollTo(0, 0); },
  kayitYeni: function (el) { kayitFormu(el.getAttribute('data-t') || Y.tk.bolum, null); },
  kayitAc: function (el, e) {
    if (e.target.closest('[data-dur],[data-is=iseAlAc],[data-is=yedekAc]')) return;
    var t = el.getAttribute('data-t'), b = t === 'degisiklikler' ? 'gunici' : t, r = Y.tk.veri[b];
    var x = r && r.kayitlar ? r.kayitlar.filter(function (k) { return k.id === el.getAttribute('data-id'); })[0] : null; if (x) kayitFormu(t, x);
  },
  kayitSil: function (el) {
    if (!confirmSor(el)) return;
    api('kayitSil', token(), el.getAttribute('data-t'), el.getAttribute('data-id')).then(function () { modalKapat(); bildir('Silindi.'); takipYenile(el.getAttribute('data-t')); }).catch(function (e) { bildir(hataMetni(e)); });
  },
  izinKarar: function (el) {
    api('izinKarar', token(), el.getAttribute('data-id'), el.getAttribute('data-d'), '').then(function () { bildir(el.getAttribute('data-d') === 'Onaylandı' ? 'İzin onaylandı.' : 'İzin reddedildi.'); takipYenile('izinler'); vardiyaYenileSessiz(); })
      .catch(function (e) { if (!hataIsle(e, false)) bildir(hataMetni(e)); });
  },
  izinEkleAc: izinEkleAc,
  aramaAc: function (el) { aramaAc(el.getAttribute('data-id'), +el.getAttribute('data-g')); },
  iseAlAc: function (el) { iseAlAc(el.getAttribute('data-id')); },
  cezaIsleAc: function (el) { cezaIsleAc(el.getAttribute('data-k') || ''); },
  gelmeyecekAc: function (el) { gelmeyecekAc(el.getAttribute('data-id')); },
  biraktiAc: function (el) { biraktiAc(el.getAttribute('data-id')); },
  yedekAc: function (el) { yedekAc(el.getAttribute('data-id')); },
  yerineAta: function (el) { yerineAtaYap(el.getAttribute('data-dg'), el.getAttribute('data-k'), el); },
  isletmeAc: function (el) { isletmeAc(el.getAttribute('data-id')); },
  sabahAc: sabahAc,
  acikVardiyaAc: acikVardiyaAc,
  vAtaAc: function (el) { vardiyaAtaAc(el.getAttribute('data-id')); },
  vAta: function (el) {
    var b = mesgul(el, '…');
    api('vardiyaAta', token(), el.getAttribute('data-v'), el.getAttribute('data-k')).then(function (v) { modalKapat(); bildir(v.kurye + ' atandı.'); yukle(true); vardiyaYenileSessiz(); })
      .catch(function (e) { b(); bildir(hataMetni(e), null, null, 5000); });
  },
  kfDurum: function (el) { Y.kf.durum = el.getAttribute('data-d'); ciz(); },
  topluSifre: topluSifreAc,
  sifreHepsine: function (el) {
    if (el.getAttribute('data-onay') !== '1') { el.setAttribute('data-onay', '1'); el.textContent = 'Emin misin? Tekrar dokun'; setTimeout(function () { if (el.isConnected) { el.removeAttribute('data-onay'); el.textContent = 'Hepsinin şifresi 1234 olsun'; } }, 5000); return; }
    var b = mesgul(el, 'Yapılıyor…');
    api('sifreHepsine', token()).then(function (r) {
      modalKapat(); yukle(true);
      var t = 'Akıllı Kurye uygulamasına giriş:\n' + kuryeLinki() + '\nTelefon numaranla gir, şifre: 1234\nİlk girişte kendi şifreni belirleyeceksin.';
      modalAc('<h2>' + r.kurye + ' kuryenin şifresi 1234 oldu</h2><p class="soluk">Kuryelere bu mesajı WhatsApp\'tan gönder:</p><pre class="mesaj-kutu">' + esc(t) + '</pre>' +
        '<a class="btn sari" href="https://wa.me/?text=' + encodeURIComponent(t) + '" target="_blank" rel="noopener">' + IK.whatsapp + 'WhatsApp\'ta paylaş</a>');
    }).catch(function (e) { b(); bildir(hataMetni(e)); });
  },
  topluSifreYap: function (el) {
    var b = mesgul(el, 'Oluşturuluyor…');
    api('topluSifre', token()).then(function (r) { yukle(true); if (!r.kuryeler.length) { modalKapat(); bildir('Şifresi olmayan kurye yok.'); return; } sifreListesiGoster(r.kuryeler, r.kuryeler.length + ' kuryeye şifre oluşturuldu'); })
      .catch(function (e) { b(); bildir(hataMetni(e)); });
  },
  sifreKopya: function () {
    var t = (Y.sonSifreler || []).map(function (x) { return x.ad + ' · ' + telGoster(x.tel) + ' · şifre ' + x.pin; }).join('\n') + '\nLink: ' + kuryeLinki();
    (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject()).then(function () { bildir('Liste kopyalandı.'); }).catch(function () { bildir('Kopyalanamadı; listeyi elle seç.'); });
  },
  sefLinkAc: function (el) { sefLinkAc(el.getAttribute('data-r'), el.getAttribute('data-gm') === '1'); },
  sefYenile: function (el) {
    var gm = el.getAttribute('data-gm') === '1', rid = el.getAttribute('data-r');
    (gm ? api('gmLinki', token(), true) : api('sefLinki', token(), rid, true)).then(function (x) { if (Y.sefGoster) Y.sefGoster(x.anahtar); bildir('Link yenilendi, eski link artık açılmaz.'); });
  },
  pjTip: function (el) { Y.pjTip = el.getAttribute('data-t'); ciz(); },
  pjCsv: puantajCsv
});
function confirmSor(el) {
  if (el.getAttribute('data-onay') === '1') return true;
  el.setAttribute('data-onay', '1'); el.textContent = 'Silmek için tekrar dokun'; setTimeout(function () { el.removeAttribute('data-onay'); }, 4000); return false;
}
document.addEventListener('input', function (e) {
  if (e.target.id === 'kfAra') { Y.kf.ara = e.target.value; clearTimeout(Y.kfZ); Y.kfZ = setTimeout(function () { var p = e.target.selectionStart; ciz(); var i = document.getElementById('kfAra'); if (i) { i.focus(); i.setSelectionRange(p, p); } }, 250); }
});
document.addEventListener('change', function (e) { if (e.target.id === 'kfTip') { Y.kf.tip = e.target.value; ciz(); } });
