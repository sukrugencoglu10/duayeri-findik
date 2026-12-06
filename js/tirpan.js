/* ==========================================================================
   DUAYERİ FINDIK — MOTORLU TIRPAN MİNİ OYUNU (tirpan.html)
   Kütüphane ve görsel dosyası kullanmaz; her şey canvas üzerine çizilir.
   Aynı oyun köy oyununun (seruven.html) tırpan aşamasında da çalışır: orada
   DuayeriTirpan("tirpan-", {...}) ile kurulur, evin iki bahçesi art arda biçilir.
   Yayında tirpan.min.js kullanılır: bu dosyayı değiştirince onu da güncelleyin.
   ========================================================================== */
// onek: öğe id'lerinin başına eklenir | gomulu: { bitti(sonuc), vazgec() } verilirse köy oyununun içindedir
window.DuayeriTirpan = (onek, gomulu) => {
  "use strict";

  const $ = (id) => document.getElementById(onek + id);
  const sahne = $("oyunSahne");
  if (!sahne) return null;
  const canvas = $("oyunCanvas");
  const ctx = canvas.getContext("2d");

  // ---------- Ayarlar (oyunun zorluğu buradan değişir) ----------
  const BENZIN = 30;
  const TOPLAM_BAHCE = 2;
  const TIRPAN_HEDEF_ORAN = 55; // 2 bahçe ortalaması %55 üstü -> 11 randıman, altı -> 7 randıman
  const MAX_RANDIMAN = 55;
  const BAZ_KG_FIYAT = 200; // 55 randıman için kg fiyatı (her 5 puan kayıp −20 TL)
  const BAHCE_MAX_KG = 200; // 2 bahçe toplam max 400 kg
  const FIDAN_RANDIMAN_CEZA = 3;
  const DUSUK_ORAN_RANDIMAN_CEZA = 5;
  const BIDON_EK = gomulu ? 8 : 5;
  const BAHCE_EK = 20;
  const FIDAN_CEZA = 5;
  const TAS_BEKLEME = 1.1;
  const BITIS_ORANI = 0.88;
  const HIZ = 275;
  const UNVANLAR = [
    [65000, "Bahçenin Efendisi", "Yüksek randıman, rekor kazanç!"],
    [45000, "Tırpan Ustası", "İki bahçeyi de tertemiz çıkardın."],
    [25000, "Bahçe Bakıcısı", "Güzel hasat, fidanlara dikkat edersen kazanç uçar."],
    [0, "Tırpan Çırağı", "Motor ısındı, bir daha dene!"],
  ];
  const REKOR_ANAHTARI = "duayeri-tirpan-tl-rekor";
  const SES_ANAHTARI = "duayeri-oyun-ses";

  const HUCRE = 20;
  const KESIM = 30;
  const SAP = 62;
  // Yan yana iki ocağın arası en az bu kadar olsun ki tırpancı geçebilsin
  const OCAK_ARA = 175;

  const azHareket = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const tamEkranMi = window.matchMedia("(max-width: 768px), (max-height: 520px)");

  const oku = (k) => { try { return localStorage.getItem(k); } catch (e) { return null; } };
  const yaz = (k, v) => { try { localStorage.setItem(k, v); } catch (e) { /* gizli sekme */ } };
  const olay = (ad, veri) => window.DuayeriTracker && window.DuayeriTracker.pushEvent(ad, Object.assign({ oyun: "tirpan" }, gomulu ? { yer: "seruven" } : null, veri));
  const rast = (a, b) => a + Math.random() * (b - a);
  const sinirla = (v, a, b) => Math.max(a, Math.min(b, v));
  const uzak = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  const aciFarki = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b));

  // ---------- Çizimler ----------
  function resimYap(g, y, ciz) {
    const c = document.createElement("canvas");
    c.width = g * 3;
    c.height = y * 3;
    const k = c.getContext("2d");
    k.scale(3, 3);
    k.translate(g / 2, y / 2);
    k.lineCap = k.lineJoin = "round";
    ciz(k);
    return { c, g, y };
  }

  function daire(k, x, y, r, renk) {
    k.fillStyle = renk;
    k.beginPath();
    k.arc(x, y, r, 0, 7);
    k.fill();
  }

  function yaprak(k, x, y, a, r, dolgu, damar) {
    k.save();
    k.translate(x, y);
    k.rotate(a);
    k.beginPath();
    k.moveTo(-r, 0);
    k.bezierCurveTo(-r * 0.7, -r * 0.95, r * 0.5, -r * 0.85, r * 1.1, 0);
    k.bezierCurveTo(r * 0.5, r * 0.85, -r * 0.7, r * 0.95, -r, 0);
    k.fillStyle = dolgu;
    k.fill();
    k.strokeStyle = damar;
    k.lineWidth = r * 0.1;
    k.beginPath();
    k.moveTo(-r * 0.9, 0);
    k.lineTo(r * 0.9, 0);
    k.moveTo(-r * 0.3, 0);
    k.lineTo(r * 0.1, -r * 0.5);
    k.moveTo(-r * 0.3, 0);
    k.lineTo(r * 0.1, r * 0.5);
    k.stroke();
    k.restore();
  }

  const OCAK_R = 54;
  const resim = {
    // Kuş bakışı fındık ocağı
    ocak: resimYap(150, 150, (k) => {
      daire(k, 5, 8, 58, "rgba(30,48,20,.3)");
      daire(k, 0, 0, 48, "#2C4A25");
      [[46, 15, "#31502A", "#213C1B"], [34, 13, "#44703A", "#2F5529"], [20, 9, "#5E8F45", "#42702F"], [7, 5, "#86AE55", "#5F8A3A"]].forEach(([r, n, d, m], h) => {
        for (let i = 0; i < n; i++) {
          const a = (i / n) * Math.PI * 2 + h * 0.37;
          yaprak(k, Math.cos(a) * r, Math.sin(a) * r, a + ((i * 7) % 5 - 2) * 0.13, 14.5, d, m);
        }
      });
      [[-24, -16], [22, 18], [14, -27], [-17, 25]].forEach(([x, y]) => {
        [[0, 0], [8, 3], [2, 8]].forEach(([a, b]) => {
          daire(k, x + a, y + b, 5.4, "#693816");
          daire(k, x + a, y + b, 4.4, "#B8733A");
          daire(k, x + a - 1.3, y + b - 1.3, 1.5, "#EBD3AA");
        });
      });
    }),
    fidan: resimYap(64, 72, (k) => {
      k.fillStyle = "#8A6238";
      k.beginPath();
      k.ellipse(0, 14, 23, 16, 0, 0, 7);
      k.fill();
      k.strokeStyle = "#FFF8E2";
      k.lineWidth = 3;
      k.setLineDash([5, 5]);
      k.stroke();
      k.setLineDash([]);
      k.strokeStyle = "#D9B98A";
      k.lineWidth = 4;
      k.beginPath();
      k.moveTo(9, 15);
      k.lineTo(9, -24);
      k.stroke();
      k.strokeStyle = "#5A3B22";
      k.beginPath();
      k.moveTo(0, 15);
      k.lineTo(0, -12);
      k.stroke();
      k.strokeStyle = "#C8321F";
      k.lineWidth = 4.5;
      k.beginPath();
      k.moveTo(-1, 1);
      k.lineTo(10, 0);
      k.stroke();
      [[-11, -4, 2.8], [10, -10, -0.4], [-10, -17, -2.5], [9, -23, -0.9], [0, -25, -1.6]].forEach(([x, y, a], i) => yaprak(k, x, y, a, 10, i % 2 ? "#9CC65A" : "#7FB044", "#4F7C2B"));
    }),
    kutuk: resimYap(64, 72, (k) => {
      k.fillStyle = "#8A6238";
      k.beginPath();
      k.ellipse(0, 14, 23, 16, 0, 0, 7);
      k.fill();
      daire(k, 0, 12, 5, "#5A3B22");
      daire(k, 0, 10.5, 4, "#E5C592");
      yaprak(k, -13, 17, 0.5, 8, "#A8A552", "#75732F");
      yaprak(k, 13, 11, 2.2, 8, "#A8A552", "#75732F");
    }),
    tas: resimYap(56, 50, (k) => {
      k.fillStyle = "rgba(30,48,20,.3)";
      k.beginPath();
      k.ellipse(3, 9, 23, 13, 0, 0, 7);
      k.fill();
      k.beginPath();
      [[-21, 6], [-16, -9], [-3, -17], [12, -13], [21, 1], [16, 13], [-12, 15]].forEach(([x, y], i) => (i ? k.lineTo(x, y) : k.moveTo(x, y)));
      k.closePath();
      k.fillStyle = "#8D8F8C";
      k.fill();
      k.strokeStyle = "#555853";
      k.lineWidth = 2.5;
      k.stroke();
      k.fillStyle = "#C2C5BF";
      k.beginPath();
      k.moveTo(-14, -7);
      k.lineTo(-3, -14);
      k.lineTo(9, -11);
      k.lineTo(1, -3);
      k.closePath();
      k.fill();
    }),
    bidon: resimYap(52, 58, (k) => {
      k.fillStyle = "rgba(30,48,20,.3)";
      k.beginPath();
      k.ellipse(3, 22, 19, 6, 0, 0, 7);
      k.fill();
      k.strokeStyle = "#8E1D12";
      k.lineWidth = 2.5;
      k.fillStyle = "#D8402B";
      k.beginPath();
      k.moveTo(-17, -8);
      k.lineTo(-9, -18);
      k.lineTo(17, -18);
      k.lineTo(17, 22);
      k.lineTo(-17, 22);
      k.closePath();
      k.fill();
      k.stroke();
      k.beginPath();
      k.moveTo(-2, -18);
      k.lineTo(-2, -25);
      k.lineTo(13, -25);
      k.lineTo(13, -18);
      k.lineWidth = 4;
      k.stroke();
      k.strokeStyle = "#F0C34A";
      k.lineWidth = 6;
      k.beginPath();
      k.moveTo(-14, -13);
      k.lineTo(-18, -18);
      k.stroke();
      k.fillStyle = "#FFF3D2";
      k.beginPath();
      k.moveTo(0, -7);
      k.bezierCurveTo(12, 6, 8, 15, 0, 15);
      k.bezierCurveTo(-8, 15, -12, 6, 0, -7);
      k.fill();
    }),
    ot: resimYap(56, 56, (k) => {
      [[-16, 0.5, "#3E6E2C"], [16, -0.45, "#3E6E2C"], [-9, 0.25, "#5C9440"], [10, -0.2, "#5C9440"], [0, 0.05, "#86B656"]].forEach(([x, e, r], i) => {
        k.fillStyle = r;
        k.beginPath();
        k.moveTo(x * 0.45 - 5, 22);
        k.quadraticCurveTo(x * 0.7 - 3, 0, x * 1.2 - e * 6, -14 - i * 2.4);
        k.quadraticCurveTo(x * 0.7 + 5, 2, x * 0.45 + 5, 22);
        k.fill();
      });
      for (let i = 0; i < 5; i++) daire(k, 15 + Math.cos(i * 1.257) * 4.2, -15 + Math.sin(i * 1.257) * 4.2, 3, "#FFFFFF");
      daire(k, 15, -15, 2.6, "#F0C34A");
    }),
  };

  document.querySelectorAll("canvas[data-resim]").forEach((c) => {
    const r = resim[c.dataset.resim];
    if (!r) return;
    c.width = c.height = 132;
    const o = Math.min(132 / r.g, 132 / r.y);
    c.getContext("2d").drawImage(r.c, 66 - (r.g * o) / 2, 66 - (r.y * o) / 2, r.g * o, r.y * o);
  });

  // ---------- Ekran ölçüsü ----------
  let W = 1067, H = 600, olcek = 1, kayX = 0, kayY = 0;
  let alan = { x: 0, y: 0, g: 0, u: 0 };

  function sigdir() {
    const k = sahne.getBoundingClientRect();
    if (!k.width || !k.height) return false;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const g = Math.round(k.width * dpr), y = Math.round(k.height * dpr);
    if (canvas.width !== g || canvas.height !== y) {
      canvas.width = g;
      canvas.height = y;
    }
    olcek = Math.min(g / W, y / H);
    kayX = (g - W * olcek) / 2;
    kayY = (y - H * olcek) / 2;
    return true;
  }

  // Dünya ölçüsü yalnızca yeni oyunda değişir; oyun sürerken ekran değişirse sahne sığdırılır
  function dunyaKur() {
    const k = sahne.getBoundingClientRect();
    if (!k.width || !k.height) return;
    const oran = k.width / k.height;
    const dikey = oran < 1;
    if (dikey) { W = 520; H = W / oran; } else { H = 600; W = H * oran; }
    const ust = dikey ? 112 : 84;
    alan = { x: 22, y: ust, g: W - 44, u: H - ust - (dikey ? 44 : 24) };
    sigdir();
  }

  function boyutla() {
    if (gomulu && durum === "hazir") return;
    if (durum === "hazir") {
      dunyaKur();
      bahceKur();
    } else sigdir();
    ciz();
  }

  // ---------- Bahçe ----------
  let zemin, otlar, golge, zk, ok, gk;
  let izgara, sutun = 0, satir = 0, toplamHucre = 1, kesilenHucre = 0;
  let ocaklar = [], fidanlar = [], taslar = [], bidonlar = [];

  function katman() {
    const c = document.createElement("canvas");
    const o = sinirla(olcek, 0.6, 2);
    c.width = Math.ceil(W * o);
    c.height = Math.ceil(H * o);
    const k = c.getContext("2d");
    k.scale(o, o);
    k.lineCap = "round";
    return [c, k];
  }

  function yerBul(kenar, kosul) {
    for (let i = 0; i < 160; i++) {
      const p = { x: rast(alan.x + kenar, alan.x + alan.g - kenar), y: rast(alan.y + kenar, alan.y + alan.u - kenar) };
      if (kosul(p)) return p;
    }
    return null;
  }

  // Ocaklar gerçek bahçedeki gibi sıra sıra dikilir: kısa kenarda 2, uzun kenarda 3'ten 5'e çıkar
  function ocakDiz(no) {
    const yatay = alan.g >= alan.u;
    const uzun = Math.max(2, Math.min(2 + no, 5, Math.floor((yatay ? alan.g : alan.u) / OCAK_ARA)));
    const nx = yatay ? uzun : 2, ny = yatay ? 2 : uzun, gx = alan.g / nx, gy = alan.u / ny;
    ocaklar = [];
    for (let i = 0; i < nx * ny; i++) ocaklar.push({ x: alan.x + ((i % nx) + 0.5) * gx, y: alan.y + (Math.floor(i / nx) + 0.5) * gy });
    // Tırpancı iki sütunun arasından başlar, önü açık olur
    return { x: W / 2 - (nx % 2 ? gx / 2 : 0), y: alan.y + alan.u - 46 };
  }

  function bahceKur() {
    const no = oyun.bahce;
    const bas = ocakDiz(no);
    fidanlar = [];
    taslar = [];
    bidonlar = [];
    const ekle = (dizi, adet, kenar, ocaktan) => {
      for (let i = 0; i < adet; i++) {
        const p = yerBul(kenar, (q) => uzak(q, bas) > 135 && ocaklar.every((o) => uzak(o, q) > ocaktan) &&
          [...fidanlar, ...taslar, ...bidonlar].every((o) => uzak(o, q) > 95));
        if (p) dizi.push(p);
      }
    };
    ekle(bidonlar, no > 2 ? 2 : 1, 50, 100);
    ekle(taslar, Math.min(no, 5), 40, 118);
    ekle(fidanlar, Math.min(1 + no, 6), 50, 104);

    sutun = Math.floor(alan.g / HUCRE);
    satir = Math.floor(alan.u / HUCRE);
    izgara = new Uint8Array(sutun * satir);
    toplamHucre = kesilenHucre = 0;
    for (let i = 0; i < izgara.length; i++) {
      const p = hucreMerkez(i);
      const dolu = ocaklar.some((o) => uzak(o, p) < OCAK_R + 4) || fidanlar.some((o) => uzak(o, p) < 38) || taslar.some((o) => uzak(o, p) < 38);
      izgara[i] = dolu ? 2 : 0;
      if (!dolu) toplamHucre++;
    }
    zeminCiz();
    otCiz();
    cim.x = bas.x;
    cim.y = bas.y;
    cim.yon = -Math.PI / 2;
    cim.hiz = 0;
    basX = basY = null;
  }

  function hucreMerkez(i) {
    return { x: alan.x + ((i % sutun) + 0.5) * HUCRE, y: alan.y + (Math.floor(i / sutun) + 0.5) * HUCRE };
  }

  function zeminCiz() {
    [zemin, zk] = katman();
    const k = zk;
    k.fillStyle = "#4C7A38";
    k.fillRect(0, 0, W, H);
    for (let i = 0; i < (W * H) / 900; i++) {
      k.strokeStyle = i % 2 ? "rgba(120,160,78,.5)" : "rgba(40,70,30,.4)";
      k.lineWidth = 2;
      const x = rast(0, W), y = rast(0, H);
      k.beginPath();
      k.moveTo(x, y);
      k.lineTo(x + rast(-3, 3), y - rast(4, 9));
      k.stroke();
    }
    k.fillStyle = "#AFC777";
    k.fillRect(alan.x, alan.y, alan.g, alan.u);
    k.save();
    k.beginPath();
    k.rect(alan.x, alan.y, alan.g, alan.u);
    k.clip();
    for (let i = 0; i < 26; i++) {
      k.fillStyle = i % 3 ? "rgba(146,176,88,.4)" : "rgba(184,150,98,.32)";
      k.beginPath();
      k.ellipse(rast(0, W), rast(alan.y, H), rast(26, 80), rast(14, 38), rast(0, 3), 0, 7);
      k.fill();
    }
    k.lineWidth = 1.8;
    for (let i = 0; i < (alan.g * alan.u) / 210; i++) {
      k.strokeStyle = i % 2 ? "rgba(112,146,62,.6)" : "rgba(214,226,158,.7)";
      const x = rast(0, W), y = rast(alan.y, H);
      k.beginPath();
      k.moveTo(x, y);
      k.lineTo(x + rast(-2, 2), y - rast(3, 6));
      k.stroke();
    }
    k.restore();
    // Ahşap çit
    const x1 = alan.x - 9, y1 = alan.y - 11, x2 = alan.x + alan.g + 9, y2 = alan.y + alan.u + 9;
    [["#4A2F18", 9, 2], ["#B98A55", 5, 0]].forEach(([renk, kal, d]) => {
      k.strokeStyle = renk;
      k.lineWidth = kal;
      k.strokeRect(x1, y1 + d, x2 - x1, y2 - y1);
    });
    const direk = (x, y) => {
      daire(k, x + 1, y + 3, 8, "rgba(30,40,18,.4)");
      daire(k, x, y, 7.5, "#5F3E20");
      daire(k, x, y - 1, 5.5, "#CFA26A");
    };
    const nx = Math.round((x2 - x1) / 92), ny = Math.round((y2 - y1) / 92);
    for (let i = 0; i <= nx; i++) { direk(x1 + ((x2 - x1) * i) / nx, y1); direk(x1 + ((x2 - x1) * i) / nx, y2); }
    for (let i = 1; i < ny; i++) { direk(x1, y1 + ((y2 - y1) * i) / ny); direk(x2, y1 + ((y2 - y1) * i) / ny); }
  }

  function otCiz() {
    [golge, gk] = katman();
    gk.fillStyle = "#2F5223";
    gk.fillRect(alan.x, alan.y, alan.g, alan.u);
    [otlar, ok] = katman();
    const k = ok;
    k.fillStyle = "#4B8033";
    k.fillRect(alan.x, alan.y - 2, alan.g, alan.u + 2);
    const renkler = ["#3A6A29", "#4A7F32", "#5C9440", "#6FA54A", "#8ABB58"];
    // Yukarıdan aşağıya çizilir ki öndeki otlar arkadakinin üstüne gelsin
    const n = Math.round((alan.g * alan.u) / 62);
    for (let i = 0; i < n; i++) {
      const y = alan.y + 8 + ((alan.u - 8) * i) / n;
      const x = rast(alan.x + 2, alan.x + alan.g - 2);
      const b = rast(11, 21);
      k.strokeStyle = renkler[Math.floor(Math.random() * 5)];
      k.lineWidth = rast(1.8, 3.4);
      k.beginPath();
      k.moveTo(x, y);
      k.quadraticCurveTo(x, y - b * 0.6, x + rast(-6, 6), y - b);
      k.stroke();
      if (i % 46 === 0) {
        if (i % 92) for (let j = 0; j < 5; j++) daire(k, x + Math.cos(j * 1.257) * 3, y - b + Math.sin(j * 1.257) * 3, 2.1, "#FFFFFF");
        daire(k, x, y - b, i % 92 ? 1.9 : 3, "#F3CB4E");
      }
    }
    [...fidanlar.map((f) => [f.x, f.y + 12]), ...taslar.map((t) => [t.x, t.y + 2])].forEach(([x, y]) => sil(x, y, 25));
  }

  function sil(x, y, r) {
    [ok, gk].forEach((k) => {
      k.globalCompositeOperation = "destination-out";
      daire(k, x, y, r, "#000");
      k.globalCompositeOperation = "source-over";
    });
  }

  // ---------- Ses (dosyasız, tarayıcıda üretilir) ----------
  let sesAcik = oku(SES_ANAHTARI) !== "0";
  let ses = null, motor = null;
  function sesHazirla() {
    if (!sesAcik) return;
    try {
      ses = ses || new (window.AudioContext || window.webkitAudioContext)();
      if (ses.state === "suspended") ses.resume();
      if (!motor) {
        const a = ses.createOscillator(), b = ses.createOscillator(), f = ses.createBiquadFilter(), g = ses.createGain();
        a.type = "sawtooth";
        b.type = "square";
        a.frequency.value = 70;
        b.frequency.value = 35;
        f.type = "lowpass";
        f.frequency.value = 520;
        g.gain.value = 0;
        a.connect(f);
        b.connect(f);
        f.connect(g).connect(ses.destination);
        a.start();
        b.start();
        motor = { a, b, g };
      }
    } catch (e) { ses = motor = null; }
  }
  // devir 0: motor susar, 1: tam gaz
  function motorSesi(devir) {
    if (!motor) return;
    const t = ses.currentTime, acik = sesAcik && devir > 0;
    motor.a.frequency.setTargetAtTime(60 + devir * 85, t, 0.08);
    motor.b.frequency.setTargetAtTime(30 + devir * 43, t, 0.08);
    motor.g.gain.setTargetAtTime(acik ? 0.022 + devir * 0.016 : 0, t, 0.06);
  }
  function nota(f1, f2, sure, tur, guc, gecikme) {
    if (!sesAcik || !ses) return;
    const t = ses.currentTime + (gecikme || 0);
    const o = ses.createOscillator(), g = ses.createGain();
    o.type = tur;
    o.frequency.setValueAtTime(f1, t);
    o.frequency.exponentialRampToValueAtTime(f2, t + sure);
    g.gain.setValueAtTime(guc, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + sure);
    o.connect(g).connect(ses.destination);
    o.start(t);
    o.stop(t + sure + 0.02);
  }
  const SES = {
    sayim: () => nota(523, 523, 0.12, "sine", 0.14),
    basla: () => nota(784, 784, 0.3, "sine", 0.16),
    bidon: () => [523, 784].forEach((f, i) => nota(f, f, 0.16, "sine", 0.15, i * 0.08)),
    tas: () => { nota(2400, 900, 0.14, "square", 0.07); nota(160, 60, 0.3, "sawtooth", 0.1); },
    fidan: () => nota(300, 80, 0.35, "sawtooth", 0.1),
    bahce: () => [523, 659, 784, 1047].forEach((f, i) => nota(f, f, 0.24, "triangle", 0.15, i * 0.1)),
    bitis: () => [784, 659, 523].forEach((f, i) => nota(f, f, 0.3, "triangle", 0.15, i * 0.14)),
  };

  // ---------- Oyun durumu ----------
  // hazir: giriş ekranı (arkada kendi kendine biçer) | sayim | oyun | gecis | durdu | bitti
  let durum = "hazir";
  let duranDurum = "oyun";
  let oyun = yeniOyun();
  // cim: tırpanı kullanan kişi
  const cim = { x: 0, y: 0, yon: -Math.PI / 2, hiz: 0, salinim: 0, adim: 0, devir: 0 };
  let basX = null, basY = null;
  let parcalar = [], yazilar = [];
  let saat = 0, sarsinti = 0, donguId = 0, sonZaman = 0, otSaydam = 1;
  const tus = { sol: false, sag: false, yukari: false, asagi: false };
  let fare = null, cubuk = null;

  function yeniOyun() {
    return {
      benzin: BENZIN,
      alanSkor: 0,
      bahce: 1,
      biten: 0,
      fidan: 0,
      randiman: MAX_RANDIMAN,
      toplamSure: 0,
      bahceOranlari: [],
      sayim: 3,
      gecis: 0,
      stop: 0,
      stopSure: 1,
      korunma: 0,
      uyari: 0,
      ad: "",
    };
  }

  function yaziEkle(x, y, metin, renk, boy) {
    yazilar.push({ x: sinirla(x, 90, W - 90), y, metin, renk, boy: boy || 28, t: 0 });
  }
  function parcaSac(x, y, renkler, adet, hiz) {
    if (azHareket) return;
    for (let i = 0; i < adet; i++) {
      const a = rast(0, 6.28), v = rast(0.3, 1) * hiz;
      parcalar.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 40, omur: rast(0.25, 0.6), t: 0, b: rast(4, 9), a: rast(0, 6), renk: renkler[i % renkler.length] });
    }
  }

  // Tırpan bıçağının yeri: gövdenin önünde sağa sola salınır
  const salinimAcisi = () => Math.sin(cim.salinim) * 0.72;
  function bicak() {
    const a = cim.yon + salinimAcisi();
    return { x: cim.x + Math.cos(a) * SAP, y: cim.y + Math.sin(a) * SAP };
  }

  function bic(x, y) {
    sil(x, y, KESIM + rast(-2, 2));
    const s1 = Math.floor((x - KESIM - alan.x) / HUCRE), s2 = Math.floor((x + KESIM - alan.x) / HUCRE);
    const t1 = Math.floor((y - KESIM - alan.y) / HUCRE), t2 = Math.floor((y + KESIM - alan.y) / HUCRE);
    let yeni = 0;
    for (let t = Math.max(0, t1); t <= Math.min(satir - 1, t2); t++) {
      for (let s = Math.max(0, s1); s <= Math.min(sutun - 1, s2); s++) {
        const i = t * sutun + s;
        if (izgara[i]) continue;
        if (Math.hypot(alan.x + (s + 0.5) * HUCRE - x, alan.y + (t + 0.5) * HUCRE - y) > KESIM) continue;
        izgara[i] = 1;
        yeni++;
      }
    }
    if (!yeni) return 0;
    kesilenHucre += yeni;
    if (durum === "oyun") oyun.alanSkor += yeni;
    parcaSac(x, y, ["#5C9440", "#8ABB58", "#3A6A29"], Math.min(5, yeni * 2), 190);
    // Biçilen otlar yerde kalır
    zk.lineWidth = 2;
    for (let i = 0; i < yeni * 3; i++) {
      const px = sinirla(x + rast(-26, 26), alan.x + 5, alan.x + alan.g - 5), py = sinirla(y + rast(-26, 26), alan.y + 5, alan.y + alan.u - 5), a = rast(0, 3.1);
      zk.strokeStyle = i % 2 ? "rgba(118,150,62,.85)" : "rgba(206,204,120,.9)";
      zk.beginPath();
      zk.moveTo(px, py);
      zk.lineTo(px + Math.cos(a) * 7, py + Math.sin(a) * 7);
      zk.stroke();
    }
    return yeni;
  }

  // Giriş ekranında tırpan kendi kendine en yakın ota yürür
  const oto = { x: 0, y: 0, bak: 0, kac: 0, yon: 0 };
  function otomatikYon() {
    if (saat < oto.bak - 1) oto.bak = oto.kac = 0;
    if (saat > oto.bak) {
      // Bir yere takıldıysa kısa süre rastgele bir yöne gitsin
      if (uzak(oto, cim) < 30) { oto.kac = saat + 0.6; oto.yon = rast(0, 6.28); }
      oto.x = cim.x;
      oto.y = cim.y;
      oto.bak = saat + 0.7;
    }
    if (saat < oto.kac) return { x: Math.cos(oto.yon), y: Math.sin(oto.yon), g: 0.8 };
    const b = bicak();
    let en = null, enU = 1e9;
    for (let i = 0; i < izgara.length; i++) {
      if (izgara[i]) continue;
      const p = hucreMerkez(i);
      if (fidanlar.some((f) => uzak(f, p) < 78) || taslar.some((t) => uzak(t, p) < 70)) continue;
      const u = uzak(p, b) + Math.abs(aciFarki(Math.atan2(p.y - cim.y, p.x - cim.x), cim.yon)) * 34;
      if (u < enU) { enU = u; en = p; }
    }
    if (!en) return null;
    let dx = en.x - cim.x, dy = en.y - cim.y;
    const u = Math.hypot(dx, dy) || 1;
    dx /= u;
    dy /= u;
    [...ocaklar, ...fidanlar].forEach((o) => {
      const ox = cim.x - o.x, oy = cim.y - o.y, m = Math.hypot(ox, oy) || 1;
      if (m < 105) {
        const g = (105 - m) / 60, yan = dx * -oy + dy * ox > 0 ? 1 : -1;
        dx += (ox / m) * g * 0.7 + (-oy / m) * yan * g;
        dy += (oy / m) * g * 0.7 + (ox / m) * yan * g;
      }
    });
    return { x: dx, y: dy, g: 0.8 };
  }

  function istenenYon() {
    if (durum === "hazir") return azHareket ? null : otomatikYon();
    const kx = (tus.sag ? 1 : 0) - (tus.sol ? 1 : 0), ky = (tus.asagi ? 1 : 0) - (tus.yukari ? 1 : 0);
    if (kx || ky) return { x: kx, y: ky, g: 1 };
    if (cubuk) {
      const dx = cubuk.x - cubuk.x0, dy = cubuk.y - cubuk.y0, u = Math.hypot(dx, dy);
      return u < 10 ? null : { x: dx, y: dy, g: Math.min(1, u / 52) };
    }
    if (fare) {
      const dx = fare.x - cim.x, dy = fare.y - cim.y, u = Math.hypot(dx, dy);
      return u < 34 ? null : { x: dx, y: dy, g: Math.min(1, (u - 24) / 50) };
    }
    return null;
  }

  function yuru(dt) {
    const y = istenenYon();
    const calisiyor = oyun.stop <= 0;
    let hedefHiz = 0;
    if (y) {
      const fark = aciFarki(Math.atan2(y.y, y.x), cim.yon);
      cim.yon += sinirla(fark, -8.5 * dt, 8.5 * dt);
      hedefHiz = HIZ * y.g * (Math.abs(fark) > 1.6 ? 0.35 : 1) * (calisiyor ? 1 : 0.25);
    }
    cim.hiz += (hedefHiz - cim.hiz) * Math.min(1, dt * 11);
    cim.x += Math.cos(cim.yon) * cim.hiz * dt;
    cim.y += Math.sin(cim.yon) * cim.hiz * dt;
    cim.adim += cim.hiz * dt * 0.075;
    const it = (o, r) => {
      const u = uzak(o, cim);
      if (u < r && u > 0) {
        cim.x = o.x + ((cim.x - o.x) / u) * r;
        cim.y = o.y + ((cim.y - o.y) / u) * r;
      }
    };
    ocaklar.forEach((o) => it(o, OCAK_R + 8));
    taslar.forEach((t) => it(t, 32));
    cim.x = sinirla(cim.x, alan.x + 14, alan.x + alan.g - 14);
    cim.y = sinirla(cim.y, alan.y + 14, alan.y + alan.u - 14);

    const gaz = calisiyor ? 0.55 + Math.min(1, cim.hiz / HIZ) * 0.45 : 0;
    cim.devir += (gaz - cim.devir) * Math.min(1, dt * 9);
    if (calisiyor) cim.salinim += dt * 7.2;

    const b = bicak();
    if (calisiyor) {
      const ox = basX === null ? b.x : basX, oy = basY === null ? b.y : basY;
      const n = Math.max(1, Math.ceil(Math.hypot(b.x - ox, b.y - oy) / 11));
      for (let i = 1; i <= n; i++) bic(ox + ((b.x - ox) * i) / n, oy + ((b.y - oy) * i) / n);
    }
    basX = b.x;
    basY = b.y;
    return b;
  }

  function carpismalar(b) {
    if (oyun.stop <= 0 && oyun.korunma <= 0) {
      const t = taslar.find((o) => uzak(o, b) < 30);
      if (t) {
        oyun.stop = oyun.stopSure = TAS_BEKLEME;
        oyun.korunma = TAS_BEKLEME + 1.2;
        sarsinti = azHareket ? 0 : 0.35;
        yaziEkle(t.x, t.y - 40, "Taş! Motor durdu", "#A32A1C", 28);
        parcaSac(b.x, b.y, ["#FFE27A", "#FFFFFF", "#F08A2B"], 16, 330);
        if (navigator.vibrate) navigator.vibrate(80);
        SES.tas();
      }
    }
    if (oyun.stop <= 0) {
      fidanlar.forEach((f) => {
        if (f.kesik || Math.hypot(f.x - b.x, f.y + 10 - b.y) > 27) return;
        f.kesik = true;
        oyun.fidan++;
        if (gomulu) {
          oyun.benzin = Math.max(0.01, oyun.benzin - FIDAN_CEZA);
          yaziEkle(f.x, f.y - 40, "Fidan gitti! −" + FIDAN_CEZA + " sn", "#A32A1C", 28);
        } else {
          oyun.randiman = Math.max(20, oyun.randiman - FIDAN_RANDIMAN_CEZA);
          yaziEkle(f.x, f.y - 40, "Genç fidan! Randıman −" + FIDAN_RANDIMAN_CEZA, "#A32A1C", 28);
        }
        sarsinti = azHareket ? 0 : 0.3;
        parcaSac(f.x, f.y, ["#9CC65A", "#7FB044", "#C8321F"], 14, 260);
        if (navigator.vibrate) navigator.vibrate(60);
        SES.fidan();
      });
    }
    bidonlar = bidonlar.filter((d) => {
      if (uzak(d, cim) > 38 && uzak(d, b) > 30) return true;
      oyun.benzin += BIDON_EK;
      yaziEkle(d.x, d.y - 36, "Benzin +" + BIDON_EK + " sn", "#2F4D26", 30);
      parcaSac(d.x, d.y, ["#FFE27A", "#D8402B"], 12, 240);
      SES.bidon();
      return false;
    });
  }

  function guncelle(dt) {
    saat += dt;
    sarsinti = Math.max(0, sarsinti - dt);

    if (durum === "sayim") {
      const once = Math.ceil(oyun.sayim);
      oyun.sayim -= dt * 1.35;
      if (oyun.sayim <= 0) {
        durum = "oyun";
        SES.basla();
        yaziEkle(W / 2, H * 0.45, "Biç!", "#2F4D26", 56);
      } else if (Math.ceil(oyun.sayim) !== once) SES.sayim();
      motorSesi(0.35);
    } else if (durum === "oyun") {
      if (!gomulu || oyun.stop <= 0) oyun.benzin -= dt;
      oyun.stop = Math.max(0, oyun.stop - dt);
      oyun.korunma = Math.max(0, oyun.korunma - dt);
      carpismalar(yuru(dt));
      motorSesi(cim.devir);
      const kalan = Math.ceil(oyun.benzin);
      if (kalan <= 5 && kalan > 0 && kalan !== oyun.uyari) SES.sayim();
      oyun.uyari = kalan;
      gosterge();
      if (oyun.benzin <= 0) {
        bahceyiKapat(false);
        return;
      }
      if (kesilenHucre / toplamHucre >= BITIS_ORANI) {
        bahceyiKapat(true);
        return;
      }
    } else if (durum === "gecis") {
      const once = oyun.gecis;
      oyun.gecis += dt;
      if (oyun.gecis < 1.5) otSaydam = Math.max(0, 1 - oyun.gecis * 2);
      motorSesi(0.3);
      if (once < 1.5 && oyun.gecis >= 1.5) {
        oyun.bahce++;
        oyun.benzin = BENZIN;
        bahceKur();
        otSaydam = 1;
        yaziEkle(W / 2, H * 0.45, bahceAdi() + " (" + BENZIN + " sn)", "#2F4D26", 46);
        gosterge();
      }
      if (oyun.gecis >= 2.1) durum = "oyun";
    } else if (durum === "hazir") {
      yuru(dt);
      if (!azHareket && (kesilenHucre / toplamHucre > 0.8 || saat > 60)) { saat = 0; bahceKur(); }
    }

    parcalar = parcalar.filter((p) => {
      p.t += dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 260 * dt;
      p.a += dt * 7;
      return p.t < p.omur;
    });
    yazilar = yazilar.filter((y) => (y.t += dt) < 1.35);
  }

  // ---------- Çizim ----------
  function koy(r, x, y, b) {
    const o = b || 1;
    ctx.drawImage(r.c, x - (r.g * o) / 2, y - (r.y * o) / 2, r.g * o, r.y * o);
  }

  function cizgi(x1, y1, x2, y2, renk, kal) {
    ctx.strokeStyle = renk;
    ctx.lineWidth = kal;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
  }

  // Kuş bakışı tırpancı; sağa (+x) bakacak şekilde çizilip yönüne döndürülür
  function tirpanciCiz() {
    const a = salinimAcisi();
    ctx.save();
    ctx.translate(cim.x, cim.y);
    ctx.fillStyle = "rgba(24,40,16,.32)";
    ctx.beginPath();
    ctx.ellipse(3, 6, 21, 19, 0, 0, 7);
    ctx.fill();
    ctx.rotate(cim.yon);
    ctx.lineCap = "round";
    const ad = Math.sin(cim.adim) * Math.min(1, cim.hiz / 80) * 9;
    ctx.fillStyle = "#3A2A1E";
    [[ad, -8], [-ad, 8]].forEach(([x, y]) => {
      ctx.beginPath();
      ctx.ellipse(x + 2, y, 10, 5.5, 0, 0, 7);
      ctx.fill();
    });

    // Motorlu tırpan
    ctx.save();
    ctx.rotate(a);
    cizgi(-18, 9, 12, 9, "#3B3F40", 5);
    cizgi(10, 9, SAP, 0, "#3B3F40", 5);
    cizgi(10, 8, SAP - 2, -0.5, "#AEB4B3", 2);
    cizgi(17, -7, 19, 18, "#22292B", 4.5);
    ctx.fillStyle = "#E2701E";
    ctx.strokeStyle = "#8C3C08";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.rect(-32, 2, 17, 15);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#FFF3D2";
    ctx.fillRect(-28, 6, 8, 3);
    const t = cim.devir * saat * 40;
    ctx.fillStyle = "rgba(225,232,228," + (cim.devir > 0.2 ? 0.55 : 0.2) + ")";
    ctx.beginPath();
    ctx.arc(SAP, 0, 19, 0, 7);
    ctx.fill();
    ctx.save();
    ctx.translate(SAP, 0);
    ctx.rotate(azHareket ? 0 : t);
    for (let i = 0; i < 3; i++) {
      ctx.rotate(2.094);
      cizgi(0, 0, 18, 0, "#6E7675", 5);
      cizgi(4, -1, 17, -1, "#EEF2EF", 1.8);
    }
    ctx.restore();
    ctx.strokeStyle = "#E2701E";
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(SAP, 0, 20, 2.3, 3.98);
    ctx.stroke();
    daire(ctx, SAP, 0, 5, "#3B3F40");
    cizgi(2, -15, 17, -6, "#3E6C8F", 8);
    cizgi(2, 15, 18, 16, "#3E6C8F", 8);
    daire(ctx, 18, -6, 4.5, "#E9B88C");
    daire(ctx, 19, 16, 4.5, "#E9B88C");
    ctx.restore();

    ctx.rotate(a * 0.35);
    ctx.fillStyle = "#3E6C8F";
    ctx.strokeStyle = "#27475F";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(-1, 0, 12, 20, 0, 0, 7);
    ctx.fill();
    ctx.stroke();
    cizgi(-7, -14, 4, 15, "#E2701E", 4);
    daire(ctx, 1, 0, 14.5, "#B98532");
    daire(ctx, 1, 0, 13, "#EBC672");
    ctx.strokeStyle = "#CFA24C";
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(1, 0, 10.5, 0, 7);
    ctx.stroke();
    daire(ctx, 1, 0, 8, "#A63A22");
    daire(ctx, 1, -0.3, 6.6, "#F4D88F");
    ctx.restore();

    if (oyun.stop > 0 && durum === "oyun") {
      const o = 1 - oyun.stop / oyun.stopSure;
      ctx.strokeStyle = "rgba(255,251,239,.9)";
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.arc(cim.x, cim.y, 34, 0, 7);
      ctx.stroke();
      ctx.strokeStyle = "#E2701E";
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(cim.x, cim.y, 34, -1.57, -1.57 + o * 6.283);
      ctx.stroke();
    }
  }

  function kabartmaYazi(metin, x, y, boy, renk, saydam) {
    ctx.globalAlpha = saydam;
    ctx.font = "700 " + boy + "px 'Playfair Display', Georgia, serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.lineJoin = "round";
    ctx.lineWidth = boy * 0.24;
    ctx.strokeStyle = "#FFFBEF";
    ctx.strokeText(metin, x, y);
    ctx.fillStyle = renk;
    ctx.fillText(metin, x, y);
    ctx.globalAlpha = 1;
  }

  function ciz() {
    if (!zemin) return;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = "#4C7A38";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    const s = sarsinti > 0 ? Math.sin(sarsinti * 70) * sarsinti * 16 : 0;
    ctx.setTransform(olcek, 0, 0, olcek, kayX + s * olcek, kayY);

    ctx.drawImage(zemin, 0, 0, W, H);
    if (otSaydam > 0) {
      ctx.globalAlpha = otSaydam;
      ctx.drawImage(golge, 0, 5, W, H);
      ctx.drawImage(otlar, 0, 0, W, H);
      ctx.globalAlpha = 1;
    }
    taslar.forEach((t) => koy(resim.tas, t.x, t.y));
    bidonlar.forEach((b) => {
      const n = azHareket ? 0.5 : (saat * 0.9 + b.x) % 1;
      ctx.strokeStyle = "rgba(255,243,180," + (1 - n) + ")";
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(b.x, b.y, 24 + n * 20, 0, 7);
      ctx.stroke();
      koy(resim.bidon, b.x, b.y);
    });
    fidanlar.forEach((f) => koy(f.kesik ? resim.kutuk : resim.fidan, f.x, f.y));
    tirpanciCiz();
    ocaklar.forEach((o) => koy(resim.ocak, o.x, o.y));

    parcalar.forEach((p) => {
      ctx.globalAlpha = Math.min(1, (1 - p.t / p.omur) * 2);
      const x = Math.cos(p.a) * p.b * 0.5, y = Math.sin(p.a) * p.b * 0.5;
      ctx.lineCap = "round";
      cizgi(p.x - x, p.y - y, p.x + x, p.y + y, p.renk, 3);
    });
    ctx.globalAlpha = 1;

    if (cubuk && (durum === "oyun" || durum === "sayim")) {
      const dx = cubuk.x - cubuk.x0, dy = cubuk.y - cubuk.y0, o = Math.min(1, 56 / (Math.hypot(dx, dy) || 1));
      ctx.strokeStyle = "rgba(255,251,239,.75)";
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(cubuk.x0, cubuk.y0, 62, 0, 7);
      ctx.stroke();
      daire(ctx, cubuk.x0 + dx * o, cubuk.y0 + dy * o, 26, "rgba(255,251,239,.8)");
    }

    yazilar.forEach((y) => {
      const giris = Math.min(1, y.t / 0.12);
      const boy = azHareket ? y.boy : y.boy * (0.6 + 0.4 * giris);
      kabartmaYazi(y.metin, y.x, Math.max(alan.y + 24, y.y) - (azHareket ? 0 : y.t * 34), boy, y.renk, Math.min(1, (1.35 - y.t) * 3));
    });
    if (durum === "sayim") {
      const n = Math.max(1, Math.ceil(oyun.sayim)), kesir = oyun.sayim - Math.floor(oyun.sayim);
      kabartmaYazi(String(n), W / 2, H * 0.45, azHareket ? 110 : 92 + kesir * 44, "#8A4B12", 1);
      if (gomulu) {
        kabartmaYazi("Önce " + oyun.adlar[0] + ", sonra " + oyun.adlar[1], W / 2, H * 0.45 - 104, 34, "#2F4D26", 1);
        kabartmaYazi("Her bahçe " + BENZIN + " sn, ortalama %" + TIRPAN_HEDEF_ORAN + " üstü +11 randıman", W / 2, H * 0.45 + 92, 22, "#8A4B12", 1);
        kabartmaYazi("Taşa ve genç fidana değme!", W / 2, H * 0.45 + 126, 22, "#A32A1C", 1);
      }
    }
  }

  function dongu(z) {
    const dt = Math.min(0.04, (z - sonZaman) / 1000 || 0);
    sonZaman = z;
    guncelle(dt);
    ciz();
    const surer = durum === "sayim" || durum === "oyun" || durum === "gecis" || (durum === "hazir" && !gomulu && !azHareket && gorunur) ||
      (durum === "bitti" && (parcalar.length || yazilar.length));
    donguId = surer ? requestAnimationFrame(dongu) : 0;
  }
  function donguBaslat() {
    if (donguId) return;
    sonZaman = performance.now();
    donguId = requestAnimationFrame(dongu);
  }
  function donguDurdur() {
    cancelAnimationFrame(donguId);
    donguId = 0;
  }

  // Köy oyununda bahçelerin adı vardır (Havli, Kırık...), tek başına oynarken sırası yazar
  const bahceAdi = () => (oyun.adlar && oyun.adlar[oyun.bahce - 1]) || oyun.bahce + ". bahçe";

  function bahceyiKapat(tamBitti) {
    const oran = tamBitti ? 1 : Math.min(1, kesilenHucre / toplamHucre / BITIS_ORANI);
    const harcanan = Math.max(0, BENZIN - Math.max(0, oyun.benzin));
    oyun.toplamSure += harcanan;
    oyun.bahceOranlari.push(oran);
    if (tamBitti) {
      oyun.biten++;
      oyun.alanSkor += toplamHucre - kesilenHucre;
      kesilenHucre = toplamHucre;
    }
    const yuzde = Math.round(oran * 100);
    if (oran < 0.75) {
      oyun.randiman = Math.max(20, oyun.randiman - DUSUK_ORAN_RANDIMAN_CEZA);
      yaziEkle(W / 2, H * 0.4, bahceAdi() + " %" + yuzde + " (<%75)!", "#A32A1C", 40);
      yaziEkle(W / 2, H * 0.4 + 52, "Randıman −" + DUSUK_ORAN_RANDIMAN_CEZA, "#A32A1C", 32);
      SES.fidan();
    } else {
      yaziEkle(W / 2, H * 0.4, bahceAdi() + " %" + yuzde + " tamam!", "#2F4D26", 44);
      SES.bahce();
    }
    gosterge();
    if (oyun.bahce < TOPLAM_BAHCE) {
      durum = "gecis";
      oyun.gecis = 0;
    } else if (gomulu) {
      const ort = Math.round((oyun.bahceOranlari.reduce((a, b) => a + b, 0) / TOPLAM_BAHCE) * 100);
      const kazanilanR = ort >= TIRPAN_HEDEF_ORAN ? 11 : 7;
      const sonuc = { fidan: oyun.fidan, oran: ort, randiman: kazanilanR };
      kapat();
      setTimeout(() => gomulu.bitti(sonuc), 0);
    } else {
      bitir();
    }
  }

  // ---------- Göstergeler ve ekranlar ----------
  const el = { skor: $("oyunSkor"), sure: $("oyunSure"), oran: $("oyunOran"), randiman: $("oyunRandiman"), cubuk: $("oyunCubuk"), ses: $("oyunSes") };
  const ekranlar = { hazir: $("oyunGiris"), durdu: $("oyunDurdu"), bitti: $("oyunSonuc") };
  const sonYazilan = {};
  function metin(ad, v) {
    if (sonYazilan[ad] === v || !el[ad]) return;
    sonYazilan[ad] = v;
    el[ad].textContent = v;
  }
  const aktifMi = () => durum === "oyun" || durum === "sayim" || durum === "gecis";

  function gosterge() {
    metin("skor", gomulu ? String(oyun.alanSkor) : oyun.bahce + "/" + TOPLAM_BAHCE);
    metin("sure", String(Math.max(0, Math.ceil(oyun.benzin))));
    metin("oran", String(Math.min(100, Math.floor((kesilenHucre / toplamHucre / BITIS_ORANI) * 100))));
    if (el.randiman) metin("randiman", String(oyun.randiman));
    el.cubuk.style.transform = "scaleX(" + sinirla(oyun.benzin / BENZIN, 0, 1) + ")";
    sahne.classList.toggle("son-saniyeler", oyun.benzin <= 5);
  }

  function ekranGoster(ad) {
    Object.keys(ekranlar).forEach((k) => { if (ekranlar[k]) ekranlar[k].hidden = k !== ad; });
    sahne.classList.toggle("oynaniyor", !ad);
  }

  function tamEkran(ac) {
    document.documentElement.classList.toggle("oyun-tam-ekran", ac && tamEkranMi.matches);
  }

  function girdiSifirla() {
    tus.sol = tus.sag = tus.yukari = tus.asagi = false;
    fare = cubuk = null;
  }

  function basla(tur) {
    sesHazirla();
    oyun = yeniOyun();
    if (gomulu) Object.assign(oyun, tur);
    parcalar = [];
    yazilar = [];
    otSaydam = 1;
    cim.devir = 0.4;
    girdiSifirla();
    durum = "sayim";
    ekranGoster(null);
    tamEkran(true);
    dunyaKur();
    bahceKur();
    gosterge();
    SES.sayim();
    sahne.focus({ preventScroll: true });
    if (!document.documentElement.classList.contains("oyun-tam-ekran")) {
      sahne.scrollIntoView({ block: "center", behavior: azHareket ? "auto" : "smooth" });
    }
    donguBaslat();
    olay("oyun_basladi");
  }

  function duraklat() {
    if (!aktifMi()) return;
    duranDurum = durum;
    durum = "durdu";
    girdiSifirla();
    donguDurdur();
    motorSesi(0);
    ciz();
    ekranGoster("durdu");
    $("oyunDevam").focus({ preventScroll: true });
  }

  function devam() {
    if (durum !== "durdu") return;
    sesHazirla();
    durum = duranDurum;
    ekranGoster(null);
    sahne.focus({ preventScroll: true });
    donguBaslat();
  }

  // Köy oyununda: tırpan sahnesini kapatıp sırayı köye bırakır
  function kapat() {
    durum = "hazir";
    parcalar = [];
    yazilar = [];
    girdiSifirla();
    donguDurdur();
    motorSesi(0);
    sahne.hidden = true;
    sahne.classList.remove("oynaniyor");
  }

  function cik() {
    if (gomulu) {
      kapat();
      gomulu.vazgec();
      return;
    }
    durum = "hazir";
    oyun = yeniOyun();
    yazilar = [];
    saat = 0;
    otSaydam = 1;
    motorSesi(0);
    ekranGoster("hazir");
    tamEkran(false);
    boyutla();
    rekorYaz();
    donguBaslat();
    $("oyunBasla").focus({ preventScroll: true });
  }

  function bitir() {
    durum = "bitti";
    motorSesi(0);
    const toplamOran = oyun.bahceOranlari.reduce((a, b) => a + b, 0);
    const kilo = Math.round(toplamOran * BAHCE_MAX_KG);
    const randiman = oyun.randiman;
    const kayip = Math.max(0, MAX_RANDIMAN - randiman);
    const dusulenFiyat = Math.floor(kayip / 5) * 20;
    const kgFiyat = Math.max(40, BAZ_KG_FIYAT - dusulenFiyat);
    const toplamTL = kilo * kgFiyat;
    const sureSn = Math.round(oyun.toplamSure);

    const eski = Number(oku(REKOR_ANAHTARI)) || 0;
    const rekor = toplamTL > eski;
    if (rekor) yaz(REKOR_ANAHTARI, String(toplamTL));
    const unvan = UNVANLAR.find((u) => toplamTL >= u[0]) || UNVANLAR[UNVANLAR.length - 1];
    oyun.sonSonuc = { kilo, randiman, kgFiyat, toplamTL, sureSn };

    $("sonucUnvan").textContent = unvan[1];
    $("sonucNot").textContent = kilo + " kg fındık × " + kgFiyat + " ₺/kg (Randıman " + randiman + "/" + MAX_RANDIMAN + ") • " + unvan[2];
    $("sonucSkor").textContent = toplamTL.toLocaleString("tr-TR");
    if ($("sonucZaman")) $("sonucZaman").textContent = sureSn + " sn";
    if ($("sonucRandiman")) $("sonucRandiman").textContent = randiman + " / " + MAX_RANDIMAN;
    if ($("sonucKilo")) $("sonucKilo").textContent = kilo + " kg";
    $("sonucYeniRekor").hidden = !rekor;
    ekranGoster("bitti");
    SES.bitis();
    $("sonucUnvan").focus({ preventScroll: true });
    olay("oyun_bitti", { tl: toplamTL, kilo, randiman, sure: sureSn });
  }

  function rekorYaz() {
    const r = Number(oku(REKOR_ANAHTARI)) || 0;
    $("girisRekor").hidden = !r;
    $("girisRekor").textContent = "Rekorun: " + r.toLocaleString("tr-TR") + " ₺";
  }

  function sesYaz() {
    el.ses.setAttribute("aria-pressed", String(sesAcik));
    el.ses.setAttribute("aria-label", sesAcik ? "Sesi kapat" : "Sesi aç");
    el.ses.classList.toggle("kapali", !sesAcik);
  }

  async function paylas() {
    const adres = location.origin + location.pathname;
    const s = oyun.sonSonuc || { kilo: 0, randiman: MAX_RANDIMAN, toplamTL: 0 };
    const yazi = "Duayeri Fındık Tırpan oyununda 2 bahçeden " + s.kilo + " kg fındık (" + s.randiman + " randıman) ile " + s.toplamTL.toLocaleString("tr-TR") + " ₺ kazandım! Beni geçebilir misin?";
    olay("oyun_paylas", { tl: s.toplamTL, kilo: s.kilo, randiman: s.randiman });
    if (navigator.share) {
      try {
        await navigator.share({ title: "Tırpan Oyunu", text: yazi, url: adres });
        return;
      } catch (e) {
        if (e.name === "AbortError") return;
      }
    }
    window.open("https://wa.me/?text=" + encodeURIComponent(yazi + " " + adres), "_blank", "noopener");
  }

  // ---------- Kumanda: fareyi takip eder, dokunmatikte parmağın bastığı yer kumanda koludur ----------
  function konum(e) {
    const k = canvas.getBoundingClientRect();
    return {
      x: (((e.clientX - k.left) / k.width) * canvas.width - kayX) / olcek,
      y: (((e.clientY - k.top) / k.height) * canvas.height - kayY) / olcek,
    };
  }
  canvas.addEventListener("pointerdown", (e) => {
    if (!aktifMi()) return;
    const p = konum(e);
    if (e.pointerType === "mouse") fare = p;
    else if (!cubuk) cubuk = { no: e.pointerId, x0: p.x, y0: p.y, x: p.x, y: p.y };
  });
  window.addEventListener("pointermove", (e) => {
    if (!aktifMi()) return;
    if (e.pointerType === "mouse") fare = konum(e);
    else if (cubuk && cubuk.no === e.pointerId) {
      const p = konum(e);
      cubuk.x = p.x;
      cubuk.y = p.y;
      // Parmak uzaklaşınca kolun merkezi peşinden gelsin, yön değiştirmek kolay olsun
      const dx = p.x - cubuk.x0, dy = p.y - cubuk.y0, u = Math.hypot(dx, dy);
      if (u > 80) {
        cubuk.x0 = p.x - (dx / u) * 80;
        cubuk.y0 = p.y - (dy / u) * 80;
      }
    }
  }, { passive: true });
  const birak = (e) => { if (cubuk && cubuk.no === e.pointerId) cubuk = null; };
  window.addEventListener("pointerup", birak);
  window.addEventListener("pointercancel", birak);

  const TUSLAR = {
    ArrowLeft: "sol", a: "sol", A: "sol", ArrowRight: "sag", d: "sag", D: "sag",
    ArrowUp: "yukari", w: "yukari", W: "yukari", ArrowDown: "asagi", s: "asagi", S: "asagi",
  };
  window.addEventListener("keydown", (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (aktifMi() && TUSLAR[e.key]) {
      tus[TUSLAR[e.key]] = true;
      fare = null;
      e.preventDefault();
    } else if (e.key === "Escape" || e.key === "p" || e.key === "P") {
      if (aktifMi()) duraklat();
      else if (durum === "durdu") devam();
    }
  });
  window.addEventListener("keyup", (e) => { if (TUSLAR[e.key]) tus[TUSLAR[e.key]] = false; });
  window.addEventListener("blur", duraklat);
  document.addEventListener("visibilitychange", () => { if (document.hidden) duraklat(); });

  $("oyunDevam").addEventListener("click", devam);
  $("oyunCik").addEventListener("click", cik);
  $("oyunDuraklat").addEventListener("click", duraklat);
  if (!gomulu) {
    $("oyunBasla").addEventListener("click", basla);
    $("oyunTekrar").addEventListener("click", basla);
    $("sonucKapat").addEventListener("click", cik);
    $("oyunPaylas").addEventListener("click", paylas);
    $("oyunPaketler").addEventListener("click", () => olay("oyun_paket_tikla", { skor: oyun.alanSkor }));
  }
  el.ses.addEventListener("click", () => {
    sesAcik = !sesAcik;
    yaz(SES_ANAHTARI, sesAcik ? "1" : "0");
    sesHazirla();
    sesYaz();
    if (!sesAcik) motorSesi(0);
    if (aktifMi()) sahne.focus({ preventScroll: true });
  });

  // ---------- Başlangıç ----------
  let gorunur = true;
  if ("IntersectionObserver" in window) {
    new IntersectionObserver((g) => {
      gorunur = g[0].isIntersecting;
      if (gorunur && durum === "hazir" && !gomulu) donguBaslat();
      if (!gorunur) duraklat();
    }).observe(sahne);
  }

  sesYaz();
  if (!gomulu) rekorYaz();
  boyutla();
  let sonOlcu = sahne.clientWidth + "x" + sahne.clientHeight;
  const olcuDegisti = () => {
    const o = sahne.clientWidth + "x" + sahne.clientHeight;
    if (o === sonOlcu) return;
    sonOlcu = o;
    boyutla();
  };
  if ("ResizeObserver" in window) new ResizeObserver(olcuDegisti).observe(sahne);
  else window.addEventListener("resize", olcuDegisti);
  if (gomulu) {
    return {
      // tur: { adlar: [ilk bahçe, ikinci bahçe] }
      basla(tur) {
        sahne.hidden = false;
        sesAcik = oku(SES_ANAHTARI) !== "0";
        sesYaz();
        basla(tur);
      },
      duruyorMu: () => durum === "durdu",
    };
  }
  $("oyunBasla").disabled = false;
  donguBaslat();
  return null;
};

if (document.querySelector("#oyunSahne.oyun-sahne--tirpan")) window.DuayeriTirpan("");
