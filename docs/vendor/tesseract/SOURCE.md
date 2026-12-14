# Tesseract.js (사진 속 글자 인식)

항공권 사진·캡처에서 편명·공항·날짜·시각을 읽을 때만 불러온다. 사진은 기기 안에서만 처리하고 서버로 보내지 않는다.

| 파일 | 출처 | 라이선스 |
| --- | --- | --- |
| `tesseract.min.js`, `worker.min.js` | npm `tesseract.js@7.0.0` (`dist/`) | Apache-2.0 (`LICENSE.md`) |
| `core/tesseract-core-{relaxedsimd-lstm,simd-lstm,lstm}.wasm.js` | npm `tesseract.js-core@7.0.0` | Apache-2.0 (`core/LICENSE`) |
| `lang/eng.traineddata.gz` | npm `@tesseract.js-data/eng@1.0.0` (`4.0.0_best_int/`) | 패키지 MIT, 원본 tessdata_best Apache-2.0 |
| `lang/kor.traineddata.gz` | npm `@tesseract.js-data/kor@1.0.0` (`4.0.0_best_int/`) | 패키지 MIT, 원본 tessdata_best Apache-2.0 |

- LSTM 엔진만 쓰므로(OEM 1) 코어는 `*-lstm` 세 가지(기기의 WebAssembly SIMD 지원에 따라 하나만 받음)만 넣었다.
- 언어 데이터는 앱 서비스 워커가 캐시하므로 Tesseract 자체의 IndexedDB 캐시는 끈다(`cacheMethod: 'none'`).
