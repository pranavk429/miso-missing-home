/* A small scroll response for the blossom background.
   The artwork stays framed, but drifts up as the page moves so the scene
   doesn't feel like a static window behind the content. */
(() => {
  const backdrop = document.querySelector(".page-backdrop");
  if (!backdrop) return;

  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
  const desktop = window.matchMedia("(min-width: 761px)");
  let frame = 0;

  const update = () => {
    frame = 0;
    if (reduced.matches || !desktop.matches) {
      backdrop.style.removeProperty("--bg-shift");
      return;
    }
    const limit = window.innerHeight * 0.12;
    const shift = Math.min(window.scrollY * 0.12, limit);
    backdrop.style.setProperty("--bg-shift", `${shift.toFixed(1)}px`);
  };

  const schedule = () => {
    if (!frame) frame = window.requestAnimationFrame(update);
  };

  window.addEventListener("scroll", schedule, { passive: true });
  window.addEventListener("resize", schedule, { passive: true });
  reduced.addEventListener?.("change", schedule);
  desktop.addEventListener?.("change", schedule);
  update();
})();
