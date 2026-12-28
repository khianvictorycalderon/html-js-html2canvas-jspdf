// Shared pagination and PDF export utilities for DOM content.
(function () {
  const PAGE_SIZES_MM = {
    a4: [210, 297],
    letter: [215.9, 279.4],
    legal: [215.9, 355.6],
  };

  function resolvePageLayout(options = {}) {
    const format = options.format || "a4";
    const orientation = options.orientation || "portrait";
    const margin = options.margin === undefined ? 15 : options.margin;
    let [pageWidth, pageHeight] = PAGE_SIZES_MM[format];

    if (orientation === "landscape") {
      [pageWidth, pageHeight] = [pageHeight, pageWidth];
    }

    const contentWidth = pageWidth - margin * 2;
    const contentHeight = pageHeight - margin * 2;
    const renderWidthMM = options.widthMM || contentWidth;

    return {
      pageWidth,
      pageHeight,
      contentWidth,
      contentHeight,
      margin,
      renderWidthMM,
    };
  }

  function computePageSlices(totalHeightPx, pageHeightPx, zones) {
    const slices = [];
    let cursor = 0;
    const epsilon = 0.5;

    while (cursor < totalHeightPx - epsilon) {
      let end = cursor + pageHeightPx;
      if (end >= totalHeightPx) {
        slices.push({ start: cursor, end: totalHeightPx });
        break;
      }

      const crossingZone = zones.find(
        (zone) => zone.top < end - epsilon && zone.bottom > end + epsilon
      );
      if (crossingZone && crossingZone.top > cursor + epsilon) {
        end = crossingZone.top;
      }

      slices.push({ start: cursor, end });
      cursor = end;
    }

    return slices;
  }

  function waitForLayout() {
    return new Promise((resolve) => {
      requestAnimationFrame(() => requestAnimationFrame(resolve));
    });
  }

  async function waitForImages(container) {
    const images = Array.from(container.querySelectorAll("img"));
    await Promise.all(
      images.map((image) => {
        if (image.complete) return Promise.resolve();
        return new Promise((resolve) => {
          image.onload = resolve;
          image.onerror = resolve;
        });
      })
    );
  }

  async function measurePages(content, options = {}) {
    const layout = resolvePageLayout(options);
    const backgroundColor = options.backgroundColor || "#ffffff";
    const avoidBreakSelector =
      options.avoidBreakSelector === undefined ? "tr" : options.avoidBreakSelector;
    const container = document.createElement("div");
    container.className = "pdf-render-root";
    container.style.position = "fixed";
    container.style.top = "0";
    container.style.left = "-10000px";
    container.style.width = `${layout.renderWidthMM}mm`;
    container.style.backgroundColor = backgroundColor;
    container.append(content.cloneNode(true));
    document.body.append(container);

    try {
      await waitForLayout();
      await waitForImages(container);

      const containerRect = container.getBoundingClientRect();
      const totalHeightPx = container.scrollHeight;
      const mmToPx = containerRect.width / layout.renderWidthMM;
      const pageHeightPx = layout.contentHeight * mmToPx;
      const zones = avoidBreakSelector
        ? Array.from(container.querySelectorAll(avoidBreakSelector))
            .map((element) => {
              const rect = element.getBoundingClientRect();
              return {
                top: rect.top - containerRect.top,
                bottom: rect.bottom - containerRect.top,
              };
            })
            .sort((a, b) => a.top - b.top)
        : [];

      return {
        ...layout,
        mmToPx,
        backgroundColor,
        slices: computePageSlices(totalHeightPx, pageHeightPx, zones),
      };
    } finally {
      container.remove();
    }
  }

  async function exportToPDF(content, options = {}) {
    if (typeof window.html2canvas !== "function" || !window.jspdf?.jsPDF) {
      throw new Error("PDF libraries did not load. Check your internet connection and reload.");
    }

    const filename = options.filename || "document.pdf";
    const format = options.format || "a4";
    const orientation = options.orientation || "portrait";
    const scale = options.scale || 2;
    const layout = await measurePages(content, options);
    const container = document.createElement("div");
    container.className = "pdf-render-root";
    container.style.position = "fixed";
    container.style.top = "0";
    container.style.left = "-10000px";
    container.style.width = `${layout.renderWidthMM}mm`;
    container.style.backgroundColor = layout.backgroundColor;
    container.append(content.cloneNode(true));

    const clipWrapper = document.createElement("div");
    clipWrapper.style.position = "fixed";
    clipWrapper.style.top = "0";
    clipWrapper.style.left = "-10000px";
    clipWrapper.style.width = `${layout.renderWidthMM}mm`;
    clipWrapper.style.overflow = "hidden";
    clipWrapper.style.backgroundColor = layout.backgroundColor;
    clipWrapper.append(container);
    document.body.append(clipWrapper);

    try {
      await waitForLayout();
      await waitForImages(container);
      const containerRect = container.getBoundingClientRect();
      const pdf = new window.jspdf.jsPDF({ orientation, unit: "mm", format });

      for (let index = 0; index < layout.slices.length; index += 1) {
        const { start, end } = layout.slices[index];
        const sliceHeight = end - start;
        clipWrapper.style.height = `${sliceHeight}px`;
        container.style.marginTop = `${-start}px`;

        const canvas = await window.html2canvas(clipWrapper, {
          scale,
          backgroundColor: layout.backgroundColor,
          useCORS: true,
          width: containerRect.width,
          height: sliceHeight,
          windowWidth: containerRect.width,
          windowHeight: sliceHeight,
        });
        const image = canvas.toDataURL("image/jpeg");
        const sliceHeightMM = sliceHeight / layout.mmToPx;

        if (index > 0) pdf.addPage();
        pdf.addImage(
          image,
          "JPEG",
          layout.margin,
          layout.margin,
          layout.contentWidth,
          sliceHeightMM
        );
      }

      pdf.save(filename);
    } finally {
      clipWrapper.remove();
    }
  }

  window.PDFGenerator = { measurePages, exportToPDF };
})();
