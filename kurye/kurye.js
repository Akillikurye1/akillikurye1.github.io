/* Akıllı Kurye – kurye uygulaması */
var $app = document.getElementById('app');
var KT = 'ak_kurye_token';
var S = { veri: null, sekme: 'ana', fark: 0, g: { aralik: 'buay', bas: '', bit: '', veri: null, yukleniyor: false }, sonYukleme: 0 };
function token() { return depo.al(KT); }
function simdi() { return Date.now() + S.fark; }

/* ================================================================= */
/* Giriş ve kayıt                                                     */
/* ================================================================= */
function girisEkrani(mod) {
  mod = mod || 'giris';
  var h = '<div class="giris-bas"><img src="../ortak/logo.jpg" alt="Akıllı Kurye" width="385" height="252"><p>Kurye mesai ve kazanç takibi</p></div><div class="giris-govde">';
  h += '<div class="kart">';
  if (mod === 'giris') {
    h += '<h1>Giriş yap</h1>' + demoBant('Örnek kurye: <b style="background:none;padding:0;color:inherit">0555 111 22 33</b>, şifre 1234. Yönetim paneli için <a href="../yonetim/index.html">buraya dokun</a> (şifre 1234).') +
      '<form id="fGiris" novalidate><label for="gTel">Telefon numaran</label><input id="gTel" type="tel" inputmode="tel" autocomplete="tel" placeholder="05XX XXX XX XX" required>' +
      '<label for="gPin">Şifre</label><input id="gPin" type="password" inputmode="numeric" autocomplete="current-password" maxlength="6" placeholder="4-6 rakam" required>' +
      '<button class="btn mt" type="submit">Giriş yap</button><div id="gHata"></div>' +
      '<p class="not-kucuk" style="text-align:center;margin-top:10px">İlk girişte şifren <b>1234</b>. Girince kendi şifreni belirlersin.</p></form>';
  } else {
    h += '<h1>Kayıt ol</h1><p class="soluk">Kaydından sonra yöneticin saatlik ve paket başı ücretini girip hesabını açacak.</p>' +
      '<form id="fKayit" novalidate><label for="rAd">Ad soyad</label><input id="rAd" autocomplete="name" placeholder="Örnek: Ahmet Yılmaz" required>' +
      '<label for="rTel">Telefon numarası</label><input id="rTel" type="tel" inputmode="tel" autocomplete="tel" placeholder="05XX XXX XX XX" required>' +
      '<label for="rTel2">Ulaşabileceğimiz ikinci numara</label><input id="rTel2" type="tel" inputmode="tel" autocomplete="off" placeholder="Yakınının ya da diğer hattın" required>' +
      '<label for="rAdres">Oturduğun evin adresi</label><textarea id="rAdres" autocomplete="street-address" maxlength="250" rows="2" placeholder="Mahalle, sokak, kapı ve daire no, ilçe / il" required></textarea>' +
      '<label for="rPlaka">Plaka</label><input id="rPlaka" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="34 ABC 123" maxlength="12" style="text-transform:uppercase">' +
      '<label>Araç tipi</label><div class="secenek">' + ['Motosiklet', 'Otomobil', 'Bisiklet', 'Yaya'].map(function (a, i) {
        return '<label><input type="radio" name="rArac" value="' + a + '"' + (i ? '' : ' checked') + '><span>' + a + '</span></label>';
      }).join('') + '</div>' +
      '<p class="not-kucuk" style="margin-top:6px">Bisiklet ve yaya için plaka gerekmez.</p>' +
      '<div class="iki"><div><label for="rPin">Şifre belirle</label><input id="rPin" type="password" inputmode="numeric" maxlength="6" autocomplete="new-password" placeholder="4-6 rakam" required></div>' +
      '<div><label for="rPin2">Şifre tekrar</label><input id="rPin2" type="password" inputmode="numeric" maxlength="6" autocomplete="new-password" required></div></div>' +
      '<button class="btn mt" type="submit">Kayıt ol</button><div id="rHata"></div></form>';
  }
  h += '</div><p class="gecis">' + (mod === 'giris' ? 'Hesabın yok mu? <button class="metin-btn" data-is="kayitAc">Kayıt ol</button>' : 'Hesabın var mı? <button class="metin-btn" data-is="girisAc">Giriş yap</button>') + '</p></div>';
  $app.innerHTML = h;
  var f = document.getElementById(mod === 'giris' ? 'fGiris' : 'fKayit');
  f.addEventListener('submit', function (e) {
    e.preventDefault();
    sesAc();
    if (mod === 'giris') {
      var bitti = mesgul(f.querySelector('button[type=submit]'), 'Giriş yapılıyor…');
      api('kuryeGiris', val('gTel'), val('gPin')).then(oturumAc).catch(function (er) { bitti(); hataGoster(document.getElementById('gHata'), er); });
    } else {
      if (val('rPin') !== val('rPin2')) { hataGoster(document.getElementById('rHata'), new Error('Şifreler aynı değil.')); return; }
      var b2 = mesgul(f.querySelector('button[type=submit]'), 'Kaydediliyor…');
      var arac = (f.querySelector('input[name=rArac]:checked') || {}).value;
      api('kuryeKayit', { ad: val('rAd'), tel: val('rTel'), tel2: val('rTel2'), adres: val('rAdres'), plaka: val('rPlaka'), arac: arac, pin: val('rPin') }).then(oturumAc).catch(function (er) { b2(); hataGoster(document.getElementById('rHata'), er); });
    }
  });
}
function val(id) { var el = document.getElementById(id); return el ? el.value.trim() : ''; }
function oturumAc(r) { depo.koy(KT, r.token); S.veri = null; S.sekme = 'ana'; yukle(); }
function oturumBitti() { depo.sil(KT); S.veri = null; S.g.veri = null; modalKapat(); girisEkrani(); }
function hataIsle(e, el) {
  if (oturumHatasi(e)) { oturumBitti(); bildir('Oturumun kapandı, tekrar giriş yap.'); return true; }
  if (el !== false) hataGoster(el, e);
  return false;
}

/* ================================================================= */
/* Veri                                                               */
/* ================================================================= */
function yukle(sessiz) {
  if (!token()) { girisEkrani(); return Promise.resolve(); }
  if (!S.veri && !sessiz) $app.innerHTML = '<div class="yukleniyor" style="padding-top:32vh"><span class="donuyor"></span></div>';
  return api('kuryeDurum', token()).then(function (d) {
    S.veri = d; S.fark = d.zaman - Date.now(); S.sonYukleme = Date.now();
    if (sessiz && modalAcik()) { tazele(); return; }
    ciz();
    if (!sessiz && !d.bekliyor) setTimeout(function () { if (sifreGerekli()) sifreEkrani(); else if (izinGerekli()) izinEkrani(); else alarmKontrol(); }, 900);
  }).catch(function (e) {
    if (hataIsle(e, false)) return;
    if (!S.veri) $app.innerHTML = '<div class="kap"><div class="hata-mesaj">' + esc(hataMetni(e)) + '</div><button class="btn mt" data-is="yenile">Tekrar dene</button></div>';
    else if (!sessiz) bildir(hataMetni(e));
  });
}

/* ================================================================= */
/* Kabuk                                                              */
/* ================================================================= */
var SEKMELER = [['ana', 'Ana sayfa', 'ev'], ['vardiya', 'Vardiyalar', 'takvim'], ['kazanc', 'Kazançlar', 'cuzdan'], ['hesap', 'Hesabım', 'kullanici']];
function ciz() {
  var d = S.veri;
  if (!d) return;
  if (d.bekliyor) { bekleyenEkran(); return; }
  var k = d.kurye;
  var h = '<header class="ust-bar"><div class="ic">' + logoHtml(d.ayar.firma && d.ayar.firma !== 'Akıllı Kurye' ? d.ayar.firma.toLocaleUpperCase('tr') : 'KURYE') +
    '<div class="kim"><b>' + esc(k.ad) + '</b>' + esc(k.arac) + '</div></div><div id="mesaiBar"></div></header>';
  h += '<main class="icerik"><div id="uyariKap"></div><div id="sekmeIc"></div></main>';
  h += '<nav class="alt-menu" aria-label="Menü"><div class="ic">' + SEKMELER.map(function (s) {
    return '<button data-is="sekme" data-s="' + s[0] + '" class="' + (S.sekme === s[0] ? 'aktif' : '') + '"' + (S.sekme === s[0] ? ' aria-current="page"' : '') + '>' +
      IK[s[2]] + '<span>' + s[1] + '</span>' + (s[0] === 'vardiya' ? '<span class="rozet gizli" id="vRozet">!</span>' : '') + '</button>';
  }).join('') + '</div></nav>';
  $app.innerHTML = h;
  sekmeCiz();
  tazele();
}
function sekmeCiz() {
  var el = document.getElementById('sekmeIc');
  if (!el) return;
  el.innerHTML = ({ ana: anaSayfa, vardiya: vardiyalarSayfa, kazanc: kazancSayfa, hesap: hesapSayfa }[S.sekme] || anaSayfa)();
  if (S.sekme === 'kazanc' && !S.g.veri && !S.g.yukleniyor) gecmisYukle();
}
/** Saniyelik değişen parçalar: mesai çubuğu, uyarı kartı, canlı süreler */
function tazele() {
  var d = S.veri; if (!d || d.bekliyor) return;
  var mb = document.getElementById('mesaiBar');
  if (mb) mb.outerHTML = mesaiBarHtml();
  var uk = document.getElementById('uyariKap');
  var u = uyariDurumu(), uz = uzakDurumu(), bt = bitisDurumu(), pb = (d.paketBekleyen || [])[0];
  if (uk) uk.innerHTML = u ? uyariKartHtml(u) : uz ? uzakKartHtml(uz) : bt ? bitisKartHtml(bt) : pb && S.sekme !== 'ana' ? paketBekleyenKartHtml(pb) : '';
  var r = document.getElementById('vRozet');
  if (r) r.classList.toggle('gizli', !u);
  document.querySelectorAll('[data-canli]').forEach(function (el) {
    var t = el.getAttribute('data-canli');
    if (t === 'sure' && d.acik) el.textContent = sureF((simdi() - d.acik.girisMs) / 60000);
    if (t === 'bugunSure') el.textContent = saatF(bugunCanli().sure);
    if (t === 'bugunKazanc') el.textContent = tl(bugunCanli().kazanc);
    if (t === 'izinKalan') { var p = izinPencere(); if (p && p.acik) el.textContent = kalanMetin(p.bit - simdi()); }
  });
}
function mesaiBarHtml() {
  var d = S.veri, a = d.acik;
  if (a) {
    return '<div class="mesai-bar acik" id="mesaiBar"><div class="bilgi"><b><span class="nokta"></span>Mesaidesin · <span data-canli="sure">' + sureF((simdi() - a.girisMs) / 60000) + '</span></b>' +
      '<span>Giriş ' + esc(a.giris.slice(11)) + (a.restoran ? ' · ' + esc(a.restoran) : a.vardiya ? ' · Vardiya ' + esc(a.vardiya.split(' ')[1] || '') : '') + '</span></div>' +
      '<button class="btn sari" data-is="bitirAc">' + IK.dur + 'Bitir</button></div>';
  }
  var v = siradakiVardiya(), alt = 'Planlı vardiyan yok';
  if (v) {
    var kal = v.basMs - simdi();
    alt = kal > 0 ? 'Sıradaki vardiya ' + (tarihStr(v.basMs) === tarihStr(simdi()) ? 'bugün ' : tarihGoster(v.tarih) + ' ') + v.bas + ' · ' + kalanF(kal) + ' sonra'
      : 'Vardiyan ' + v.bas + '\'de başladı';
  }
  return '<div class="mesai-bar kapali" id="mesaiBar"><div class="bilgi"><b>Mesai kapalı</b><span>' + esc(alt) + '</span></div>' +
    '<button class="btn" data-is="basla">' + IK.oynat + 'Mesaiye başla</button></div>';
}

