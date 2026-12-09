(function initializePopup() {
  "use strict";

  var toggle = document.getElementById("enabled");
  var status = document.getElementById("status");

  function render(enabled) {
    toggle.checked = enabled;
    status.textContent = enabled ? "已开启" : "已关闭";
  }

  chrome.storage.local.get({ enabled: true }).then(function loadState(result) {
    render(result.enabled !== false);
  });

  toggle.addEventListener("change", function saveState() {
    var nextValue = toggle.checked;
    status.textContent = "正在保存…";
    chrome.storage.local.set({ enabled: nextValue }).then(function saved() {
      render(nextValue);
    });
  });
})();
