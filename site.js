document.querySelectorAll("[data-download-platform]").forEach((link) => {
  link.addEventListener("click", () => {
    window.dataLayer.push({ event: "download_click", platform: link.dataset.downloadPlatform });
  });
});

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

  const picker = document.querySelector(".demo-picker");
  if (picker) {
    const choices = [...picker.querySelectorAll("button")];
    let current = 0;

    function select(index) {
      if (index === current) return;
      choices[current].setAttribute("aria-pressed", "false");
      current = index;
      const choice = choices[index];
      const { video: name, preview: clip, duration } = choice.dataset;
      choice.setAttribute("aria-pressed", "true");
      open.href = new URL(name + ".mp4", open.href);
      open.setAttribute("aria-label", `放大观看 ${choice.textContent}，${duration}`);
      open.querySelector(".demo-badge span").textContent = duration;
      preview.poster = new URL(name + ".webp", open.href);
      preview.src = new URL(clip + ".mp4", open.href);
      demo.setAttribute("aria-label", choice.textContent);
      video.setAttribute("aria-label", choice.textContent);
      video.poster = preview.poster;
      syncPreview();
    }

    picker.hidden = false;
    choices.forEach((choice, index) => choice.addEventListener("click", () => select(index)));
    preview.addEventListener("ended", () => select((current + 1) % choices.length));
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

  function playDemo(event) {
    event.preventDefault();
    demo.showModal();
    preview.pause();
    if (video.src !== open.href) video.src = open.href;
    video.currentTime = Number(event.currentTarget.dataset.playDemo || 0);
    video.play().catch(() => video.focus());
  }

  open.addEventListener("click", playDemo);
  document.querySelectorAll("[data-play-demo]").forEach((link) => link.addEventListener("click", playDemo));
  demo.querySelector("button").addEventListener("click", () => demo.close());
  demo.addEventListener("click", (event) => {
    if (event.target === demo) demo.close();
  });
  demo.addEventListener("close", () => {
    video.pause();
    syncPreview();
  });
}
