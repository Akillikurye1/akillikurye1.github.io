/* Akıllı Kurye – ortak yardımcılar (kurye uygulaması ve yönetim paneli) */
var AK = {
  API: 'https://script.google.com/macros/s/AKfycbxR0TxloghGuDqDh5MJa5vK54RVHneceL1-Ysrpr0u8Eom39rUBLi9NIF4vxMcUC06j/exec', // Apps Script web uygulaması adresi
  SURUM: '1.0'
};
AK.DEMO = false;

var hafiza = {};
var depo = {
  al: function (k) { try { return window.localStorage.getItem(k); } catch (e) { return hafiza[k] || null; } },
  koy: function (k, v) { try { window.localStorage.setItem(k, v); } catch (e) { hafiza[k] = v; } },
  sil: function (k) { try { window.localStorage.removeItem(k); } catch (e) { delete hafiza[k]; } }
};

/** Sunucu çağrısı. Önizleme modunda aynı işlemler bu cihazda çalışır. */
function api(fn) {
  var args = Array.prototype.slice.call(arguments, 1);
  if (AK.DEMO) {
    return new Promise(function (res, rej) {
      setTimeout(function () {
        try { res(AK_DEMO.cagir(fn, args)); } catch (e) { rej(e); }
      }, 160);
    });
  }
  if (!AK.API) return Promise.reject(new Error('Sistem kuruluyor, birazdan tekrar dene.'));
  return fetch(AK.API, {
    method: 'POST',
    headers: { 'Content-Type': 'text/plain;charset=utf-8' },
    body: JSON.stringify({ fn: fn, args: args }),
    redirect: 'follow'
  }).then(function (r) {
    if (!r.ok) throw new Error('Sunucuya ulaşılamadı (' + r.status + '). Biraz sonra tekrar dene.');
    return r.text();
  }).then(function (t) {
    var j;
    try { j = JSON.parse(t); } catch (e) { throw new Error('Sistem güncelleniyor, birkaç dakika sonra tekrar dene.'); }
    if (!j || !j.ok) throw new Error((j && j.hata) || 'Bir hata oluştu, tekrar dene.');
    return j.veri;
  }, function (e) {
    if (e && e.name === 'TypeError') throw new Error('İnternet bağlantını kontrol et.');
    throw e;
  });
}

function hataMetni(e) {
  var m = (e && e.message) ? e.message : String(e || '');
  m = m.replace(/^(Exception|Error|Hata):\s*/i, '');
  m = m.replace(/^(UZAK|KONUM)\|/, '');
  return m || 'Bir hata oluştu, tekrar dene.';
}
function oturumHatasi(e) { return hataMetni(e) === 'OTURUM'; }
function esc(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
    return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
  });
}
function tl(n) {
  n = Math.round((Number(n) || 0) * 100) / 100;
  return n.toLocaleString('tr-TR', { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 }) + ' TL';
}
function sayiF(n) { return (Number(n) || 0).toLocaleString('tr-TR'); }
function sureF(dk) {
  dk = Math.max(0, Math.round(dk || 0));
  var s = Math.floor(dk / 60), d = dk % 60;
  return s ? (s + ' sa' + (d ? ' ' + d + ' dk' : '')) : (d + ' dk');
}
function saatH(dk) { return (Math.round((dk || 0) / 60 * 100) / 100).toLocaleString('tr-TR') + ' sa'; }
function saatF(dk) { return (Math.round((dk || 0) / 6) / 10).toLocaleString('tr-TR') + ' sa'; }

