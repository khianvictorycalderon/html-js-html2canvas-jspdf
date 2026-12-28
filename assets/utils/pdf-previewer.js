(function () {
  const modal = document.querySelector("#preview-modal");
  const previewPages = document.querySelector("#preview-pages");
  const previewMessage = document.querySelector("#preview-message");
  const previewZoom = document.querySelector("#preview-zoom");
  const previewZoomContainer = document.querySelector("#preview-zoom-container");
  let activePreview = null;
  let previewRequest = 0;

  function createElement(tagName, className, text) {
    const element = document.createElement(tagName);
    if (className) element.className = className;
    if (text !== undefined) element.textContent = text;
    return element;
  }

  function buildPreviewPages(content, layout) {
    const pages = document.createDocumentFragment();

    layout.slices.forEach((slice, index) => {
      const sliceHeight = slice.end - slice.start;
      const page = createElement("div", "relative flex-none overflow-hidden bg-white shadow-lg");
      page.style.width = `${layout.pageWidth}mm`;
      page.style.height = `${layout.pageHeight}mm`;
      page.style.backgroundColor = layout.backgroundColor;

      const pageContent = createElement("div", "absolute overflow-hidden");
      pageContent.style.top = `${layout.margin}mm`;
      pageContent.style.left = `${layout.margin}mm`;
      pageContent.style.width = `${layout.contentWidth}mm`;
      pageContent.style.height = `${sliceHeight}px`;

      const contentCopy = content.cloneNode(true);
      contentCopy.style.width = `${layout.renderWidthMM}mm`;
      contentCopy.style.marginTop = `${-slice.start}px`;
      contentCopy.style.backgroundColor = layout.backgroundColor;
      pageContent.append(contentCopy);
      page.append(
        pageContent,
        createElement(
          "span",
          "absolute bottom-1 right-2 text-[9px] text-gray-400",
          `Page ${index + 1} / ${layout.slices.length}`
        )
      );
      pages.append(page);
    });

    return pages;
  }

  async function open(type, filename, content, options = {}) {
    activePreview = type;
    previewRequest += 1;
    const requestId = previewRequest;

    document.querySelectorAll("[data-preview]").forEach((button) => {
      button.textContent = button.dataset.preview === type ? "Hide Preview" : "Preview";
    });
    document.querySelector("#preview-title").textContent = `${filename} — live preview`;
    previewPages.replaceChildren();
    previewMessage.textContent = "Measuring pages…";
    previewMessage.classList.remove("text-red-600");
    modal.classList.remove("hidden");
    modal.classList.add("flex");
    modal.setAttribute("aria-hidden", "false");

    try {
      const layout = await window.PDFGenerator.measurePages(content, options);
      if (requestId !== previewRequest || activePreview !== type) return;
      previewPages.append(buildPreviewPages(content, layout));
      previewMessage.textContent = "";
    } catch (error) {
      if (requestId !== previewRequest || activePreview !== type) return;
      previewMessage.textContent = `Preview failed: ${error.message || String(error)}`;
      previewMessage.classList.add("text-red-600");
    }
  }

  function close() {
    activePreview = null;
    previewRequest += 1;
    modal.classList.add("hidden");
    modal.classList.remove("flex");
    modal.setAttribute("aria-hidden", "true");
    document.querySelectorAll("[data-preview]").forEach((button) => {
      button.textContent = "Preview";
    });
  }

  function toggle(type, filename, content, options) {
    if (activePreview === type) {
      close();
    } else {
      open(type, filename, content, options);
    }
  }

  previewZoom.addEventListener("input", (event) => {
    previewZoomContainer.style.transform = `scale(${event.currentTarget.value})`;
  });
  previewZoomContainer.style.transform = `scale(${previewZoom.value})`;
  document.querySelector("#close-preview").addEventListener("click", close);
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && activePreview) close();
  });

  window.PDFPreviewer = { toggle, close };
})();
