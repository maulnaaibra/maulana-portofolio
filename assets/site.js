/* Muhammad Maulana Ibrahimmovic — interaction & motion */
(function () {
  "use strict";

  const reduceMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const finePointer = window.matchMedia && window.matchMedia("(hover: hover) and (pointer: fine)").matches;

  /* ---------- header on scroll ---------- */
  const header = document.querySelector(".site-header");
  function syncHeader() {
    if (!header) return;
    header.classList.toggle("is-scrolled", window.scrollY > 24);
  }
  window.addEventListener("scroll", syncHeader, { passive: true });
  syncHeader();

  const autoVideos = document.querySelectorAll("video[autoplay]");
  if (autoVideos.length && reduceMotion) {
    autoVideos.forEach(function (v) {
      try { v.removeAttribute("autoplay"); v.pause(); } catch (e) {}
    });
  }

  if (reduceMotion) return;

  const gsap = window.gsap;
  const ScrollTrigger = window.ScrollTrigger;
  if (!gsap) return;
  if (ScrollTrigger) gsap.registerPlugin(ScrollTrigger);

  /* ---------- custom cursor: MAUL PROJECT ---------- */
  const dot = document.querySelector(".cursor-dot");
  const badge = document.querySelector(".cursor-badge");
  if (finePointer && dot && badge) {
    document.documentElement.classList.add("has-custom-cursor");
    gsap.set([dot, badge], { xPercent: -50, yPercent: -50, x: window.innerWidth / 2, y: window.innerHeight / 2, opacity: 0 });
    gsap.set(badge, { scale: 0.55 });
    const dotX = gsap.quickTo(dot, "x", { duration: 0.16, ease: "power3.out" });
    const dotY = gsap.quickTo(dot, "y", { duration: 0.16, ease: "power3.out" });
    const badgeX = gsap.quickTo(badge, "x", { duration: 0.32, ease: "power3.out" });
    const badgeY = gsap.quickTo(badge, "y", { duration: 0.32, ease: "power3.out" });
    window.addEventListener("pointermove", function (e) {
      if (e.pointerType === "touch") return;
      gsap.to(dot, { opacity: 1, duration: 0.2, overwrite: "auto" });
      dotX(e.clientX);
      dotY(e.clientY);
      badgeX(e.clientX);
      badgeY(e.clientY);
    }, { passive: true });

    const HOVER_SEL = "a, button, [data-cursor], .work-media, .work-card, .service-row, .btn";
    document.addEventListener("pointerover", function (e) {
      const target = e.target && e.target.closest ? e.target.closest(HOVER_SEL) : null;
      if (!target) return;
      gsap.to(badge, { opacity: 1, scale: 1, duration: 0.28, ease: "power3.out", overwrite: "auto" });
      gsap.to(dot, { opacity: 0, duration: 0.16, overwrite: "auto" });
    });
    document.addEventListener("pointerout", function (e) {
      const from = e.target && e.target.closest ? e.target.closest(HOVER_SEL) : null;
      const to = e.relatedTarget && e.relatedTarget.closest ? e.relatedTarget.closest(HOVER_SEL) : null;
      if (from && !to) {
        gsap.to(badge, { opacity: 0, scale: 0.55, duration: 0.22, ease: "power3.out", overwrite: "auto" });
        gsap.to(dot, { opacity: 1, duration: 0.16, overwrite: "auto" });
      }
    });
    document.addEventListener("pointerleave", function () {
      gsap.to([dot, badge], { opacity: 0, duration: 0.18, overwrite: "auto" });
    });
  }

  /* ---------- hero lines ---------- */
  const heroLines = gsap.utils.toArray(".hero-title .line-inner");
  if (heroLines.length) {
    gsap.fromTo(heroLines, { yPercent: 112 }, { yPercent: 0, duration: 0.85, ease: "power4.out", stagger: 0.085 });
  }
  const heroPhoto = document.querySelector(".hero-photo");
  if (heroPhoto) {
    gsap.fromTo(heroPhoto, { clipPath: "inset(0 0 100% 0)", opacity: 0 }, { clipPath: "inset(0 0 0% 0)", opacity: 1, duration: 0.9, delay: 0.18, ease: "power3.out" });
  }
  const projectTitle = document.querySelector(".project-title");
  if (projectTitle) {
    gsap.fromTo(projectTitle, { y: 34, opacity: 0 }, { y: 0, opacity: 1, duration: 0.8, ease: "power4.out" });
  }

  /* ---------- reveal-up ---------- */
  gsap.utils.toArray(".reveal-up").forEach(function (el) {
    gsap.fromTo(el, { y: 24, opacity: 0 }, {
      y: 0, opacity: 1, duration: 0.62, ease: "power3.out",
      scrollTrigger: ScrollTrigger ? { trigger: el, start: "top 88%", once: true } : undefined
    });
  });

  /* ---------- image mask reveal ---------- */
  gsap.utils.toArray("[data-reveal-image]").forEach(function (wrap) {
    const img = wrap.querySelector("img");
    const tl = gsap.timeline({
      scrollTrigger: ScrollTrigger ? { trigger: wrap, start: "top 86%", once: true } : undefined
    });
    tl.fromTo(wrap, { clipPath: "inset(0 0 100% 0)" }, { clipPath: "inset(0 0 0% 0)", duration: 0.78, ease: "power3.out" });
    if (img) tl.fromTo(img, { scale: 1.07 }, { scale: 1, duration: 0.9, ease: "power3.out" }, 0);
  });

  /* ---------- group stagger ---------- */
  gsap.utils.toArray("[data-reveal-group]").forEach(function (group) {
    const items = Array.from(group.children);
    if (!items.length) return;
    gsap.fromTo(items, { y: 18, opacity: 0 }, {
      y: 0, opacity: 1, duration: 0.55, ease: "power3.out", stagger: 0.075,
      scrollTrigger: ScrollTrigger ? { trigger: group, start: "top 86%", once: true } : undefined
    });
  });

  /* ---------- service rows slide in ---------- */
  gsap.utils.toArray(".service-row").forEach(function (row, i) {
    gsap.fromTo(row, { x: -14, opacity: 0 }, {
      x: 0, opacity: 1, duration: 0.55, ease: "power3.out", delay: (i % 5) * 0.035,
      scrollTrigger: ScrollTrigger ? { trigger: row, start: "top 90%", once: true } : undefined
    });
  });

  /* ---------- ticker/marquee ---------- */
  const ticker = document.querySelector(".ticker-track");
  if (ticker) {
    const group = ticker.querySelector(".ticker-group");
    if (group) {
      const viewportW = window.innerWidth;
      const groupW = group.getBoundingClientRect().width || 1;
      const copies = Math.max(2, Math.ceil((viewportW * 2) / groupW));
      for (let i = 1; i < copies; i++) ticker.appendChild(group.cloneNode(true));
      const total = ticker.children.length;
      gsap.set(ticker, { xPercent: 0 });
      gsap.to(ticker, {
        xPercent: -((copies - 1) / copies) * 100,
        duration: 20 * (copies - 1),
        ease: "none",
        repeat: -1
      });
    }
  }

  /* ---------- refresh ScrollTrigger after fonts/images ---------- */
  if (ScrollTrigger) {
    window.addEventListener("load", function () { ScrollTrigger.refresh(); });
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(function () { ScrollTrigger.refresh(); }).catch(function () {});
    }
  }
})();
