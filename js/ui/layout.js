// --- AutoCR Side Panel Toggle Feature & Main Layout Splitter ---
export function initAutoCRSidebarLayout() {
  // 1. Inject Transition CSS
  if (!document.getElementById("autocr-dynamic-slide-css")) {
    const style = document.createElement("style");
    style.id = "autocr-dynamic-slide-css";
    style.innerHTML = `
			#asset-list {
				transition: flex-basis 0.3s cubic-bezier(0.4, 0, 0.2, 1), width 0.3s cubic-bezier(0.4, 0, 0.2, 1), min-width 0.3s cubic-bezier(0.4, 0, 0.2, 1), opacity 0.2s ease, padding 0.3s ease;
			}
			/* When disabled via JS during drag, removing the class removes the transition */
			#asset-list.no-transition {
				transition: none !important;
			}
			body.autocr-sidebar-hidden #asset-list {
				flex-basis: 0 !important;
				width: 0 !important;
				min-width: 0 !important;
				padding-left: 0 !important;
				padding-right: 0 !important;
				border: none !important;
				opacity: 0 !important;
			}
			body.autocr-sidebar-hidden #main-splitter {
				display: none !important;
			}
			/* Keep hidden until animation completes */
			body.autocr-sidebar-fully-hidden #autocr-restore-btn {
				display: block !important;
			}
		`;
    document.head.append(style);
  }

  // 2. Create the Splitter between asset-list and asset-info
  const assetList = document.getElementById("asset-list");
  const assetInfo = document.getElementById("asset-info");

  if (assetList && assetInfo && !document.getElementById("main-splitter")) {
    const splitter = document.createElement("div");
    splitter.id = "main-splitter";
    splitter.className = "resizer-x";

    // Insert between sidebar and main info
    /** @type {ParentNode} */ (assetList.parentNode).insertBefore(splitter, assetInfo);

    let isDragging = false;
    splitter.addEventListener("mousedown", (e) => {
      isDragging = true;
      assetList.classList.add("no-transition"); // prevent sluggish dragging
      splitter.classList.add("active");
      document.body.style.cursor = "col-resize";
      e.preventDefault();
    });

    document.addEventListener("mousemove", (e) => {
      if (!isDragging) {
        return;
      }
      let newWidth = e.clientX;
      if (newWidth < 200) {
        newWidth = 200;
      } // minimum width
      if (newWidth > window.innerWidth * 0.8) {
        newWidth = window.innerWidth * 0.8;
      } // max width

      // Force absolute width everywhere so the internal table natively expands
      assetList.style.flexBasis = newWidth + "px";
      assetList.style.width = newWidth + "px";
      assetList.style.minWidth = newWidth + "px";
      assetList.style.maxWidth = "none";
    });

    document.addEventListener("mouseup", () => {
      if (isDragging) {
        isDragging = false;
        assetList.classList.remove("no-transition");
        splitter.classList.remove("active");
        document.body.style.cursor = "default";
      }
    });
  }

  // 3. Create the persistent Restore Button (Hidden when sidebar is active)
  if (!document.getElementById("autocr-restore-btn")) {
    const restoreBtn = document.createElement("button");
    restoreBtn.id = "autocr-restore-btn";
    restoreBtn.innerHTML = "&#x25B6;"; // ▶
    restoreBtn.title = "Show AutoCR Side Panel";
    restoreBtn.style.position = "fixed";
    restoreBtn.style.bottom = "11px";
    restoreBtn.style.left = "10px";
    restoreBtn.style.zIndex = "99999";
    restoreBtn.style.display = "none"; // CSS toggles this
    restoreBtn.style.padding = "6px 12px"; // Squarish to match the screenshot footprint

    restoreBtn.addEventListener("click", () => {
      document.body.classList.remove("autocr-sidebar-fully-hidden", "autocr-sidebar-hidden");
    });
    document.body.append(restoreBtn);
  }

  // 4. Reliable loop to inject the Collapse button into the Sidebar footer next to Unload
  setInterval(() => {
    const footerTd = document.querySelector("#list-foot td");

    if (footerTd && !footerTd.querySelector(".autocr-collapse-btn")) {
      const collapseBtn = document.createElement("button");
      collapseBtn.innerHTML = "&#x25C0;"; // ◀
      collapseBtn.title = "Hide Side Panel";
      collapseBtn.className = "autocr-collapse-btn";
      collapseBtn.style.padding = "6px 12px";
      collapseBtn.style.marginRight = "5px"; // Separate it slightly from "Unload Set"

      collapseBtn.addEventListener("click", () => {
        document.body.classList.add("autocr-sidebar-hidden");
        setTimeout(() => {
          // Only add fully-hidden class if it hasn't been un-hidden in the meantime
          if (document.body.classList.contains("autocr-sidebar-hidden")) {
            document.body.classList.add("autocr-sidebar-fully-hidden");
          }
        }, 300); // 300ms matches the CSS transition duration
      });

      // Insert BEFORE the Unload Set button
      footerTd.insertBefore(collapseBtn, footerTd.firstChild);
    }
  }, 500);
}
