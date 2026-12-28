const TEXT_SECTIONS = [
  {
    heading: "Introduction",
    paragraphs: [
      "This document is a plain-text stress test for the PDF export utility. Instead of a table, it's just a series of headings and paragraphs, which is a much more common shape for reports, articles, and terms-of-service style documents.",
      ...Array(11).fill(
        "Because none of this content is tabular, there's no natural row boundary to protect — but the same exportToPDF utility should still paginate it cleanly, and headings shouldn't get orphaned at the very bottom of a page with none of their body text following."
      ),
    ],
  },
  {
    heading: "Why Pagination Gets Tricky",
    paragraphs: [
      "When you screenshot a long block of HTML and slice the resulting image across PDF pages, the slice points are purely geometric — they don't know anything about sentences, paragraphs, or headings. A break can land in the middle of a line of text just as easily as in the middle of a table row.",
      "That's fine for body text most of the time, since a paragraph continuing on the next page reads naturally. The more visually jarring case is a heading appearing alone at the bottom of a page with its paragraph starting on the next one — or a short paragraph getting split into a single orphaned line.",
      "The avoidBreakSelector option in the pdf-generator utility can be pointed at more than just table rows. Passing something like 'h2, p' here would keep every heading and every paragraph from splitting across a page boundary, at the cost of slightly less efficient use of page space.",
    ],
  },
  {
    heading: "Filler Content",
    paragraphs: [
      "The following paragraphs exist purely to push the total content height past a single A4 page, so the multi-page path actually gets exercised. Lorem ipsum dolor sit amet, consectetur adipiscing elit. Sed do eiusmod tempor incididunt ut labore et dolore magna aliqua.",
      "Ut enim ad minim veniam, quis nostrud exercitation ullamco laboris nisi ut aliquip ex ea commodo consequat. Duis aute irure dolor in reprehenderit in voluptate velit esse cillum dolore eu fugiat nulla pariatur.",
      "Excepteur sint occaecat cupidatat non proident, sunt in culpa qui officia deserunt mollit anim id est laborum. Sed ut perspiciatis unde omnis iste natus error sit voluptatem accusantium doloremque laudantium.",
      "Totam rem aperiam, eaque ipsa quae ab illo inventore veritatis et quasi architecto beatae vitae dicta sunt explicabo. Nemo enim ipsam voluptatem quia voluptas sit aspernatur aut odit aut fugit jasijsaifjsaifj saof jsaoif jsaoifj saofj osafasof josaif sa.",
      "Neque porro quisquam est, qui dolorem ipsum quia dolor sit amet, consectetur, adipisci velit, sed asfosajf osakjfokajf kasjfk ofkoa jsokf quia non numquam eius modi tempora incidunt ut labore et dolore magnam aliquam quaerat voluptatem.",
      "Ut enim ad minima veniam, quis nostrum exercitationem ullam corporis suscipit laboriosam, nisi ut aliquid ex ea commodi consequatur. Quis autem vel eum iure reprehenderit qui in ea voluptate velit esse.",
    ],
  },
  {
    heading: "Conclusion",
    paragraphs: [
      "If this renders as a single page, shorten the sections array above. If it renders as multiple pages with clean breaks between paragraphs (and no heading stranded alone at the bottom of a page, assuming avoidBreakSelector includes headings), the pagination logic is working as intended for non-tabular content.",
    ],
  },
];

const users = Array.from({ length: 50 }, (_, index) => ({
  name: `User ${index + 1}`,
  age: Math.floor(Math.random() * 20) + 16,
}));

const statusMessage = document.querySelector("#status");

function createElement(tagName, className, text) {
  const element = document.createElement(tagName);
  if (className) element.className = className;
  if (text !== undefined) element.textContent = text;
  return element;
}

function createReportHeader(title, subtitle) {
  const header = createElement("header", "mb-6 border-b border-gray-300 pb-4");
  header.append(
    createElement("h1", "m-0 text-2xl font-bold leading-[1.3] text-gray-900", title),
    createElement("p", "mt-1 text-sm text-gray-500", subtitle)
  );
  return header;
}

function createReportFooter(text) {
  const footer = createElement("footer", "mt-6 border-t border-gray-300 pt-3");
  footer.append(createElement("p", "m-0 text-xs text-gray-500", text));
  return footer;
}

// Content builders correspond to the React PDFContainer components.
function buildUserReport() {
  const report = createElement("div", "w-full bg-white px-[10mm] pb-[10mm] text-black");
  report.append(createReportHeader("User Report", "Simple HTML to PDF"));

  const table = createElement("table", "w-full border-collapse bg-white text-base text-gray-900");
  const tableHead = document.createElement("thead");
  const headerRow = document.createElement("tr");
  headerRow.append(
    createElement("th", "border border-gray-400 bg-gray-100 px-4 py-2 text-left font-bold", "Name"),
    createElement("th", "border border-gray-400 bg-gray-100 px-4 py-2 text-left font-bold", "Age")
  );
  tableHead.append(headerRow);

  const tableBody = document.createElement("tbody");
  users.forEach((user) => {
    const row = document.createElement("tr");
    row.append(
      createElement("td", "border border-gray-300 px-4 py-2 text-left", user.name),
      createElement("td", "border border-gray-300 px-4 py-2 text-left", String(user.age))
    );
    tableBody.append(row);
  });

  table.append(tableHead, tableBody);
  report.append(table, createReportFooter(`Total users: ${users.length}`));
  return report;
}

function buildTextReport() {
  const report = createElement("div", "w-full bg-white px-[10mm] pb-[10mm] text-black");
  report.append(
    createReportHeader("Long-Form Report", "Plain text pagination test")
  );

  TEXT_SECTIONS.forEach((section) => {
    const sectionElement = createElement("section", "mb-6");
    sectionElement.append(
      createElement("h2", "mb-2 text-lg font-semibold text-gray-900", section.heading)
    );
    section.paragraphs.forEach((paragraph) => {
      sectionElement.append(
        createElement("p", "mb-3 text-sm leading-relaxed text-gray-700", paragraph)
      );
    });
    report.append(sectionElement);
  });

  report.append(createReportFooter(`${TEXT_SECTIONS.length} sections`));
  return report;
}

function buildReport(type) {
  return type === "users" ? buildUserReport() : buildTextReport();
}

async function handleExport(button, type) {
  const originalLabel = button.textContent;
  const filename = type === "users" ? "users.pdf" : "texts.pdf";
  statusMessage.textContent = "";
  button.disabled = true;
  button.textContent = "Exporting…";

  try {
    const options =
      type === "texts"
        ? { filename, avoidBreakSelector: "h2, p" }
        : { filename };
    await window.PDFGenerator.exportToPDF(buildReport(type), options);
  } catch (error) {
    statusMessage.textContent = `PDF export failed: ${error.message || String(error)}`;
  } finally {
    button.disabled = false;
    button.textContent = originalLabel;
  }
}

document.querySelector("#export-users").addEventListener("click", (event) => {
  handleExport(event.currentTarget, "users");
});
document.querySelector("#export-texts").addEventListener("click", (event) => {
  handleExport(event.currentTarget, "texts");
});
document.querySelectorAll("[data-preview]").forEach((button) => {
  button.addEventListener("click", () => {
    const type = button.dataset.preview;
    const filename = type === "users" ? "users.pdf" : "texts.pdf";
    const options = type === "texts" ? { avoidBreakSelector: "h2, p" } : {};
    window.PDFPreviewer.toggle(type, filename, buildReport(type), options);
  });
});
