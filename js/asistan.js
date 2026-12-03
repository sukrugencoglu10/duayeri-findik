/* =========================================================
   DUAYERİ FINDIK — YAPAY ZEKÂ SOHBET ASİSTANI (tarayıcı tarafı)
   Sağ alttaki "Soru sor" düğmesi ve sohbet penceresi.
   Cevaplar /api/asistan sunucu fonksiyonundan gelir (api/asistan.js).
   API anahtarı bu dosyada YOKTUR ve olmamalıdır.
   ========================================================= */
(() => {
  "use strict";

  const API = "/api/asistan";
  const KAYIT = "duayeri-sohbet";
  const ONERILER = [
    "Hangi paketi önerirsiniz?",
    "Randıman ne demek?",
    "Kargo kaç günde gelir?",
    "Fındığı nasıl saklamalıyım?",
    "Toptan satış yapıyor musunuz?",
  ];
  const KARSILAMA =
    "Merhaba! Ben Duayeri Fındık'ın asistanıyım. Paketler, fiyatlar, randıman, kargo ya da saklama hakkında sorabilirsiniz.";

  const esc = (s) =>
    String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  function waNumarasi() {
    try {
      return (window.SiteData.getData().settings.whatsapp || "").replace(/\D/g, "") || "905320005252";
    } catch {
      return "905320005252";
    }
  }
  const waLink = (text) => `https://wa.me/${waNumarasi()}?text=${encodeURIComponent(text)}`;

  // Basit biçimlendirme: **kalın**, madde işaretleri, satır sonları ve sitedeki sayfa adlarına link.
  // Önce HTML kaçırılır, böylece modelin cevabı sayfaya kod olarak giremez.
  const SAYFA_ADLARI = {
    // "siparis.html sayfasını" → "Sipariş sayfasını" olsun diye sadece ad
    siparis: "Sipariş",
    urunler: "Ürünler",
    "kargo-takip": "Kargo Takip",
    iletisim: "İletişim",
    hakkimizda: "Hakkımızda",
    blog: "Fındık Rehberi",
  };
  const SAYFALAR = /\(?\b(siparis|urunler|kargo-takip|iletisim|hakkimizda|blog)\.html\b\)?/g;
  function bicimle(metin) {
    const satirlar = esc(metin)
      .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
      .replace(SAYFALAR, (_, ad) => `<a href="${ad}.html">${SAYFA_ADLARI[ad]}</a>`)
      .split(/\n/);
    let html = "", liste = false;
    for (const s of satirlar) {
      const m = s.match(/^\s*(?:[-•*]|\d+[.)])\s+(.*)$/);
      if (m) {
        if (!liste) { html += "<ul>"; liste = true; }
        html += `<li>${m[1]}</li>`;
      } else {
        if (liste) { html += "</ul>"; liste = false; }
        if (s.trim()) html += `<p>${s}</p>`;
      }
    }
    return html + (liste ? "</ul>" : "");
  }

  /* ---------- Sohbet geçmişi (sadece bu sekmede, sayfalar arası korunur) ---------- */
  let gecmis = [];
  try { gecmis = JSON.parse(sessionStorage.getItem(KAYIT)) || []; } catch { gecmis = []; }
  const kaydet = () => { try { sessionStorage.setItem(KAYIT, JSON.stringify(gecmis.slice(-20))); } catch { /* gizli mod */ } };

  /* ---------- Arayüz ---------- */
  const dugme = document.createElement("button");
  dugme.type = "button";
  dugme.className = "df-chat-fab";
  dugme.setAttribute("aria-label", "Asistana soru sor");
  dugme.setAttribute("aria-expanded", "false");
  dugme.setAttribute("aria-controls", "dfChatPanel");
  dugme.innerHTML = `
    <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5h16v11H9l-5 4V5z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><path d="M8 10h8M8 13h5" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>
    <span>Soru sor</span>`;

  const panel = document.createElement("section");
  panel.className = "df-chat";
  panel.id = "dfChatPanel";
  panel.hidden = true;
  panel.setAttribute("aria-label", "Duayeri Fındık asistanı");
  panel.innerHTML = `
    <header class="df-chat__head">
      <div>
        <strong>🌰 Fındık Asistanı</strong>
        <span>Yapay zekâ ile cevaplar · sipariş için Sipariş sayfasını kullanın</span>
      </div>
      <button type="button" class="df-chat__close" aria-label="Sohbeti kapat">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>
      </button>
    </header>
    <div class="df-chat__log" role="log" aria-live="polite"></div>
    <div class="df-chat__chips"></div>
    <form class="df-chat__form">
      <label class="df-sr-only" for="dfChatInput">Mesajınız</label>
      <textarea id="dfChatInput" rows="1" maxlength="800" placeholder="Sorunuzu yazın…" required></textarea>
      <button type="submit" class="df-chat__send" aria-label="Gönder">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12l16-8-6 16-2-7-8-1z" fill="currentColor"/></svg>
      </button>
    </form>
    <p class="df-chat__note">Kişisel bilgilerinizi (adres, telefon, kart vb.) buraya yazmayın.</p>`;

  document.body.append(dugme, panel);

  const log = panel.querySelector(".df-chat__log");
  const chips = panel.querySelector(".df-chat__chips");
  const form = panel.querySelector(".df-chat__form");
  const girdi = panel.querySelector("#dfChatInput");
  const gonderBtn = panel.querySelector(".df-chat__send");
  let bekliyor = false;

  function balon(rol, html) {
    const el = document.createElement("div");
    el.className = `df-chat__msg df-chat__msg--${rol}`;
    el.innerHTML = html;
    log.append(el);
    log.scrollTop = log.scrollHeight;
    return el;
  }

  function hepsiniCiz() {
    log.innerHTML = "";
    balon("bot", bicimle(KARSILAMA));
    gecmis.forEach((m) =>
      balon(m.role === "user" ? "user" : "bot", m.role === "user" ? `<p>${esc(m.content)}</p>` : bicimle(m.content))
    );
    chips.hidden = gecmis.length > 0;
  }

  chips.innerHTML = ONERILER.map((s) => `<button type="button" class="df-chat__chip">${esc(s)}</button>`).join("");
  chips.addEventListener("click", (e) => {
    const b = e.target.closest(".df-chat__chip");
    if (b) sor(b.textContent);
  });

  function ac() {
    panel.hidden = false;
    dugme.setAttribute("aria-expanded", "true");
    document.body.classList.add("df-chat-open");
    log.scrollTop = log.scrollHeight;
    girdi.focus();
    if (typeof window.gtag === "function") window.gtag("event", "asistan_acildi");
  }
  function kapat() {
    panel.hidden = true;
    dugme.setAttribute("aria-expanded", "false");
    document.body.classList.remove("df-chat-open");
    dugme.focus();
  }
  dugme.addEventListener("click", ac);
  panel.querySelector(".df-chat__close").addEventListener("click", kapat);
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && !panel.hidden) kapat();
  });

  // Mobilde Kargo & İletişim menüsü açılınca WhatsApp düğmesi yukarı kayıyor;
  // o sırada "Soru sor" düğmesini gizle ki üst üste binmesinler.
  const wa = document.querySelector(".floating-whatsapp");
  if (wa) {
    const esitle = () => dugme.classList.toggle("is-hidden-by-menu", wa.classList.contains("wa-lifted"));
    new MutationObserver(esitle).observe(wa, { attributes: true, attributeFilter: ["class"] });
    esitle();
  }

  // Yazdıkça kutu büyüsün; Enter gönderir, Shift+Enter yeni satır
  girdi.addEventListener("input", () => {
    girdi.style.height = "auto";
    girdi.style.height = Math.min(girdi.scrollHeight, 160) + "px";
  });
  girdi.addEventListener("keydown", (e) => {
    if (e.key === "Enter" && !e.shiftKey && !e.isComposing) {
      e.preventDefault();
      form.requestSubmit();
    }
  });
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    sor(girdi.value);
  });

  async function sor(metin) {
    metin = metin.trim();
    if (!metin || bekliyor) return;
    bekliyor = true;
    gonderBtn.disabled = true;
    chips.hidden = true;
    girdi.value = "";
    girdi.style.height = "auto";

    gecmis.push({ role: "user", content: metin });
    kaydet();
    balon("user", `<p>${esc(metin)}</p>`);
    const yaziyor = balon("bot", '<span class="df-chat__typing" aria-label="Yazıyor"><i></i><i></i><i></i></span>');

    try {
      const res = await fetch(API, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ messages: gecmis }),
      });
      const veri = await res.json().catch(() => ({}));
      if (!res.ok || !veri.cevap) throw new Error(veri.hata || "HTTP " + res.status);

      gecmis.push({ role: "assistant", content: veri.cevap });
      kaydet();
      yaziyor.innerHTML = bicimle(veri.cevap);
    } catch (err) {
      console.warn("Asistan hatası:", err);
      gecmis.pop(); // cevapsız kalan soruyu geçmişten çıkar, tekrar sorulabilsin
      kaydet();
      yaziyor.classList.add("df-chat__msg--error");
      yaziyor.innerHTML = `<p>Asistan şu an cevap veremiyor. Sorunuzu bize doğrudan WhatsApp'tan yazabilirsiniz.</p>
        <a class="df-chat__wa" data-track-whatsapp="asistan_hata" href="${waLink("Merhaba, bir sorum var: " + metin)}" target="_blank" rel="noopener">WhatsApp'tan sor</a>`;
    } finally {
      bekliyor = false;
      gonderBtn.disabled = false;
      log.scrollTop = log.scrollHeight;
      if (!panel.hidden) girdi.focus();
    }
  }

  hepsiniCiz();
})();
