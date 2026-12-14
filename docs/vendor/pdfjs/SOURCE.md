# pdf.js (vendored)

- Package: `pdfjs-dist@6.5.438` from the npm registry (Mozilla PDF.js, Apache-2.0, see `LICENSE`)
- Tarball integrity (verified): `sha512-vg8Pw1x+AFKy4AMDvhuWl5cOYV8d698UoEANoFFhc79hqXDnZQqnOXoxw3HG907WHOg1JYOvLhP756boddFxpA==`
- Files: `legacy/build/pdf.min.mjs` → `pdf.min.js`, `legacy/build/pdf.worker.min.mjs` → `pdf.worker.min.js`
  (renamed to `.js` so every static host serves them with a JavaScript MIME type), plus `cmaps/`,
  `standard_fonts/`, `iccs/` and the JBIG2 / OpenJPEG / QCMS WebAssembly decoders from `wasm/` with their licenses.
- Not included: the QuickJS scripting sandbox and the no-WebAssembly fallbacks (PDF scripting stays off).
- Used only by `docs/tickets.js`, loaded on demand when a PDF ticket is added, to render pages to images on the device.
