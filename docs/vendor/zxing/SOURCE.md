# zxing-wasm (탑승권 바코드 읽기)

탑승권의 PDF417·Aztec·QR 바코드(IATA BCBP)에서 편명·노선·날짜·좌석·예약번호를 읽는다.

| 파일 | 출처 |
| --- | --- |
| `zxing-reader.js` | npm `zxing-wasm@3.1.9` `dist/iife/reader/index.js` (전역 `ZXingWASM`) |
| `zxing_reader.wasm` | npm `zxing-wasm@3.1.9` `dist/reader/zxing_reader.wasm` |

라이선스: zxing-wasm MIT (`LICENSE`), 포함된 zxing-cpp Apache-2.0, zint BSD-3-Clause.
`.wasm` 위치는 `prepareZXingModule({ overrides: { locateFile } })` 로 이 폴더를 가리키게 한다(기본값은 jsDelivr CDN).