/* ================================================================= */
/* Vardiya uyarıları                                                  */
/* ================================================================= */
function siradakiVardiya() {
  var z = simdi();
  return (S.veri.vardiyalar || []).filter(function (v) { return !v.mesai && !v.durum && v.bitMs > z; }).sort(function (a, b) { return a.basMs - b.basMs; })[0] || null;
}
/** Aşamalar: 45 dk "Gördüm", 30 dk "Geliyorum", 15 dk "Vardım" (süreler yönetici ayarından) */
var ASAMA = {
  gordu: { dugme: 'Gördüm', baslik: 'Vardiyan yaklaşıyor', soru: 'Uyarıyı gördüğünü bildir.' },
  geliyor: { dugme: 'Geliyorum', baslik: 'Yola çıkma zamanı', soru: 'Yola çıktığını bildir.' },
  vardi: { dugme: 'Vardım', baslik: 'Vardiyana az kaldı', soru: 'Vardığında bildir, sonra mesaiye başla.' }
};
var ASAMA_SIRASI = ['gordu', 'geliyor', 'vardi'];
function asamaListesi() {
  var a = S.veri.ayar;
  return [{ k: 'gordu', dk: a.uyariDk }, { k: 'geliyor', dk: a.uyari2Dk || 30 }, { k: 'vardi', dk: a.uyari3Dk || 15 }];
}
function asamaOnayli(v, k) {
  for (var i = ASAMA_SIRASI.indexOf(k); i < ASAMA_SIRASI.length; i++) if (v[ASAMA_SIRASI[i]]) return true;
  return false;
}
function uyariDurumu() {
  var d = S.veri;
  if (!d || d.bekliyor || d.acik) return null;
  var v = siradakiVardiya();
  if (!v) return null;
  var dk = (v.basMs - simdi()) / 60000;
  if (dk > d.ayar.uyariDk || dk < -120) return null;
  var as = null;
  if (dk > 0) asamaListesi().forEach(function (s) { if (dk <= s.dk) as = s; });
  return { v: v, dk: dk, gec: dk <= 0, as: as, bekleyen: as && !asamaOnayli(v, as.k) ? as : null };
}
function uyariMetni(u) {
  if (!u.gec) return 'Vardiyana ' + Math.max(1, Math.ceil(u.dk)) + ' dk kaldı';
  var g = Math.floor(-u.dk);
  return g < 1 ? 'Vardiyan şimdi başlıyor' : 'Vardiyan ' + g + ' dk önce başladı';
}
function saatKisa(s) { return String(s || '').slice(11, 16) || 'şimdi'; }
function asamaAdimlariHtml(v, acik) {
  return '<div class="adimlar' + (acik ? ' acik' : '') + '">' + ASAMA_SIRASI.map(function (k) {
    var t = v[k];
    return '<span class="adim' + (t ? ' tamam' : '') + '">' + (t ? IK.tik : '') + esc(ASAMA[k].dugme) + (t ? ' <b>' + esc(saatKisa(t)) + '</b>' : '') + '</span>';
  }).join('') + '</div>';
}
function uyariKartHtml(u) {
  var v = u.v, b = u.bekleyen, basla = u.gec || (u.dk <= (S.veri.ayar.uyari3Dk || 15));
  return '<div class="uyari-kart' + (u.gec ? ' gec' : '') + '" role="alert"><div class="zil">' + IK.zil + '</div><div class="govde">' +
    '<b>' + esc(uyariMetni(u)) + '</b><span>' + esc(tarihUzun(v.tarih) + ' · ' + v.bas + '–' + v.bit + (v.restoran ? ' · ' + v.restoran : '') + (v.not ? ' · ' + v.not : '')) + '</span>' +
    asamaAdimlariHtml(v) +
    '<div class="dugmeler">' + (b ? '<button class="btn beyaz" data-is="asamaOnay" data-id="' + esc(v.id) + '" data-k="' + b.k + '">' + IK.tik + esc(ASAMA[b.k].dugme) + '</button>' : '') +
    (basla ? '<button class="btn ' + (b ? 'cizgi' : 'beyaz') + '" data-is="basla">' + IK.oynat + 'Mesaiye başla</button>' : '') +
    (!b && !basla ? '<span class="bekle-not">Sıradaki uyarı ' + esc(sonrakiAsamaMetni(u)) + '</span>' : '') +
    '</div></div></div>';
}
function sonrakiAsamaMetni(u) {
  var s = asamaListesi().filter(function (x) { return x.dk < u.dk && !asamaOnayli(u.v, x.k); })[0];
  return s ? s.dk + ' dk kala (' + ASAMA[s.k].dugme + ')' : 'vardiya başlarken';
}
/** Her aşamanın başında, cevap gelmezse ayardaki aralıkla tekrar çalar. Geç kalınca 5 dk'da bir. */
function alarmKontrol() {
  uzakAlarm();
  bitisAlarm();
  var u = uyariDurumu();
  if (!u) return;
  var anahtar = 'ak_alarm_' + u.v.id, calan = [], isaret = null, tekrar = Math.max(1, S.veri.ayar.tekrarDk || 5);
  try { calan = JSON.parse(depo.al(anahtar) || '[]'); } catch (e) { calan = []; }
  if (u.gec) { var g = -u.dk; if (g <= 60) isaret = 'basla:' + Math.floor(g / 5); }
  else if (u.bekleyen) isaret = u.bekleyen.k + ':' + Math.floor((u.bekleyen.dk - u.dk) / tekrar);
  if (!isaret || calan.indexOf(isaret) >= 0) return;
  calan.push(isaret);
  depo.koy(anahtar, JSON.stringify(calan.slice(-30)));
  alarmVer(u);
}
function alarmVer(u) {
  alarmCal(4);
  var b = u.bekleyen, baslik = u.gec ? uyariMetni(u) : uyariMetni(u) + (b ? ' · ' + ASAMA[b.k].dugme + ' de' : '');
  var govde = tarihUzun(u.v.tarih) + ' ' + u.v.bas + '–' + u.v.bit + (u.gec ? ' · Hemen mesaiye başla' : b ? ' · ' + ASAMA[b.k].soru : '');
  try {
    if (window.Notification && Notification.permission === 'granted' && navigator.serviceWorker) {
      navigator.serviceWorker.getRegistration().then(function (r) {
        if (r) r.showNotification(baslik, { body: govde, tag: 'vardiya-' + u.v.id, renotify: true, requireInteraction: true, icon: 'ikon-192.png', badge: 'ikon-192.png', vibrate: [500, 200, 500] });
        else new Notification(baslik, { body: govde, tag: 'vardiya-' + u.v.id });
      });
    }
  } catch (e) { /* yoksay */ }
  if (modalAcik()) return;
  var basla = u.gec || u.dk <= (S.veri.ayar.uyari3Dk || 15);
  modalAc('<div class="alarm' + (u.gec ? ' gec' : '') + '" data-zorunlu="1"><div class="zil">' + IK.zil + '</div>' +
    '<div class="buyuk">' + (u.gec ? (Math.floor(-u.dk) < 1 ? 'ŞİMDİ' : Math.floor(-u.dk) + ' dk geç') : Math.max(1, Math.ceil(u.dk)) + ' dk') + '</div>' +
    '<h2>' + esc(u.gec ? 'Vardiyan başladı!' : b ? ASAMA[b.k].baslik : 'Vardiyan yaklaşıyor') + '</h2>' +
    '<p class="soluk">' + esc(tarihUzun(u.v.tarih) + ' · ' + u.v.bas + '–' + u.v.bit + (u.v.restoran ? ' · ' + u.v.restoran : '') + (u.v.not ? ' · ' + u.v.not : '')) + '</p>' +
    asamaAdimlariHtml(u.v, true) +
    '<div style="display:grid;gap:8px;margin-top:16px">' +
    (b ? '<button class="btn sari" data-is="asamaOnay" data-id="' + esc(u.v.id) + '" data-k="' + b.k + '">' + IK.tik + esc(ASAMA[b.k].dugme) + '</button>' : '') +
    (basla ? '<button class="btn' + (b ? ' ikincil' : ' sari') + '" data-is="basla">' + IK.oynat + 'Mesaiye başla</button>' : '') +
    (!b && !basla ? '<button class="btn" data-is="modalKapat">Tamam</button>' : '') +
    '</div></div>', { kapatma: true, alt: false });
}

/* ================================================================= */
/* Uyarı izni: ilk girişte bir kez sorulur, sonra panelde görünmez.   */
/* Bildirim izni + vardiyaların telefon takvimine otomatik eklenmesi  */
/* (takvim aboneliği: yeni vardiyalar kendiliğinden eklenir).         */
/* ================================================================= */
var IZIN_ANAHTAR = 'ak_uyari_izin';
function izinDurumu() { try { return JSON.parse(depo.al(IZIN_ANAHTAR) || '{}') || {}; } catch (e) { return {}; } }
function izinKaydet(o) { depo.koy(IZIN_ANAHTAR, JSON.stringify(o)); }
function bildirimDurumu() { return window.Notification ? Notification.permission : 'yok'; }
function iosMu() { return /iPhone|iPad|iPod/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1); }
function standaloneMu() { return (window.matchMedia && matchMedia('(display-mode: standalone)').matches) || navigator.standalone === true; }
/** Konum izninin tarayıcıdaki durumu: granted | denied | prompt ('' = bilinmiyor) */
var KONUM_DURUM = '';
function konumIzniOku() {
  try {
    if (!navigator.permissions || !navigator.permissions.query) return;
    navigator.permissions.query({ name: 'geolocation' }).then(function (s) {
      KONUM_DURUM = s.state;
      s.onchange = function () { KONUM_DURUM = s.state; if (typeof izinZorla === 'function') izinZorla(); };
    }).catch(function () { /* desteklenmiyor */ });
  } catch (e) { /* desteklenmiyor */ }
}
konumIzniOku();
document.addEventListener('visibilitychange', function () { if (!document.hidden) konumIzniOku(); });
/** Bildirim izni ve takvim zorunlu: ikisi de tamamlanmadan uygulama kullanılamaz. */
function izinAdimlari() {
  var o = izinDurumu(), b = bildirimDurumu(), takvimVar = AK.DEMO || !!(S.veri && S.veri.takvimUrl);
  var gv = !!navigator.geolocation, kRed = KONUM_DURUM === 'denied' || (!!o.konumRed && KONUM_DURUM !== 'granted');
  return { bildirim: AK.DEMO ? o.bildirim === 'granted' : b === 'granted', takvim: !takvimVar || !!o.takvim, takvimVar: takvimVar, durum: b,
    konum: AK.DEMO ? !!o.konum : gv && !kRed && (KONUM_DURUM === 'granted' || !!o.konum),
    konumDurum: AK.DEMO ? '' : !gv ? 'yok' : kRed ? 'denied' : KONUM_DURUM };
}
function izinGerekli() {
  var d = S.veri;
  if (!d || d.bekliyor) return false;
  var a = izinAdimlari();
  return !(a.bildirim && a.takvim && a.konum);
}
function izinEkrani() {
  if (modalAcik() && !document.querySelector('#modalIc .alarm.izin')) return;
  var a = izinAdimlari(), b = a.durum, ios = iosMu(), hepsi = a.bildirim && a.takvim && a.konum, kd = a.konumDurum;
  function adim(no, tamam, baslik, alt, eylem, dugme) {
    return '<div class="izin-adim' + (tamam ? ' tamam' : '') + '"><span class="no">' + (tamam ? IK.tik : no) + '</span><div><b>' + baslik + '</b><span>' + alt + '</span></div>' +
      (tamam || !eylem ? '' : '<button class="btn kucuk sari" data-is="' + eylem + '">' + dugme + '</button>') + '</div>';
  }
  var yardim = '';
  if (!a.bildirim && !AK.DEMO) {
    if (b === 'yok') yardim = ios && !standaloneMu()
      ? '<b>Önce uygulamayı ana ekrana ekle:</b> Safari\'nin altındaki <b>Paylaş</b> simgesine bas → <b>Ana Ekrana Ekle</b> → <b>Ekle</b>. Sonra ana ekrandaki Akıllı Kurye simgesinden aç ve buraya geri gel.'
      : ios ? 'Bu iPhone bildirimleri desteklemiyor. Telefonu <b>Ayarlar → Genel → Yazılım Güncelleme</b>\'den güncelle (iOS 16.4 ve üstü), sonra uygulamayı tekrar aç.'
        : 'Bu tarayıcı bildirim desteklemiyor. Linki <b>Chrome</b>\'da aç (WhatsApp içinden açtıysan sağ üstteki ⋮ → <b>Chrome\'da aç</b>).';
    else if (b === 'denied') yardim = ios
      ? 'Bildirimi daha önce kapatmışsın. <b>Ayarlar → Bildirimler → AK Kurye</b>\'ye gir, <b>Bildirimlere İzin Ver</b>\'i aç, sonra buraya dönüp <b>Kontrol et</b>\'e bas.'
      : 'Bildirimi daha önce engellemişsin. Adres çubuğundaki <b>kilit / ayar simgesine</b> bas → <b>İzinler</b> (ya da Site ayarları) → <b>Bildirimler</b> → <b>İzin ver</b>. Sonra <b>Kontrol et</b>\'e bas.';
  }
  var bEylem = AK.DEMO || b === 'default' ? 'izinBildirim' : (b === 'denied' || b === 'yok') ? 'izinKontrol' : 'izinBildirim';
  var bDugme = bEylem === 'izinKontrol' ? 'Kontrol et' : 'İzin ver';
  var bAlt = a.bildirim ? 'Açık' : b === 'yok' && !AK.DEMO ? (ios && !standaloneMu() ? 'Önce ana ekrana ekle' : 'Bu tarayıcıda yok') : b === 'denied' && !AK.DEMO ? 'Engellenmiş, ayarlardan aç' : 'Uyarılar telefonuna gelsin';
  var kAlt = a.konum ? 'Açık' : kd === 'yok' ? 'Bu tarayıcıda yok' : kd === 'denied' ? 'Engellenmiş, aşağıdaki adımlarla aç' : 'Mesaiye başlarken restoranda olduğun kontrol edilir';
  var kYardim = a.konum || AK.DEMO ? '' : kd === 'yok'
    ? 'Bu tarayıcı konum vermiyor. Uygulamayı ' + (ios ? '<b>Safari</b>' : '<b>Chrome</b>') + '\'dan aç.'
    : kd === 'denied' ? 'Konum izni daha önce reddedilmiş, telefon artık kendisi sormuyor. Şu adımlarla aç, sonra <b>Tekrar dene</b>\'ye bas:' + konumIzinAdimlari() : '';
  var no = 1;
  modalAc('<div class="alarm izin" data-zorunlu="1"><div class="zil" style="background:var(--sari-acik);color:var(--ana);animation:none">' + IK.zil + '</div>' +
    '<h2>Uygulama izinlerini aç</h2><p class="soluk">Uygulamayı kullanmak için bu adımlar zorunlu. Vardiyaların takvimine eklenir, vardiyadan önce telefonun uyarır, mesaiye başlarken konumun kontrol edilir.</p>' +
    adim(no++, a.bildirim, 'Bildirimler', bAlt, bEylem, bDugme) +
    (yardim ? '<div class="izin-yardim">' + yardim + '</div>' : '') +
    adim(no++, a.konum, 'Konum', kAlt, kd === 'yok' ? '' : 'izinKonum', kd === 'denied' ? 'Tekrar dene' : 'İzin ver') +
    (kYardim ? '<div class="izin-yardim">' + kYardim + '</div>' : '') +
    (a.takvimVar ? adim(no++, a.takvim, 'Takvim', ios ? 'Sorulunca "Abone ol"a bas' : 'Google Takvim\'e eklenir', a.bildirim ? 'izinTakvim' : '', 'Ekle') : '') +
    '<div style="display:grid;gap:8px;margin-top:16px">' + (hepsi ? '<button class="btn" data-is="izinBitti">' + IK.tik + 'Devam et</button>'
      : '<p class="not-kucuk" style="text-align:center;margin:0">' + (!a.bildirim ? 'Önce bildirim iznini ver.' : !a.konum ? 'Konum iznini ver: telefon sorunca "İzin Ver"e bas.' : 'Son adım: takvimi ekle.') + '</p>') + '</div></div>', { kapatma: true, alt: false });
  S.izinImza = JSON.stringify(a);
}
function izinBildirim() {
  sesAc();
  var o = izinDurumu();
  if (AK.DEMO) { o.bildirim = 'granted'; izinKaydet(o); modalKapat(); izinEkrani(); bildir('Gerçek telefonda burada bildirim izni sorulur.'); return; }
  if (!window.Notification) { izinEkrani(); return; }
  Promise.resolve(Notification.requestPermission()).catch(function () { return 'default'; }).then(function (p) {
    o.bildirim = p === 'granted' ? 'granted' : ''; izinKaydet(o);
    izinEkrani();
    if (p !== 'granted') bildir(p === 'denied' ? 'Bildirim engellendi. Aşağıdaki adımlarla ayarlardan aç.' : 'Bildirim izni gerekli. Sorulunca "İzin ver"e bas.', null, null, 6000);
  });
}
/** Konum iznini ister: telefonun kendi "konumuna izin verilsin mi?" sorusu çıkar. */
function izinKonum() {
  sesAc();
  var o = izinDurumu();
  if (AK.DEMO) { o.konum = Date.now(); izinKaydet(o); modalKapat(); izinEkrani(); bildir('Gerçek telefonda burada konum izni sorulur.'); return; }
  if (!navigator.geolocation) { izinEkrani(); return; }
  bildir('Telefon konum izni soracak: "İzin Ver" ya da "Uygulamayı kullanırken"e bas.', null, null, 6000);
  function bitir(izinli) {
    o = izinDurumu();
    if (izinli) { o.konum = Date.now(); o.konumRed = 0; KONUM_DURUM = 'granted'; }
    else { o.konum = 0; o.konumRed = Date.now(); }
    izinKaydet(o);
    izinEkrani();
    if (izinli) bildir('Konum izni verildi.');
    else bildir('Konum izni verilmedi. Aşağıdaki adımlarla aç, sonra Tekrar dene\'ye bas.', null, null, 6000);
  }
  try {
    navigator.geolocation.getCurrentPosition(function () { bitir(true); }, function (e) {
      // 1 = izin yok; 2/3 = izin var ama konum o an bulunamadı (kapalı alan vb.)
      bitir(!(e && e.code === 1));
    }, { enableHighAccuracy: false, timeout: 20000, maximumAge: 600000 });
  } catch (e) { bitir(false); }
}
function izinTakvim() {
  var o = izinDurumu();
  o.takvim = Date.now(); izinKaydet(o);
  if (AK.DEMO) { modalKapat(); izinEkrani(); bildir('Gerçek telefonda vardiyalar burada takvime abone olur.'); return; }
  var webcal = String(S.veri.takvimUrl).replace(/^https?:/, 'webcal:');
  if (iosMu()) { location.href = webcal; }
  else {
    var a = document.createElement('a');
    a.href = 'https://calendar.google.com/calendar/render?cid=' + encodeURIComponent(webcal); a.target = '_blank'; a.rel = 'noopener';
    document.body.appendChild(a); a.click(); a.remove();
  }
  setTimeout(function () { modalKapat(); izinEkrani(); }, 400);
}

