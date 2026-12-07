/* ==========================================================================
   DUAYERİ FINDIK — PATOZ & HARMAN OYUNU (patoz.html)
   Traktöre bağlı kırmızı fındık patozunun esnek hortumuyla harmandan fındık
   çekme ve deneleri çuvallara aktarma oyunu.
   Yayında patoz.min.js kullanılır: bu dosyayı değiştirince onu da güncelleyin.
   ========================================================================== */
window.DuayeriPatoz = (onek, gomulu) => {
  "use strict";

  const on = onek || "";
  const $ = (id) => document.getElementById(on + id);
  const sahne = $("oyunSahne");
  if (!sahne) return null;
  const canvas = $("oyunCanvas");
  const ctx = canvas.getContext("2d");

  // ---------- Ayarlar ----------
  const SURE = gomulu ? 35 : 60;
  const CUVAL_KAPASITE = 60; // Her çuvalda en fazla 60 kg dene birikir, sonra sağa istiflenir
  const BASLANGIC_RANDIMAN = 55;
  const HIZ_DALGALARI = gomulu ? [20, 10] : [40, 20];
  const DALGA_SURESI = 4.5;
  const UNVANLAR = [
    [360, "Harman Ağası", "1 dakikada çuvalları dağ gibi istifledin!"],
    [240, "Patoz Ustası", "Tertemiz dene, yüksek randıman!"],
    [120, "Hortum Kalfası", "İyi çektin, bir turda daha fazla çuval dolar."],
    [0,   "Harman Çırağı", "İlk harmanda olur böyle, bir daha dene!"],
  ];
  const REKOR_ANAHTARI = "duayeri-patoz-kg-rekor";
  const SES_ANAHTARI = "duayeri-oyun-ses";

  const azHareket = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const tamEkranMi = window.matchMedia("(max-width: 768px), (max-height: 520px)");

  const oku = (k) => { try { return localStorage.getItem(k); } catch (e) { return null; } };
  const yaz = (k, v) => { try { localStorage.setItem(k, v); } catch (e) { /* gizli sekme */ } };
  const olay = (ad, veri) => window.DuayeriTracker && window.DuayeriTracker.pushEvent(ad, veri || {});
  const rast = (a, b) => a + Math.random() * (b - a);
  const sinirla = (v, a, b) => Math.max(a, Math.min(b, v));

  // ---------- 3x Offscreen Sprite'lar ----------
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

  function findikCiz(k, r, renkler, altinMi) {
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
    k.beginPath();
    k.ellipse(0, -r * 0.64, r * 0.56, r * 0.25, 0, 0, Math.PI * 2);
    k.fillStyle = sap;
    k.fill();
    if (altinMi) {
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
  }

  const RESIM = {
    findik: resimYap(62, 62, (k) => {
      // Zuruflu harman fındığı (yeşil kabuk + kahve fındık)
      k.fillStyle = "#5B8A3F";
      k.strokeStyle = "#315224";
      k.lineWidth = 1.6;
      for (const aci of [-0.45, 0, 0.45]) {
        k.save();
        k.rotate(aci);
        k.beginPath();
        k.ellipse(0, -8, 10, 18, 0, 0, Math.PI * 2);
        k.fill();
        k.stroke();
        k.restore();
      }
      findikCiz(k, 16, ["#E5AB6B", "#B06931", "#693816", "#EED6AE"], false);
    }),
    altin: resimYap(64, 64, (k) => {
      const glow = k.createRadialGradient(0, 0, 8, 0, 0, 30);
      glow.addColorStop(0, "rgba(255, 224, 110, 0.6)");
      glow.addColorStop(1, "rgba(255, 224, 110, 0)");
      k.fillStyle = glow;
      k.beginPath();
      k.arc(0, 0, 30, 0, Math.PI * 2);
      k.fill();
      findikCiz(k, 19, ["#FFF5B8", "#EEBA30", "#9E6A10", "#FFF9DE"], true);
    }),
    tas: resimYap(60, 60, (k) => {
      k.beginPath();
      k.moveTo(-18, 6); k.lineTo(-14, -12); k.lineTo(3, -18);
      k.lineTo(19, -8); k.lineTo(20, 9); k.lineTo(5, 18); k.lineTo(-12, 15);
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
    }),
    dal: resimYap(66, 66, (k) => {
      k.strokeStyle = "#5C391D";
      k.lineWidth = 7;
      k.beginPath();
      k.moveTo(-22, 14);
      k.quadraticCurveTo(-2, 2, 22, -14);
      k.stroke();
      k.lineWidth = 4.5;
      k.beginPath();
      k.moveTo(-2, 2);
      k.lineTo(14, 15);
      k.moveTo(4, -3);
      k.lineTo(-8, -18);
      k.stroke();
    }),
  };

  sahne.querySelectorAll(".oyun-aciklama canvas[data-resim]").forEach((c) => {
    const r = RESIM[c.dataset.resim];
    if (!r) return;
    c.width = r.c.width;
    c.height = r.c.height;
    c.getContext("2d").drawImage(r.c, 0, 0);
  });

  // ---------- Web Audio ----------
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
    g.gain.linearRampToValueAtTime(kazanc || 0.13, t0 + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + sure);
    osc.connect(g);
    g.connect(ctxS.destination);
    osc.start(t0);
    osc.stop(t0 + sure + 0.02);
  }
  const sesler = {
    cek(seri) {
      const baz = 280 + Math.min(seri, 14) * 24;
      ton(baz, baz * 1.55, 0.08, "triangle", 0.11);
    },
    altin() {
      ton(587, 784, 0.12, "triangle", 0.14, 0);
      ton(880, 1174, 0.2, "triangle", 0.15, 0.07);
    },
    cuvalDoldu() {
      [523, 659, 784].forEach((f, i) => ton(f, f, 0.15, "triangle", 0.13, i * 0.07));
    },
    tikandi() {
      ton(150, 72, 0.22, "sawtooth", 0.15);
    },
    dalga() {
      ton(220, 340, 0.18, "triangle", 0.11, 0);
      ton(340, 460, 0.2, "triangle", 0.11, 0.12);
    },
    bitis() {
      [523, 659, 784, 1046].forEach((f, i) => ton(f, f, 0.22, "triangle", 0.12, i * 0.09));
    },
  };

  // ---------- DOM ----------
  const elSkor = $("oyunSkor");
  const elSure = $("oyunSure");
  const elRandiman = $("oyunRandiman");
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
    if (!elGirisRekor) return;
    const r = rekorOku();
    if (r > 0) {
      elGirisRekor.textContent = "En yüksek hasadın: " + r + " kg";
      elGirisRekor.hidden = false;
    } else elGirisRekor.hidden = true;
  }
  girisRekorGoster();

  // ---------- Boyutlandırma ----------
  let W = 960;
  let H = 540;
  let dpr = 1;
  let harmanY = 235; // Harman alanının başladığı Y

  function olculendir() {
    const rect = sahne.getBoundingClientRect();
    if (!rect.width || !rect.height) return; // köy oyununda gizliyken
    const eskiW = W, eskiH = H, eskiY = harmanY;
    W = Math.max(280, Math.round(sahne.clientWidth || rect.width));
    H = Math.max(220, Math.round(sahne.clientHeight || rect.height));
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    harmanY = Math.round(H * (W < 580 ? 0.42 : 0.44));
    // Telefon çevrilince harmandakiler yeni ekrana taşınır
    const kx = W / eskiW, ky = (H - harmanY) / (eskiH - eskiY);
    for (const o of ogeler) {
      o.x *= kx;
      o.y = harmanY + (o.y - eskiY) * ky;
    }
    hortum.x *= kx;
    hortum.hedefX *= kx;
    hortum.y = harmanY + (hortum.y - eskiY) * ky;
    hortum.hedefY = harmanY + (hortum.hedefY - eskiY) * ky;
  }

  // ---------- Oyun Durumu ----------
  let durum = "giris";
  let skor = 0; // Toplam kg
  let randiman = BASLANGIC_RANDIMAN;
  let kalan = SURE;
  let seri = 0;
  let cekilen = 0;
  let hatalar = 0;
  let dolanCuval = 0;
  let cuvalIci = 0; // Mevcut çuvaldaki kg (max 60 kg)
  let tikanma = 0;
  let dalgaKalan = 0;
  let tetiklenenDalgalar = new Set();
  let zaman = 0;
  let sonKare = 0;
  let donguId = 0;

  // Hortum ucu konumu
  let hortum = { x: 480, y: 380, hedefX: 480, hedefY: 380 };
  let tuslar = { sol: false, sag: false, yukari: false, asagi: false };

  let ogeler = [];
  let zurufEgzoz = [];
  let deneDusen = [];
  let parcaciklar = [];
  let yazilar = [];

  olculendir();
  if ("ResizeObserver" in window) new ResizeObserver(olculendir).observe(sahne);
  else window.addEventListener("resize", olculendir);

  function carpanHesapla() {
    if (seri >= 16) return 3;
    if (seri >= 8) return 2;
    return 1;
  }

  function hudGuncelle() {
    elSkor.textContent = String(skor);
    elSure.textContent = String(Math.ceil(kalan));
    if (elRandiman) elRandiman.textContent = String(randiman);
    elCubuk.style.transform = "scaleX(" + sinirla(kalan / SURE, 0, 1).toFixed(4) + ")";
    sahne.classList.toggle("son-saniyeler", kalan <= 10 && durum === "oynuyor");
    const c = carpanHesapla();
    elCarpan.textContent = "×" + c;
    elCarpan.classList.toggle("acik", c > 1);
  }

  function yaziEkle(x, y, metin, renk, buyuk) {
    yazilar.push({ x, y, metin, renk, buyuk: !!buyuk, omur: 0.95, max: 0.95 });
  }

  function parcacikSac(x, y, renk, adet) {
    if (azHareket) return;
    for (let i = 0; i < adet; i++) {
      const a = rast(0, Math.PI * 2);
      const h = rast(45, 160);
      parcaciklar.push({ x, y, vx: Math.cos(a) * h, vy: Math.sin(a) * h - 30, r: rast(2.5, 5), renk, omur: rast(0.3, 0.58), max: 0.58 });
    }
  }

  function harmanDoldur(adet) {
    const marjX = 36;
    const minY = harmanY + 34;
    const maxY = H - 30;
    for (let i = 0; i < adet; i++) {
      const zar = Math.random();
      let tur;
      if (zar < 0.08) tur = "altin";
      else if (zar < 0.74) tur = "findik";
      else if (zar < 0.88) tur = "tas";
      else tur = "dal";

      let x = rast(marjX, W - marjX);
      let y = rast(minY, maxY);
      // Hortum ucunun hemen üstünde taş çıkmasın
      if ((tur === "tas" || tur === "dal") && Math.hypot(x - hortum.x, y - hortum.y) < 110) {
        x = hortum.x < W / 2 ? rast(W * 0.55, W - marjX) : rast(marjX, W * 0.45);
      }
      ogeler.push({
        tur,
        kotu: tur === "tas" || tur === "dal",
        x, y,
        r: tur === "tas" || tur === "dal" ? 20 : 19,
        aci: rast(-1, 1),
        cekiliyor: 0,
      });
    }
  }

  // ---------- Güncelleme ----------
  function guncelle(dt) {
    zaman += dt;

    if (durum !== "oynuyor") return;

    kalan = Math.max(0, kalan - dt);
    if (kalan <= 0) {
      oyunuBitir();
      return;
    }

    // Turbo dalga kontrolü
    for (const d of HIZ_DALGALARI) {
      if (kalan <= d && !tetiklenenDalgalar.has(d)) {
        tetiklenenDalgalar.add(d);
        dalgaKalan = DALGA_SURESI;
        sesler.dalga();
        yaziEkle(W / 2, harmanY + 26, "⚡ PATOZ GAZ VERDİ! GÜÇLÜ ÇEKİM!", "#A8560A", true);
        harmanDoldur(6);
      }
    }
    if (dalgaKalan > 0) dalgaKalan = Math.max(0, dalgaKalan - dt);
    if (tikanma > 0) tikanma = Math.max(0, tikanma - dt);

    // Klavye ile hortum hareketi
    const khiz = 420 * dt;
    if (tuslar.sol) hortum.hedefX -= khiz;
    if (tuslar.sag) hortum.hedefX += khiz;
    if (tuslar.yukari) hortum.hedefY -= khiz;
    if (tuslar.asagi) hortum.hedefY += khiz;

    hortum.hedefX = sinirla(hortum.hedefX, 24, W - 24);
    hortum.hedefY = sinirla(hortum.hedefY, harmanY + 14, H - 20);
    hortum.x += (hortum.hedefX - hortum.x) * Math.min(1, dt * 16);
    hortum.y += (hortum.hedefY - hortum.y) * Math.min(1, dt * 16);

    // Harmanda yeterli fındık kalsın
    const iyiSayisi = ogeler.filter((o) => !o.kotu).length;
    if (iyiSayisi < 12) harmanDoldur(6);
    if (ogeler.length > 36) {
      const kotuIdx = ogeler.findIndex((o) => o.kotu);
      if (kotuIdx >= 0) ogeler.splice(kotuIdx, 1);
    }

    // Hortum vakum fiziği
    const cekimYaricapi = (dalgaKalan > 0 ? 94 : 72) * (W < 580 ? 0.9 : 1);
    const yutmaYaricapi = 24;

    if (tikanma <= 0) {
      for (let i = ogeler.length - 1; i >= 0; i--) {
        const o = ogeler[i];
        const dx = hortum.x - o.x;
        const dy = hortum.y - o.y;
        const mesafe = Math.hypot(dx, dy);

        // Kötü nesneler (taş/dal) sadece çok yaklaşınca çekilir (adil oynanış)
        const esik = o.kotu ? 32 : cekimYaricapi;
        if (mesafe < esik) {
          const guc = o.kotu ? 260 : (dalgaKalan > 0 ? 520 : 380);
          const oran = 1 - mesafe / esik;
          o.x += (dx / Math.max(1, mesafe)) * guc * (0.4 + oran) * dt;
          o.y += (dy / Math.max(1, mesafe)) * guc * (0.4 + oran) * dt;
          o.aci += dt * 10;
          o.cekiliyor = Math.min(1, o.cekiliyor + dt * 6);
        } else {
          o.cekiliyor = Math.max(0, o.cekiliyor - dt * 4);
        }

        if (mesafe < yutmaYaricapi) {
          ogeler.splice(i, 1);
          if (!o.kotu) {
            cekilen++;
            seri++;
            const c = carpanHesapla();
            const temelKg = o.tur === "altin" ? 6 : 3;
            const kazancKg = temelKg * (c > 1 ? 1 + (c - 1) * 0.5 : 1);
            const eklenen = Math.round(kazancKg);
            skor += eklenen;
            cuvalIci += eklenen;
            if (o.tur === "altin") {
              sesler.altin();
              parcacikSac(hortum.x, hortum.y, "#F6C84C", 10);
              yaziEkle(hortum.x, hortum.y - 18, "ALTIN +" + eklenen + " kg!", "#A86B00", true);
            } else {
              sesler.cek(seri);
              parcacikSac(hortum.x, hortum.y, "#D9A05B", 5);
              yaziEkle(hortum.x, hortum.y - 14, "+" + eklenen + " kg", "#2B6B2E", c > 1);
            }

            // Patozdan üst borudan zuruf püskürsün & çuvala dene fındık düşsün!
            if (!azHareket) {
              for (let z = 0; z < 3; z++) {
                zurufEgzoz.push({
                  x: W * 0.60,
                  y: harmanY - 120,
                  vx: rast(90, 200),
                  vy: rast(-120, -40),
                  r: rast(3, 6),
                  renk: Math.random() < 0.7 ? "#6D9944" : "#BFA97A",
                  omur: rast(0.45, 0.8),
                  max: 0.8,
                });
              }
              deneDusen.push({
                x: W * 0.68 + rast(-12, 12),
                y: harmanY - 58,
                vy: rast(120, 180),
                omur: 0.45,
              });
            }

            // Çuval 60 kg doldu mu? En sağ tarafa istifle!
            while (cuvalIci >= CUVAL_KAPASITE) {
              cuvalIci -= CUVAL_KAPASITE;
              dolanCuval++;
              sesler.cuvalDoldu();
              parcacikSac(W * 0.90, harmanY - 36, "#F2C12E", 14);
              yaziEkle(W * 0.86, harmanY - 68, "60 KG ÇUVAL İSTİFLENDİ!", "#2B6B2E", true);
            }
          } else {
            // Taş veya kuru dal: hem kg düşer hem fındık randımanı düşer!
            hatalar++;
            seri = 0;
            tikanma = 0.65;
            const kgCeza = o.tur === "tas" ? 6 : 4;
            const randCeza = o.tur === "tas" ? 3 : 2;
            const gercekKayip = Math.min(skor, kgCeza);
            skor = Math.max(0, skor - kgCeza);
            cuvalIci = Math.max(0, cuvalIci - gercekKayip);
            randiman = Math.max(25, randiman - randCeza);
            sesler.tikandi();
            parcacikSac(hortum.x, hortum.y, "#A32A1C", 10);
            yaziEkle(hortum.x, hortum.y - 18, (o.tur === "tas" ? "Taş! −" : "Dal! −") + kgCeza + " kg • Randıman −" + randCeza, "#A32A1C", true);
          }
          hudGuncelle();
        }
      }
    }

    // Parçacıklar & egzoz
    for (let i = zurufEgzoz.length - 1; i >= 0; i--) {
      const z = zurufEgzoz[i];
      z.x += z.vx * dt;
      z.y += z.vy * dt;
      z.vy += 190 * dt;
      z.omur -= dt;
      if (z.omur <= 0) zurufEgzoz.splice(i, 1);
    }
    for (let i = deneDusen.length - 1; i >= 0; i--) {
      const d = deneDusen[i];
      d.y += d.vy * dt;
      d.omur -= dt;
      if (d.omur <= 0) deneDusen.splice(i, 1);
    }
    for (let i = parcaciklar.length - 1; i >= 0; i--) {
      const p = parcaciklar[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 280 * dt;
      p.omur -= dt;
      if (p.omur <= 0) parcaciklar.splice(i, 1);
    }
    for (let i = yazilar.length - 1; i >= 0; i--) {
      const yz = yazilar[i];
      yz.y -= 38 * dt;
      yz.omur -= dt;
      if (yz.omur <= 0) yazilar.splice(i, 1);
    }

    hudGuncelle();
  }

  // ---------- Çizim: Traktör + Kırmızı Karadeniz Patozu + Çuvallar ----------
  const yatayTelefon = () => tamEkranMi.matches && W > H;
  // Yatay telefonda makine üstteki göstergelerin altına sığacak kadar küçülür
  const makineOlcegi = () => sinirla(Math.min(W / 960, (harmanY - 62) / 150), 0.5, 1.05);

  function cizTraktorVePatoz() {
    const titr = durum === "oynuyor" && !azHareket
      ? Math.sin(zaman * (dalgaKalan > 0 ? 60 : 38)) * (tikanma > 0 ? 3.5 : 1.3)
      : 0;
    const zeminY = harmanY;
    const sc = makineOlcegi();

    ctx.save();

    // 1. Arka yamaç (Karadeniz yeşili + toprak yol)
    const gok = ctx.createLinearGradient(0, 0, 0, zeminY);
    gok.addColorStop(0, "#4B6E3A");
    gok.addColorStop(0.6, "#658545");
    gok.addColorStop(1, "#8A7A58");
    ctx.fillStyle = gok;
    ctx.fillRect(0, 0, W, zeminY);

    // 2. Zuruf egzoz parçacıkları (patoz arkasından havaya savrulan zuruflar)
    for (const z of zurufEgzoz) {
      ctx.globalAlpha = sinirla(z.omur / z.max, 0, 1);
      ctx.fillStyle = z.renk;
      ctx.beginPath();
      ctx.arc(z.x, z.y, z.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // 3. Kırmızı Traktör (Sol tarafta, fotoğraftaki gibi beyaz tenteli & beyaz jantlı)
    const tx = yatayTelefon() ? Math.max(W * 0.14, W * 0.51 - 290 * sc) : W * 0.14;
    const ty = zeminY - 12 + titr * 0.6;

    ctx.save();
    ctx.translate(tx, ty);
    ctx.scale(sc, sc);

    // Egzoz bacası
    ctx.fillStyle = "#2E3234";
    ctx.fillRect(-34, -104, 6, 48);
    // Motor kaputu (kırmızı)
    ctx.fillStyle = "#C93226";
    ctx.strokeStyle = "#7D1B13";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(-62, -66, 78, 34, 6);
    ctx.fill();
    ctx.stroke();
    // Beyaz yan şerit
    ctx.fillStyle = "#F7F4EC";
    ctx.fillRect(-56, -54, 62, 7);
    // Beyaz tente çatısı & direkleri
    ctx.strokeStyle = "#5A241C";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(12, -66); ctx.lineTo(18, -118);
    ctx.moveTo(64, -66); ctx.lineTo(68, -118);
    ctx.stroke();
    ctx.fillStyle = "#F4F1E8";
    ctx.beginPath();
    ctx.roundRect(6, -124, 72, 10, 4);
    ctx.fill();
    // Arka çamurluk
    ctx.fillStyle = "#B82B20";
    ctx.beginPath();
    ctx.arc(44, -36, 40, Math.PI * 1.05, Math.PI * 1.95);
    ctx.fill();
    // Ön küçük teker
    ctx.fillStyle = "#232526";
    ctx.beginPath(); ctx.arc(-44, -16, 19, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#EFECE4";
    ctx.beginPath(); ctx.arc(-44, -16, 10, 0, Math.PI * 2); ctx.fill();
    // Arka büyük teker (beyaz jant)
    ctx.fillStyle = "#232526";
    ctx.beginPath(); ctx.arc(44, -30, 35, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#EFECE4";
    ctx.beginPath(); ctx.arc(44, -30, 21, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#484D50";
    ctx.beginPath(); ctx.arc(44, -30, 8, 0, Math.PI * 2); ctx.fill();
    // Şaft bağlantısı (traktörden patoza)
    ctx.strokeStyle = "#3E4346";
    ctx.lineWidth = 8;
    ctx.beginPath(); ctx.moveTo(76, -34); ctx.lineTo(148, -34); ctx.stroke();
    ctx.restore();

    // 4. Kırmızı Karadeniz Patoz Makinesi (Fotoğraftaki gibi silolu, hortumlu, aktif 60 kg çuvallı!)
    const px = W * 0.51;
    const py = zeminY - 12 + titr;

    ctx.save();
    ctx.translate(px, py);
    ctx.scale(sc, sc);

    // Üst zuruf üfleme borusu (yukarı sağa açılı kırmızı boru)
    ctx.strokeStyle = "#C93226";
    ctx.lineWidth = 14;
    ctx.beginPath();
    ctx.moveTo(16, -98);
    ctx.lineTo(74, -168);
    ctx.stroke();

    // Ana gövde (kırmızı çelik kasa)
    const gr = ctx.createLinearGradient(-150, -110, -150, 0);
    gr.addColorStop(0, dalgaKalan > 0 ? "#E04A2B" : "#C93226");
    gr.addColorStop(1, "#8F1F16");
    ctx.fillStyle = gr;
    ctx.strokeStyle = "#5E130D";
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.roundRect(-150, -104, 290, 92, 8);
    ctx.fill();
    ctx.stroke();

    // Üst siklon / elek hunisi
    ctx.fillStyle = "#D43C2E";
    ctx.beginPath();
    ctx.moveTo(-105, -104);
    ctx.lineTo(-90, -152);
    ctx.lineTo(-32, -152);
    ctx.lineTo(-18, -104);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Fotoğraftaki geleneksel yeşil köy manzaralı ön tabela!
    ctx.fillStyle = "#CFE8C8";
    ctx.strokeStyle = "#5E130D";
    ctx.lineWidth = 2;
    ctx.fillRect(-132, -62, 86, 36);
    ctx.strokeRect(-132, -62, 86, 36);
    ctx.fillStyle = "#4E8238";
    ctx.beginPath();
    ctx.moveTo(-132, -32);
    ctx.quadraticCurveTo(-108, -54, -84, -38);
    ctx.quadraticCurveTo(-64, -52, -46, -34);
    ctx.lineTo(-46, -26);
    ctx.lineTo(-132, -26);
    ctx.closePath();
    ctx.fill();

    // Dönen kasnak
    ctx.save();
    ctx.translate(-22, -44);
    ctx.rotate(durum === "oynuyor" && !azHareket ? zaman * (dalgaKalan > 0 ? 16 : 9) : 0);
    ctx.fillStyle = "#34393B";
    ctx.beginPath(); ctx.arc(0, 0, 17, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "#D8DFE2";
    ctx.lineWidth = 2.2;
    for (let i = 0; i < 3; i++) {
      const a = (i * Math.PI) / 3;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * -15, Math.sin(a) * -15);
      ctx.lineTo(Math.cos(a) * 15, Math.sin(a) * 15);
      ctx.stroke();
    }
    ctx.fillStyle = "#F2C14E";
    ctx.beginPath(); ctx.arc(0, 0, 5, 0, Math.PI * 2); ctx.fill();
    ctx.restore();

    // Patoz ağzında dolmakta olan aktif çuval (max 60 kg)
    const doluluk = sinirla(cuvalIci / CUVAL_KAPASITE, 0, 1);
    const cx = 86;
    const cy = -44;
    ctx.fillStyle = "#F3EFE4";
    ctx.strokeStyle = "#A39B8B";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(cx - 24, cy, 48, 56, 10);
    ctx.fill();
    ctx.stroke();
    if (doluluk > 0.02) {
      ctx.fillStyle = "#C48A47";
      ctx.beginPath();
      ctx.roundRect(cx - 20, cy + 52 - doluluk * 46, 40, doluluk * 46, 7);
      ctx.fill();
    }
    ctx.strokeStyle = "#C93226";
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(cx - 22, cy + 4); ctx.lineTo(cx + 22, cy + 4); ctx.stroke();
    // Aktif çuval kg etiketi
    ctx.fillStyle = "#2E2419";
    ctx.font = "800 11px Inter, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(cuvalIci + "/60 kg", cx, cy + 29);

    ctx.restore();

    // 5. EN SAĞ TARAFTA: Dolan 60 kg çuvalların istifi!
    cizDolanCuvallar(zeminY, sc);

    // Çuvala düşen dene fındıklar
    for (const d of deneDusen) {
      ctx.fillStyle = "#B06931";
      ctx.beginPath();
      ctx.arc(d.x, d.y, 4.5, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }

  function cizDolanCuvallar(zeminY, sc) {
    // En sağ tarafta 60 kg'lık dolan çuvalların düzenli istifi
    const sagX = W - 16;
    const alanG = Math.round(165 * sc);
    const basX = sagX - alanG;

    // İstif altlığı (ahşap palet / branda)
    ctx.fillStyle = "rgba(84, 54, 24, 0.72)";
    ctx.beginPath();
    ctx.roundRect(basX, zeminY - 12, alanG, 10, 4);
    ctx.fill();

    // İstif başlık rozeti (paletin hemen altında, üst sağ HUD düğmeleriyle çakışmaz)
    const rozetY = zeminY + 6;
    ctx.fillStyle = "#2E5233";
    ctx.beginPath();
    ctx.roundRect(basX + 4, rozetY, alanG - 8, 24, 12);
    ctx.fill();
    ctx.fillStyle = "#FFFBEF";
    ctx.font = "800 " + Math.max(10, Math.round(11.5 * sc)) + "px Inter, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("İstif: " + dolanCuval + " Çuval (60 kg)", basX + alanG / 2, rozetY + 12);

    // En fazla 9 çuval görsel istif (3 sütun × 3 sıra, daha fazlaysa sayaç artar)
    const gorunen = Math.min(dolanCuval, 9);
    const cg = Math.round(48 * sc);
    const cy = Math.round(32 * sc);
    for (let i = 0; i < gorunen; i++) {
      const col = i % 3;
      const row = Math.floor(i / 3);
      const x = basX + 8 + col * (cg + 4);
      const y = zeminY - 14 - (row + 1) * (cy - 2);

      // Yatay/dik bağlı 60 kg beyaz dene çuvalı
      ctx.fillStyle = "#F5F0E4";
      ctx.strokeStyle = "#8C7F68";
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.roundRect(x, y, cg, cy, 8);
      ctx.fill();
      ctx.stroke();

      // Kırmızı çuval ağız bağı
      ctx.strokeStyle = "#C93226";
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(x + 4, y + 6);
      ctx.lineTo(x + cg - 4, y + 6);
      ctx.stroke();

      // "60" damgası
      ctx.fillStyle = "#69411A";
      ctx.font = "800 " + Math.max(9, Math.round(10 * sc)) + "px Inter, sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("60 kg", x + cg / 2, y + cy * 0.62);
    }
  }

  function cizHortum() {
    // Patozun sol-orta emiş ağzından oyuncunun hortum ucuna kıvrılan kırmızı oluklu hortum
    const sc = makineOlcegi();
    const basX = yatayTelefon() ? W * 0.51 - 106 * sc : W * 0.40;
    const basY = harmanY - (yatayTelefon() ? 12 + 44 * sc : 56);
    const ucX = hortum.x + (tikanma > 0 && !azHareket ? Math.sin(tikanma * 42) * 7 : 0);
    const ucY = hortum.y;

    const cp1x = basX - 40;
    const cp1y = basY + (ucY - basY) * 0.55;
    const cp2x = ucX;
    const cp2y = ucY - 70;

    // Hortum gölgesi
    ctx.save();
    ctx.strokeStyle = "rgba(40, 25, 10, 0.22)";
    ctx.lineWidth = 22;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(basX, basY + 8);
    ctx.bezierCurveTo(cp1x, cp1y + 10, cp2x, cp2y + 10, ucX, ucY + 8);
    ctx.stroke();

    // Ana kırmızı esnek hortum
    ctx.strokeStyle = tikanma > 0 ? "#8F2018" : "#D43C2E";
    ctx.lineWidth = 20;
    ctx.beginPath();
    ctx.moveTo(basX, basY);
    ctx.bezierCurveTo(cp1x, cp1y, cp2x, cp2y, ucX, ucY);
    ctx.stroke();

    // Oluklu (spiral) hortum halkaları
    ctx.strokeStyle = tikanma > 0 ? "#5E120C" : "#9E2218";
    ctx.lineWidth = 20;
    ctx.setLineDash([4, 7]);
    ctx.beginPath();
    ctx.moveTo(basX, basY);
    ctx.bezierCurveTo(cp1x, cp1y, cp2x, cp2y, ucX, ucY);
    ctx.stroke();
    ctx.setLineDash([]);

    // Hortum vakum ağzı + emiş halkası
    const emmeR = dalgaKalan > 0 ? 48 : 36;
    if (durum === "oynuyor" && tikanma <= 0) {
      ctx.strokeStyle = dalgaKalan > 0 ? "rgba(242, 193, 46, 0.55)" : "rgba(255, 251, 239, 0.45)";
      ctx.lineWidth = 2.5;
      ctx.setLineDash([6, 6]);
      ctx.beginPath();
      ctx.arc(ucX, ucY, emmeR + Math.sin(zaman * 10) * 4, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    ctx.fillStyle = "#3A4042";
    ctx.strokeStyle = tikanma > 0 ? "#FF5252" : "#D8DFE2";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(ucX, ucY, 16, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = "#181B1C";
    ctx.beginPath();
    ctx.arc(ucX, ucY, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function ciz() {
    ctx.clearRect(0, 0, W, H);

    // 1. Üstte traktör + patoz + çuvallar
    cizTraktorVePatoz();

    // 2. Altta serili harman alanı (güneşli krem-hasır harman brandası)
    const harmanGr = ctx.createLinearGradient(0, harmanY, 0, H);
    harmanGr.addColorStop(0, "#E7D9B4");
    harmanGr.addColorStop(1, "#D5C090");
    ctx.fillStyle = harmanGr;
    ctx.fillRect(0, harmanY, W, H - harmanY);

    // Harman kenar şeridi
    ctx.strokeStyle = "#8C5A2B";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(0, harmanY);
    ctx.lineTo(W, harmanY);
    ctx.stroke();

    // 3. Harmandaki fındıklar, taşlar ve kuru dallar
    for (const o of ogeler) {
      const r = RESIM[o.tur];
      if (!r) continue;
      ctx.save();
      ctx.translate(o.x, o.y);
      ctx.rotate(o.aci);
      const olcek = ((o.r * 2.35) / r.g) * (1 - o.cekiliyor * 0.25);
      ctx.fillStyle = "rgba(45, 30, 12, 0.16)";
      ctx.beginPath();
      ctx.ellipse(2, 5, o.r * 0.85, o.r * 0.6, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.drawImage(r.c, -(r.g * olcek) / 2, -(r.y * olcek) / 2, r.g * olcek, r.y * olcek);
      ctx.restore();
    }

    // 4. Kırmızı Patoz Hortumu (harmandaki öğelerin üstünde)
    cizHortum();

    // 5. Parçacıklar ve puan yazıları
    for (const p of parcaciklar) {
      ctx.globalAlpha = sinirla(p.omur / p.max, 0, 1);
      ctx.fillStyle = p.renk;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    for (const yz of yazilar) {
      ctx.save();
      ctx.globalAlpha = sinirla(yz.omur / yz.max, 0, 1);
      const punto = yz.buyuk ? 21 : 17, kalin = yz.buyuk ? "800 " : "700 ";
      ctx.font = kalin + punto + "px Inter, sans-serif";
      // Uzun yazı dar ekrana sığar, kenardaki yazı ekrandan taşmaz
      let yg = ctx.measureText(yz.metin).width;
      if (yg > W - 24) {
        ctx.font = kalin + (punto * (W - 24)) / yg + "px Inter, sans-serif";
        yg = W - 24;
      }
      const yx = sinirla(yz.x, yg / 2 + 12, W - yg / 2 - 12);
      ctx.lineWidth = 4;
      ctx.strokeStyle = "rgba(255, 251, 239, 0.94)";
      ctx.strokeText(yz.metin, yx, yz.y);
      ctx.fillStyle = yz.renk;
      ctx.fillText(yz.metin, yx, yz.y);
      ctx.restore();
    }
  }

  function dongu(simdi) {
    const dt = sonKare ? Math.min(0.05, (simdi - sonKare) / 1000) : 0.016;
    sonKare = simdi;
    guncelle(dt);
    ciz();
    const surer = !gomulu || durum === "oynuyor" || durum === "durdu";
    donguId = surer ? requestAnimationFrame(dongu) : 0;
  }

  function donguBaslat() {
    if (donguId) return;
    sonKare = performance.now();
    donguId = requestAnimationFrame(dongu);
  }

  function donguDurdur() {
    if (!donguId) return;
    cancelAnimationFrame(donguId);
    donguId = 0;
  }

  // ---------- Ekran geçişleri ----------
  function tamEkranAyarla(acik) {
    document.documentElement.classList.toggle("oyun-tam-ekran", acik && tamEkranMi.matches);
    olculendir();
  }

  function baslat() {
    sesHazirla();
    if (gomulu) sahne.hidden = false;
    durum = "oynuyor";
    skor = 0;
    randiman = BASLANGIC_RANDIMAN;
    kalan = SURE;
    seri = 0;
    cekilen = 0;
    hatalar = 0;
    dolanCuval = 0;
    cuvalIci = 0;
    tikanma = 0;
    dalgaKalan = 0;
    tetiklenenDalgalar.clear();
    ogeler = [];
    zurufEgzoz = [];
    deneDusen = [];
    parcaciklar = [];
    yazilar = [];

    if (elGiris) elGiris.hidden = true;
    if (elDurdu) elDurdu.hidden = true;
    if (elSonuc) elSonuc.hidden = true;
    sahne.classList.add("oynaniyor");
    if (!gomulu) tamEkranAyarla(true);
    else olculendir();

    hortum.x = hortum.hedefX = W * 0.5;
    hortum.y = hortum.hedefY = harmanY + (H - harmanY) * 0.5;
    harmanDoldur(20);
    hudGuncelle();
    sahne.focus({ preventScroll: true });
    donguBaslat();
    olay("patoz_basla");
  }

  function kapat() {
    durum = "giris";
    donguDurdur();
    sahne.classList.remove("oynaniyor", "son-saniyeler");
    if (elDurdu) elDurdu.hidden = true;
    sahne.hidden = true;
  }

  function duraklat() {
    if (durum !== "oynuyor") return;
    durum = "durdu";
    if (elDurdu) elDurdu.hidden = false;
    if (elDevam) elDevam.focus({ preventScroll: true });
  }

  function devamEt() {
    if (durum !== "durdu") return;
    durum = "oynuyor";
    if (elDurdu) elDurdu.hidden = true;
    sonKare = performance.now();
    sahne.focus({ preventScroll: true });
  }

  function cikis() {
    if (gomulu) {
      kapat();
      gomulu.vazgec();
      return;
    }
    durum = "giris";
    sahne.classList.remove("oynaniyor", "son-saniyeler");
    tamEkranAyarla(false);
    if (elDurdu) elDurdu.hidden = true;
    if (elSonuc) elSonuc.hidden = true;
    if (elGiris) elGiris.hidden = false;
    girisRekorGoster();
  }

  function oyunuBitir() {
    if (gomulu) {
      const oran = sinirla(Math.round((cekilen / Math.max(1, cekilen + hatalar * 2)) * 100), 0, 100);
      const kazanilanR = oran >= 50 && skor >= 45 ? 11 : 7;
      const sonuc = { kg: skor, dolanCuval, randiman: kazanilanR, oran: skor < 45 ? Math.min(45, oran) : oran };
      sesler.bitis();
      kapat();
      setTimeout(() => gomulu.bitti(sonuc), 0);
      return;
    }
    durum = "sonuc";
    sahne.classList.remove("oynaniyor", "son-saniyeler");
    tamEkranAyarla(false);
    sesler.bitis();

    const eskiRekor = rekorOku();
    const yeniRekor = skor > eskiRekor;
    const guncelRekor = yeniRekor ? skor : eskiRekor;
    if (yeniRekor) yaz(REKOR_ANAHTARI, String(skor));

    const [, unvan, not] = UNVANLAR.find(([esik]) => skor >= esik) || UNVANLAR[UNVANLAR.length - 1];
    $("sonucUnvan").textContent = unvan;
    $("sonucNot").textContent = not;
    $("sonucSkor").textContent = String(skor);
    $("sonucYeniRekor").hidden = !yeniRekor;
    $("sonucAyiklanan").textContent = String(dolanCuval);
    $("sonucRandiman").textContent = "%" + randiman;
    $("sonucRekor").textContent = guncelRekor + " kg";

    elSonuc.hidden = false;
    $("sonucUnvan").focus({ preventScroll: true });
    olay("patoz_bitis", { kg: skor, dolanCuval, randiman, yeniRekor });
  }

  // ---------- Girdi ----------
  function nokta(ev) {
    const r = canvas.getBoundingClientRect();
    return { x: ((ev.clientX - r.left) / r.width) * W, y: ((ev.clientY - r.top) / r.height) * H };
  }

  canvas.addEventListener("pointermove", (ev) => {
    if (durum !== "oynuyor") return;
    const p = nokta(ev);
    hortum.hedefX = p.x;
    hortum.hedefY = p.y;
  });

  canvas.addEventListener("pointerdown", (ev) => {
    if (durum !== "oynuyor") return;
    ev.preventDefault();
    const p = nokta(ev);
    hortum.hedefX = p.x;
    hortum.hedefY = p.y;
  });

  window.addEventListener("keydown", (ev) => {
    if (durum === "oynuyor") {
      if (ev.key === "ArrowLeft" || ev.key === "a" || ev.key === "A") { ev.preventDefault(); tuslar.sol = true; }
      else if (ev.key === "ArrowRight" || ev.key === "d" || ev.key === "D") { ev.preventDefault(); tuslar.sag = true; }
      else if (ev.key === "ArrowUp" || ev.key === "w" || ev.key === "W") { ev.preventDefault(); tuslar.yukari = true; }
      else if (ev.key === "ArrowDown" || ev.key === "s" || ev.key === "S") { ev.preventDefault(); tuslar.asagi = true; }
      else if (ev.key === "Escape" || ev.key === "p" || ev.key === "P") { ev.preventDefault(); duraklat(); }
      else if (ev.key === "m" || ev.key === "M") { if (elSes) elSes.click(); }
    } else if (durum === "durdu" && (ev.key === "Escape" || ev.key === "p" || ev.key === "P")) {
      ev.preventDefault();
      devamEt();
    }
  });

  window.addEventListener("keyup", (ev) => {
    if (ev.key === "ArrowLeft" || ev.key === "a" || ev.key === "A") tuslar.sol = false;
    else if (ev.key === "ArrowRight" || ev.key === "d" || ev.key === "D") tuslar.sag = false;
    else if (ev.key === "ArrowUp" || ev.key === "w" || ev.key === "W") tuslar.yukari = false;
    else if (ev.key === "ArrowDown" || ev.key === "s" || ev.key === "S") tuslar.asagi = false;
  });

  document.addEventListener("visibilitychange", () => {
    if (document.hidden && durum === "oynuyor") duraklat();
  });

  if (elSes) elSes.addEventListener("click", () => {
    sesAcik = !sesAcik;
    yaz(SES_ANAHTARI, sesAcik ? "1" : "0");
    sesDugmeGuncelle();
    if (sesAcik) sesHazirla();
  });

  if (elDuraklat) elDuraklat.addEventListener("click", duraklat);
  const elUstCik = $("oyunKapat");
  if (elUstCik) elUstCik.addEventListener("click", cikis);
  if (elBasla) elBasla.addEventListener("click", baslat);
  if (elDevam) elDevam.addEventListener("click", devamEt);
  if (elCik) elCik.addEventListener("click", cikis);
  if (elTekrar) elTekrar.addEventListener("click", baslat);
  if (elKapat) elKapat.addEventListener("click", cikis);

  if (elPaylas) elPaylas.addEventListener("click", async () => {
    const metin = "Duayeri Fındık Patoz oyununda 1 dakikada " + skor + " kg fındık çekip " + dolanCuval + " çuval (60 kg) istifledim! Randıman: %" + randiman;
    const url = "https://duayerifindik.com/patoz.html";
    olay("patoz_paylas", { skor, cekilen, dolanCuval });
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

  if (!gomulu) {
    hortum.x = hortum.hedefX = W * 0.48;
    hortum.y = hortum.hedefY = harmanY + 90;
    harmanDoldur(14);
    if (elBasla) elBasla.disabled = false;
    donguBaslat();
  }

  return { basla: baslat, kapat, duruyorMu: () => durum === "durdu" };
};

// Tek başına patoz.html sayfasında otomatik başlat
if (document.getElementById("oyunSahne") && document.getElementById("oyunSahne").classList.contains("oyun-sahne--patoz")) {
  window.DuayeriPatoz("", null);
}