/* Tarihler (Türkiye saati, UTC+3) */
var TR = 3 * 3600000;
function iki(n) { return (n < 10 ? '0' : '') + n; }
function tarihStr(ms) { var d = new Date((ms === undefined ? Date.now() : ms) + TR); return d.getUTCFullYear() + '-' + iki(d.getUTCMonth() + 1) + '-' + iki(d.getUTCDate()); }
function saatStr(ms) { var d = new Date(ms + TR); return iki(d.getUTCHours()) + ':' + iki(d.getUTCMinutes()); }
function tarihMs(t, saat) { var p = String(t).split('-'), s = String(saat || '12:00').split(':'); return Date.UTC(+p[0], +p[1] - 1, +p[2], +s[0], +s[1]) - TR; }
function gunEkle(t, n) { return tarihStr(tarihMs(t) + n * 86400000); }
function haftaBasi(t) { var g = (new Date(tarihMs(t) + TR).getUTCDay() + 6) % 7; return gunEkle(t, -g); }
var AYLAR = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'];
var GUNLER = ['Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi', 'Pazar'];
var GUN_K = ['Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt', 'Paz'];
function haftaGunu(t) { return (new Date(tarihMs(t) + TR).getUTCDay() + 6) % 7; }
function tarihGoster(t) { var p = String(t || '').split('-'); return p.length === 3 ? +p[2] + ' ' + AYLAR[+p[1] - 1] : ''; }
function tarihUzun(t) {
  var b = tarihStr(), on = { 0: 'Bugün', 1: 'Yarın', '-1': 'Dün' }[Math.round((tarihMs(t) - tarihMs(b)) / 86400000)];
  return (on ? on + ', ' : '') + tarihGoster(t) + ' ' + GUNLER[haftaGunu(t)];
}
function kalanF(ms) {
  var dk = Math.max(1, Math.ceil(ms / 60000));
  if (dk < 60) return dk + ' dk';
  var s = Math.floor(dk / 60), d = dk % 60;
  if (s < 24) return s + ' sa' + (d ? ' ' + d + ' dk' : '');
  return Math.round(dk / 1440) + ' gün';
}
/** Hazır tarih aralıkları */
function hazirAralik(tur) {
  var b = tarihStr(), hb = haftaBasi(b), p = b.split('-'), y = +p[0], a = +p[1];
  function ay(yy, aa) { if (aa < 1) { aa += 12; yy--; } return yy + '-' + iki(aa) + '-01'; }
  switch (tur) {
    case 'dun': return { bas: gunEkle(b, -1), bit: gunEkle(b, -1) };
    case 'buhafta': return { bas: hb, bit: b };
    case 'gecenhafta': return { bas: gunEkle(hb, -7), bit: gunEkle(hb, -1) };
    case 'buay': return { bas: ay(y, a), bit: b };
    case 'gecenay': return { bas: ay(y, a - 1), bit: gunEkle(ay(y, a), -1) };
    case 'son30': return { bas: gunEkle(b, -29), bit: b };
    default: return { bas: b, bit: b };
  }
}
var ARALIKLAR = [['bugun', 'Bugün'], ['dun', 'Dün'], ['buhafta', 'Bu hafta'], ['gecenhafta', 'Geçen hafta'], ['buay', 'Bu ay'], ['gecenay', 'Geçen ay'], ['ozel', 'Tarih seç']];
function aralikMetni(bas, bit) { return bas === bit ? tarihUzun(bas) : tarihGoster(bas) + ' – ' + tarihGoster(bit); }

function telGoster(t) { var d = String(t || '').replace(/\D/g, ''); return d.length === 11 ? d.slice(0, 4) + ' ' + d.slice(4, 7) + ' ' + d.slice(7, 9) + ' ' + d.slice(9) : (t || ''); }
function telLink(t) { var d = String(t || '').replace(/\D/g, ''); return d ? 'tel:' + (/^0\d{10}$/.test(d) ? '+90' + d.slice(1) : d) : ''; }
function waLink(t, metin) { var d = String(t || '').replace(/\D/g, ''); if (/^0\d{10}$/.test(d)) d = '90' + d.slice(1); return 'https://wa.me/' + d + (metin ? '?text=' + encodeURIComponent(metin) : ''); }
function basHarfler(ad) { return String(ad || '?').split(' ').filter(function (x) { return x; }).slice(0, 2).map(function (x) { return x.charAt(0); }).join('').toLocaleUpperCase('tr'); }
var RENKLER = ['#12305A', '#E8650A', '#0E7490', '#7C3AED', '#BE185D', '#15803D', '#B45309', '#4338CA'];
function kuryeRengi(id) { var h = 0; String(id).split('').forEach(function (c) { h = (h * 31 + c.charCodeAt(0)) >>> 0; }); return RENKLER[h % RENKLER.length]; }