/* ================================================================= */
/* Sayfalar                                                           */
/* ================================================================= */
function bugunCanli() {
  var d = S.veri, b = d.bugun || { sure: 0, paket: 0, kazanc: 0 }, sure = b.sure, kazanc = b.kazanc;
  if (d.acik && tarihStr(d.acik.girisMs) === tarihStr(simdi())) {
    var dk = (simdi() - d.acik.girisMs) / 60000;
    sure += dk; kazanc += dk / 60 * d.acik.saatlik;
  }
  return { sure: sure, paket: b.paket, cift: b.cift || 0, kazanc: Math.round(kazanc * 100) / 100 };
}
function anaSayfa() {
  var d = S.veri, b = bugunCanli(), k = d.kurye;
  var h = demoBant('Burada her şey bu telefonda örnek verilerle çalışır. Yöneticinin ekranı için <a href="../yonetim/index.html">yönetim paneline</a> geç (şifre 1234).');
  h += (d.paketBekleyen || []).map(paketBekleyenKartHtml).join('');
  h += hakedisBekleyenKartHtml();
  h += izinPencereKartHtml();
  h += sefKartHtml();
  h += '<div class="istat uc"><div class="kutu"><div class="e">Bugün çalışma</div><div class="d" data-canli="bugunSure">' + saatF(b.sure) + '</div></div>' +
    '<div class="kutu"><div class="e">Paket</div><div class="d">' + sayiF(b.paket) + '</div>' + (d.acik ? '<div class="a">mesai bitince eklenir</div>' : b.cift ? '<div class="a">' + b.cift + ' çift paket</div>' : '') + '</div>' +
    '<div class="kutu sari"><div class="e">Tahmini kazanç</div><div class="d" data-canli="bugunKazanc">' + tl(b.kazanc) + '</div></div></div>';
  var z = simdi(), sonraki = (d.vardiyalar || []).filter(function (v) { return v.bitMs > z && !(v.mesai && v.mesai.durum !== 'Mesaide'); }).slice(0, 3);
  h += '<div class="kart"><div class="kart-bas"><h2>Vardiyaların</h2><button class="metin-btn" data-is="sekme" data-s="vardiya">Tümü</button></div>';
  h += sonraki.length ? sonraki.map(vardiyaKartHtml).join('') : '<div class="bos-mesaj">' + IK.takvim + 'Yöneticin henüz vardiya girmedi.</div>';
  h += '</div>';
  h += performansKartHtml();
  setTimeout(performansYukleK, 0);
  h += '<div class="kart"><div class="kart-bas"><h2>Ücretlerin</h2><button class="metin-btn" data-is="sekme" data-s="kazanc">Kazançlarım</button></div>' +
    '<div class="ucret-kutu" style="margin:0"><div class="kutu"><div class="e">Saatlik</div><div class="d">' + tl(k.saatlik) + '</div></div>' +
    '<div class="kutu"><div class="e">Paket başı</div><div class="d">' + tl(k.paketUcret) + '</div></div></div></div>';
  return h;
}
function vardiyaDurumu(v) {
  var z = simdi();
  if (v.durum === 'İzinli') return ['İzinli', 'c-pasif', 'bitti'];
  if (v.mesai) return v.mesai.durum === 'Mesaide' ? ['Mesaidesin', 'c-acik', 'simdi'] : ['Çalıştın', 'c-onay', 'bitti'];
  if (v.bitMs < z) return ['Kaçırıldı', 'c-red', 'bitti'];
  if (v.basMs <= z) return ['Başladı', 'c-red', 'simdi'];
  if ((v.basMs - z) / 60000 <= S.veri.ayar.uyariDk) return [kalanF(v.basMs - z) + ' kaldı', 'c-turuncu', 'simdi'];
  return ['', 'c-onay', ''];
}
function vardiyaKartHtml(v) {
  var dr = vardiyaDurumu(v), sure = (v.bitMs - v.basMs) / 60000;
  return '<div class="vkart ' + dr[2] + '"><div class="govde"><div class="saat">' + v.bas + '–' + v.bit + '</div>' +
    '<div class="alt">' + esc(tarihUzun(v.tarih)) + ' · ' + sureF(sure) + (v.not ? ' · ' + esc(v.not) : '') + '</div>' +
    (v.restoran ? '<div class="rest">' + IK.konum + esc(v.restoran) + '</div>' : '') +
    (!v.mesai && (v.gordu || v.geliyor || v.vardi) ? asamaAdimlariHtml(v) : '') + '</div>' +
    '<div class="chipler">' + (dr[0] ? '<span class="chip ' + dr[1] + '">' + esc(dr[0]) + '</span>' : '') + '</div></div>';
}
function vardiyalarSayfa() {
  var d = S.veri, z = simdi(), a = d.ayar;
  var list = (d.vardiyalar || []).filter(function (v) { return v.bitMs > z - 12 * 3600000; });
  var h = '';
  if (!list.length) return h + '<div class="bos-mesaj">' + IK.takvim + 'Planlı vardiyan yok. Yöneticin vardiya girince burada görünür.</div>';
  var grup = '';
  list.forEach(function (v) {
    if (v.tarih !== grup) { grup = v.tarih; h += '<div class="grup-bas"><span>' + esc(tarihUzun(v.tarih)) + '</span></div>'; }
    h += vardiyaKartHtml(v);
  });
  return h;
}

/* ================================================================= */
/* Performansım (10 üzerinden)                                        */
/* ================================================================= */
function performansYukleK() {
  var a = hazirAralik('buay'), an = a.bas + '|' + a.bit;
  S.p = S.p || {};
  if (S.p.anahtar === an && (S.p.veri || S.p.yukleniyor) && Date.now() - (S.p.zaman || 0) < 300000) return;
  S.p.anahtar = an; S.p.yukleniyor = true;
  api('kuryePerformans', token(), a.bas, a.bit).then(function (r) {
    S.p.veri = r; S.p.yukleniyor = false; S.p.zaman = Date.now();
    var el = document.getElementById('perfKart');
    if (el) el.outerHTML = performansKartHtml();
  }).catch(function (e) { S.p.yukleniyor = false; hataIsle(e, false); });
}
function performansKartHtml() {
  var r = S.p && S.p.veri;
  if (!r) return '<div class="kart" id="perfKart"><h2>Performansın</h2><div class="yukleniyor" style="padding:10px"><span class="donuyor"></span></div></div>';
  var x = r.kurye;
  if (!x) return '<div class="kart" id="perfKart"><h2>Performansın</h2><p class="soluk" style="margin:0">Bu ay puanın, ilk vardiyandan sonra burada görünür.</p></div>';
  return '<button class="kart perf-k" id="perfKart" data-is="perfAc"><div class="perf-k-bas">' + puanHalka(x.puan, 70) + '<div><div class="soluk" style="font-size:12.5px;font-weight:600">Bu ayki performansın · 10 üzerinden</div>' +
    '<b style="font-size:20px;color:' + puanRenk(x.puan) + '">' + esc(x.seviye) + '</b><div class="soluk" style="font-size:13px">Takımda ' + x.sira + '. (' + r.toplam + ' kurye) ' + trendHtml(x.puan, x.onceki) + '</div></div>' +
    IK.ok.replace('<svg', '<svg width="20" height="20" style="color:var(--gri2);margin-left:auto;flex:0 0 auto"') + '</div>' + bilesenlerHtml(x, false) + '</button>';
}
function performansDetayK() {
  var r = S.p && S.p.veri, x = r && r.kurye;
  if (!x) return;
  var on = puanOnerileri(x);
  modalAc('<div class="perf-k-bas" style="padding-right:44px">' + puanHalka(x.puan, 84) + '<div><h2 style="margin:0;padding:0">Performansın</h2><p class="soluk" style="margin:2px 0 0">' +
    esc(aralikMetni(r.bas, r.bit)) + ' · takımda ' + x.sira + '. / ' + r.toplam + '</p>' + trendHtml(x.puan, x.onceki) + '</div></div>' +
    '<div class="mt">' + bilesenlerHtml(x, true) + '</div><h3 class="mt">Gün gün</h3>' + gunlukGrafikHtml(r.gunluk) +
    (on.length ? '<div class="oneri"><b>Puanını yükseltmek için</b><ul>' + on.map(function (t) { return '<li>' + esc(t) + '</li>'; }).join('') + '</ul></div>'
      : '<div class="oneri"><b>Harika gidiyorsun!</b> Böyle devam et.</div>'));
}

