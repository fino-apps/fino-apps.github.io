const platformSelect = document.querySelector("#platform");
const installPlatform = document.querySelector("#install-platform");
const assetPlatform = document.querySelector("#asset-platform");

if (platformSelect && installPlatform && assetPlatform) {
  function updatePlatform() {
    installPlatform.textContent = platformSelect.value;
    assetPlatform.textContent = `_${platformSelect.value}.tar.gz`;
  }

  platformSelect.addEventListener("change", updatePlatform);
  updatePlatform();
  platformSelect.closest("label").hidden = false;
}

const copyStatus = document.querySelector("#copy-status");

if (navigator.clipboard?.writeText) {
  document.querySelectorAll("[data-copy]").forEach((button) => {
    const command = button.closest(".command-block").querySelector("code");
    let resetLabel;

    button.hidden = false;
    button.addEventListener("click", async () => {
      let label = "已复制";
      try {
        await navigator.clipboard.writeText(command.textContent);
      } catch {
        label = "复制失败";
      }

      button.textContent = label;
      copyStatus.textContent = label;
      clearTimeout(resetLabel);
      resetLabel = setTimeout(() => {
        button.textContent = "复制命令";
        copyStatus.textContent = "";
      }, 2000);
    });
  });
}
