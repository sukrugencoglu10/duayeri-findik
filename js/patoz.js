/* ==========================================================================
   DUAYERİ FINDIK — PATOZ & HARMAN AYIKLAMA MİNİ OYUNU (patoz.html)
   Kütüphane ve görsel dosyası kullanmaz; her şey canvas üzerine çizilir.
   Yayında patoz.min.js kullanılır: bu dosyayı değiştirince onu da güncelleyin.
   ========================================================================== */
(() => {
  "use strict";

  const $ = (id) => document.getElementById(id);
  const sahne = $("oyunSahne");
  if (!sahne) return;
  const canvas = $("oyunCanvas");
  const ctx = canvas.getContext("2d");

  // ---------- Ayarlar ----------
  const SURE = 45;
  const HIZ_DALGALARI = [30, 15]; // Kalan saniye: patoz gaz verir
  const DALGA_SURESI = 4.2;
  const UNVANLAR = [
    [220, "Harman Ağası", "Çuvalda tek çöp kalmadı, randıman zirvede!"],
    [140, "Patoz Ustası", "Elin makineden hızlı, tertemiz hasat!"],
    [70, "Elek Kalfası", "İyi ayıkladın, bir turda rekor gelir."],
    [0, "Harman Çırağı", "İlk harmanda olur böyle, bir daha dene!"],
  ];
  const REKOR_ANAHTARI = "duayeri-patoz-rekor";
  const SES_ANAHTARI = "duayeri-oyun-ses";

  const azHareket = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const tamEkranMi = window.matchMedia("(max-width: 768px), (max-height: 520px)");

  const oku = (k) => { try { return localStorage.getItem(k); } catch (e) { return null; } };
  const yaz = (k, v) => { try { localStorage.setItem(k, v); } catch (e) { /* gizli sekme */ } };
  const olay = (ad, veri) => window.DuayeriTracker && window.DuayeriTracker.pushEvent(ad, veri || {});
  const rast = (a, b) => a + Math.random() * (b - a);
  const sinirla = (v, a, b) => Math.max(a, Math.min(b, v));

  // ---------- Öğe tanımları ----------
  const TURLER = {
    findik: { kotu: false, puan: 2, ceza: -2, r: 22 },
    altin:  { kotu: false, puan: 8, ceza: -4, r: 24 },
    zuruf:  { kotu: true,  puan: 2, ceza: -4, r: 26 },
    tas:    { kotu: true,  puan: 3, ceza: -6, r: 23 },
    curuk:  { kotu: true,  puan: 4, ceza: -5, r: 22 },
  };

  // ---------- Çizimler (3x offscreen sprite) ----------
  const KAT = 3;
  function resimYap(g, y, ciz) {
    const c = document.createElement("canvas");
    c.width = g * KAT;
    c.height = y * KAT;
    const k = c.getContext("2d");
    k.scale(KAT, KAT);
    k.translate(g / 2, y / 2);
    k.lineCap = k.lineJoin = "round";
    ciz(k);
    return { c, g, y };
  }

  function findikYolu(k, r) {
    k.beginPath();
    k.moveTo(0, r * 1.12);
    k.bezierCurveTo(r * 0.52, r * 0.96, r * 1.04, r * 0.44, r * 0.96, -r * 0.16);
    k.bezierCurveTo(r * 0.9, -r * 0.72, r * 0.45, -r * 0.96, 0, -r * 0.96);
    k.bezierCurveTo(-r * 0.45, -r * 0.96, -r * 0.9, -r * 0.72, -r * 0.96, -r * 0.16);
    k.bezierCurveTo(-r * 1.04, r * 0.44, -r * 0.52, r * 0.96, 0, r * 1.12);
    k.closePath();
  }

  function findikCiz(k, r, renkler, curukMu, altinMi) {
    const [parlak, orta, koyu, sap] = renkler;
    findikYolu(k, r);
    const gr = k.createRadialGradient(-r * 0.3, -r * 0.15, r * 0.12, 0, r * 0.1, r * 1.18);
    gr.addColorStop(0, parlak);
    gr.addColorStop(0.55, orta);
    gr.addColorStop(1, koyu);
    k.fillStyle = gr;
    k.fill();
    k.strokeStyle = koyu;
    k.lineWidth = Math.max(1.4, r * 0.08);
    k.stroke();

    // Tepe şapkası (göbek)
    k.beginPath();
    k.ellipse(0, -r * 0.64, r * 0.56, r * 0.25, 0, 0, Math.PI * 2);
    k.fillStyle = sap;
    k.fill();

    // Kabuk çizgisi
    k.beginPath();
    k.moveTo(-r * 0.38, -r * 0.32);
    k.quadraticCurveTo(-r * 0.48, r * 0.2, -r * 0.22, r * 0.62);
    k.strokeStyle = parlak;
    k.lineWidth = Math.max(1.8, r * 0.12);
    k.stroke();

    if (altinMi) {
      // Parıltı yıldızı
      k.save();
      k.translate(r * 0.46, -r * 0.46);
      k.fillStyle = "#FFFFFF";
      k.beginPath();
      for (let i = 0; i < 8; i++) {
        const a = (i * Math.PI) / 4;
        const rad = i % 2 === 0 ? r * 0.36 : r * 0.12;
        if (i === 0) k.moveTo(Math.cos(a) * rad, Math.sin(a) * rad);
        else k.lineTo(Math.cos(a) * rad, Math.sin(a) * rad);
      }
      k.closePath();
      k.fill();
      k.restore();
    }

    if (curukMu) {
      // Kurt deliği ve leke
      k.fillStyle = "#241F1B";
      k.beginPath();
      k.arc(r * 0.2, r * 0.08, r * 0.24, 0, Math.PI * 2);
      k.fill();
      k.strokeStyle = "#4A433A";
      k.lineWidth = 1.4;
      k.beginPath();
      k.moveTo(r * 0.2, r * 0.08);
      k.lineTo(r * 0.56, -r * 0.12);
      k.moveTo(r * 0.08, r * 0.28);
      k.lineTo(-r * 0.26, r * 0.54);
      k.stroke();
    }
  }

  const RESIM = {
    findik: resimYap(58, 58, (k) => {
      findikCiz(k, 20, ["#E5AB6B", "#B06931", "#693816", "#EED6AE"], false, false);
    }),
    altin: resimYap(64, 64, (k) => {
      const glow = k.createRadialGradient(0, 0, 8, 0, 0, 30);
      glow.addColorStop(0, "rgba(255, 224, 110, 0.55)");
      glow.addColorStop(1, "rgba(255, 224, 110, 0)");
      k.fillStyle = glow;
      k.beginPath();
      k.arc(0, 0, 30, 0, Math.PI * 2);
      k.fill();
      findikCiz(k, 21, ["#FFF5B8", "#EEBA30", "#9E6A10", "#FFF9DE"], false, true);
    }),
    zuruf: resimYap(66, 66, (k) => {
      // Kuru dal parçası
      k.strokeStyle = "#6B4423";
      k.lineWidth = 4.5;
      k.beginPath();
      k.moveTo(-22, 16);
      k.quadraticCurveTo(-4, 4, 21, -14);
      k.stroke();
      k.lineWidth = 3;
      k.beginPath();
      k.moveTo(0, 2);
      k.lineTo(14, 12);
      k.stroke();

      // Yeşil fındık zurufu (yapraklı kabuk)
      const yapraklar = [
        [-8, -4, -0.55, 1.0],
        [4, -8, 0.25, 0.95],
        [-2, 6, -0.1, 0.9],
      ];
      for (const [x, y, aci, olcek] of yapraklar) {
        k.save();
        k.translate(x, y);
        k.rotate(aci);
        k.scale(olcek, olcek);
        k.beginPath();
        k.moveTo(0, -16);
        k.bezierCurveTo(11, -10, 12, 6, 0, 15);
        k.bezierCurveTo(-12, 6, -11, -10, 0, -16);
        k.fillStyle = "#5D8C42";
        k.fill();
        k.strokeStyle = "#315224";
        k.lineWidth = 1.6;
        k.stroke();
        k.beginPath();
        k.moveTo(0, -12);
        k.lineTo(0, 11);
        k.strokeStyle = "#87B564";
        k.lineWidth = 1.2;
        k.stroke();
        k.restore();
      }
    }),
    tas: resimYap(60, 60, (k) => {
      k.beginPath();
      k.moveTo(-18, 6);
      k.lineTo(-14, -12);
      k.lineTo(3, -18);
      k.lineTo(19, -8);
      k.lineTo(20, 9);
      k.lineTo(5, 18);
      k.lineTo(-12, 15);
      k.closePath();
      const gr = k.createLinearGradient(-16, -16, 18, 18);
      gr.addColorStop(0, "#B8B5AD");
      gr.addColorStop(0.55, "#87837A");
      gr.addColorStop(1, "#55524B");
      k.fillStyle = gr;
      k.fill();
      k.strokeStyle = "#3E3C37";
      k.lineWidth = 2;
      k.stroke();

      // Taş fasetleri
      k.beginPath();
      k.moveTo(-14, -12);
      k.lineTo(2, -3);
      k.lineTo(19, -8);
      k.moveTo(2, -3);
      k.lineTo(5, 18);
      k.strokeStyle = "rgba(255,255,255,0.28)";
      k.lineWidth = 1.6;
      k.stroke();
    }),
    curuk: resimYap(58, 58, (k) => {
      findikCiz(k, 20, ["#8A8375", "#5A5347", "#2F2B24", "#9E9789"], true, false);
    }),
  };

  // Giriş kartındaki ikonları doldur
  sahne.querySelectorAll(".oyun-aciklama canvas[data-resim]").forEach((c) => {
    const r = RESIM[c.dataset.resim];
    if (!r) return;
    c.width = r.c.width;
    c.height = r.c.height;
    c.getContext("2d").drawImage(r.c, 0, 0);
  });

  // ---------- Web Audio (dosyasız ses efektleri) ----------
  let sesAcik = oku(SES_ANAHTARI) !== "0";
  let ac = null;

  function sesHazirla() {
    if (!sesAcik) return null;
    if (!ac) {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (Ctx) ac = new Ctx();
    }
    if (ac && ac.state === "suspended") ac.resume().catch(() => {});
    return ac;
  }

  function ton(f1, f2, sure, tip, kazanc, gecikme) {
    const ctxS = sesHazirla();
    if (!ctxS) return;
    const t0 = ctxS.currentTime + (gecikme || 0);
    const osc = ctxS.createOscillator();
    const g = ctxS.createGain();
    osc.type = tip || "sine";
    osc.frequency.setValueAtTime(f1, t0);
    if (f2 !== f1) osc.frequency.exponentialRampToValueAtTime(Math.max(40, f2), t0 + sure);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(kazanc || 0.14, t0 + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + sure);
    osc.connect(g);
    g.connect(ctxS.destination);
    osc.start(t0);
    osc.stop(t0 + sure + 0.02);
  }

  const sesler = {
    at(seri) {
      const baz = 320 + Math.min(seri, 14) * 26;
      ton(baz, baz * 1.45, 0.11, "triangle", 0.14);
    },
    cuval() {
      ton(260, 340, 0.07, "sine", 0.08);
    },
    altin() {
      ton(587, 587, 0.12, "triangle", 0.14, 0);
      ton(880, 1046, 0.22, "triangle", 0.15, 0.07);
    },
    hata() {
      ton(170, 95, 0.18, "sawtooth", 0.13);
    },
    dalga() {
      ton(220, 330, 0.18, "triangle", 0.11, 0);
      ton(330, 440, 0.22, "triangle", 0.11, 0.12);
    },
    bitis() {
      [523, 659, 784, 1046].forEach((f, i) => ton(f, f, 0.22, "triangle", 0.12, i * 0.09));
    },
  };

  // ---------- DOM referansları ----------
  const elSkor = $("oyunSkor");
  const elSure = $("oyunSure");
  const elCarpan = $("oyunCarpan");
  const elCubuk = $("oyunCubuk");
  const elSes = $("oyunSes");
  const elDuraklat = $("oyunDuraklat");
  const elGiris = $("oyunGiris");
  const elDurdu = $("oyunDurdu");
  const elSonuc = $("oyunSonuc");
  const elBasla = $("oyunBasla");
  const elDevam = $("oyunDevam");
  const elCik = $("oyunCik");
  const elTekrar = $("oyunTekrar");
  const elPaylas = $("oyunPaylas");
  const elKapat = $("sonucKapat");
  const elGirisRekor = $("girisRekor");

  function sesDugmeGuncelle() {
    elSes.classList.toggle("kapali", !sesAcik);
    elSes.setAttribute("aria-pressed", String(sesAcik));
    elSes.setAttribute("aria-label", sesAcik ? "Sesi kapat" : "Sesi aç");
  }
  sesDugmeGuncelle();

  function rekorOku() {
    const n = parseInt(oku(REKOR_ANAHTARI), 10);
    return Number.isFinite(n) && n > 0 ? n : 0;
  }

  function girisRekorGoster() {
    const r = rekorOku();
    if (r > 0) {
      elGirisRekor.textContent = "En yüksek skorun: " + r + " puan";
      elGirisRekor.hidden = false;
    } else {
      elGirisRekor.hidden = true;
    }
  }
  girisRekorGoster();

  // ---------- Sahne boyutları ve yerleşim ----------
  let W = 960;
  let H = 540;
  let dpr = 1;
  let elek = { x: 200, g: 560, ust: 108, alt: 432 };

  function olculendir() {
    const rect = sahne.getBoundingClientRect();
    W = Math.max(300, Math.round(rect.width));
    H = Math.max(300, Math.round(rect.height));
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const mobil = W < 580;
    const elekGenis = mobil ? Math.min(W * 0.86, 420) : Math.min(W * 0.62, 620);
    elek = {
      x: (W - elekGenis) / 2,
      g: elekGenis,
      ust: mobil ? Math.max(92, H * 0.17) : Math.max(96, H * 0.19),
      alt: mobil ? H - Math.max(92, H * 0.16) : H - Math.max(96, H * 0.18),
    };
  }
  olculendir();
  window.addEventListener("resize", olculendir);

  // ---------- Oyun durumu ----------
  let durum = "giris"; // giris | oynuyor | durdu | sonuc
  let skor = 0;
  let kalan = SURE;
  let seri = 0;
  let carpan = 1;
  let ayiklanan = 0;
  let temizGiren = 0;
  let kacanCop = 0;
  let yanlisAtilan = 0;
  let ogeler = [];
  let ucanlar = [];
  let parcaciklar = [];
  let yazilar = [];
  let egzoz = [];

  let zaman = 0;
  let bantKayma = 0;
  let sonrakiUretim = 0;
  let dalgaKalan = 0;
  let tetiklenenDalgalar = new Set();
  let cuvalZipla = 0;
  let cuvalHata = 0;
  let basili = false;
  let rafId = 0;
  let sonKare = 0;

  // ---------- Yardımcılar ----------
  function carpanHesapla() {
    if (seri >= 16) return 3;
    if (seri >= 8) return 2;
    return 1;
  }

  function hudGuncelle() {
    elSkor.textContent = String(skor);
    elSure.textContent = String(Math.ceil(kalan));
    elCubuk.style.transform = "scaleX(" + sinirla(kalan / SURE, 0, 1).toFixed(4) + ")";
    sahne.classList.toggle("son-saniyeler", kalan <= 10 && durum === "oynuyor");
    carpan = carpanHesapla();
    elCarpan.textContent = "×" + carpan;
    elCarpan.classList.toggle("acik", carpan > 1);
  }

  function yaziEkle(x, y, metin, renk, buyuk) {
    yazilar.push({ x, y, metin, renk, buyuk: !!buyuk, omur: 0.95, max: 0.95 });
  }

  function parcacikSac(x, y, renk, adet) {
    if (azHareket) return;
    for (let i = 0; i < adet; i++) {
      const a = rast(0, Math.PI * 2);
      const h = rast(50, 180);
      parcaciklar.push({
        x, y,
        vx: Math.cos(a) * h,
        vy: Math.sin(a) * h - 40,
        r: rast(2.5, 5.5),
        renk,
        omur: rast(0.32, 0.62),
        max: 0.62,
      });
    }
  }

  function ogeUret() {
    const gecen = SURE - kalan;
    const ilerleme = sinirla(gecen / SURE, 0, 1);
    const dalgaMi = dalgaKalan > 0;

    // Tür dağılımı: ~%48 sağlam fındık, ~%4 altın, ~%48 ayıklanacak (zuruf, taş, çürük)
    const zar = Math.random();
    let tur;
    if (zar < 0.055) tur = "altin";
    else if (zar < (dalgaMi ? 0.44 : 0.50)) tur = "findik";
    else if (zar < 0.68) tur = "zuruf";
    else if (zar < 0.85) tur = "tas";
    else tur = "curuk";

    const bilgi = TURLER[tur];
    const marj = Math.max(30, bilgi.r + 12);
    // Çakışmayı azaltmak için 4 deneme
    let x = rast(elek.x + marj, elek.x + elek.g - marj);
    for (let deneme = 0; deneme < 4; deneme++) {
      const aday = rast(elek.x + marj, elek.x + elek.g - marj);
      const yakin = ogeler.some((o) => o.y < elek.ust + 65 && Math.abs(o.x - aday) < 48);
      if (!yakin) { x = aday; break; }
    }

    const temelHiz = (elek.alt - elek.ust) * (0.25 + ilerleme * 0.19) * (dalgaMi ? 1.24 : 1);
    ogeler.push({
      tur,
      kotu: bilgi.kotu,
      puan: bilgi.puan,
      ceza: bilgi.ceza,
      r: bilgi.r * (W < 580 ? 0.9 : 1),
      x,
      y: elek.ust - 16,
      vx: rast(-10, 10),
      vy: temelHiz * rast(0.92, 1.12),
      aci: rast(-0.5, 0.5),
      donme: rast(-1.3, 1.3),
    });
  }

  function ogeyiAt(idx) {
    const o = ogeler[idx];
    ogeler.splice(idx, 1);

    const yon = o.x < elek.x + elek.g / 2 ? -1 : 1;
    ucanlar.push({
      tur: o.tur,
      x: o.x,
      y: o.y,
      vx: yon * rast(340, 490),
      vy: rast(-220, -110),
      aci: o.aci,
      donme: yon * rast(8, 14),
      r: o.r,
      omur: 0.55,
      max: 0.55,
    });

    if (o.kotu) {
      seri++;
      ayiklanan++;
      const c = carpanHesapla();
      const kazanc = o.puan * c;
      skor += kazanc;
      sesler.at(seri);
      parcacikSac(o.x, o.y, o.tur === "zuruf" ? "#6BA347" : o.tur === "tas" ? "#B8B5AD" : "#7A6F62", 7);
      yaziEkle(o.x, o.y - 12, "+" + kazanc + (c > 1 ? " ×" + c : ""), "#2B6B2E", c > 1);
    } else {
      // Sağlam fındık yanlışlıkla atıldı
      seri = 0;
      yanlisAtilan++;
      skor = Math.max(0, skor + o.ceza);
      sesler.hata();
      parcacikSac(o.x, o.y, "#D9534F", 6);
      yaziEkle(o.x, o.y - 12, o.ceza + " Sağlam gitti!", "#A32A1C", false);
    }
    hudGuncelle();
  }

  function noktadaAyikla(px, py, sadeceKotu) {
    if (durum !== "oynuyor") return;

    // 1. Öncelik: Kötü öğeler (cömert dokunma alanı — parmak dostu)
    let enIyiKotu = -1;
    let enKucukMesafe = Infinity;
    for (let i = ogeler.length - 1; i >= 0; i--) {
      const o = ogeler[i];
      if (!o.kotu) continue;
      const dx = o.x - px;
      const dy = o.y - py;
      const mesafe = Math.hypot(dx, dy);
      const esik = o.r + (W < 580 ? 22 : 16);
      if (mesafe <= esik && mesafe < enKucukMesafe) {
        enKucukMesafe = mesafe;
        enIyiKotu = i;
      }
    }
    if (enIyiKotu !== -1) {
      ogeyiAt(enIyiKotu);
      return;
    }

    if (sadeceKotu) return;

    // 2. Doğrudan sağlam fındığa tıklandıysa (dar alan — haksız ceza olmasın)
    for (let i = ogeler.length - 1; i >= 0; i--) {
      const o = ogeler[i];
      if (o.kotu) continue;
      const mesafe = Math.hypot(o.x - px, o.y - py);
      if (mesafe <= o.r * 0.92) {
        ogeyiAt(i);
        return;
      }
    }
  }

  function klavyedenAyikla(sutun) {
    if (durum !== "oynuyor") return;
    let hedef = -1;
    let maxY = -Infinity;
    for (let i = 0; i < ogeler.length; i++) {
      const o = ogeler[i];
      if (!o.kotu) continue;
      if (sutun >= 0) {
        const s = sinirla(Math.floor(((o.x - elek.x) / elek.g) * 4), 0, 3);
        if (s !== sutun) continue;
      }
      if (o.y > maxY) {
        maxY = o.y;
        hedef = i;
      }
    }
    if (hedef !== -1) ogeyiAt(hedef);
  }

  // ---------- Güncelleme ----------
  function guncelle(dt) {
    zaman += dt;

    if (durum !== "oynuyor") {
      // Giriş ekranında hafif canlı arka plan animasyonu
      if (!azHareket) bantKayma = (bantKayma + dt * 28) % 32;
      return;
    }

    kalan = Math.max(0, kalan - dt);
    if (kalan <= 0) {
      oyunuBitir();
      return;
    }

    // Patoz hız dalgası kontrolü
    for (const d of HIZ_DALGALARI) {
      if (kalan <= d && !tetiklenenDalgalar.has(d)) {
        tetiklenenDalgalar.add(d);
        dalgaKalan = DALGA_SURESI;
        sesler.dalga();
        yaziEkle(W / 2, elek.ust + 44, "PATOZ GAZ VERDİ!", "#A8560A", true);
      }
    }
    if (dalgaKalan > 0) dalgaKalan = Math.max(0, dalgaKalan - dt);

    const ilerleme = sinirla((SURE - kalan) / SURE, 0, 1);
    const bantHizi = (elek.alt - elek.ust) * (0.25 + ilerleme * 0.19) * (dalgaKalan > 0 ? 1.24 : 1);
    if (!azHareket) bantKayma = (bantKayma + dt * bantHizi) % 32;

    // Patoz egzozundan hafif zuruf parçacığı
    if (!azHareket && Math.random() < (dalgaKalan > 0 ? 0.45 : 0.18)) {
      egzoz.push({
        x: elek.x + elek.g * 0.84,
        y: elek.ust - 28,
        vx: rast(70, 170),
        vy: rast(-70, -15),
        r: rast(2.5, 5.5),
        renk: Math.random() < 0.65 ? "#7EA653" : "#C9BA94",
        omur: rast(0.45, 0.85),
        max: 0.85,
      });
    }

    // Yeni öğe üretimi
    sonrakiUretim -= dt;
    if (sonrakiUretim <= 0) {
      ogeUret();
      const tabanAralik = 0.78 - ilerleme * 0.32;
      sonrakiUretim = (dalgaKalan > 0 ? tabanAralik * 0.64 : tabanAralik) * rast(0.75, 1.22);
    }

    // Öğeleri ilerlet
    for (let i = ogeler.length - 1; i >= 0; i--) {
      const o = ogeler[i];
      o.y += o.vy * dt;
      o.x += o.vx * dt;
      o.aci += o.donme * dt;

      // Elek kenarlarından sek
      const sol = elek.x + o.r + 8;
      const sag = elek.x + elek.g - o.r - 8;
      if (o.x < sol) { o.x = sol; o.vx = Math.abs(o.vx); }
      if (o.x > sag) { o.x = sag; o.vx = -Math.abs(o.vx); }

      // Çuvala ulaştı mı?
      if (o.y >= elek.alt) {
        ogeler.splice(i, 1);
        if (!o.kotu) {
          temizGiren++;
          const c = carpanHesapla();
          const kazanc = o.tur === "altin" ? o.puan * c : o.puan;
          skor += kazanc;
          cuvalZipla = 1;
          if (o.tur === "altin") {
            sesler.altin();
            parcacikSac(o.x, elek.alt, "#F6C84C", 12);
            yaziEkle(o.x, elek.alt - 16, "ALTIN +" + kazanc + "!", "#A86B00", true);
          } else {
            sesler.cuval();
            parcacikSac(o.x, elek.alt, "#E0A566", 4);
            yaziEkle(o.x, elek.alt - 10, "+" + kazanc, "#4F6B28", false);
          }
        } else {
          // Çöp çuvala kaçtı!
          seri = 0;
          kacanCop++;
          skor = Math.max(0, skor + o.ceza);
          cuvalHata = 1;
          sesler.hata();
          parcacikSac(o.x, elek.alt, "#A32A1C", 9);
          yaziEkle(o.x, elek.alt - 16, o.ceza + " Çuvala kaçtı!", "#A32A1C", true);
        }
        hudGuncelle();
      }
    }

    // Uçan (atılan) öğeler
    for (let i = ucanlar.length - 1; i >= 0; i--) {
      const u = ucanlar[i];
      u.x += u.vx * dt;
      u.y += u.vy * dt;
      u.vy += 880 * dt;
      u.aci += u.donme * dt;
      u.omur -= dt;
      if (u.omur <= 0) ucanlar.splice(i, 1);
    }

    // Parçacıklar & egzoz
    for (let i = parcaciklar.length - 1; i >= 0; i--) {
      const p = parcaciklar[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 320 * dt;
      p.omur -= dt;
      if (p.omur <= 0) parcaciklar.splice(i, 1);
    }
    for (let i = egzoz.length - 1; i >= 0; i--) {
      const e = egzoz[i];
      e.x += e.vx * dt;
      e.y += e.vy * dt;
      e.vy += 120 * dt;
      e.omur -= dt;
      if (e.omur <= 0) egzoz.splice(i, 1);
    }

    // Uçan yazılar
    for (let i = yazilar.length - 1; i >= 0; i--) {
      const yz = yazilar[i];
      yz.y -= 42 * dt;
      yz.omur -= dt;
      if (yz.omur <= 0) yazilar.splice(i, 1);
    }

    cuvalZipla = Math.max(0, cuvalZipla - dt * 5.2);
    cuvalHata = Math.max(0, cuvalHata - dt * 3.6);
    hudGuncelle();
  }

  // ---------- Çizim ----------
  function yuvarlakKutu(x, y, g, yk, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + g, y, x + g, y + yk, r);
    ctx.arcTo(x + g, y + yk, x, y + yk, r);
    ctx.arcTo(x, y + yk, x, y, r);
    ctx.arcTo(x, y, x + g, y, r);
    ctx.closePath();
  }

  function ciz() {
    ctx.clearRect(0, 0, W, H);

    // 1. Arka plan: Harman avlusu (güneşli Karadeniz harman brandası ve çimen kenar)
    const arka = ctx.createLinearGradient(0, 0, 0, H);
    arka.addColorStop(0, "#D5E6D4");
    arka.addColorStop(0.24, "#E9DFC0");
    arka.addColorStop(1, "#D9C79E");
    ctx.fillStyle = arka;
    ctx.fillRect(0, 0, W, H);

    // Yanlarda hafif harman dokusu (hasır çizgileri)
    ctx.strokeStyle = "rgba(130, 102, 58, 0.08)";
    ctx.lineWidth = 1;
    for (let y = 24; y < H; y += 26) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(W, y);
      ctx.stroke();
    }

    // 2. Egzoz parçacıkları (patoz arkasından çıkan zuruf)
    for (const e of egzoz) {
      ctx.globalAlpha = sinirla(e.omur / e.max, 0, 1);
      ctx.fillStyle = e.renk;
      ctx.beginPath();
      ctx.arc(e.x, e.y, e.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // 3. Harman Eleği (ortadaki titreşimli ahşap-tel bant)
    const titresim = durum === "oynuyor" && !azHareket
      ? Math.sin(zaman * (dalgaKalan > 0 ? 58 : 36)) * (dalgaKalan > 0 ? 2.4 : 1.1)
      : 0;
    const ex = elek.x + titresim;

    // Elek gölgesi
    ctx.fillStyle = "rgba(54, 38, 18, 0.16)";
    yuvarlakKutu(ex - 10, elek.ust - 6, elek.g + 20, elek.alt - elek.ust + 26, 16);
    ctx.fill();

    // Elek yüzeyi (krem-keten / ince tel elek)
    const elekGr = ctx.createLinearGradient(ex, elek.ust, ex + elek.g, elek.ust);
    elekGr.addColorStop(0, "#EFE4C8");
    elekGr.addColorStop(0.5, "#F9F3E1");
    elekGr.addColorStop(1, "#EFE4C8");
    ctx.fillStyle = elekGr;
    ctx.fillRect(ex, elek.ust - 8, elek.g, elek.alt - elek.ust + 16);

    // Akan elek şeritleri
    ctx.save();
    ctx.beginPath();
    ctx.rect(ex, elek.ust - 4, elek.g, elek.alt - elek.ust + 8);
    ctx.clip();

    ctx.strokeStyle = "rgba(139, 108, 66, 0.17)";
    ctx.lineWidth = 1.5;
    for (let y = elek.ust - 32 + bantKayma; y < elek.alt + 16; y += 32) {
      ctx.beginPath();
      ctx.moveTo(ex, y);
      ctx.lineTo(ex + elek.g, y);
      ctx.stroke();
    }
    // 4 ince şerit çizgisi (klavye 1-4 ve görsel akış için)
    ctx.strokeStyle = "rgba(139, 108, 66, 0.11)";
    for (let s = 1; s < 4; s++) {
      const sx = ex + (elek.g / 4) * s;
      ctx.beginPath();
      ctx.moveTo(sx, elek.ust);
      ctx.lineTo(sx, elek.alt);
      ctx.stroke();
    }
    ctx.restore();

    // Elek yan ahşap korkulukları
    const ray = 12;
    ctx.fillStyle = "#8C5A2B";
    ctx.fillRect(ex - ray, elek.ust - 10, ray, elek.alt - elek.ust + 24);
    ctx.fillRect(ex + elek.g, elek.ust - 10, ray, elek.alt - elek.ust + 24);
    ctx.fillStyle = "#B27A43";
    ctx.fillRect(ex - ray + 2, elek.ust - 10, 4, elek.alt - elek.ust + 24);
    ctx.fillRect(ex + elek.g + 2, elek.ust - 10, 4, elek.alt - elek.ust + 24);

    // 4. Elek üstündeki öğeler
    for (const o of ogeler) {
      const r = RESIM[o.tur];
      if (!r) continue;
      ctx.save();
      ctx.translate(o.x + titresim * 0.5, o.y);
      ctx.rotate(o.aci);
      // Hafif zemin gölgesi
      ctx.fillStyle = "rgba(45, 30, 12, 0.18)";
      ctx.beginPath();
      ctx.ellipse(2, 6, o.r * 0.85, o.r * 0.62, 0, 0, Math.PI * 2);
      ctx.fill();
      const olcek = (o.r * 2.45) / r.g;
      ctx.drawImage(r.c, -(r.g * olcek) / 2, -(r.y * olcek) / 2, r.g * olcek, r.y * olcek);
      ctx.restore();
    }

    // 5. Üstte Patoz Makinesi Ağzı
    cizPatoz(ex, titresim);

    // 6. Altta Duayeri Fındık Çuvalı
    cizCuval();

    // 7. Fırlatılan (ayıklanan) öğeler
    for (const u of ucanlar) {
      const r = RESIM[u.tur];
      if (!r) continue;
      ctx.save();
      ctx.globalAlpha = sinirla(u.omur / u.max, 0, 1);
      ctx.translate(u.x, u.y);
      ctx.rotate(u.aci);
      const olcek = (u.r * 2.45) / r.g;
      ctx.drawImage(r.c, -(r.g * olcek) / 2, -(r.y * olcek) / 2, r.g * olcek, r.y * olcek);
      ctx.restore();
    }

    // 8. Parçacıklar
    for (const p of parcaciklar) {
      ctx.globalAlpha = sinirla(p.omur / p.max, 0, 1);
      ctx.fillStyle = p.renk;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // 9. Puan / uyarı yazıları
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    for (const yz of yazilar) {
      ctx.save();
      ctx.globalAlpha = sinirla(yz.omur / yz.max, 0, 1);
      ctx.font = (yz.buyuk ? "800 22px" : "700 17px") + " Inter, sans-serif";
      ctx.lineWidth = 4;
      ctx.strokeStyle = "rgba(255, 251, 239, 0.92)";
      ctx.strokeText(yz.metin, yz.x, yz.y);
      ctx.fillStyle = yz.renk;
      ctx.fillText(yz.metin, yz.x, yz.y);
      ctx.restore();
    }
  }

  function cizPatoz(ex, titresim) {
    const pG = elek.g + 46;
    const pX = ex - 23;
    const pY = Math.max(-8, elek.ust - 76);
    const pH = elek.ust - pY + 4;

    // Egzoz borusu (sağda)
    ctx.fillStyle = "#525954";
    ctx.save();
    ctx.translate(pX + pG - 18, pY + pH * 0.45);
    ctx.rotate(-0.35);
    ctx.fillRect(0, -9, 44, 18);
    ctx.fillStyle = "#3A403C";
    ctx.fillRect(38, -11, 8, 22);
    ctx.restore();

    // Patoz ana gövdesi (klasik kırmızı-yeşil Karadeniz patozu)
    const govdeGr = ctx.createLinearGradient(pX, pY, pX, pY + pH);
    govdeGr.addColorStop(0, dalgaKalan > 0 ? "#D95D24" : "#B83B28");
    govdeGr.addColorStop(1, dalgaKalan > 0 ? "#A63E14" : "#8B281B");
    ctx.fillStyle = govdeGr;
    yuvarlakKutu(pX, pY, pG, pH - 12, 12);
    ctx.fill();
    ctx.strokeStyle = "#5E1B12";
    ctx.lineWidth = 2.5;
    ctx.stroke();

    // Alt döküm ağzı (metal oluk)
    ctx.fillStyle = "#5A605C";
    ctx.fillRect(ex + 6, elek.ust - 16, elek.g - 12, 16);
    ctx.fillStyle = "#2F3431";
    ctx.fillRect(ex + 14, elek.ust - 9, elek.g - 28, 9);

    // Dönen kasnak (solda)
    const kx = pX + 28;
    const ky = pY + pH * 0.48;
    const kr = 18;
    ctx.save();
    ctx.translate(kx, ky);
    ctx.rotate(durum === "oynuyor" && !azHareket ? zaman * (dalgaKalan > 0 ? 15 : 8) : 0);
    ctx.fillStyle = "#3A403C";
    ctx.beginPath();
    ctx.arc(0, 0, kr, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#C5CCD0";
    ctx.lineWidth = 2.4;
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 4;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * -kr, Math.sin(a) * -kr);
      ctx.lineTo(Math.cos(a) * kr, Math.sin(a) * kr);
      ctx.stroke();
    }
    ctx.fillStyle = "#E5B44A";
    ctx.beginPath();
    ctx.arc(0, 0, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Patoz üst etiketi
    ctx.fillStyle = "#FFF5D6";
    ctx.font = "800 " + (W < 580 ? "13px" : "15px") + " Inter, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(dalgaKalan > 0 ? "⚡ PATOZ HIZLANDI!" : "DUAYERİ PATOZ", ex + elek.g / 2, pY + pH * 0.46 + titresim * 0.3);
  }

  function cizCuval() {
    const hataSars = cuvalHata > 0 && !azHareket ? Math.sin(cuvalHata * 26) * 8 * cuvalHata : 0;
    const zipla = cuvalZipla > 0 && !azHareket ? Math.sin(cuvalZipla * Math.PI) * 5 : 0;
    const cx = elek.x - 16 + hataSars;
    const cg = elek.g + 32;
    const cy = elek.alt - 4 + zipla;
    const ch = H - cy + 16;

    // Çuval ağzı (iç karanlık)
    ctx.fillStyle = "#4A3219";
    ctx.beginPath();
    ctx.ellipse(cx + cg / 2, cy + 4, cg * 0.49, 15, 0, 0, Math.PI * 2);
    ctx.fill();

    // Çuvalın içindeki biriken fındık tepesi
    const doluluk = sinirla(temizGiren / 35, 0, 1);
    if (doluluk > 0.02) {
      ctx.fillStyle = "#B06931";
      ctx.beginPath();
      ctx.ellipse(cx + cg / 2, cy + 5 - doluluk * 7, cg * (0.28 + doluluk * 0.17), 8 + doluluk * 7, 0, Math.PI, Math.PI * 2);
      ctx.fill();
    }

    // Çuval gövdesi (jüt / keten dokulu)
    const cGr = ctx.createLinearGradient(cx, cy, cx, cy + ch);
    cGr.addColorStop(0, cuvalHata > 0.2 ? "#C86B58" : "#C99A60");
    cGr.addColorStop(1, cuvalHata > 0.2 ? "#944234" : "#9E6E3A");
    ctx.fillStyle = cGr;
    ctx.beginPath();
    ctx.moveTo(cx + 8, cy + 6);
    ctx.quadraticCurveTo(cx + cg / 2, cy + 22, cx + cg - 8, cy + 6);
    ctx.lineTo(cx + cg + 6, cy + ch);
    ctx.lineTo(cx - 6, cy + ch);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = "#6F4820";
    ctx.lineWidth = 2.5;
    ctx.stroke();

    // Çuval ağız kıvrımı
    ctx.strokeStyle = "#E5C18A";
    ctx.lineWidth = 6;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(cx + 8, cy + 6);
    ctx.quadraticCurveTo(cx + cg / 2, cy + 22, cx + cg - 8, cy + 6);
    ctx.stroke();

    // Çuval baskısı
    ctx.fillStyle = "rgba(69, 41, 14, 0.72)";
    ctx.font = "800 " + (W < 580 ? "13px" : "15px") + " Inter, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("DUAYERİ FINDIK ÇUVALI", cx + cg / 2, cy + Math.min(48, ch * 0.48));
  }

  // ---------- Oyun döngüsü ----------
  function dongu(simdi) {
    const dt = sonKare ? Math.min(0.05, (simdi - sonKare) / 1000) : 0.016;
    sonKare = simdi;
    guncelle(dt);
    ciz();
    rafId = requestAnimationFrame(dongu);
  }

  // ---------- Ekran geçişleri ----------
  function tamEkranAyarla(acik) {
    document.documentElement.classList.toggle("oyun-tam-ekran", acik && tamEkranMi.matches);
    olculendir();
  }

  function baslat() {
    sesHazirla();
    durum = "oynuyor";
    skor = 0;
    kalan = SURE;
    seri = 0;
    carpan = 1;
    ayiklanan = 0;
    temizGiren = 0;
    kacanCop = 0;
    yanlisAtilan = 0;
    ogeler = [];
    ucanlar = [];
    parcaciklar = [];
    yazilar = [];
    egzoz = [];
    sonrakiUretim = 0.25;
    dalgaKalan = 0;
    tetiklenenDalgalar.clear();
    cuvalZipla = 0;
    cuvalHata = 0;

    elGiris.hidden = true;
    elDurdu.hidden = true;
    elSonuc.hidden = true;
    sahne.classList.add("oynaniyor");
    tamEkranAyarla(true);
    hudGuncelle();
    sahne.focus({ preventScroll: true });
    olay("patoz_basla");
  }

  function duraklat() {
    if (durum !== "oynuyor") return;
    durum = "durdu";
    elDurdu.hidden = false;
    elDevam.focus({ preventScroll: true });
  }

  function devamEt() {
    if (durum !== "durdu") return;
    durum = "oynuyor";
    elDurdu.hidden = true;
    sonKare = performance.now();
    sahne.focus({ preventScroll: true });
  }

  function cikis() {
    durum = "giris";
    sahne.classList.remove("oynaniyor", "son-saniyeler");
    tamEkranAyarla(false);
    elDurdu.hidden = true;
    elSonuc.hidden = true;
    elGiris.hidden = false;
    girisRekorGoster();
  }

  function oyunuBitir() {
    durum = "sonuc";
    sahne.classList.remove("oynaniyor", "son-saniyeler");
    tamEkranAyarla(false);
    sesler.bitis();

    const eskiRekor = rekorOku();
    const yeniRekor = skor > eskiRekor;
    const guncelRekor = yeniRekor ? skor : eskiRekor;
    if (yeniRekor) yaz(REKOR_ANAHTARI, String(skor));

    const toplamIslem = ayiklanan + temizGiren + kacanCop + yanlisAtilan;
    const dogruIslem = ayiklanan + temizGiren;
    const randiman = toplamIslem > 0 ? Math.round((dogruIslem / toplamIslem) * 100) : 100;

    const [, unvan, not] = UNVANLAR.find(([esik]) => skor >= esik) || UNVANLAR[UNVANLAR.length - 1];
    $("sonucUnvan").textContent = unvan;
    $("sonucNot").textContent = not;
    $("sonucSkor").textContent = String(skor);
    $("sonucYeniRekor").hidden = !yeniRekor;
    $("sonucAyiklanan").textContent = String(ayiklanan);
    $("sonucRandiman").textContent = "%" + randiman;
    $("sonucRekor").textContent = String(guncelRekor);

    elSonuc.hidden = false;
    $("sonucUnvan").focus({ preventScroll: true });
    olay("patoz_bitis", { skor, ayiklanan, randiman, yeniRekor });
  }

  // ---------- Girdi olayları ----------
  function canvasNoktasi(ev) {
    const r = canvas.getBoundingClientRect();
    return {
      x: ((ev.clientX - r.left) / r.width) * W,
      y: ((ev.clientY - r.top) / r.height) * H,
    };
  }

  canvas.addEventListener("pointerdown", (ev) => {
    if (durum !== "oynuyor") return;
    ev.preventDefault();
    basili = true;
    const p = canvasNoktasi(ev);
    noktadaAyikla(p.x, p.y, false);
  });

  canvas.addEventListener("pointermove", (ev) => {
    if (!basili || durum !== "oynuyor") return;
    const p = canvasNoktasi(ev);
    // Sürükleyerek hızlı süpürme sadece çöpleri atar (sağlam fındığa zarar vermez)
    noktadaAyikla(p.x, p.y, true);
  });

  window.addEventListener("pointerup", () => { basili = false; });
  window.addEventListener("pointercancel", () => { basili = false; });

  window.addEventListener("keydown", (ev) => {
    if (durum === "oynuyor") {
      if (ev.code === "Space" || ev.code === "Enter") {
        ev.preventDefault();
        klavyedenAyikla(-1);
      } else if (ev.key >= "1" && ev.key <= "4") {
        ev.preventDefault();
        klavyedenAyikla(parseInt(ev.key, 10) - 1);
      } else if (ev.key === "Escape" || ev.key === "p" || ev.key === "P") {
        ev.preventDefault();
        duraklat();
      } else if (ev.key === "m" || ev.key === "M") {
        elSes.click();
      }
    } else if (durum === "durdu" && (ev.key === "Escape" || ev.key === "p" || ev.key === "P")) {
      ev.preventDefault();
      devamEt();
    }
  });

  document.addEventListener("visibilitychange", () => {
    if (document.hidden && durum === "oynuyor") duraklat();
  });

  elSes.addEventListener("click", () => {
    sesAcik = !sesAcik;
    yaz(SES_ANAHTARI, sesAcik ? "1" : "0");
    sesDugmeGuncelle();
    if (sesAcik) sesHazirla();
  });

  elDuraklat.addEventListener("click", duraklat);
  const elUstCik = $("oyunKapat");
  if (elUstCik) elUstCik.addEventListener("click", cikis);
  elBasla.addEventListener("click", baslat);
  elDevam.addEventListener("click", devamEt);
  elCik.addEventListener("click", cikis);
  elTekrar.addEventListener("click", baslat);
  elKapat.addEventListener("click", cikis);

  elPaylas.addEventListener("click", async () => {
    const metin = "Duayeri Fındık Patoz & Harman Ayıklama oyununda " + skor + " puan yaptım! Sen kaç randıman çıkarırsın?";
    const url = location.origin + location.pathname;
    olay("patoz_paylas", { skor });
    if (navigator.share) {
      try {
        await navigator.share({ title: "Duayeri Fındık — Patoz Oyunu", text: metin, url });
        return;
      } catch (e) { /* iptal */ }
    }
    try {
      await navigator.clipboard.writeText(metin + " " + url);
      const eski = elPaylas.textContent;
      elPaylas.textContent = "Bağlantı Kopyalandı!";
      setTimeout(() => { elPaylas.textContent = eski; }, 2200);
    } catch (e) { /* pano kapalı */ }
  });

  // Başlatma
  elBasla.disabled = false;
  rafId = requestAnimationFrame(dongu);
})();
