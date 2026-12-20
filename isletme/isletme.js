/* Akıllı Kurye – işletmenin haftalık kurye hizmeti ekstresi (girişsiz, linkteki anahtarla) */
var $app = document.getElementById('app');
var q = new URLSearchParams(location.search);
var E = { k: (q.get('k') || '').trim(), h: (q.get('h') || '').trim(), veri: null };
function tlE(n) { return ekstreTl(n); }
function yukle() {
  if (!E.k) { $app.innerHTML = '<div class="kap"><div class="hata-mesaj">Link eksik. Size gönderilen linki açın.</div></div>'; return; }
  $app.innerHTML = '<div class="yukleniyor" style="padding-top:32vh"><span class="donuyor"></span></div>';
  api('isletmeEkstre', E.k, E.h).then(function (d) { E.veri = d; E.h = d.bas; ciz(); })
    .catch(function (e) { $app.innerHTML = '<div class="kap"><div class="hata-mesaj">' + esc(hataMetni(e)) + '</div></div>'; });
}
function ciz() {
  var d = E.veri, h = d.hesap, al = d.tahsilat.durum === 'Alındı', kl = h.kuryeler || [], gl = h.gunler || [];
  var s = '<header class="e-bas"><div class="ic">' + logoHtml('KURYE HİZMETİ EKSTRESİ') + '</div></header><div class="e-govde">';
  s += '<h1>' + esc(d.restoran) + '</h1><p class="e-alt">Haftalık kurye hizmeti ekstresi</p>';
  s += '<div class="e-hafta"><select id="eHafta" aria-label="Hafta">' + d.haftalar.map(function (b) {
    return '<option value="' + b + '"' + (b === d.bas ? ' selected' : '') + '>' + ekstreTarih(b) + ' – ' + ekstreTarih(gunEkle(b, 6)) + '</option>';
  }).join('') + '</select></div>';
  s += '<div class="e-durum">' + (al ? '<span class="chip c-onay">Ödeme alındı' + (d.tahsilat.alinma ? ' · ' + esc(d.tahsilat.alinma.slice(0, 10).split('-').reverse().join('.')) : '') + '</span>' : '<span class="chip c-bekliyor">Ödeme bekleniyor</span>') +
    (h.bekleyen ? '<span class="chip c-turuncu">' + h.bekleyen + ' mesai henüz kesinleşmedi</span>' : '') + '</div>';
  if (h.ucretYok) s += '<div class="oneri">Bu hafta için tutar henüz hesaplanmadı.</div>';
  s += '<div class="e-kart"><h2>Tutar</h2><dl class="e-tutar">' +
    '<dt>Çalışma<small>' + ekstreSaat(h.sure) + ' × ' + tlE(h.saatlik) + '</small></dt><dd>' + tlE(h.saatTutar) + '</dd>' +
    '<dt>Paket<small>' + (h.paket + h.cift) + ' paket × ' + tlE(h.paketUcret) + (h.cift ? ' (' + h.cift + ' çift dahil)' : '') + '</small></dt><dd>' + tlE(h.paketTutar) + '</dd>' +
    '<dt class="cizgi">KDV hariç</dt><dd class="cizgi">' + tlE(h.haric) + '</dd><dt>KDV (%' + h.kdvOran + ')</dt><dd>' + tlE(h.kdv) + '</dd></dl>' +
    '<div class="e-toplam"><span>ÖDENECEK (KDV DAHİL)</span><b>' + tlE(h.dahil) + '</b></div></div>';
  s += '<button class="btn sari" data-is="gorsel" style="width:100%;margin-bottom:14px">' + IK.indir + 'Ödeme görselini indir / paylaş</button>';
  s += '<div class="e-kart"><h2>Kuryeler</h2>' + (kl.length ? '<table class="e-tablo"><thead><tr><th>Kurye</th><th class="s">Gün</th><th class="s">Saat</th><th class="s">Paket</th></tr></thead><tbody>' +
    kl.map(function (k) { return '<tr><td>' + esc(k.ad) + '</td><td class="s">' + k.gun + '</td><td class="s">' + ekstreSaat(k.sure) + '</td><td class="s">' + (k.paket + k.cift) + '</td></tr>'; }).join('') +
    '</tbody><tfoot><tr><td>Toplam</td><td class="s"></td><td class="s">' + ekstreSaat(h.sure) + '</td><td class="s">' + (h.paket + h.cift) + '</td></tr></tfoot></table>' : '<p class="e-alt" style="padding:0 16px">Bu hafta mesai yok.</p>') + '</div>';
  if (gl.length) s += '<div class="e-kart"><h2>Gün gün</h2><table class="e-tablo"><thead><tr><th>Gün</th><th class="s">Kurye</th><th class="s">Saat</th><th class="s">Paket</th></tr></thead><tbody>' +
    gl.map(function (g) { return '<tr><td>' + ekstreTarih(g.t).slice(0, 5) + ' ' + GUN_K[haftaGunu(g.t)] + '</td><td class="s">' + g.kurye + '</td><td class="s">' + ekstreSaat(g.sure) + '</td><td class="s">' + (g.paket + g.cift) + '</td></tr>'; }).join('') + '</tbody></table></div>';
  if (d.odemeBilgi) s += '<div class="e-kart"><h2>Ödeme bilgisi</h2><div class="e-odeme">' + esc(d.odemeBilgi) + '</div></div>';
  s += '<p class="e-not">' + esc(d.firma || 'Akıllı Kurye') + (d.destek ? ' · ' + esc(telGoster(d.destek)) : '') + '</p></div>';
  $app.innerHTML = s;
  document.getElementById('eHafta').addEventListener('change', function (e) { E.h = e.target.value; yukle(); });
}
eylemleriBagla({
  gorsel: function (el) {
    var b = mesgul(el, 'Hazırlanıyor');
    ekstrePaylas(E.veri, E.veri.restoran + ' kurye hizmeti ' + ekstreTarih(E.veri.bas) + ' – ' + ekstreTarih(E.veri.bit)).then(function (s) { b(); if (s === 'indirildi') bildir('Görsel indirildi.'); })
      .catch(function (e) { b(); bildir(hataMetni(e)); });
  }
});
yukle();
