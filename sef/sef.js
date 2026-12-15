/* Akıllı Kurye – şef / genel müdür canlı kadro sayfası (girişsiz, linkteki anahtarla) */
var $app = document.getElementById('app');
var SF = { k: (new URLSearchParams(location.search).get('k') || '').trim(), gun: 0, veri: null };
function yukle(sessiz) {
  if (!SF.k) { $app.innerHTML = '<div class="kap"><div class="hata-mesaj">Link eksik. Yöneticinden şef linkini iste.</div></div>'; return; }
  var t = tarihStr(Date.now() + SF.gun * 86400000);
  if (!sessiz && !SF.veri) $app.innerHTML = '<div class="yukleniyor" style="padding-top:32vh"><span class="donuyor"></span></div>';
  api('sefVeri', SF.k, t).then(function (d) { SF.veri = d; ciz(); })
    .catch(function (e) { $app.innerHTML = '<div class="kap"><div class="hata-mesaj">' + esc(hataMetni(e)) + '</div></div>'; });
}
function renk(d) { return /^Mesaide/.test(d) ? 'c-acik' : /^Çıktı/.test(d) ? 'c-onay' : /^Gelmedi|^Gelmeyecek/.test(d) ? 'c-red' : /^Açık/.test(d) ? 'c-turuncu' : 'c-pasif'; }
function ciz() {
  var d = SF.veri;
  var h = '<header class="s-bas"><div class="ic">' + logoHtml(d.gm ? 'GENEL MÜDÜR EKRANI' : 'ŞEF EKRANI') + '<button class="ikon-btn" data-is="yenile" aria-label="Yenile">' + IK.yenile + '</button></div></header><div class="s-govde">';
  h += demoBant('Bu sayfa girişsiz açılır; şef sadece kendi restoranının kadrosunu görür.');
  h += '<div class="sekme" style="max-width:420px">' + [[-1, 'Dün'], [0, 'Bugün'], [1, 'Yarın']].map(function (x) {
    return '<button data-is="gun" data-g="' + x[0] + '" class="' + (SF.gun === x[0] ? 'aktif' : '') + '">' + x[1] + '</button>';
  }).join('') + '</div>';
  h += '<p class="donem">' + esc(tarihUzun(d.tarih)) + ' · ' + esc(saatStr(d.zaman)) + ' itibarıyla</p>';
  d.restoranlar.forEach(function (r) {
    var gel = r.vardiyalar.filter(function (v) { return /^Mesaide|^Çıktı/.test(v.durum); }).length;
    h += '<div class="s-kart"><h2>' + esc(r.ad) + '</h2>' + (r.adres ? '<div class="adres">' + esc(r.adres) + '</div>' : '') + (r.sef ? '<div class="adres">Şef: <b>' + esc(r.sef) + '</b></div>' : '') +
      '<div class="eksik"><span class="chip c-pasif">' + r.vardiyalar.length + ' vardiya</span><span class="chip c-acik">' + gel + ' kurye geldi</span>' +
      r.eksik.map(function (e) { return '<span class="chip c-red">' + e.bas + '–' + e.bit + ' eksik (' + e.var + '/' + e.gerek + ')</span>'; }).join('') + '</div>';
    if (!r.vardiyalar.length) h += '<div class="s-satir"><span class="soluk">Bu gün için vardiya yok.</span></div>';
    r.vardiyalar.forEach(function (v) {
      h += '<div class="s-satir"><div class="sa">' + v.bas + '–' + v.bit + '</div><div class="ad"><b>' + esc(v.kurye || 'Açık vardiya') + (v.yerine ? ' <span class="chip c-acik">Yerine</span>' : '') + (v.sef ? ' <span class="chip c-turuncu">Şef</span>' : '') + '</b>' +
        '<small><span class="chip ' + renk(v.durum) + '">' + esc(v.durum) + '</span></small></div>' +
        (v.tel ? '<a class="ikon-btn" href="' + esc(telLink(v.tel)) + '" aria-label="' + esc(v.kurye) + ' ara">' + IK.tel + '</a>' : '') + '</div>';
    });
    h += '</div>';
  });
  h += '<p class="not-kucuk" style="text-align:center">' + esc(d.firma) + ' · sayfa her dakika kendini yeniler</p></div>';
  $app.innerHTML = h;
}
eylemleriBagla({ yenile: function () { yukle(true); }, gun: function (el) { SF.gun = +el.getAttribute('data-g'); SF.veri = null; yukle(); }, modalKapat: modalKapat });
setInterval(function () { if (document.visibilityState === 'visible') yukle(true); }, 60000);
yukle();