/* Bildirim, modal, düğme meşgul */
function bildir(m, eylem, fn, sure) {
  var b = document.getElementById('bildirim');
  b.innerHTML = '<span>' + esc(m) + '</span>' + (eylem ? '<button type="button">' + esc(eylem) + '</button>' : '');
  b.classList.remove('gizli');
  if (eylem) b.querySelector('button').onclick = function () { b.classList.add('gizli'); fn(); };
  clearTimeout(bildir.t);
  bildir.t = setTimeout(function () { b.classList.add('gizli'); }, sure || (eylem ? 8000 : 3200));
}
function modalAc(html, secenek) {
  secenek = secenek || {};
  var m = document.getElementById('modal'), ic = document.getElementById('modalIc');
  ic.className = 'modal-kutu' + (secenek.genis ? ' genis' : '');
  m.className = 'modal' + (secenek.alt === false ? '' : ' alt-sayfa');
  ic.innerHTML = (secenek.kapatma ? '' : '<button class="modal-kapat" type="button" data-is="modalKapat" aria-label="Kapat">' + IK.x + '</button>') + html;
  document.body.style.overflow = 'hidden';
  var ilk = ic.querySelector('input:not([type=hidden]):not([type=checkbox]),select,textarea');
  if (ilk && window.innerWidth > 640) setTimeout(function () { ilk.focus(); }, 60);
}
function modalKapat() { document.getElementById('modal').className = 'modal gizli'; document.getElementById('modalIc').innerHTML = ''; document.body.style.overflow = ''; }
function modalAcik() { return !document.getElementById('modal').classList.contains('gizli'); }
document.addEventListener('DOMContentLoaded', function () {
  document.getElementById('modal').addEventListener('click', function (e) { if (e.target.id === 'modal' && !document.querySelector('#modalIc [data-zorunlu]')) modalKapat(); });
});
function hataGoster(el, e) { if (el) el.innerHTML = '<div class="hata-mesaj">' + esc(hataMetni(e)) + '</div>'; else bildir(hataMetni(e)); }
function mesgul(btn, yazi) {
  if (!btn) return function () {};
  var eski = btn.innerHTML; btn.disabled = true; btn.innerHTML = '<span class="donuyor"></span> ' + esc(yazi || '');
  return function () { if (document.body.contains(btn)) { btn.disabled = false; btn.innerHTML = eski; } };
}
function logoHtml(alt) {
  return '<div class="logo"><img src="../ortak/isaret.png" alt="" width="44" height="44"><div><b>AKILLI KURYE</b>' + (alt ? '<small>' + esc(alt) + '</small>' : '') + '</div></div>';
}
function demoBant(metin) {
  return AK.DEMO ? '<div class="demo-bant"><b>Önizleme</b> ' + metin + '</div>' : '';
}
/** Tıklamaları data-is="ad" ile tek yerden yönet */
function eylemleriBagla(tablo) {
  document.addEventListener('click', function (e) {
    var el = e.target.closest('[data-is]');
    if (!el || el.disabled) return;
    var f = tablo[el.getAttribute('data-is')];
    if (f) { if (el.tagName === 'A' && !el.getAttribute('href')) e.preventDefault(); f(el, e); }
  });
}

/** Gerektiğinde ek betik yükler (ör. Excel okuyucu) */
var yuklenenBetik = {};
function betikYukle(url) {
  return yuklenenBetik[url] || (yuklenenBetik[url] = new Promise(function (res, rej) {
    var s = document.createElement('script');
    s.src = url; s.onload = function () { res(); };
    s.onerror = function () { delete yuklenenBetik[url]; rej(new Error('Bağlantı sorunu: Excel okuyucu yüklenemedi.')); };
    document.head.appendChild(s);
  }));
}

