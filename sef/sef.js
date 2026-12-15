/* Akıllı Kurye – şef / genel müdür canlı kadro sayfası (girişsiz, linkteki anahtarla) */
var $app = document.getElementById('app');
var SF = { k: (new URLSearchParams(location.search).get('k') || '').trim(), gun: 0, veri: null, yetki: null };
/* Şef bu sayfayı kendi telefonunda, kurye uygulamasına girişliyken açtıysa vardiya ekleyebilir.
   Linki başkası (ör. işletme sahibi) açarsa sayfa sadece izleme içindir. */
function sefToken() { return depo.al('ak_kurye_token'); }
function yetkiYukle() {
  var t = sefToken();
  if (!t || !SF.k) return;
  api('sefYetki', t, SF.k).then(function (y) { if (y && y.yetkili) { SF.yetki = y; if (SF.veri) ciz(); } }).catch(function () { /* izleme modunda kalır */ });
}
function yukle(sessiz) {
  if (!SF.k) { $app.innerHTML = '<div class="kap"><div class="hata-mesaj">Link eksik. Yöneticinden şef linkini iste.</div></div>'; return; }
  var t = tarihStr(Date.now() + SF.gun * 86400000);
  if (!sessiz && !SF.veri) $app.innerHTML = '<div class="yukleniyor" style="padding-top:32vh"><span class="donuyor"></span></div>';
  api('sefVeri', SF.k, t).then(function (d) { SF.veri = d; ciz(); })
    .catch(function (e) { $app.innerHTML = '<div class="kap"><div class="hata-mesaj">' + esc(hataMetni(e)) + '</div></div>'; });
}
function renk(d) { return /^Mesaide/.test(d) ? 'c-acik' : /^Çıktı/.test(d) ? 'c-onay' : /^Gelmedi|^Gelmeyecek/.test(d) ? 'c-red' : /^Açık|^Uygulamada kayıtlı/.test(d) ? 'c-turuncu' : 'c-pasif'; }
function ciz() {
  var d = SF.veri;
  var h = '<header class="s-bas"><div class="ic">' + logoHtml(d.gm ? 'GENEL MÜDÜR EKRANI' : 'ŞEF EKRANI') + '<button class="ikon-btn" data-is="yenile" aria-label="Yenile">' + IK.yenile + '</button></div></header><div class="s-govde">';
  h += demoBant('Bu sayfa girişsiz açılır; şef sadece kendi restoranının kadrosunu görür.');
  h += '<div class="gun-secim"><div class="sekme">' + [[-1, 'Dün'], [0, 'Bugün'], [1, 'Yarın']].map(function (x) {
    return '<button data-is="gun" data-g="' + x[0] + '" class="' + (SF.gun === x[0] ? 'aktif' : '') + '">' + x[1] + '</button>';
  }).join('') + '</div><select id="sfGun" aria-label="Başka gün"' + (SF.gun > 1 ? ' class="aktif"' : '') + '><option value="">Başka gün</option>' + [2, 3, 4, 5, 6].map(function (n) {
    var t = tarihStr(Date.now() + n * 86400000);
    return '<option value="' + n + '"' + (SF.gun === n ? ' selected' : '') + '>' + esc(tarihUzun(t)) + '</option>';
  }).join('') + '</select></div>';
  if (SF.yetki) h += '<div class="sef-yetki">' + IK.kalem + '<span><b>' + esc(SF.yetki.sef) + '</b>, şef olarak ' + esc(SF.yetki.restoran) + ' için vardiya ekleyebilirsin.</span>' +
    '<a class="metin-btn" href="../kurye/">Uygulamaya dön</a></div>';
  h += '<p class="donem">' + esc(tarihUzun(d.tarih)) + ' · ' + esc(saatStr(d.zaman)) + ' itibarıyla</p>';
  d.restoranlar.forEach(function (r) {
    var gel = r.vardiyalar.filter(function (v) { return /^Mesaide|^Çıktı/.test(v.durum); }).length;
    h += '<div class="s-kart"><h2>' + esc(r.ad) + '</h2>' + (r.adres ? '<div class="adres">' + esc(r.adres) + '</div>' : '') + (r.sef ? '<div class="adres">Şef: <b>' + esc(r.sef) + '</b></div>' : '') +
      '<div class="eksik"><span class="chip c-pasif">' + r.vardiyalar.length + ' vardiya</span><span class="chip c-acik">' + gel + ' kurye geldi</span>' +
      r.eksik.map(function (e) { return '<span class="chip c-red">' + e.bas + '–' + e.bit + ' eksik (' + e.var + '/' + e.gerek + ')</span>'; }).join('') + '</div>';
    var yetkili = SF.yetki && SF.yetki.restoranId === r.id, ileri = d.tarih >= d.bugun;
    if (yetkili && ileri) h += '<div class="s-ekle"><button class="btn sari" data-is="vEkle">' + IK.arti + 'Vardiya ekle</button></div>';
    if (!r.vardiyalar.length) h += '<div class="s-satir"><span class="soluk">Bu gün için vardiya yok.</span></div>';
    r.vardiyalar.forEach(function (v) {
      h += '<div class="s-satir"><div class="sa">' + v.bas + '–' + v.bit + '</div><div class="ad"><b>' + esc(v.kurye || 'Açık vardiya') + (v.yerine ? ' <span class="chip c-acik">Yerine</span>' : '') + (v.sef ? ' <span class="chip c-turuncu">Şef</span>' : '') + '</b>' +
        '<small><span class="chip ' + renk(v.durum) + '">' + esc(v.durum) + '</span>' + (v.sefEkledi ? ' <span class="chip c-pasif">Şef ekledi</span>' : '') + '</small></div>' +
        (yetkili && ileri && v.sefEkledi ? '<button class="metin-btn kirmizi" data-is="vSil" data-id="' + esc(v.id) + '">Sil</button>' : '') +
        (v.tel ? '<a class="ikon-btn" href="' + esc(telLink(v.tel)) + '" aria-label="' + esc(v.kurye) + ' ara">' + IK.tel + '</a>' : '') + '</div>';
    });
    h += '</div>';
  });
  h += '<p class="not-kucuk" style="text-align:center">' + esc(d.firma) + ' · sayfa her dakika kendini yeniler</p></div>';
  $app.innerHTML = h;
  var sg = document.getElementById('sfGun');
  if (sg) sg.addEventListener('change', function () { if (sg.value) { SF.gun = +sg.value; SF.veri = null; yukle(); } });
}

