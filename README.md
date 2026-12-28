# HTML + JavaScript to PDF
Generate PDFs from plain HTML and JavaScript with html2canvas and jsPDF. The page includes a user table example and a long-form text example, each with a paginated preview and PDF export.

## Run

Open `index.html` in a browser, or use VS Code Live Server. The PDF libraries are loaded from jsDelivr, so an internet connection is needed for previews and exports.

## Code structure

- `index.html` contains the app layout and preview modal.
- Tailwind CSS utility classes style the app, report content, and preview.
- `assets/script.js` builds the example reports and wires up the export and preview controls.
- `assets/utils/pdf-generator.js` measures DOM content, determines page breaks, and exports it to PDF.
- `assets/utils/pdf-previewer.js` renders the page-by-page preview using the generator's shared measurements.

The preview and export both use the same measured page slices. Table rows are kept together by default; text reports also keep headings and paragraphs together where possible.