/* Uyarı sesi (dosya gerekmez) */
var SES = { ctx: null };
function sesAc() {
  try {
    if (!SES.ctx) { var C = window.AudioContext || window.webkitAudioContext; if (C) SES.ctx = new C(); }
    if (SES.ctx && SES.ctx.state === 'suspended') SES.ctx.resume();
  } catch (e) { /* yoksay */ }
}
function alarmCal(tekrar) {
  sesAc();
  var c = SES.ctx;
  if (c) {
    try {
      var t = c.currentTime + 0.05;
      for (var i = 0; i < (tekrar || 3); i++) {
        [880, 1175, 880].forEach(function (f, j) {
          var o = c.createOscillator(), g = c.createGain();
          o.type = 'square'; o.frequency.value = f;
          var b = t + i * 1.1 + j * 0.18;
          g.gain.setValueAtTime(0.0001, b); g.gain.exponentialRampToValueAtTime(0.25, b + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, b + 0.16);
          o.connect(g); g.connect(c.destination); o.start(b); o.stop(b + 0.17);
        });
      }
    } catch (e) { /* yoksay */ }
  }
  try { if (navigator.vibrate) navigator.vibrate([500, 200, 500, 200, 900]); } catch (e) { /* yoksay */ }
}

/* Simgeler (çizgi simgeler, 24px) */
function svg(d) { return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + d + '</svg>'; }
var IK = {
  x: svg('<path d="M18 6 6 18M6 6l12 12"/>'),
  tel: svg('<path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 1.9.7 2.8a2 2 0 0 1-.5 2.1L8 9.9a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.5c.9.3 1.8.6 2.8.7a2 2 0 0 1 1.7 2z"/>'),
  paket: svg('<path d="m7.5 4.3 9 5.1"/><path d="M21 8a2 2 0 0 0-1-1.7l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.7l7 4a2 2 0 0 0 2 0l7-4a2 2 0 0 0 1-1.7Z"/><path d="M3.3 7 12 12l8.7-5"/><path d="M12 22V12"/>'),
  ev: svg('<path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z"/>'),
  takvim: svg('<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/>'),
  takvimArti: svg('<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18M12 14v4M10 16h4"/>'),
  tik: svg('<path d="M20 6 9 17l-5-5"/>'),
  tikDaire: svg('<circle cx="12" cy="12" r="10"/><path d="m9 12 2 2 4-4"/>'),
  kullanici: svg('<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>'),
  kullanicilar: svg('<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.9M16 3.1a4 4 0 0 1 0 7.8"/>'),
  arti: svg('<path d="M12 5v14M5 12h14"/>'),
  eksi: svg('<path d="M5 12h14"/>'),
  yenile: svg('<path d="M21 12a9 9 0 1 1-2.6-6.4L21 8"/><path d="M21 3v5h-5"/>'),
  ok: svg('<path d="m9 18 6-6-6-6"/>'),
  geri: svg('<path d="m15 18-6-6 6-6"/>'),
  ayar: svg('<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>'),
  cuzdan: svg('<path d="M19 7V4a1 1 0 0 0-1-1H5a2 2 0 0 0 0 4h15a1 1 0 0 1 1 1v4h-3a2 2 0 0 0 0 4h3a1 1 0 0 0 1-1v-2a1 1 0 0 0-1-1"/><path d="M3 5v14a2 2 0 0 0 2 2h15a1 1 0 0 0 1-1v-4"/>'),
  cikis: svg('<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><path d="m16 17 5-5-5-5"/><path d="M21 12H9"/>'),
  saat: svg('<circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/>'),
  zil: svg('<path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.9 1.9 0 0 0 3.4 0"/>'),
  uyari: svg('<path d="m21.7 18-8-14a2 2 0 0 0-3.5 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.7-3Z"/><path d="M12 9v4M12 17h.01"/>'),
  kilit: svg('<rect width="18" height="11" x="3" y="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>'),
  kalem: svg('<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/>'),
  cop: svg('<path d="M3 6h18M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>'),
  kopya: svg('<rect width="14" height="14" x="8" y="8" rx="2"/><path d="M4 16a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2"/>'),
  onay: svg('<path d="M9 11l3 3L22 4"/><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/>'),
  oynat: svg('<polygon points="6 3 20 12 6 21 6 3"/>'),
  dur: svg('<rect x="5" y="5" width="14" height="14" rx="2"/>'),
  indir: svg('<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="m7 10 5 5 5-5M12 15V3"/>'),
  destek: svg('<path d="M3 14h3a2 2 0 0 1 2 2v3a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-7a9 9 0 0 1 18 0v7a2 2 0 0 1-2 2h-1a2 2 0 0 1-2-2v-3a2 2 0 0 1 2-2h3"/>'),
  ara: svg('<circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/>'),
  konum: svg('<path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/>'),
  restoran: svg('<path d="M3 2v7c0 1.1.9 2 2 2h4a2 2 0 0 0 2-2V2M7 2v20M21 15V2a5 5 0 0 0-5 5v6c0 1.1.9 2 2 2h3Zm0 0v7"/>'),
  dosya: svg('<path d="M14.5 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7.5L14.5 2z"/><path d="M14 2v6h6M8 13h8M8 17h8"/>'),
  yukle: svg('<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="m17 8-5-5-5 5M12 3v12"/>'),
  canli: svg('<path d="M22 12h-4l-3 9L9 3l-3 9H2"/>'),
  whatsapp: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M17.5 14.4c-.3-.1-1.8-.9-2-1-.3-.1-.5-.1-.7.1-.2.3-.8 1-.9 1.2-.2.2-.3.2-.6.1a7.6 7.6 0 0 1-3.8-3.3c-.3-.5.3-.5.8-1.6.1-.2 0-.4 0-.5l-.9-2.2c-.2-.6-.5-.5-.7-.5h-.6c-.2 0-.5.1-.8.4-.3.3-1 1-1 2.5s1.1 2.9 1.2 3.1c.1.2 2.1 3.2 5.1 4.5 1.9.8 2.6.9 3.6.7.6-.1 1.8-.7 2-1.4.3-.7.3-1.3.2-1.4-.1-.1-.3-.2-.6-.3zM12 21.8a9.8 9.8 0 0 1-5-1.4l-.4-.2-3.7 1 1-3.6-.2-.4A9.8 9.8 0 1 1 12 21.8zm0-21.6A11.8 11.8 0 0 0 1.9 17.9L.2 24l6.3-1.6A11.8 11.8 0 1 0 12 .2z"/></svg>'
};

