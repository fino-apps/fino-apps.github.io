const copyStatus = document.querySelector("#copy-status");

if (navigator.clipboard?.writeText) {
  document.querySelectorAll("[data-copy]").forEach((button) => {
    const text = button.dataset.copy || button.closest(".command-block").querySelector("code").textContent;
    const originalLabel = button.textContent;
    let resetLabel;

    button.hidden = false;
    button.addEventListener("click", async () => {
      let label = "已复制";
      try {
        await navigator.clipboard.writeText(text);
      } catch {
        label = "复制失败";
      }

      button.textContent = label;
      copyStatus.textContent = label;
      clearTimeout(resetLabel);
      resetLabel = setTimeout(() => {
        button.textContent = originalLabel;
        copyStatus.textContent = "";
      }, 2000);
    });
  });
}

const demo = document.querySelector(".demo-dialog");

if (demo?.showModal) {
  const open = document.querySelector(".demo-open");
  const preview = open.querySelector("video");
  const toggle = document.querySelector(".demo-toggle");
  const video = demo.querySelector("video");
  let enabled = !matchMedia("(prefers-reduced-motion: reduce)").matches;
  let visible = false;

  function syncPreview() {
    if (enabled && visible && !demo.open) {
      preview.play().catch(() => {});
    } else {
      preview.pause();
    }
  }

  function updateToggle() {
    toggle.classList.toggle("playing", !preview.paused);
    toggle.setAttribute("aria-label", preview.paused ? "播放预览" : "暂停预览");
  }

  toggle.hidden = false;
  preview.addEventListener("play", updateToggle);
  preview.addEventListener("pause", updateToggle);
  toggle.addEventListener("click", () => {
    enabled = preview.paused;
    syncPreview();
  });
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    syncPreview();
  }).observe(preview);

  open.addEventListener("click", (event) => {
    event.preventDefault();
    demo.showModal();
    preview.pause();
    if (!video.src) video.src = open.href;
    video.currentTime = 0;
    video.play().catch(() => video.focus());
  });
  demo.querySelector("button").addEventListener("click", () => demo.close());
  demo.addEventListener("click", (event) => {
    if (event.target === demo) demo.close();
  });
  demo.addEventListener("close", () => {
    video.pause();
    syncPreview();
  });
}