/* --- Kazançlar --- */
function gecmisAralik(tur, bas, bit) {
  S.g.aralik = tur;
  if (tur === 'ozel') { S.g.bas = bas || S.g.bas || tarihStr(); S.g.bit = bit || S.g.bit || tarihStr(); if (S.g.bas > S.g.bit) { var t = S.g.bas; S.g.bas = S.g.bit; S.g.bit = t; } }
  else { var a = hazirAralik(tur); S.g.bas = a.bas; S.g.bit = a.bit; }
}
function gecmisYukle() {
  if (!S.g.bas) gecmisAralik(S.g.aralik);
  S.g.yukleniyor = true;
  var ist = S.g.bas + S.g.bit;
  return api('kuryeGecmis', token(), S.g.bas, S.g.bit).then(function (r) {
    if (ist !== S.g.bas + S.g.bit) return;
    S.g.veri = r; S.g.yukleniyor = false;
    if (S.sekme === 'kazanc') sekmeCiz();
  }).catch(function (e) { S.g.yukleniyor = false; if (!hataIsle(e, false)) { S.g.hata = hataMetni(e); if (S.sekme === 'kazanc') sekmeCiz(); } });
}
function mesaiChip(m) {
  var c = { 'Mesaide': 'c-acik', 'Onay bekliyor': 'c-bekliyor', 'Onaylandı': 'c-onay', 'Reddedildi': 'c-red' }[m.durum] || 'c-pasif';
  return '<span class="chip ' + c + '">' + esc(m.durum === 'Onay bekliyor' ? 'Paket bekleniyor' : m.durum) + '</span>' + (m.durum === 'Onaylandı' && m.odeme === 'Ödendi' ? '<span class="chip c-odendi">Ödendi</span>' : '') +
    (m.paketBekliyor ? '<span class="chip c-red">Paket sayısı bekleniyor</span>' : m.otoKapandi ? '<span class="chip c-turuncu">Otomatik kapandı</span>' : '');
}
function kazancSayfa() {
  if (!S.g.bas) gecmisAralik(S.g.aralik);
  var h = '<h1 style="margin-bottom:12px">Kazançlarım</h1>' + hakedisListeHtml() + '<div class="filtre kaydir">' + ARALIKLAR.map(function (x) {
    return '<button class="on' + (S.g.aralik === x[0] ? ' aktif' : '') + '" data-is="gAralik" data-a="' + x[0] + '">' + x[1] + '</button>';
  }).join('') + '</div>';
  if (S.g.aralik === 'ozel') {
    h += '<div class="tarih-sec"><div><label for="gBas">Başlangıç</label><input type="date" id="gBas" value="' + S.g.bas + '"></div>' +
      '<div><label for="gBit">Bitiş</label><input type="date" id="gBit" value="' + S.g.bit + '"></div><button class="btn kucuk" data-is="gOzel" style="min-height:44px">Göster</button></div>';
  }
  h += '<p class="donem">' + esc(aralikMetni(S.g.bas, S.g.bit)) + '</p>';
  var r = S.g.veri;
  if (S.g.hata && !r) return h + '<div class="hata-mesaj">' + esc(S.g.hata) + '</div>';
  if (!r || S.g.yukleniyor) return h + '<div class="yukleniyor"><span class="donuyor"></span></div>';
  var t = r.toplam;
  h += '<div class="istat"><div class="kutu sari tam"><div class="e">Kazanç</div><div class="d" style="font-size:30px">' + tl(t.onayli) + '</div>' +
    '<div class="a">' + (t.odenen ? tl(t.odenen) + ' ödendi · ' : '') + tl(t.odenmemis) + ' ödenecek</div></div>' +
    '<div class="kutu"><div class="e">Paket bekleyen</div><div class="d">' + tl(t.bekleyen) + '</div><div class="a">paket sayını yazınca eklenir</div></div>' +
    '<div class="kutu"><div class="e">Çalışma</div><div class="d">' + saatF(t.sure) + '</div><div class="a">' + t.mesai + ' mesai</div></div>' +
    '<div class="kutu"><div class="e">Paket</div><div class="d">' + sayiF(t.paket) + '</div><div class="a">' + tl(t.paketKazanc) + '</div></div>' +
    '<div class="kutu"><div class="e">Saat kazancı</div><div class="d">' + tl(t.saatKazanc) + '</div><div class="a">' + tl(r.ucret.saatlik) + ' / saat</div></div></div>';
  if (!r.mesailer.length) return h + '<div class="bos-mesaj">' + IK.cuzdan + 'Bu tarihlerde mesain yok.</div>';
  h += r.mesailer.map(function (m) {
    var acik = m.durum === 'Mesaide';
    return '<button class="mkart" data-is="mDetay" data-id="' + esc(m.id) + '"><span class="t">' + esc(tarihUzun(m.tarih)) + '</span>' +
      '<span class="tutar' + (m.durum === 'Onaylandı' ? '' : ' soluk-t') + '">' + (acik ? '—' : tl(m.toplam)) + '</span>' +
      '<span class="d">' + esc(m.giris.slice(11)) + '–' + esc(m.cikis ? m.cikis.slice(11) : 'devam') + (acik ? '' : ' · ' + sureF(m.sure) + ' · ' + sayiF(m.paket) + ' paket' + (m.cift ? ' (' + m.cift + ' çift)' : '')) + '</span>' +
      '<span class="chipler">' + mesaiChip(m) + '</span></button>';
  }).join('');
  return h;
}
function mesaiDetay(id) {
  var m = (S.g.veri ? S.g.veri.mesailer : []).filter(function (x) { return x.id === id; })[0];
  if (!m) return;
  var h = '<h2>' + esc(tarihUzun(m.tarih)) + '</h2><div style="margin:-4px 0 12px">' + mesaiChip(m) + '</div><div class="kirilim">';
  h += '<div class="satir"><div class="sol"><b>Giriş – çıkış</b><span>' + esc(m.giris.slice(11)) + ' – ' + esc(m.cikis ? m.cikis.slice(11) : 'devam ediyor') + '</span></div><div class="sag">' + (m.cikis ? sureF(m.sure) : '') + '</div></div>';
  if (m.vardiya) h += '<div class="satir"><div class="sol"><b>Vardiya</b><span>' + esc(m.vardiya) + '</span></div><div class="sag">' + (m.gecikme > 0 ? '<span class="chip c-turuncu">' + m.gecikme + ' dk geç</span>' : '<span class="chip c-onay">Zamanında</span>') + '</div></div>';
  if (m.cikis) {
    h += '<div class="satir"><div class="sol"><b>Saat ücreti</b><span>' + saatH(m.sure) + ' × ' + tl(m.saatlik) + '</span></div><div class="sag">' + tl(m.saatKazanc) + '</div></div>';
    h += '<div class="satir"><div class="sol"><b>Paket ücreti</b><span>' + (m.paketBekliyor ? 'Paket sayını henüz yazmadın' : paketHesapMetni(m.paket, m.cift, m.paketUcret) +
      (m.bildirilenPaket !== m.paket || m.bildirilenCift !== m.cift ? ' · sen ' + m.bildirilenPaket + (m.bildirilenCift ? ' + ' + m.bildirilenCift + ' çift' : '') + ' yazmıştın' : '')) + '</span></div><div class="sag">' + tl(m.paketKazanc) + '</div></div>';
    h += '<div class="satir toplam"><div class="sol"><b>Toplam</b><span>' + (m.durum === 'Onaylandı' ? (m.odeme === 'Ödendi' ? 'Ödendi' : 'Onaylandı, ödeme bekliyor') : m.durum === 'Reddedildi' ? 'Reddedildi, kazanca eklenmez' : 'Paket sayını yazınca kazancına eklenir') + '</span></div><div class="sag" style="font-size:20px">' + tl(m.toplam) + '</div></div>';
  }
  h += '</div>';
  if (m.otoKapandi) h += '<p class="not-kucuk">Mesaiyi bitirmediğin için ' + esc(m.otoKapandi.slice(11)) + '\'de kendiliğinden kapandı; çıkış saatin ' + (m.vardiya ? 'vardiya bitişi' : 'üst sınır') + ' olarak yazıldı.</p>';
  if (m.paketBekliyor) h += '<button class="btn sari mt" data-is="paketYazAc" data-id="' + esc(m.id) + '">' + IK.paket + 'Paket sayını yaz</button>';
  if (m.kuryeNot) h += '<p class="not-kucuk"><b>Notun:</b> ' + esc(m.kuryeNot) + '</p>';
  if (m.not) h += '<div class="bilgi-bant mt" style="margin-bottom:0"><b>Yönetici notu:</b> ' + esc(m.not) + '</div>';
  if (m.durum === 'Onaylandı') h += '<button class="btn ikincil mt" data-is="mesaiPaylas" data-id="' + esc(m.id) + '">' + IK.whatsapp + 'Gruba WhatsApp mesajı gönder</button>';
  modalAc(h);
}

/* --- Hesabım --- */
function hesapSayfa() {
  var d = S.veri, k = d.kurye;
  var h = '<div class="profil"><div class="av">' + esc(basHarfler(k.ad)) + '</div><div><b>' + esc(k.ad) + '</b><span>' + esc(telGoster(k.tel)) + '<br>' + esc(k.arac + (k.plaka ? ' · ' + k.plaka : '')) +
    (k.tel2 ? '<br>İkinci numara: ' + esc(telGoster(k.tel2)) : '') + (k.adres ? '<br>Ev adresi: ' + esc(k.adres) : '') + '</span></div></div>';
  h += '<div class="ucret-kutu"><div class="kutu"><div class="e">Saatlik ücretin</div><div class="d">' + tl(k.saatlik) + '</div></div>' +
    '<div class="kutu"><div class="e">Paket başı ücretin</div><div class="d">' + tl(k.paketUcret) + '</div></div></div>' +
    '<p class="not-kucuk" style="margin:-6px 2px 14px">Ücretlerini yöneticin belirler.</p>';
  h += '<div class="menu-liste">' +
    '<button data-is="sekme" data-s="kazanc">' + IK.cuzdan + 'Kazançlarım</button>' +
    '<button data-is="izinAc">' + IK.takvim + 'İzin iste' + izinMenuEtiket() + '</button>' +
    '<button data-is="musaitAc">' + IK.saat + 'Müsaitlik bildir<span class="sag">ek vardiya için</span></button>' +
    '<button data-is="yukleAc">' + IK.indir + 'Uygulamayı telefona yükle</button>' +
    '<button data-is="pinAc">' + IK.kilit + 'Şifre değiştir</button>' +
    (d.ayar.destek ? '<a href="' + esc(telLink(d.ayar.destek)) + '">' + IK.destek + 'Destek hattını ara<span class="sag">' + esc(telGoster(d.ayar.destek)) + '</span></a>' : '') +
    '<button data-is="cikis" class="kirmizi">' + IK.cikis + 'Çıkış yap</button></div>';
  h += izinlerimHtml();
  h += '<p class="not-kucuk" style="text-align:center">Akıllı Kurye · sürüm ' + AK.SURUM + '</p>';
  return h;
}
function bekleyenEkran() {
  var k = S.veri.kurye;
  $app.innerHTML = '<div class="giris-bas"><img src="../ortak/logo.jpg" alt="Akıllı Kurye" width="385" height="252"></div><div class="giris-govde"><div class="kart">' +
    '<h1>Kaydın alındı</h1><p class="soluk">Merhaba ' + esc(k.ad.split(' ')[0]) + '. Yöneticin saatlik ve paket başı ücretini yazıp hesabını onaylayınca buradan mesaiye başlayabilirsin.</p>' +
    demoBant('Onaylamak için <a href="../yonetim/index.html">yönetim paneli</a> → Kuryeler sekmesine gir (şifre 1234).') +
    '<button class="btn mt" data-is="yenile">' + IK.yenile + 'Durumu yenile</button>' +
    '<button class="btn ikincil mt8" data-is="cikis">Çıkış yap</button></div></div>';
}

/* ================================================================= */
/* Mesai başlat / bitir                                               */
/* ================================================================= */
/* ================================================================= */
/* Mesai sırasında: konum takibi ve "uzun süredir uzaktasın" uyarısı  */
/* ================================================================= */
var KT_ = { son: 0, gonderiliyor: false };
/** Uygulama açıkken birkaç dakikada bir konum gönderir (mesai açıksa). */
function konumTakip(zorla) {
  var d = S.veri;
  if (AK.DEMO || !d || !d.acik || !d.acik.restoran || !navigator.geolocation || KT_.gonderiliyor) return;
  if (!zorla && (Date.now() - KT_.son < 120000 || document.visibilityState !== 'visible')) return;
  KT_.gonderiliyor = true;
  try {
    navigator.geolocation.getCurrentPosition(function (p) {
      KT_.son = Date.now();
      api('konumGonder', token(), { lat: p.coords.latitude, lng: p.coords.longitude, acc: Math.round(p.coords.accuracy || 0) })
        .then(function (r) { KT_.gonderiliyor = false; if (r && r.mesafe !== null && d.acik) d.acik.sonMesafe = r.mesafe; })
        .catch(function (e) { KT_.gonderiliyor = false; hataIsle(e, false); });
    }, function () { KT_.gonderiliyor = false; KT_.son = Date.now(); }, { enableHighAccuracy: true, timeout: 15000, maximumAge: 60000 });
  } catch (e) { KT_.gonderiliyor = false; }
}
function uzakDurumu() {
  var a = S.veri && S.veri.acik;
  return a && a.terkUyari && !a.terkCevap && !a.terkZaman ? a : null;
}
function uzakKartHtml(a) {
  return '<div class="uyari-kart gec" role="alert"><div class="zil">' + IK.konum + '</div><div class="govde">' +
    '<b>Uzun süredir restorandan uzaktasın</b><span>' + esc((a.restoran || 'Restoran') + (a.sonMesafe !== null ? ' · ' + mesafeF(a.sonMesafe) + ' uzakta' : '')) +
    '. ' + S.veri.ayar.cevapDk + ' dk içinde cevap vermezsen vardiyayı izinsiz terk etmiş sayılırsın.</span>' +
    '<div class="dugmeler"><button class="btn beyaz" data-is="uzakCevap" data-t="teslimat">' + IK.paket + 'Teslimattayım</button>' +
    '<button class="btn cizgi" data-is="uzakCevap" data-t="donuyor">' + IK.konum + 'Restorana dönüyorum</button></div></div></div>';
}
function mesafeF(m) { return m >= 1000 ? (Math.round(m / 100) / 10).toLocaleString('tr-TR') + ' km' : Math.round(m) + ' m'; }
function uzakAlarm() {
  var a = uzakDurumu();
  if (!a) return;
  var anahtar = 'ak_uzak_' + a.id + '_' + a.terkUyari, calan = [];
  try { calan = JSON.parse(depo.al(anahtar) || '[]'); } catch (e) { calan = []; }
  var isaret = 'u' + Math.floor((simdi() - tarihMs(a.terkUyari.slice(0, 10), a.terkUyari.slice(11, 16))) / 300000);
  if (calan.indexOf(isaret) >= 0) return;
  calan.push(isaret); depo.koy(anahtar, JSON.stringify(calan));
  alarmCal(4);
  try {
    if (window.Notification && Notification.permission === 'granted' && navigator.serviceWorker) {
      navigator.serviceWorker.getRegistration().then(function (r) {
        if (r) r.showNotification('Uzun süredir restorandan uzaktasın', { body: 'Teslimattaysan ya da dönüyorsan uygulamadan bildir.', tag: 'uzak-' + a.id, renotify: true, requireInteraction: true, icon: 'ikon-192.png' });
      });
    }
  } catch (e) { /* yoksay */ }
  if (modalAcik()) return;
  modalAc('<div class="alarm gec" data-zorunlu="1"><div class="zil">' + IK.konum + '</div>' +
    '<h2>Uzun süredir restorandan uzaktasın</h2><p class="soluk">' + esc((a.restoran || '') + (a.sonMesafe !== null ? ' · ' + mesafeF(a.sonMesafe) + ' uzakta' : '')) + '</p>' +
    '<p class="not-kucuk" style="color:var(--hata);font-weight:600">' + S.veri.ayar.cevapDk + ' dk içinde cevap vermez ve restorana yaklaşmazsan vardiyayı izinsiz terk etmiş sayılırsın.</p>' +
    '<div style="display:grid;gap:8px;margin-top:14px"><button class="btn sari" data-is="uzakCevap" data-t="teslimat">' + IK.paket + 'Teslimattayım</button>' +
    '<button class="btn ikincil" data-is="uzakCevap" data-t="donuyor">' + IK.konum + 'Restorana dönüyorum</button></div></div>', { kapatma: true, alt: false });
}