/* ================================================================= */
/* Performans puanı gösterimi (kurye ve yönetim ortak)                */
/* ================================================================= */
var PUAN_ADLARI = [['devam', 'Devam'], ['dakiklik', 'Dakiklik'], ['disiplin', 'Disiplin'], ['iletisim', 'Uyarılara cevap'], ['verim', 'Verim']];
/** Puanlar 10 üzerinden */
function puanF(p) { return p === null || p === undefined ? '–' : Number(p).toLocaleString('tr-TR', { minimumFractionDigits: 1, maximumFractionDigits: 1 }); }
function puanRenk(p) { return p === null || p === undefined ? 'var(--gri2)' : p >= 9 ? 'var(--yesil)' : p >= 7.5 ? 'var(--ana)' : p >= 6 ? 'var(--turuncu)' : 'var(--hata)'; }
function puanHalka(p, boyut) {
  boyut = boyut || 64;
  var r = puanRenk(p), y = p === null || p === undefined ? 0 : p;
  return '<div class="puan-halka" style="width:' + boyut + 'px;height:' + boyut + 'px;background:conic-gradient(' + r + ' ' + (y * 36) + 'deg,#ECE8DC 0)">' +
    '<span style="font-size:' + Math.round(boyut * 0.3) + 'px;color:' + r + '">' + puanF(p) + '</span></div>';
}
function trendHtml(p, onceki) {
  if (onceki === null || onceki === undefined || p === null) return '';
  var f = Math.round((p - onceki) * 10) / 10;
  if (!f) return '<span class="trend">önceki dönemle aynı</span>';
  return '<span class="trend ' + (f > 0 ? 'artti' : 'azaldi') + '">' + (f > 0 ? '▲ ' : '▼ ') + puanF(Math.abs(f)) + '</span>';
}
function bilesenAciklama(k, d) {
  switch (k) {
    case 'devam': return d.planli ? d.gelinen + '/' + d.planli + ' vardiyaya geldi' + (d.gelmedi ? ', ' + d.gelmedi + ' kez gelmedi' : '') : 'Biten vardiya yok';
    case 'dakiklik': return d.gecSayisi ? d.gecSayisi + ' kez geç kaldı, toplam ' + d.gecDk + ' dk' : 'Hiç geç kalmadı';
    case 'disiplin': return (d.terk ? d.terk + ' izinsiz terk / erken çıkış' : 'İzinsiz terk yok') + (d.uyari ? ', ' + d.uyari + ' uzak kalma ya da konum uyarısı' : '');
    case 'iletisim': return d.cevapOrani === null ? 'Uyarı gönderilmedi' : 'Uyarıların %' + d.cevapOrani + '\'ine cevap verdi';
    case 'verim': return d.paketSaat === null ? 'Yeterli çalışma yok' : d.paketSaat.toLocaleString('tr-TR') + ' paket/saat (takım ' + (d.takimPaketSaat || 0).toLocaleString('tr-TR') + ')';
  }
  return '';
}
function bilesenlerHtml(x, ayrinti) {
  return '<div class="bilesenler">' + PUAN_ADLARI.map(function (b) {
    var v = x.bilesen[b[0]];
    return '<div class="bilesen"><div class="bb"><span>' + b[1] + '</span><b style="color:' + puanRenk(v) + '">' + puanF(v) + '</b></div>' +
      '<div class="cubuk"><i style="width:' + ((v || 0) * 10) + '%;background:' + puanRenk(v) + '"></i></div>' +
      (ayrinti ? '<small>' + esc(bilesenAciklama(b[0], x.detay)) + '</small>' : '') + '</div>';
  }).join('') + '</div>';
}
function gunlukGrafikHtml(gunluk) {
  if (!gunluk || !gunluk.length) return '';
  return '<div class="gunluk">' + gunluk.map(function (g) {
    var p = g.puan;
    return '<div class="gun-cubuk" title="' + esc(tarihGoster(g.tarih) + ': ' + (p === null ? 'vardiya yok' : puanF(p) + ' puan')) + '">' +
      '<i style="height:' + (p === null ? 4 : Math.max(6, p * 10)) + '%;background:' + (p === null ? '#E3E0D6' : puanRenk(p)) + '"></i><span>' + (+g.tarih.slice(8)) + '</span></div>';
  }).join('') + '</div><p class="not-kucuk" style="margin-top:4px">Günlük puan (gri: o gün vardiya yok)</p>';
}
function puanOnerileri(x) {
  var l = [], b = x.bilesen;
  if (b.devam !== null && b.devam < 9) l.push('Gelemeyeceğin günleri önceden yöneticine bildir; gelmediğin her vardiya puanını düşürür.');
  if (b.dakiklik !== null && b.dakiklik < 9) l.push('Vardiyana birkaç dakika erken varmaya çalış.');
  if (b.disiplin !== null && b.disiplin < 9) l.push('Erken çıkman gerekiyorsa önce yöneticinden izin al; mesaide restorandan uzun süre uzak kalma.');
  if (b.iletisim !== null && b.iletisim < 9) l.push('Vardiya uyarılarında "Gördüm", "Geliyorum" ve "Vardım"a bas.');
  if (b.verim !== null && b.verim < 7.5) l.push('Saat başına paket sayın takım ortalamasının altında.');
  return l;
}
