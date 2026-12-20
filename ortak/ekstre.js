/* Akıllı Kurye – işletme haftalık ekstresi: ödeme görseli (PNG) ve paylaşma.
 * Hem yönetim panelinde hem işletmenin girişsiz açtığı /isletme/ sayfasında kullanılır.
 * d: isletmeEkstre sonucu { restoran, bas, bit, firma, odemeBilgi, hesap:{…, kuryeler, gunler}, tahsilat } */
function ekstreTl(n) { return (Math.round((+n || 0) * 100) / 100).toLocaleString('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' ₺'; }
function ekstreSaat(dk) { dk = Math.round(+dk || 0); var s = Math.floor(dk / 60), d = dk % 60; return s + ' sa' + (d ? ' ' + d + ' dk' : ''); }
function ekstreTarih(t) { return t.slice(8, 10) + '.' + t.slice(5, 7) + '.' + t.slice(0, 4); }

/** Ekstreyi 1080 px genişliğinde bir görsel olarak çizer; canvas döner. */
function ekstreCiz(d) {
  var h = d.hesap, kl = h.kuryeler || [], W = 1080, P = 64, satirY = 58;
  var odemeSatir = d.odemeBilgi ? ekstreSar(d.odemeBilgi, 46) : [];
  var H = 520 + Math.max(1, kl.length) * satirY + 410 + (odemeSatir.length ? 40 + odemeSatir.length * 40 : 0) + 90;
  var c = document.createElement('canvas'); c.width = W; c.height = H;
  var g = c.getContext('2d'), F = '"Sora", system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';
  function yazi(t, x, y, boy, agirlik, renk, hiza) { g.font = (agirlik || 500) + ' ' + boy + 'px ' + F; g.fillStyle = renk || '#1F2937'; g.textAlign = hiza || 'left'; g.fillText(t, x, y); }
  function kisalt(t, max, boy, agirlik) { g.font = (agirlik || 500) + ' ' + boy + 'px ' + F; if (g.measureText(t).width <= max) return t; while (t.length > 1 && g.measureText(t + '…').width > max) t = t.slice(0, -1); return t + '…'; }
  function kutu(x, y, w, hh, r, renk) { g.fillStyle = renk; g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + hh, r); g.arcTo(x + w, y + hh, x, y + hh, r); g.arcTo(x, y + hh, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); g.fill(); }
  g.fillStyle = '#F6F4EE'; g.fillRect(0, 0, W, H);
  // başlık
  g.fillStyle = '#F4C201'; g.fillRect(0, 0, W, 190);
  yazi((d.firma || 'Akıllı Kurye').toLocaleUpperCase('tr'), P, 78, 30, 800, '#12305A');
  yazi('Haftalık kurye hizmeti ekstresi', P, 128, 26, 600, '#12305A');
  yazi(ekstreTarih(d.bas) + ' – ' + ekstreTarih(d.bit), W - P, 78, 28, 800, '#12305A', 'right');
  var al = d.tahsilat && d.tahsilat.durum === 'Alındı';
  kutu(W - P - 250, 104, 250, 46, 23, al ? '#15803D' : '#12305A');
  yazi(al ? 'ÖDEME ALINDI' : 'ÖDEME BEKLENİYOR', W - P - 125, 136, 20, 800, '#fff', 'center');
  var y = 262;
  yazi(kisalt(d.restoran, W - 2 * P, 44, 800), P, y, 44, 800, '#12305A');
  y += 46;
  yazi(kl.length + ' kurye · ' + ekstreSaat(h.sure) + ' çalışma · ' + (h.paket + h.cift) + ' paket' + (h.cift ? ' (' + h.cift + ' çift)' : ''), P, y, 24, 500, '#6B7280');
  // kurye tablosu
  y += 44;
  kutu(P, y, W - 2 * P, 64 + Math.max(1, kl.length) * satirY + 10, 22, '#fff');
  var cx = [P + 28, W - P - 420, W - P - 250, W - P - 28];
  yazi('KURYE', cx[0], y + 44, 19, 700, '#6B7280'); yazi('GÜN', cx[1], y + 44, 19, 700, '#6B7280', 'right');
  yazi('SAAT', cx[2], y + 44, 19, 700, '#6B7280', 'right'); yazi('PAKET', cx[3], y + 44, 19, 700, '#6B7280', 'right');
  y += 64;
  if (!kl.length) { yazi('Bu hafta mesai yok.', cx[0], y + 38, 24, 500, '#6B7280'); y += satirY; }
  kl.forEach(function (k, i) {
    if (i) { g.fillStyle = '#ECE8DC'; g.fillRect(P + 24, y, W - 2 * P - 48, 2); }
    yazi(kisalt(k.ad, cx[1] - cx[0] - 90, 25, 600), cx[0], y + 38, 25, 600);
    yazi(String(k.gun), cx[1], y + 38, 25, 600, '#1F2937', 'right');
    yazi(ekstreSaat(k.sure), cx[2], y + 38, 25, 600, '#1F2937', 'right');
    yazi(String(k.paket + k.cift), cx[3], y + 38, 25, 700, '#1F2937', 'right');
    y += satirY;
  });
  y += 40;
  // tutarlar
  kutu(P, y, W - 2 * P, 300, 22, '#fff');
  var sy = y + 58;
  function tutarSatir(ad, aciklama, tutar) {
    yazi(ad, P + 28, sy, 25, 600); if (aciklama) yazi(aciklama, P + 28, sy + 30, 19, 500, '#6B7280');
    yazi(ekstreTl(tutar), W - P - 28, sy, 26, 700, '#1F2937', 'right'); sy += aciklama ? 74 : 56;
  }
  tutarSatir('Çalışma saati', ekstreSaat(h.sure) + ' × ' + ekstreTl(h.saatlik), h.saatTutar);
  tutarSatir('Paket', (h.paket + h.cift) + ' × ' + ekstreTl(h.paketUcret), h.paketTutar);
  g.fillStyle = '#ECE8DC'; g.fillRect(P + 24, sy - 30, W - 2 * P - 48, 2);
  tutarSatir('KDV hariç', '', h.haric);
  tutarSatir('KDV (%' + h.kdvOran + ')', '', h.kdv);
  y += 300 + 26;
  kutu(P, y, W - 2 * P, 110, 22, '#12305A');
  yazi('ÖDENECEK (KDV DAHİL)', P + 32, y + 66, 26, 700, '#FFE58A');
  yazi(ekstreTl(h.dahil), W - P - 32, y + 72, 44, 800, '#fff', 'right');
  y += 110 + 50;
  if (odemeSatir.length) {
    yazi('Ödeme bilgisi', P, y, 22, 700, '#6B7280'); y += 40;
    odemeSatir.forEach(function (s) { yazi(s, P, y, 25, 600, '#1F2937'); y += 40; });
  }
  yazi('Oluşturma: ' + new Date().toLocaleString('tr-TR', { dateStyle: 'short', timeStyle: 'short' }), P, H - 36, 18, 500, '#9CA3AF');
  return c;
}
function ekstreSar(t, n) {
  var out = [];
  String(t).split(/\n/).forEach(function (sat) {
    var w = sat.split(' '), s = '';
    w.forEach(function (x) { if ((s + ' ' + x).trim().length > n && s) { out.push(s); s = x; } else s = (s + ' ' + x).trim(); });
    if (s) out.push(s);
  });
  return out.slice(0, 5);
}
function ekstreDosyaAdi(d) { return 'ekstre-' + String(d.restoran).replace(/[^\wçğıöşüÇĞİÖŞÜ]+/g, '-').replace(/^-|-$/g, '') + '-' + d.bas + '.png'; }
/** Görseli paylaşır (telefonda WhatsApp'a gönderilebilir); paylaşma yoksa indirir. */
function ekstrePaylas(d, metin) {
  var ad = ekstreDosyaAdi(d);
  return (document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve()).then(function () {
    return new Promise(function (res) { ekstreCiz(d).toBlob(res, 'image/png'); });
  }).then(function (blob) {
    var f = null;
    try { f = new File([blob], ad, { type: 'image/png' }); } catch (e) { f = null; }
    if (f && navigator.canShare && navigator.canShare({ files: [f] })) {
      return navigator.share({ files: [f], text: metin || '' }).then(function () { return 'paylasildi'; }, function (e) { if (e && e.name === 'AbortError') return 'vazgecildi'; return ekstreIndir(blob, ad); });
    }
    return ekstreIndir(blob, ad);
  });
}
function ekstreIndir(blob, ad) {
  var u = URL.createObjectURL(blob), a = document.createElement('a');
  a.href = u; a.download = ad; document.body.appendChild(a); a.click();
  setTimeout(function () { URL.revokeObjectURL(u); a.remove(); }, 4000);
  return 'indirildi';
}
