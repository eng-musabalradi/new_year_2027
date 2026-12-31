(() => {
  "use strict";

  const $ = (selector) => document.querySelector(selector);
  const canvas = $("#fireworks");
  const ctx = canvas.getContext("2d");
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const toast = $("#toast");
  let particles = [];
  let rafId = null;
  let toastTimer = null;
  let audioContext = null;
  let musicTimer = null;
  let musicPlaying = false;
  let noteIndex = 0;

  const greeting = `كل عام وأنتم بخير 💙

بمناسبة حلول عام 2027 أتمنى لكم عاماً مليئاً بالفرح والنجاح والإنجازات.

شكراً لكل صديق وزميل كان جزءاً من رحلتي ولكل من قدم لي دعماً أو ترك أثراً طيباً في حياتي.

أتمنى لكم ولأحبابكم الصحة والسعادة والتوفيق في كل خطوة.

لنصنع معاً عاماً استثنائياً مليئاً بالإنجازات!

مع أطيب الأمنيات والمحبة
Eng. Musab Alradi`;

  function showToast(message) {
    toast.textContent = message;
    toast.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove("show"), 2600);
  }

  function resizeCanvas() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.floor(innerWidth * dpr);
    canvas.height = Math.floor(innerHeight * dpr);
    canvas.style.width = `${innerWidth}px`;
    canvas.style.height = `${innerHeight}px`;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  addEventListener("resize", resizeCanvas, { passive: true });
  resizeCanvas();

  class Particle {
    constructor(x, y, color) {
      const angle = Math.random() * Math.PI * 2;
      const speed = Math.random() * 5.2 + 1.1;
      this.x = x; this.y = y;
      this.vx = Math.cos(angle) * speed;
      this.vy = Math.sin(angle) * speed;
      this.alpha = 1;
      this.decay = Math.random() * .012 + .008;
      this.radius = Math.random() * 2.2 + .7;
      this.color = color;
      this.gravity = .045;
    }
    update() {
      this.x += this.vx; this.y += this.vy;
      this.vx *= .985; this.vy = this.vy * .985 + this.gravity;
      this.alpha -= this.decay;
    }
    draw() {
      ctx.save();
      ctx.globalAlpha = Math.max(0, this.alpha);
      ctx.fillStyle = this.color;
      ctx.shadowBlur = 12; ctx.shadowColor = this.color;
      ctx.beginPath(); ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
      ctx.fill(); ctx.restore();
    }
  }

  function animateFireworks() {
    ctx.clearRect(0, 0, innerWidth, innerHeight);
    particles = particles.filter((p) => {
      p.update(); p.draw();
      return p.alpha > 0;
    });
    if (particles.length) rafId = requestAnimationFrame(animateFireworks);
    else { cancelAnimationFrame(rafId); rafId = null; ctx.clearRect(0, 0, innerWidth, innerHeight); }
  }

  function burst(x, y) {
    const colors = ["#00c8ff", "#83eaff", "#f7d58a", "#ffffff", "#278bff"];
    const color = colors[Math.floor(Math.random() * colors.length)];
    for (let i = 0; i < 85; i++) particles.push(new Particle(x, y, color));
    if (!rafId) animateFireworks();
  }

  function celebrate() {
    if (reducedMotion) { showToast("عام سعيد مليء بالإنجازات 💙"); return; }
    for (let i = 0; i < 6; i++) {
      setTimeout(() => burst(innerWidth * (.15 + Math.random() * .7),
        innerHeight * (.12 + Math.random() * .42)), i * 230);
    }
  }

  $("#celebrateBtn").addEventListener("click", celebrate);
  document.addEventListener("pointerdown", (event) => {
    if (reducedMotion || event.target.closest("button, a, .modal")) return;
    burst(event.clientX, event.clientY);
  });

  // Original synthesized ambient melody: no copyrighted audio file or external music dependency.
  const melody = [261.63, 329.63, 392.00, 523.25, 392.00, 329.63, 293.66, 349.23];
  function playNote() {
    if (!audioContext || !musicPlaying) return;
    const now = audioContext.currentTime;
    const oscillator = audioContext.createOscillator();
    const gain = audioContext.createGain();
    const filter = audioContext.createBiquadFilter();
    oscillator.type = "sine";
    oscillator.frequency.value = melody[noteIndex++ % melody.length];
    filter.type = "lowpass";
    filter.frequency.value = 1100;
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(0.055, now + .08);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + .85);
    oscillator.connect(filter); filter.connect(gain); gain.connect(audioContext.destination);
    oscillator.start(now); oscillator.stop(now + .9);
  }

  async function toggleMusic() {
    const button = $("#musicBtn");
    if (!audioContext) {
      const AudioContextClass = window.AudioContext || window.webkitAudioContext;
      if (!AudioContextClass) { showToast("المتصفح لا يدعم تشغيل الصوت"); return; }
      audioContext = new AudioContextClass();
    }
    if (musicPlaying) {
      musicPlaying = false;
      clearInterval(musicTimer);
      await audioContext.suspend();
      button.textContent = "♫ تشغيل الموسيقى";
      button.setAttribute("aria-pressed", "false");
      showToast("تم إيقاف الموسيقى");
    } else {
      await audioContext.resume();
      musicPlaying = true;
      playNote();
      musicTimer = setInterval(playNote, 650);
      button.textContent = "Ⅱ إيقاف الموسيقى";
      button.setAttribute("aria-pressed", "true");
      showToast("استمتع بالموسيقى الاحتفالية ✨");
    }
  }
  $("#musicBtn").addEventListener("click", toggleMusic);

  // Build QR only when requested. The page must be hosted for remote sharing.
  const modal = $("#qrModal");
  let qrCreated = false;
  function openQr() {
    modal.classList.add("open");
    modal.setAttribute("aria-hidden", "false");
    if (!qrCreated) {
      const target = $("#qrcode");
      const url = location.protocol === "file:" ? "https://example.com/your-page" : location.href;
      if (window.QRCode) {
        new QRCode(target, { text: url, width: 170, height: 170, colorDark: "#071426", colorLight: "#ffffff", correctLevel: QRCode.CorrectLevel.H });
        qrCreated = true;
      } else {
        target.textContent = "تعذر تحميل مولّد QR. تحقق من اتصال الإنترنت.";
      }
      if (location.protocol === "file:") $("#qrHint").textContent = "هذا رمز تجريبي. بعد نشر الصفحة استبدل الرابط برابط موقعك.";
    }
  }
  function closeQr() {
    modal.classList.remove("open");
    modal.setAttribute("aria-hidden", "true");
  }
  $("#qrBtn").addEventListener("click", openQr);
  $("#closeQr").addEventListener("click", closeQr);
  modal.addEventListener("click", (event) => { if (event.target === modal) closeQr(); });
  document.addEventListener("keydown", (event) => { if (event.key === "Escape") closeQr(); });

  async function copyText(text) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      const area = document.createElement("textarea");
      area.value = text; area.style.position = "fixed"; area.style.opacity = "0";
      document.body.appendChild(area); area.select();
      const ok = document.execCommand("copy"); area.remove();
      return ok;
    }
  }
  $("#copyLinkBtn").addEventListener("click", async () => {
    if (location.protocol === "file:") {
      showToast("انشر الصفحة أولاً للحصول على رابط قابل للمشاركة");
      return;
    }
    showToast(await copyText(location.href) ? "تم نسخ رابط الصفحة" : "تعذر نسخ الرابط");
  });

  // Export a self-contained greeting card PNG using Canvas (no screenshot library).
  $("#downloadBtn").addEventListener("click", () => {
    const exportCanvas = document.createElement("canvas");
    const w = 1200, h = 1500;
    exportCanvas.width = w; exportCanvas.height = h;
    const c = exportCanvas.getContext("2d");
    const gradient = c.createLinearGradient(0, 0, w, h);
    gradient.addColorStop(0, "#050b18"); gradient.addColorStop(.55, "#0a1d38"); gradient.addColorStop(1, "#030713");
    c.fillStyle = gradient; c.fillRect(0, 0, w, h);

    // Subtle technical grid.
    c.strokeStyle = "rgba(0,200,255,.09)"; c.lineWidth = 1;
    for (let x = 0; x < w; x += 60) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, h); c.stroke(); }
    for (let y = 0; y < h; y += 60) { c.beginPath(); c.moveTo(0, y); c.lineTo(w, y); c.stroke(); }

    const glow = c.createRadialGradient(w/2, 450, 30, w/2, 450, 520);
    glow.addColorStop(0, "rgba(0,145,255,.28)"); glow.addColorStop(1, "rgba(0,145,255,0)");
    c.fillStyle = glow; c.fillRect(0, 0, w, h);

    c.textAlign = "center";
    c.direction = "ltr";
    c.font = "700 28px Arial"; c.fillStyle = "#83eaff";
    c.fillText("A NEW CHAPTER BEGINS", w/2, 150);

    c.font = "900 220px Arial";
    const yearGradient = c.createLinearGradient(0, 250, 0, 510);
    yearGradient.addColorStop(0, "#ffffff"); yearGradient.addColorStop(.5, "#65dcff"); yearGradient.addColorStop(1, "#0874c7");
    c.fillStyle = yearGradient; c.shadowColor = "#00baff"; c.shadowBlur = 35;
    c.fillText("2027", w/2, 430); c.shadowBlur = 0;

    c.fillStyle = "#f7d58a"; c.fillRect(490, 490, 220, 2);
    c.direction = "rtl"; c.font = "bold 58px Arial"; c.fillStyle = "#f5f8ff";
    c.fillText("كل عام وأنتم بخير 💙", w/2, 620);
    c.font = "bold 35px Arial"; c.fillStyle = "#83eaff";
    c.fillText("عام جديد... وأحلام أكبر وطموحات بلا حدود", w/2, 700);

    c.font = "30px Arial"; c.fillStyle = "#d2dfef";
    const lines = [
      "مع إشراقة عام 2027 أتمنى لكم عاماً مليئاً",
      "بالفرح والنجاح والإنجازات.",
      "شكراً لكل صديق وزميل كان جزءاً من رحلتي",
      "وترك أثراً طيباً في حياتي.",
      "أتمنى لكم ولأحبابكم دوام الصحة والسعادة",
      "والتوفيق في كل خطوة."
    ];
    lines.forEach((line, i) => c.fillText(line, w/2, 830 + i * 62));

    c.font = "bold 34px Arial"; c.fillStyle = "#f7d58a";
    c.fillText("لنصنع معاً عاماً استثنائياً مليئاً بالإنجازات! ✨", w/2, 1260);
    c.direction = "ltr"; c.font = "bold 28px Arial"; c.fillStyle = "#83eaff";
    c.fillText("ENG. MUSAB ALRADI", w/2, 1370);
    c.font = "17px Arial"; c.fillStyle = "#f7d58a";
    c.fillText("ENGINEERING THE DIGITAL FUTURE", w/2, 1410);

    const link = document.createElement("a");
    link.download = "Musab-Alradi-New-Year-2027.png";
    link.href = exportCanvas.toDataURL("image/png");
    link.click();
    showToast("تم تجهيز بطاقة PNG للتحميل");
  });

  if (!reducedMotion) setTimeout(celebrate, 700);
  document.addEventListener("visibilitychange", () => {
    if (document.hidden && rafId) {
      cancelAnimationFrame(rafId); rafId = null; particles = [];
      ctx.clearRect(0, 0, innerWidth, innerHeight);
    }
  });
})();