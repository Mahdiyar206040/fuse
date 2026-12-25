(() => {
  const logoPath = "assets/fuse-logo.webp.b64";
  fetch(logoPath).then(r => { if (!r.ok) throw new Error("logo"); return r.text(); })
    .then(data => document.querySelectorAll("[data-fuse-logo]").forEach(img => { img.src = "data:image/webp;base64," + data.trim(); }))
    .catch(() => document.querySelectorAll("[data-fuse-logo]").forEach(img => { img.alt = "FUSE"; }));
  const items = document.querySelectorAll(".reveal");
  if ("IntersectionObserver" in window) {
    const observer = new IntersectionObserver(entries => entries.forEach(entry => {
      if (entry.isIntersecting) { entry.target.classList.add("visible"); observer.unobserve(entry.target); }
    }), { threshold: 0.12 });
    items.forEach(item => observer.observe(item));
  } else items.forEach(item => item.classList.add("visible"));
  const toggle = document.querySelector(".menu-toggle");
  const nav = document.querySelector(".nav-links");
  toggle?.addEventListener("click", () => {
    const open = nav.classList.toggle("open");
    toggle.setAttribute("aria-expanded", String(open));
  });
  nav?.querySelectorAll("a").forEach(link => link.addEventListener("click", () => {
    nav.classList.remove("open"); toggle?.setAttribute("aria-expanded", "false");
  }));
})();