/* ================================================================= */
/* Mesaiye başla: restoranın yakınında olma kontrolü                  */
/* ================================================================= */
/** Başlanacak vardiyanın restoranı (yoksa kuryenin varsayılan restoranı) */
function baslanacakRestoran() {
  var d = S.veri, z = simdi(), v = siradakiVardiya();
  if (S.secRid && d.restoranlar && d.restoranlar[S.secRid]) return d.restoranlar[S.secRid];
  if (v && z < v.basMs - 3 * 3600000) v = null;
  var id = (v && v.restoranId) || d.kurye.restoranId;
  return id && d.restoranlar ? d.restoranlar[id] || null : null;
}
function yolTarifi(r) { return 'https://www.google.com/maps/dir/?api=1&destination=' + r.enlem + ',' + r.boylam; }
/** En iyi konumu bekler (en çok 9 sn): hassasiyet 15 m'nin altına inince hemen döner. */
function konumAl() {
  return new Promise(function (res) {
    if (!navigator.geolocation) { res({ hata: 'yok' }); return; }
    var en = null, bitti = false, izle = null;
    function son(x) { if (bitti) return; bitti = true; try { navigator.geolocation.clearWatch(izle); } catch (e) { /* yoksay */ } res(x || en || { hata: 'zaman' }); }
    setTimeout(function () { son(); }, 9000);
    try {
      izle = navigator.geolocation.watchPosition(function (p) {
        var k = { lat: p.coords.latitude, lng: p.coords.longitude, acc: Math.round(p.coords.accuracy || 0) };
        if (!en || k.acc < en.acc) en = k;
        if (k.acc <= 15) son(k);
      }, function (e) { son(en || { hata: e && e.code === 1 ? 'izin' : 'bulunamadi' }); }, { enableHighAccuracy: true, timeout: 9000, maximumAge: 0 });
    } catch (e) { son({ hata: 'yok' }); }
  });
}
/** Joker ya da birden fazla restoranda çalışabilen kurye: restoranı kendisi seçer */
function secimListesi() {
  var l = S.veri.secilebilir, rl = S.veri.restoranlar || {};
  if (!l || !l.length) return null;
  return l.map(function (id) { return rl[id]; }).filter(Boolean);
}
function basla(btn) {
  sesAc();
  S.secRid = '';
  var sl = secimListesi();
  if (sl && sl.length > 1) { restoranSecAc(); return; }
  if (sl && sl.length === 1) S.secRid = sl[0].id;
  baslaKonum(btn);
}
function restoranSecAc() {
  var l = secimListesi();
  if (AK.DEMO) { restoranSecCiz(l, null); return; }
  modalAc('<div class="alarm"><div class="zil" style="background:var(--ana-acik);color:var(--ana);animation:none">' + IK.konum + '</div><h2>Yakındaki restoranlar bulunuyor…</h2><span class="donuyor" style="color:var(--ana)"></span></div>', { alt: false });
  konumAl().then(function (k) { restoranSecCiz(l, k.hata ? null : k); });
}
function restoranSecCiz(l, konum) {
  var v = siradakiVardiya(), z = simdi(), vr = v && z > v.basMs - 3 * 3600000 && z < v.bitMs ? v.restoranId : '';
  S.secKonum = konum;
  var x = l.map(function (r) { return { r: r, m: konum && (r.enlem || r.boylam) ? mesafe_(konum.lat, konum.lng, r.enlem, r.boylam) : null }; });
  x.sort(function (a, b) {
    if (a.m !== null && b.m !== null) return a.m - b.m;
    if (a.m !== null || b.m !== null) return a.m === null ? 1 : -1;
    return (b.r.id === vr) - (a.r.id === vr) || a.r.ad.localeCompare(b.r.ad, 'tr');
  });
  var joker = S.veri.kurye.tip === 'Joker';
  var h = '<h2>Hangi restoranda başlıyorsun?</h2><p class="soluk">' + (joker ? 'Jokersin: çalışacağın restoranı sen seçersin. Vardiyanı erken bitirip aynı gün başka restoranda tekrar başlayabilirsin.'
    : 'Bugün birden fazla restoranda çalışabilirsin. Şu an hangisindeysen onu seç.') + '</p><div class="rsec">';
  x.forEach(function (o) {
    var yakin = o.m !== null && o.m <= (o.r.yaricap || 10) + 15;
    h += '<button class="rsec-satir' + (yakin ? ' yakin' : '') + '" data-is="restoranSec" data-r="' + esc(o.r.id) + '"><div><b>' + esc(o.r.ad) + '</b>' + (o.r.adres ? '<span>' + esc(o.r.adres) + '</span>' : '') + '</div>' +
      '<div class="sag">' + (o.m !== null ? '<em>' + (yakin ? 'Buradasın' : mesafeF(o.m)) + '</em>' : '') + (o.r.id === vr ? '<small>Vardiyan burada</small>' : '') + '</div></button>';
  });
  h += '</div>' + (konum || AK.DEMO ? '' : '<p class="not-kucuk">Konumun alınamadı; restoranı seçince tekrar denenir.</p>');
  modalAc(h, { alt: false });
}
function baslaKonum(btn) {
  var r = baslanacakRestoran();
  if (!r) { mesaiAc(null, btn); return; }
  if (AK.DEMO) {
    // Önizlemede tarayıcı konum vermez: konumu seçerek dene
    modalAc('<h2>Konum kontrolü (önizleme)</h2><p class="soluk">Gerçek uygulamada telefonun konumu alınır. Mesaiye başlamak için <b>' + esc(r.ad) + '</b> restoranının ' + r.yaricap + ' m yakınında olmak gerekir.</p>' +
      '<div style="display:grid;gap:8px;margin-top:14px"><button class="btn sari" data-is="demoKonum" data-m="4">Restoranın önündeyim</button>' +
      '<button class="btn ikincil" data-is="demoKonum" data-m="350">Restorandan 350 m uzaktayım</button></div>', { alt: false });
    return;
  }
  konumEkrani(r, 'Konumun alınıyor…');
  konumAl().then(function (k) {
    if (k.hata) {
      konumHata(r, k.hata === 'izin' ? 'Telefonun bu uygulamaya konum izni vermiyor. Şu adımlarla aç, sonra Tekrar dene\'ye bas:'
        : 'Konumun bulunamadı. Konumun (GPS) açık mı? Açık bir yerde tekrar dene.', k.hata === 'izin');
      return;
    }
    mesaiAc(k);
  });
}
function konumEkrani(r, metin) {
  modalAc('<div class="alarm" data-zorunlu="1"><div class="zil" style="background:var(--ana-acik);color:var(--ana);animation:none">' + IK.konum + '</div>' +
    '<h2>' + esc(metin) + '</h2><p class="soluk">' + esc(r.ad) + (r.adres ? ' · ' + esc(r.adres) : '') + '</p><span class="donuyor" style="color:var(--ana)"></span></div>', { kapatma: true, alt: false });
}
/** Konum izni reddedilmişse telefonuna göre adım adım nasıl açılacağı */
function iPhoneMu() { return /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1); }
function konumIzinAdimlari() {
  var l = iPhoneMu() ? [
    '<b>Ayarlar → Gizlilik ve Güvenlik → Konum Servisleri</b> açık olsun.',
    'Aynı sayfada aşağı in: <b>Safari Web Siteleri</b> → <b>Uygulamayı Kullanırken</b> seç, <b>Kesin Konum</b> açık olsun.',
    '<b>Ayarlar → Safari → Konum</b> (yeni iPhone\'larda Ayarlar → Uygulamalar → Safari → Konum) → <b>Sor</b> ya da <b>İzin Ver</b> seç. Akıllı Kurye\'nin Ayarlar\'da ayrı bir bölümü yoktur, konumu Safari üzerinden alır.',
    'Akıllı Kurye\'yi tamamen kapat (alttan yukarı kaydır), yeniden aç ve Mesaiye başla\'ya bas. Soru gelirse <b>İzin Ver</b> de.',
    'Yine olmazsa ana ekrandaki simgeyi sil, Safari\'den tekrar <b>Ana Ekrana Ekle</b> yap.'
  ] : [
    'Telefonun <b>Konum (GPS)</b> açık olsun: ekranı yukarıdan aşağı çek, Konum\'a dokun.',
    '<b>Ayarlar → Uygulamalar → Chrome → İzinler → Konum</b> → <b>Uygulamayı kullanırken izin ver</b>, <b>Tam konum</b> açık. (Akıllı Kurye\'nin kendi izin sayfası yoktur, konumu Chrome üzerinden alır.)',
    'Chrome\'u aç → <b>⋮ → Ayarlar → Site ayarları → Konum</b>. Engellenenler\'de <b>akillikurye1.github.io</b> varsa dokun → <b>İzin ver</b>.',
    'Uygulamayı kapatıp yeniden aç ve Mesaiye başla\'ya bas.'
  ];
  return '<ol class="konum-adim">' + l.map(function (x) { return '<li>' + x + '</li>'; }).join('') + '</ol>';
}
function konumHata(r, metin, izin) {
  modalAc('<div class="alarm gec"><div class="zil" style="animation:none">' + IK.konum + '</div><h2>Mesaiye başlayamadın</h2>' +
    '<p class="soluk" style="color:var(--yazi)">' + esc(metin) + '</p>' + (izin ? konumIzinAdimlari() : '') +
    '<p class="not-kucuk">' + esc(r.ad) + (r.adres ? ' · ' + esc(r.adres) : '') + '</p>' +
    '<div style="display:grid;gap:8px;margin-top:14px"><button class="btn sari" data-is="basla">' + IK.yenile + 'Tekrar dene</button>' +
    '<a class="btn ikincil" href="' + esc(yolTarifi(r)) + '" target="_blank" rel="noopener">' + IK.konum + 'Yol tarifi</a></div></div>', { alt: false });
}
function mesaiAc(konum, btn) {
  var bitti = btn ? mesgul(btn, 'Başlatılıyor…') : function () {};
  var r = baslanacakRestoran();
  if (r && !AK.DEMO) konumEkrani(r, 'Mesain başlatılıyor…');
  api('mesaiBaslat', token(), konum, S.secRid || '').then(function (m) {
    S.veri.acik = m; S.secRid = '';
    modalKapat();
    KT_.son = Date.now();
    bildir((m.restoran ? m.restoran + ': ' : '') + (m.gecikme > S.veri.ayar.tolerans ? 'mesain başladı (' + m.gecikme + ' dk geç). Kolay gelsin!' : 'mesain başladı. Kolay gelsin!'));
    yukle(true);
  }).catch(function (e) {
    bitti();
    if (hataIsle(e, false)) return;
    var ham = (e && e.message) || '';
    if (/^(UZAK|KONUM)\|/.test(ham) && r) konumHata(r, ham.replace(/^(UZAK|KONUM)\|/, ''));
    else { modalKapat(); bildir(hataMetni(e)); }
  });
}
function bitirAc() {
  var a = S.veri.acik; if (!a) return;
  var dk = (simdi() - a.girisMs) / 60000;
  var erken = a.vardiyaBitMs ? Math.round((a.vardiyaBitMs - simdi()) / 60000) : 0, joker = S.veri.kurye.tip === 'Joker';
  var erkenMi = !joker && erken > (S.veri.ayar.erkenTol || 10), jokerErken = joker && erken > (S.veri.ayar.erkenTol || 10);
  modalAc('<h2>Mesaiyi bitir</h2><p class="soluk">Giriş ' + esc(a.giris.slice(11)) + ' · şimdi ' + saatStr(simdi()) + ' · <b>' + sureF(dk) + '</b></p>' +
    (erkenMi ? '<div class="erken-uyari"><b>Vardiyan ' + esc(a.vardiyaBit) + '\'de bitiyor (' + sureF(erken) + ' var).</b>' +
      'Erken çıkarsan yöneticin izin vermezse vardiyayı izinsiz terk etmiş sayılırsın.</div>' : '') +
    (jokerErken ? '<div class="oneri" style="margin:0 0 12px">Jokersin: vardiyan ' + esc(a.vardiyaBit) + '\'de bitiyor ama cezasız bitirebilirsin. Bugün başka restoranda tekrar mesaiye başlayabilirsin.</div>' : '') +
    '<form id="fBitir" novalidate>' +
    (erkenMi ? '<label for="bNeden">Erken çıkma nedenin</label><textarea id="bNeden" maxlength="300" placeholder="Örneğin: hastalandım, yöneticiye haber verdim"></textarea>' : '') +
    paketAlanHtml(a.ciftPaket, a.ciftKm) +
    '<label for="bNot">Not <span class="soluk" style="font-weight:500">(isteğe bağlı)</span></label><textarea id="bNot" maxlength="300" placeholder="Örneğin: 2 paket iade edildi"></textarea>' +
    '<div class="hesap" id="bHesap"></div>' +
    '<button class="btn ' + (erkenMi ? 'kirmizi' : 'sari') + ' mt" type="submit">' + IK.tikDaire + (erkenMi ? 'Erken çık ve mesaiyi bitir' : 'Mesaiyi bitir') + '</button><div id="bHata"></div>' +
    '<p class="not-kucuk">Çalışma saatin ve paket sayın hemen kazancına eklenir. Yanlış yazarsan yöneticin düzeltir. Bitirince gruba göndereceğin WhatsApp mesajı hazırlanır.</p></form>');
  function hesap() {
    var pc = paketOku(), s = (simdi() - a.girisMs) / 60000;
    var sk = s / 60 * a.saatlik, pk = (pc.p + pc.c) * a.paketUcret;
    document.getElementById('bHesap').innerHTML = 'Tahmini kazanç: <b>' + tl(sk + pk) + '</b><br><span style="font-weight:500">' +
      saatH(s) + ' × ' + tl(a.saatlik) + ' + ' + paketHesapMetni(pc.p, pc.c, a.paketUcret) + '</span>';
  }
  sayacBagla(hesap);
  hesap();
  document.getElementById('fBitir').addEventListener('submit', function (e) {
    e.preventDefault();
    var nd = document.getElementById('bNeden');
    if (nd && nd.value.trim().length < 3) { hataGoster(document.getElementById('bHata'), new Error('Erken çıkma nedenini yaz.')); nd.focus(); return; }
    var pc = paketOku();
    if (pc.c > pc.p) { hataGoster(document.getElementById('bHata'), new Error('Çift paket sayısı, attığın paket sayısından fazla olamaz.')); return; }
    var b = mesgul(e.target.querySelector('button[type=submit]'), 'Gönderiliyor…');
    api('mesaiBitir', token(), String(pc.p), document.getElementById('bNot').value, nd ? nd.value : '', String(pc.c)).then(function (m) {
      modalKapat();
      S.veri.acik = null; S.g.veri = null;
      mesaiPaylasAc(m);
      yukle(true);
    }).catch(function (er) { b(); if (!hataIsle(er, false)) hataGoster(document.getElementById('bHata'), er); });
  });
}
/* --- Mesai bitince gruba WhatsApp mesajı: ad soyad, restoran, saat, paket, uzak paket --- */
function mesaiWaMetni(m) {
  var dk = +m.sure || 0, r = (S.veri.restoranlar || {})[m.restoranId];
  var l = ['*Mesai bitti*', '👤 ' + S.veri.kurye.ad];
  if (m.restoran) l.push('🏪 ' + m.restoran);
  var gun = ['Pazar', 'Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi'][new Date(m.tarih + 'T12:00:00').getDay()];
  l.push('📅 ' + String(m.tarih).split('-').reverse().join('.') + ' ' + gun);
  l.push('🕐 Giriş–çıkış: ' + String(m.giris || '').slice(11, 16) + ' – ' + String(m.cikis || '').slice(11, 16));
  l.push('⏱️ Toplam çalışma: ' + sureF(dk) + ' (' + saatH(dk).replace(' sa', ' saat') + ')');
  l.push('📦 Paket: ' + (+m.paket || 0));
  if (+m.cift) l.push('🛵 Uzak paket' + (r && r.ciftKm ? ' (' + r.ciftKm + ' km+)' : '') + ': ' + m.cift);
  return l.join('\n');
}
function mesaiPaylasAc(m) {
  var metin = mesaiWaMetni(m);
  modalAc('<div class="alarm"><div class="zil" style="background:#E7F8EE;color:var(--yesil);animation:none">' + IK.tikDaire + '</div>' +
    '<h2>Mesain bitti</h2><p class="soluk">Kazancına eklendi. Şimdi bu mesajı WhatsApp\'ta restoranın grubuna gönder:</p>' +
    '<pre class="wa-onizleme">' + esc(metin) + '</pre>' +
    '<div style="display:grid;gap:8px;margin-top:14px"><a class="btn yesil" target="_blank" rel="noopener" data-is="paylasildi" href="https://wa.me/?text=' + encodeURIComponent(metin) + '">' + IK.whatsapp + 'WhatsApp\'ta gruba gönder</a>' +
    '<button class="btn ikincil" data-is="modalKapat">Kapat</button></div>' +
    '<p class="not-kucuk">WhatsApp açılınca restoranın grubunu seç ve gönder.</p></div>', { alt: false });
}
function paketDegistir(n, id) {
  var inp = document.getElementById(id || 'bPaket'); if (!inp) return;
  inp.value = Math.max(0, Math.min(999, (parseInt(inp.value, 10) || 0) + n));
  inp.dispatchEvent(new Event('input'));
}
/* --- Paket ve çift paket girişi (mesai bitirirken ve otomatik kapanan mesaide) --- */
function sayacHtml(id, ad) {
  return '<div class="sayac"><button type="button" data-is="sayac" data-h="' + id + '" data-n="-1" aria-label="Bir azalt">' + IK.eksi + '</button>' +
    '<input id="' + id + '" type="number" inputmode="numeric" min="0" max="999" value="0" aria-label="' + ad + '">' +
    '<button type="button" data-is="sayac" data-h="' + id + '" data-n="1" aria-label="Bir artır">' + IK.arti + '</button></div>';
}
function paketAlanHtml(ciftVar, ciftKm) {
  var h = '<label for="bPaket">Kaç paket attın?</label>' + sayacHtml('bPaket', 'Paket sayısı');
  if (ciftVar) {
    h += '<label for="bCift">Bunlardan kaçı çift paket? <span class="soluk" style="font-weight:500">(' + (ciftKm ? ciftKm + ' km üstü' : 'uzak teslimat') + ')</span></label>' +
      sayacHtml('bCift', 'Çift paket sayısı') +
      '<p class="not-kucuk" style="margin-top:6px">Restoranın çift yazdığı her paket sana 2 paket olarak ödenir.</p>';
  }
  return h;
}
function paketOku() {
  var p = Math.max(0, parseInt(val('bPaket'), 10) || 0), c = document.getElementById('bCift') ? Math.max(0, parseInt(val('bCift'), 10) || 0) : 0;
  return { p: p, c: c };
}
function paketHesapMetni(p, c, pu) { return (c ? '(' + p + ' + ' + c + ' çift) paket' : p + ' paket') + ' × ' + tl(pu); }
function sayacBagla(hesap) {
  ['bPaket', 'bCift'].forEach(function (id) {
    var inp = document.getElementById(id); if (!inp) return;
    inp.addEventListener('input', hesap);
    inp.addEventListener('focus', function () { if (inp.value === '0') inp.select(); });
  });
}
/** Otomatik kapanan mesainin paket sayısını kurye sonradan yazar. */
function paketYazAc(id) {
  var m = (S.veri.paketBekleyen || []).concat(S.g.veri ? S.g.veri.mesailer : []).filter(function (x) { return x.id === id; })[0];
  if (!m) return;
  modalAc('<h2>Paket sayını yaz</h2><p class="soluk">' + esc(tarihUzun(m.tarih)) + ' · ' + esc(m.giris.slice(11)) + '–' + esc(m.cikis.slice(11)) + ' · <b>' + sureF(m.sure) + '</b>' +
    (m.restoran ? '<br>' + esc(m.restoran) : '') + '</p>' +
    '<div class="bilgi-bant">Mesaiyi bitirmediğin için kendiliğinden kapandı. Bu mesaide attığın paketleri yaz; kaydedince kazancına eklenir.</div>' +
    '<form id="fPaketYaz" novalidate>' + paketAlanHtml(m.ciftPaket, m.ciftKm) +
    '<label for="bNot">Not <span class="soluk" style="font-weight:500">(isteğe bağlı)</span></label><textarea id="bNot" maxlength="300" placeholder="Örneğin: mesaiyi bitirmeyi unuttum"></textarea>' +
    '<div class="hesap" id="bHesap"></div>' +
    '<button class="btn sari mt" type="submit">' + IK.tikDaire + 'Kaydet</button><div id="bHata"></div></form>');
  function hesap() {
    var pc = paketOku(), sk = m.sure / 60 * m.saatlik, pk = (pc.p + pc.c) * m.paketUcret;
    document.getElementById('bHesap').innerHTML = 'Tahmini kazanç: <b>' + tl(sk + pk) + '</b><br><span style="font-weight:500">' +
      saatH(m.sure) + ' × ' + tl(m.saatlik) + ' + ' + paketHesapMetni(pc.p, pc.c, m.paketUcret) + '</span>';
  }
  sayacBagla(hesap);
  hesap();
  document.getElementById('fPaketYaz').addEventListener('submit', function (e) {
    e.preventDefault();
    var pc = paketOku();
    if (pc.c > pc.p) { hataGoster(document.getElementById('bHata'), new Error('Çift paket sayısı, attığın paket sayısından fazla olamaz.')); return; }
    var b = mesgul(e.target.querySelector('button[type=submit]'), 'Kaydediliyor…');
    api('paketYaz', token(), m.id, String(pc.p), String(pc.c), document.getElementById('bNot').value).then(function (y) {
      modalKapat();
      S.veri.paketBekleyen = (S.veri.paketBekleyen || []).filter(function (x) { return x.id !== m.id; });
      S.g.veri = null;
      mesaiPaylasAc(y);
      if (S.sekme === 'kazanc') sekmeCiz();
      tazele(); yukle(true);
    }).catch(function (er) { b(); if (!hataIsle(er, false)) hataGoster(document.getElementById('bHata'), er); });
  });
}
function paketBekleyenKartHtml(m) {
  return '<div class="uyari-kart" role="alert"><div class="zil">' + IK.paket + '</div><div class="govde">' +
    '<b>Paket sayını yaz</b><span>' + esc(tarihUzun(m.tarih) + ' · ' + m.giris.slice(11) + '–' + m.cikis.slice(11) + (m.restoran ? ' · ' + m.restoran : '') +
      '. Mesaiyi bitirmediğin için kendiliğinden kapandı.') + '</span>' +
    '<div class="dugmeler"><button class="btn beyaz" data-is="paketYazAc" data-id="' + esc(m.id) + '">' + IK.paket + 'Paket sayını yaz</button></div></div></div>';
}
/* --- Vardiya bitti: mesaiyi bitir hatırlatması (bitirilmezse sunucu kendiliğinden kapatır) --- */
function bitisDurumu() {
  var a = S.veri && S.veri.acik;
  return a && a.vardiyaBitMs && a.otoKapanisMs && simdi() >= a.vardiyaBitMs ? a : null;
}
function bitisMetni(a) {
  var kalan = a.otoKapanisMs - simdi();
  return 'Vardiyan ' + a.vardiyaBit + '\'de bitti. ' + (kalan > 60000 ? kalanF(kalan) + ' içinde bitirmezsen mesain ' + saatStr(a.otoKapanisMs) + '\'de kendiliğinden kapanır.' : 'Mesain birazdan kendiliğinden kapanacak.');
}
function bitisKartHtml(a) {
  return '<div class="uyari-kart" role="alert"><div class="zil">' + IK.zil + '</div><div class="govde">' +
    '<b>Vardiyan bitti, mesaini bitir</b><span>' + esc(bitisMetni(a)) + '</span>' +
    '<div class="dugmeler"><button class="btn beyaz" data-is="bitirAc">' + IK.dur + 'Mesaiyi bitir</button></div></div></div>';
}
function bitisAlarm() {
  var a = bitisDurumu();
  if (!a) return;
  var anahtar = 'ak_bitis_' + a.id, calan = [];
  try { calan = JSON.parse(depo.al(anahtar) || '[]'); } catch (e) { calan = []; }
  var isaret = (a.otoKapanisMs - simdi()) / 60000 <= 10 ? 'son' : 'bitti';
  if (calan.indexOf(isaret) >= 0) return;
  calan.push(isaret); depo.koy(anahtar, JSON.stringify(calan));
  alarmCal(3);
  try {
    if (window.Notification && Notification.permission === 'granted' && navigator.serviceWorker) {
      navigator.serviceWorker.getRegistration().then(function (r) {
        if (r) r.showNotification('Vardiyan bitti, mesaini bitir', { body: bitisMetni(a), tag: 'bitis-' + a.id, renotify: true, requireInteraction: true, icon: 'ikon-192.png' });
      });
    }
  } catch (e) { /* yoksay */ }
  if (modalAcik()) return;
  modalAc('<div class="alarm" data-zorunlu="1"><div class="zil">' + IK.zil + '</div><h2>Vardiyan bitti</h2>' +
    '<p class="soluk">' + esc(bitisMetni(a)) + ' Paket sayını şimdi yazman en doğrusu.</p>' +
    '<div style="display:grid;gap:8px;margin-top:14px"><button class="btn sari" data-is="bitirAc">' + IK.dur + 'Mesaiyi bitir</button>' +
    '<button class="btn ikincil" data-is="modalKapat">Sonra</button></div></div>', { kapatma: true, alt: false });
}