/* ---- Şef vardiya ekleme ---- */
var SAAT_HAZIR = [['11:00', '21:00'], ['12:00', '22:00'], ['12:00', '00:00'], ['16:00', '02:00'], ['18:00', '02:00']];
function vEkleAc() {
  var y = SF.yetki; if (!y) return;
  var gunler = []; for (var n = 0; n <= y.gun; n++) gunler.push(tarihStr(Date.now() + n * 86400000));
  var secili = SF.veri && SF.veri.tarih >= SF.veri.bugun ? SF.veri.tarih : gunler[0];
  var ekip = y.kuryeler.filter(function (k) { return k.ekip; });
  SF.ek = { kuryeId: '', hepsi: !ekip.length, ara: '' };
  modalAc('<h2>Vardiya ekle · ' + esc(y.restoran) + '</h2><form id="fV" novalidate>' +
    '<label for="vTarih">Gün</label><select id="vTarih">' + gunler.map(function (t) { return '<option value="' + t + '"' + (t === secili ? ' selected' : '') + '>' + esc(tarihUzun(t)) + '</option>'; }).join('') + '</select>' +
    '<div class="iki"><div><label for="vBas">Başlangıç</label><input id="vBas" type="time" value="11:00" required></div><div><label for="vBit">Bitiş</label><input id="vBit" type="time" value="21:00" required></div></div>' +
    '<div class="hazir-saat">' + SAAT_HAZIR.map(function (s) { return '<button type="button" class="chip c-pasif" data-is="vSaat" data-b="' + s[0] + '" data-e="' + s[1] + '">' + s[0] + '–' + s[1] + '</button>'; }).join('') + '</div>' +
    '<label for="vAra">Kurye</label><input id="vAra" type="search" placeholder="Kurye ara" autocomplete="off">' +
    '<div id="vListe" class="v-liste"></div>' +
    '<label for="vAd">Listede yoksa adını soyadını yaz</label><input id="vAd" maxlength="60" autocomplete="off" placeholder="Örn. Mehmet Yıldız">' +
    '<p class="not-kucuk" style="margin-top:4px">Yazdığın kişi uygulamada kayıtlı olmadığı için yöneticin onu kurye olarak ekleyip vardiyaya bağlar.</p>' +
    '<label for="vNot">Not <span class="soluk" style="font-weight:500">(isteğe bağlı)</span></label><input id="vNot" maxlength="150">' +
    '<div id="vHata"></div><button class="btn mt" type="submit">' + IK.tik + 'Vardiyayı ekle</button></form>', { genis: true });
  vListeCiz();
  document.getElementById('vAra').addEventListener('input', function (e) { SF.ek.ara = e.target.value; vListeCiz(); });
  document.getElementById('vAd').addEventListener('input', function (e) { if (e.target.value.trim()) { SF.ek.kuryeId = ''; vListeCiz(); } });
  document.getElementById('fV').addEventListener('submit', function (e) {
    e.preventDefault();
    var ad = document.getElementById('vAd').value.trim(), f = { tarih: document.getElementById('vTarih').value, bas: document.getElementById('vBas').value,
      bit: document.getElementById('vBit').value, not: document.getElementById('vNot').value };
    if (SF.ek.kuryeId) f.kuryeId = SF.ek.kuryeId; else f.ad = ad;
    if (!f.kuryeId && ad.length < 3) { hataGoster(document.getElementById('vHata'), new Error('Kuryeyi listeden seç ya da adını soyadını yaz.')); return; }
    var bitti = mesgul(e.target.querySelector('button[type=submit]'), 'Ekleniyor…');
    api('sefVardiyaEkle', sefToken(), SF.k, f).then(function (v) {
      modalKapat(); bildir(v.kurye + ' · ' + tarihUzun(v.tarih) + ' ' + v.bas + '–' + v.bit + ' vardiyası eklendi.', null, null, 5000);
      var fark = Math.round((Date.UTC(+v.tarih.slice(0, 4), +v.tarih.slice(5, 7) - 1, +v.tarih.slice(8, 10)) - Date.UTC(+SF.veri.bugun.slice(0, 4), +SF.veri.bugun.slice(5, 7) - 1, +SF.veri.bugun.slice(8, 10))) / 86400000);
      SF.gun = fark; SF.veri = null; yukle();
    }).catch(function (er) { bitti(); hataGoster(document.getElementById('vHata'), er); });
  });
}
function vListeCiz() {
  var el = document.getElementById('vListe'), y = SF.yetki; if (!el || !y) return;
  var q = String(SF.ek.ara || '').toLocaleLowerCase('tr').trim(), ekip = y.kuryeler.filter(function (k) { return k.ekip; });
  var l = y.kuryeler.filter(function (k) { return (q ? k.ad.toLocaleLowerCase('tr').indexOf(q) >= 0 : (SF.ek.hepsi || k.ekip)); });
  var h = '';
  if (!q) h += '<div class="v-bas"><b>' + (SF.ek.hepsi ? 'Tüm kuryeler' : 'Ekibin') + '</b>' + (ekip.length ? '<button type="button" class="metin-btn" data-is="vHepsi">' +
    (SF.ek.hepsi ? 'Sadece ekibimi göster' : 'Tüm kuryeleri göster') + '</button>' : '<span class="soluk">Ekibinde kurye yok, herkes listede</span>') + '</div>';
  h += l.slice(0, 80).map(function (k) {
    return '<button type="button" class="v-kurye' + (SF.ek.kuryeId === k.id ? ' secili' : '') + '" data-is="vSec" data-id="' + esc(k.id) + '"><span class="av">' + esc(basHarf(k.ad)) + '</span><span class="g"><b>' + esc(k.ad) + '</b><small>' +
      esc([k.tip, k.ekip ? 'ekibinde' : k.restoran].filter(Boolean).join(' · ')) + '</small></span>' + (SF.ek.kuryeId === k.id ? IK.tik : '') + '</button>';
  }).join('');
  if (!l.length) h += '<p class="soluk" style="padding:10px">Bulunamadı. Aşağıya adını yazarak ekleyebilirsin.</p>';
  if (l.length > 80) h += '<p class="not-kucuk" style="padding:6px 10px">' + (l.length - 80) + ' kurye daha var; adını yazarak ara.</p>';
  el.innerHTML = h;
}
function basHarf(ad) { return String(ad || '').split(/\s+/).filter(Boolean).slice(0, 2).map(function (p) { return p.charAt(0); }).join('').toLocaleUpperCase('tr'); }
eylemleriBagla({
  yenile: function () { yukle(true); },
  gun: function (el) { SF.gun = +el.getAttribute('data-g'); SF.veri = null; yukle(); },
  modalKapat: modalKapat,
  vEkle: vEkleAc,
  vSaat: function (el) { document.getElementById('vBas').value = el.getAttribute('data-b'); document.getElementById('vBit').value = el.getAttribute('data-e'); },
  vHepsi: function () { SF.ek.hepsi = !SF.ek.hepsi; vListeCiz(); },
  vSec: function (el) { var id = el.getAttribute('data-id'); SF.ek.kuryeId = SF.ek.kuryeId === id ? '' : id; if (SF.ek.kuryeId) document.getElementById('vAd').value = ''; vListeCiz(); },
  vSil: function (el) {
    if (el.getAttribute('data-onay') !== '1') { el.setAttribute('data-onay', '1'); el.textContent = 'Emin misin?'; setTimeout(function () { el.removeAttribute('data-onay'); el.textContent = 'Sil'; }, 4000); return; }
    var bitti = mesgul(el, '');
    api('sefVardiyaSil', sefToken(), SF.k, el.getAttribute('data-id')).then(function () { bildir('Vardiya silindi.'); yukle(true); })
      .catch(function (e) { bitti(); bildir(hataMetni(e)); });
  }
});
setInterval(function () { if (document.visibilityState === 'visible' && !modalAcik()) yukle(true); }, 60000);
yukle();
yetkiYukle();