/* ================================================================= */
/* Diğer pencereler                                                   */
/* ================================================================= */
function pinAc() {
  modalAc('<h2>Şifre değiştir</h2><form id="fPin" novalidate><label for="pEski">Mevcut şifre</label><input id="pEski" type="password" inputmode="numeric" maxlength="6" autocomplete="current-password">' +
    '<label for="pYeni">Yeni şifre <span class="soluk" style="font-weight:500">(4-6 rakam)</span></label><input id="pYeni" type="password" inputmode="numeric" maxlength="6" autocomplete="new-password">' +
    '<button class="btn mt" type="submit">Kaydet</button><div id="pHata"></div></form>');
  document.getElementById('fPin').addEventListener('submit', function (e) {
    e.preventDefault();
    var b = mesgul(e.target.querySelector('button'), 'Kaydediliyor…');
    api('kuryePinDegistir', token(), val('pEski'), val('pYeni')).then(function () { modalKapat(); bildir('Şifren değişti.'); })
      .catch(function (er) { b(); if (!hataIsle(er, false)) hataGoster(document.getElementById('pHata'), er); });
  });
}
/* --- İzin ve müsaitlik --- */
function izinlerimHtml() {
  var l = S.veri.izinler || [], m = S.veri.musaitlik || [];
  if (!l.length && !m.length) return '';
  var bugun = tarihStr(simdi()), h = '<div class="kart"><h2>İzinlerim</h2>';
  if (!l.length) h += '<p class="soluk">İzin talebin yok.</p>';
  h += l.map(function (x) {
    var c = x.durum === 'Onaylandı' ? 'c-onay' : x.durum === 'Reddedildi' ? 'c-red' : 'c-bekliyor';
    return '<div class="izin-satir"><div><b>' + esc(tarihUzun(x.tarih)) + '</b><span>' + esc(x.tur + (x.neden ? ' · ' + x.neden : '') + (x.kararNot && x.durum !== 'Onaylandı' ? ' · ' + x.kararNot : '')) + '</span></div>' +
      '<div style="display:grid;justify-items:end;gap:4px"><span class="chip ' + c + '">' + esc(x.durum) + '</span>' +
      (x.tarih >= bugun && izinAcikMi() ? '<button class="metin-btn" style="font-size:12.5px" data-is="izinIptal" data-id="' + esc(x.id) + '">İptal et</button>' : '') + '</div></div>';
  }).join('');
  if (m.length) h += '<h3 class="mt">Müsaitlik bildirimlerim</h3>' + m.map(function (x) {
    return '<div class="izin-satir"><div><b>' + esc(tarihUzun(x.tarih)) + '</b><span>' + esc(x.bas + '–' + x.bit + (x.not ? ' · ' + x.not : '')) + '</span></div><span class="chip c-acik">Müsait</span></div>';
  }).join('');
  return h + '</div>';
}
/* --- İzin seçimi: sadece belirli saatlerde açık (varsayılan Cumartesi 16:00–20:00) --- */
function izinPencere() {
  var p = S.veri.izinPencere;
  if (!p) return null;
  var z = simdi();
  if (p.acik && z >= p.bit) return { acik: false, bas: p.bas + 7 * 86400000, bit: p.bit + 7 * 86400000, haftaBas: gunEkle(p.haftaBas, 7), gun: p.gun, saat: p.saat, bitSaat: p.bitSaat, kapandi: true };
  if (!p.acik && z >= p.bas && z < p.bit) return Object.assign({}, p, { acik: true });
  return p;
}
function izinAcikMi() { var p = izinPencere(); return !p || p.acik; }
function kalanMetin(ms) {
  var dk = Math.max(1, Math.ceil(ms / 60000)), g = Math.floor(dk / 1440), sa = Math.floor(dk % 1440 / 60), d = dk % 60;
  return g ? g + ' gün' + (sa ? ' ' + sa + ' sa' : '') : sa ? sa + ' sa' + (d ? ' ' + d + ' dk' : '') : d + ' dk';
}
function pencereSaatMetni(p) { return (typeof GUN_UZUN !== 'undefined' ? GUN_UZUN : GUNLER)[p.gun] + ' ' + p.saat + '–' + p.bitSaat; }
function izinMenuEtiket() {
  var p = izinPencere();
  if (!p) return '';
  return '<span class="sag">' + (p.acik ? '<b style="color:var(--yesil)">Açık · kapanış ' + p.bitSaat + '</b>' : esc(pencereSaatMetni(p))) + '</span>';
}
function izinPencereKartHtml() {
  var p = izinPencere();
  if (!p || !p.acik) return '';
  var hb = p.haftaBas, hs = gunEkle(hb, 6), sec = (S.veri.izinler || []).some(function (x) { return x.tur === 'Haftalık' && x.tarih >= hb && x.tarih <= hs && x.durum !== 'Reddedildi'; });
  return '<div class="uyari-kart izin-acik" role="status"><div class="zil">' + IK.takvim + '</div><div class="govde">' +
    '<b>İzin seçimi açık</b><span>' + esc(tarihGoster(hb) + ' – ' + tarihGoster(hs) + ' haftasının izin gününü seç. Kapanış ' + p.bitSaat + ', ') +
    '<span data-canli="izinKalan">' + esc(kalanMetin(p.bit - simdi())) + '</span> kaldı.</span>' +
    '<div class="dugmeler"><button class="btn beyaz" data-is="izinAc">' + IK.takvim + (sec ? 'İzinlerime bak' : 'İzin günümü seç') + '</button></div></div></div>';
}
function izinAc() {
  var k = S.veri.kurye, p = izinPencere(), d = S.veri;
  if (p && !p.acik) {
    modalAc('<div class="alarm izin-kapali"><div class="zil" style="background:var(--ana-acik);color:var(--ana);animation:none">' + IK.kilit + '</div>' +
      '<h2>İzin seçimi şu an kapalı</h2><p class="soluk">İzinler her <b>' + esc(pencereSaatMetni(p)) + '</b> arası açılır. O saatlerde gelecek haftanın izin gününü seçersin.</p>' +
      '<div class="pencere-sayac"><span>Açılmasına</span><b>' + esc(kalanMetin(p.bas - simdi())) + '</b><small>' + esc(tarihUzun(tarihStr(p.bas)) + ' ' + p.saat) + '</small></div>' +
      '<p class="not-kucuk">Açıldığında takvimin ve uygulama seni uyarır.' + (d.ayar.destek ? ' Acil bir durumun varsa (hastalık, cenaze) yöneticini ara.' : '') + '</p>' +
      (d.ayar.destek ? '<a class="btn ikincil mt8" href="' + esc(telLink(d.ayar.destek)) + '">' + IK.destek + 'Yöneticiyi ara</a>' : '') +
      '<button class="btn mt8" data-is="modalKapat">Tamam</button></div>');
    return;
  }
  var hb = p ? p.haftaBas : gunEkle(haftaBasi(tarihStr(simdi())), 7), hs = gunEkle(hb, 6);
  var gunler = []; for (var i = 0; i < 7; i++) gunler.push(gunEkle(hb, i));
  var secili = (d.izinler || []).filter(function (x) { return x.tur === 'Haftalık' && x.tarih >= hb && x.tarih <= hs && x.durum !== 'Reddedildi'; })[0];
  modalAc('<h2>İzin iste</h2>' + (p ? '<p class="pencere-not">' + IK.saat + '<span>Açık · kapanış ' + esc(p.bitSaat) + ' (<span data-canli="izinKalan">' + esc(kalanMetin(p.bit - simdi())) + '</span> kaldı)</span></p>' : '') +
    '<form id="fIzin" novalidate><label>İzin türü</label><div class="liste-secenek">' +
    '<label><input type="radio" name="izTur" value="Haftalık"' + (secili ? '' : ' checked') + '>Haftalık izin günüm<small>kota uygunsa hemen onaylanır</small></label>' +
    '<label><input type="radio" name="izTur" value="Özel"' + (secili ? ' checked' : '') + '>Özel izin<small>düğün, hastalık vb. – yönetici onaylar</small></label></div>' +
    (k.sabitIzin ? '<p class="not-kucuk">Sabit izin günün: <b>' + esc(k.sabitIzin) + '</b></p>' : '') +
    '<div id="izHaftalik"><label>Gelecek hafta hangi gün? <span class="soluk" style="font-weight:500">' + esc(tarihGoster(hb) + ' – ' + tarihGoster(hs)) + '</span></label>' +
    (secili ? '<div class="oneri">Bu hafta için izin günün zaten seçili: <b>' + esc(tarihUzun(secili.tarih)) + '</b> (' + esc(secili.durum) + '). Değiştirmek için önce İzinlerim\'den iptal et.</div>'
      : '<div class="gun-izgara">' + gunler.map(function (t, i) {
        return '<label><input type="radio" name="izGun" value="' + t + '"><b>' + GUNLER[i].slice(0, 3) + '</b><span>' + t.slice(8) + '.' + t.slice(5, 7) + '</span></label>';
      }).join('') + '</div>') + '</div>' +
    '<div id="izOzel" hidden><label for="izTarih">Gün</label><input id="izTarih" type="date" min="' + tarihStr(simdi()) + '" max="' + tarihStr(simdi() + 60 * 86400000) + '" value="' + hb + '"></div>' +
    '<label for="izNeden">Açıklama <span class="soluk" style="font-weight:500" id="izZor">(isteğe bağlı)</span></label><input id="izNeden" maxlength="200" placeholder="Örn. kardeşimin düğünü">' +
    '<button class="btn mt" type="submit">İzin iste</button><div id="izHata"></div>' +
    '<p class="not-kucuk">Haftada bir haftalık izin günü seçebilirsin. Restoranın o gün için izin kotası doluysa başka bir gün seçmen istenir.</p></form>');
  function turDegis() {
    var oz = (document.querySelector('input[name=izTur]:checked') || {}).value === 'Özel';
    document.getElementById('izZor').textContent = oz ? '(zorunlu)' : '(isteğe bağlı)';
    document.getElementById('izHaftalik').hidden = oz; document.getElementById('izOzel').hidden = !oz;
  }
  turDegis();
  document.getElementById('fIzin').addEventListener('change', turDegis);
  document.getElementById('fIzin').addEventListener('submit', function (e) {
    e.preventDefault();
    var tur = (document.querySelector('input[name=izTur]:checked') || {}).value, tarih = tur === 'Özel' ? val('izTarih') : (document.querySelector('input[name=izGun]:checked') || {}).value;
    if (!tarih) { hataGoster(document.getElementById('izHata'), new Error(tur === 'Özel' ? 'Günü seç.' : secili ? 'Bu hafta için izin günün zaten seçili.' : 'İzin gününü seç.')); return; }
    var b = mesgul(e.target.querySelector('button[type=submit]'), 'Gönderiliyor…');
    api('izinTalep', token(), { tur: tur, tarih: tarih, neden: val('izNeden') }).then(function (iz) {
      modalKapat(); bildir(iz.durum === 'Onaylandı' ? tarihUzun(iz.tarih) + ' izin günün onaylandı.' : 'İzin talebin yöneticine gönderildi.', null, null, 5000); yukle(true);
    }).catch(function (er) { b(); if (!hataIsle(er, false)) hataGoster(document.getElementById('izHata'), er); });
  });
}
/* --- Haftalık hakediş: yönetici doğrular, kurye onaylar ya da nedeniyle itiraz eder --- */
function hkAralik(x) { return x.bas.slice(8) + '.' + x.bas.slice(5, 7) + ' – ' + x.bit.slice(8) + '.' + x.bit.slice(5, 7); }
function hkChip(x) {
  var c = x.durum === 'Onayladı' ? 'c-onay' : x.durum === 'İtiraz etti' ? 'c-red' : 'c-bekliyor';
  return '<span class="chip ' + c + '">' + esc(x.durum === 'Onay bekliyor' ? 'Onayını bekliyor' : x.durum === 'Onayladı' ? 'Onayladın' : 'İtiraz ettin') + '</span>';
}
function hakedisBekleyenKartHtml() {
  return (S.veri.hakedisler || []).filter(function (x) { return x.durum === 'Onay bekliyor'; }).map(function (x) {
    return '<div class="uyari-kart hakedis-bekliyor" role="alert"><div class="zil">' + IK.cuzdan + '</div><div class="govde">' +
      '<b>Hakedişini kontrol et</b><span>' + esc((x.restoran ? x.restoran + ' · ' : '') + hkAralik(x) + ' haftası · net ' + tl(x.net) + '. Saatlerini ve paketlerini kontrol edip onayla; hata varsa nedenini yazıp reddet.') + '</span>' +
      '<div class="dugmeler"><button class="btn beyaz" data-is="hakedisAc" data-id="' + esc(x.id) + '">' + IK.cuzdan + 'İncele ve onayla</button></div></div></div>';
  }).join('');
}
function hakedisListeHtml() {
  var l = S.veri.hakedisler || [];
  if (!l.length) return '';
  return '<div class="kart hk-liste"><h2>Haftalık hakedişlerim</h2>' + l.map(function (x) {
    return '<button class="hk-satir" data-is="hakedisAc" data-id="' + esc(x.id) + '"><div><b>' + esc(hkAralik(x)) + '</b><span>' + (x.restoran ? esc(x.restoran) + ' · ' : '') + saatF(x.sure) + ' · ' + sayiF(x.paket + x.cift) + ' paket' +
      (x.kesinti ? ' · ' + tl(x.kesinti) + ' kesinti' : '') + '</span></div><div class="sag"><b>' + tl(x.net) + '</b>' + hkChip(x) + '</div></button>';
  }).join('') + '</div>';
}
function hakedisAc(id) {
  var x = (S.veri.hakedisler || []).filter(function (h) { return h.id === id; })[0];
  if (!x) return;
  var bek = x.durum === 'Onay bekliyor';
  var h = '<h2>Hakediş · ' + esc(hkAralik(x)) + '</h2>' + (x.restoran ? '<p class="soluk" style="margin:-6px 0 8px">' + esc(x.restoran) + '</p>' : '') + '<div class="hk-chipler">' + hkChip(x) + (x.cevap ? '<span class="soluk">' + esc(x.cevap) + '</span>' : '') + '</div>' +
    (x.yoneticiNot ? '<div class="oneri" style="margin:0 0 12px">Yöneticinin notu: ' + esc(x.yoneticiNot) + '</div>' : '') +
    (x.durum === 'İtiraz etti' ? '<div class="oneri" style="margin:0 0 12px">İtirazın: ' + esc(x.neden) + '<br>Yöneticin düzeltip tekrar gönderince burada yeniden onaylarsın.</div>' : '') +
    '<div class="hk-toplam"><div><span>Çalışma</span><b>' + saatF(x.sure) + '</b></div><div><span>Paket</span><b>' + sayiF(x.paket) + (x.cift ? ' + ' + x.cift + ' çift' : '') + '</b></div>' +
    '<div><span>Brüt</span><b>' + tl(x.brut) + '</b></div><div><span>Kesinti</span><b>' + (x.kesinti ? '−' + tl(x.kesinti) : tl(0)) + '</b></div>' +
    '<div class="net"><span>Net hakediş</span><b>' + tl(x.net) + '</b></div></div>' +
    '<h3>Gün gün</h3><div class="hk-gunler">' + (x.gunler.length ? x.gunler.map(function (g) {
      return '<div class="hk-gun"><div><b>' + esc(tarihUzun(g.t)) + '</b><span>' + esc(g.restoran || '') + '</span></div><div class="sag"><span>' + saatF(g.sure) + ' · ' + sayiF(g.paket) +
        (g.cift ? '+' + g.cift + 'ç' : '') + ' paket</span><b>' + tl(g.toplam) + '</b></div></div>';
    }).join('') : '<p class="soluk">Bu hafta mesai yok.</p>') + '</div>' +
    (x.kesintiler.length ? '<h3>Kesintiler</h3><div class="hk-gunler">' + x.kesintiler.map(function (k) {
      return '<div class="hk-gun"><div><b>' + esc(tarihUzun(k.t)) + '</b><span>' + esc(k.metin) + '</span></div><div class="sag"><b style="color:var(--hata)">−' + tl(k.tutar) + '</b></div></div>';
    }).join('') + '</div>' : '');
  if (bek) h += '<div id="hkRed" hidden><label for="hkNeden">Hatanın nedeni</label><textarea id="hkNeden" rows="3" maxlength="500" placeholder="Örn. 12 Aralık Cumartesi 24 paket attım, 18 yazılmış"></textarea></div>' +
    '<div id="hkHata"></div><div class="hk-dugme"><button class="btn sari" data-is="hakedisOnay" data-id="' + esc(x.id) + '">' + IK.tik + 'Doğru, onaylıyorum</button>' +
    '<button class="btn kirmizi-cizgi" data-is="hakedisRed" data-id="' + esc(x.id) + '">Hata var, reddet</button></div>';
  modalAc(h);
}
function hakedisCevapla(el, onay) {
  var id = el.getAttribute('data-id'), kutu = document.getElementById('hkRed');
  if (!onay && kutu && kutu.hidden) { kutu.hidden = false; el.textContent = 'Reddet ve yöneticiye gönder'; document.getElementById('hkNeden').focus(); return; }
  var b = mesgul(el, 'Gönderiliyor…');
  api('hakedisCevap', token(), id, onay, onay ? '' : val('hkNeden')).then(function (x) {
    (S.veri.hakedisler || []).forEach(function (h, i) { if (h.id === x.id) S.veri.hakedisler[i] = x; });
    modalKapat(); ciz();
    bildir(onay ? 'Hakedişini onayladın. Teşekkürler!' : 'İtirazın yöneticine gönderildi. Düzeltince tekrar onayına gelecek.', null, null, 5000);
    yukle(true);
  }).catch(function (er) { b(); if (!hataIsle(er, false)) hataGoster(document.getElementById('hkHata'), er); });
}
/* --- Şef kurye: restoranının canlı kadrosu --- */
function sefKartHtml() {
  var l = S.veri.sefRestoranlar || [];
  if (!l.length) return '';
  return '<div class="kart sef-kart"><div class="kart-bas"><h2>' + IK.kullanicilar + 'Şefi olduğun ' + (l.length > 1 ? 'restoranlar' : 'restoran') + '</h2></div>' +
    l.map(function (r) {
      return '<a class="sef-satir" href="../sef/?k=' + encodeURIComponent(r.anahtar) + '"><div><b>' + esc(r.ad) + '</b><span>Kadroyu gör, eksik saatlere vardiya ekle</span></div>' + IK.ok + '</a>';
    }).join('') + '</div>';
}
function musaitAc() {
  modalAc('<h2>Müsaitlik bildir</h2><p class="soluk">Boş olduğun gün ve saatleri yaz; ek kurye gerektiğinde yöneticin seni arar.</p><form id="fMus" novalidate>' +
    '<label for="muTarih">Gün</label><input id="muTarih" type="date" min="' + tarihStr(simdi()) + '" value="' + tarihStr(simdi()) + '">' +
    '<div class="iki"><div><label for="muBas">Başlangıç</label><input id="muBas" type="time" value="12:00"></div><div><label for="muBit">Bitiş</label><input id="muBit" type="time" value="22:00"></div></div>' +
    '<label for="muNot">Not <span class="soluk" style="font-weight:500">(isteğe bağlı)</span></label><input id="muNot" maxlength="200" placeholder="Örn. Beylikdüzü tarafı olur">' +
    '<button class="btn mt" type="submit">Bildir</button><div id="muHata"></div></form>');
  document.getElementById('fMus').addEventListener('submit', function (e) {
    e.preventDefault(); var b = mesgul(e.target.querySelector('button'), 'Gönderiliyor…');
    api('musaitlikBildir', token(), { tarih: val('muTarih'), bas: val('muBas'), bit: val('muBit'), not: val('muNot') }).then(function () { modalKapat(); bildir('Müsaitliğin bildirildi.'); yukle(true); })
      .catch(function (er) { b(); if (!hataIsle(er, false)) hataGoster(document.getElementById('muHata'), er); });
  });
}
function yukleAc() {
  modalAc('<h2>Telefona yükle</h2><p class="soluk">Uygulamayı ana ekrana eklersen tek dokunuşla açılır ve bildirimler daha güvenilir çalışır.</p>' +
    '<h3 class="mt">iPhone</h3><p class="soluk">Safari\'de aç → alttaki Paylaş düğmesi → <b>Ana Ekrana Ekle</b>.</p>' +
    '<h3>Android</h3><p class="soluk">Chrome\'da aç → sağ üstteki üç nokta → <b>Ana ekrana ekle</b> ya da <b>Uygulamayı yükle</b>.</p>');
}

/* ================================================================= */
/* Olaylar                                                            */
/* ================================================================= */
eylemleriBagla({
  modalKapat: modalKapat,
  kayitAc: function () { girisEkrani('kayit'); },
  girisAc: function () { girisEkrani('giris'); },
  yenile: function () { yukle(); },
  sekme: function (el) {
    S.sekme = el.getAttribute('data-s'); modalKapat();
    document.querySelectorAll('.alt-menu button').forEach(function (b) {
      var a = b.getAttribute('data-s') === S.sekme; b.classList.toggle('aktif', a);
      if (a) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current');
    });
    if (S.sekme === 'kazanc') S.g.veri = null;
    sekmeCiz(); tazele(); window.scrollTo(0, 0);
  },
  basla: basla,
  perfAc: performansDetayK,
  uzakCevap: function (el) {
    var t = el.getAttribute('data-t'), a = S.veri.acik;
    if (a) { a.terkCevap = 'şimdi'; a.terkUyari = ''; }
    modalKapat(); tazele();
    bildir(t === 'donuyor' ? 'Restorana döndüğün bildirildi.' : 'Teslimatta olduğun bildirildi. Kolay gelsin!');
    api('uzakCevap', token(), t).catch(function (e) { if (!hataIsle(e, false)) bildir(hataMetni(e)); });
  },
  paylasildi: function () { setTimeout(function () { modalKapat(); }, 600); return true; },
  mesaiPaylas: function (el) {
    var id = el.getAttribute('data-id'), m = (S.g.veri ? S.g.veri.mesailer : []).filter(function (x) { return x.id === id; })[0];
    if (m) mesaiPaylasAc(m);
  },
  restoranSec: function (el) {
    S.secRid = el.getAttribute('data-r');
    var k = S.secKonum;
    modalKapat();
    if (k && !AK.DEMO) mesaiAc(k); else baslaKonum();
  },
  demoKonum: function (el) {
    var r = baslanacakRestoran(), m = +el.getAttribute('data-m');
    modalKapat();
    mesaiAc({ lat: r.enlem + m / 111320, lng: r.boylam, acc: 5 });
  },
  bitirAc: bitirAc,
  pAzalt: function () { paketDegistir(-1); },
  pArtir: function () { paketDegistir(1); },
  sayac: function (el) { paketDegistir(+el.getAttribute('data-n'), el.getAttribute('data-h')); },
  paketYazAc: function (el) { paketYazAc(el.getAttribute('data-id')); },
  asamaOnay: function (el) {
    sesAc();
    var id = el.getAttribute('data-id'), k = el.getAttribute('data-k'), z = tarihStr(simdi()) + ' ' + saatStr(simdi());
    (S.veri.vardiyalar || []).forEach(function (v) { if (v.id === id && !v[k]) v[k] = z; });
    modalKapat(); tazele(); if (S.sekme === 'vardiya' || S.sekme === 'ana') sekmeCiz();
    bildir({ gordu: 'Teşekkürler, uyarıyı gördüğün bildirildi.', geliyor: 'Yöneticine yola çıktığın bildirildi.', vardi: 'Vardığın bildirildi. Mesaiye başlamayı unutma.' }[k]);
    api('vardiyaOnay', token(), id, k).catch(function (e) { if (!hataIsle(e, false)) bildir(hataMetni(e)); });
  },
  izinBildirim: izinBildirim,
  izinTakvim: izinTakvim,
  izinBitti: function () { if (izinGerekli()) { izinEkrani(); return; } var o = izinDurumu(); o.tamam = true; izinKaydet(o); modalKapat(); alarmKontrol(); },
  hakedisAc: function (el) { hakedisAc(el.getAttribute('data-id')); },
  hakedisOnay: function (el) { hakedisCevapla(el, true); },
  hakedisRed: function (el) { hakedisCevapla(el, false); },
  izinKonum: izinKonum,
  izinKontrol: function () { izinEkrani(); if (izinAdimlari().bildirim) bildir('Bildirimler açık.'); else bildir('Bildirim hâlâ kapalı. Adımları uygulayıp tekrar dene.', null, null, 5000); },
  gAralik: function (el) { gecmisAralik(el.getAttribute('data-a')); S.g.veri = null; S.g.yukleniyor = false; sekmeCiz(); },
  gOzel: function () { gecmisAralik('ozel', val('gBas'), val('gBit')); S.g.veri = null; S.g.yukleniyor = false; sekmeCiz(); },
  mDetay: function (el) { mesaiDetay(el.getAttribute('data-id')); },
  pinAc: pinAc,
  izinAc: izinAc,
  musaitAc: musaitAc,
  izinIptal: function (el) {
    if (el.getAttribute('data-onay') !== '1') { el.setAttribute('data-onay', '1'); el.textContent = 'İptal için tekrar dokun'; return; }
    api('izinIptal', token(), el.getAttribute('data-id')).then(function () { bildir('İzin talebin iptal edildi.'); yukle(true); }).catch(function (e) { if (!hataIsle(e, false)) bildir(hataMetni(e)); });
  },
  yukleAc: yukleAc,
  cikis: function () { oturumBitti(); }
});
document.addEventListener('pointerdown', function ilkDokunus() { sesAc(); document.removeEventListener('pointerdown', ilkDokunus); });
document.addEventListener('visibilitychange', function () {
  if (document.visibilityState !== 'visible' || !token() || !S.veri) return;
  yukle(true);
  setTimeout(izinZorla, 600); // ayarlardan izin açıp dönünce ekran kendini günceller
});
/** İzinler tamamlanmadıysa ekranı açık tutar; durum değiştiyse yeniler. */
/* --- Ortak ilk şifre (1234) ile girdiyse kendi şifresini belirlemesi zorunlu --- */
function sifreGerekli() { return !!(S.veri && S.veri.kurye && S.veri.kurye.sifreDegis); }
function sifreEkrani() {
  modalAc('<div class="alarm sifre-zorunlu" data-zorunlu="1"><div class="zil" style="background:var(--sari-acik);color:var(--ana);animation:none">' + IK.kilit + '</div>' +
    '<h2>Kendi şifreni belirle</h2><p class="soluk">1234 herkesin ilk şifresi. Hesabını korumak için sadece senin bildiğin 4-6 rakamlı bir şifre seç.</p>' +
    '<form id="fYeniPin" novalidate style="text-align:left"><label for="ypBir">Yeni şifre</label><input id="ypBir" type="password" inputmode="numeric" maxlength="6" autocomplete="new-password" placeholder="4-6 rakam">' +
    '<label for="ypIki">Yeni şifre (tekrar)</label><input id="ypIki" type="password" inputmode="numeric" maxlength="6" autocomplete="new-password">' +
    '<button class="btn mt" type="submit">' + IK.tik + 'Şifremi kaydet</button><div id="ypHata"></div></form></div>', { kapatma: true, alt: false });
  document.getElementById('fYeniPin').addEventListener('submit', function (e) {
    e.preventDefault();
    var a = val('ypBir'), b2 = val('ypIki'), el = document.getElementById('ypHata');
    if (!/^\d{4,6}$/.test(a)) { hataGoster(el, new Error('Şifre 4-6 rakamdan oluşmalı.')); return; }
    if (a === '1234') { hataGoster(el, new Error('1234 dışında bir şifre seç.')); return; }
    if (a !== b2) { hataGoster(el, new Error('İki şifre aynı değil.')); return; }
    var bitti = mesgul(e.target.querySelector('button'), 'Kaydediliyor…');
    api('kuryeYeniSifre', token(), a).then(function () {
      S.veri.kurye.sifreDegis = false; modalKapat(); bildir('Şifren kaydedildi. Bundan sonra bu şifreyle gireceksin.', null, null, 5000);
      setTimeout(function () { if (izinGerekli()) izinEkrani(); else alarmKontrol(); }, 600);
    }).catch(function (er) { bitti(); if (!hataIsle(er, false)) hataGoster(el, er); });
  });
}
function izinZorla() {
  if (!S.veri || S.veri.bekliyor) return;
  if (sifreGerekli()) { if (!document.querySelector('#modalIc .sifre-zorunlu')) { if (modalAcik()) modalKapat(); sifreEkrani(); } return; }
  var acikIzin = !!document.querySelector('#modalIc .alarm.izin');
  if (acikIzin) { if (JSON.stringify(izinAdimlari()) !== S.izinImza) izinEkrani(); return; }
  if (izinGerekli() && !modalAcik()) izinEkrani();
}
setInterval(function () {
  if (!S.veri || S.veri.bekliyor) return;
  tazele();
  if ((S.sekme === 'ana' || S.sekme === 'vardiya') && !modalAcik()) sekmeCiz();
  izinZorla();
  alarmKontrol();
  konumTakip();
  if (Date.now() - S.sonYukleme > (S.veri.acik ? 60000 : 120000) && document.visibilityState === 'visible') yukle(true);
}, 15000);
yukle();
