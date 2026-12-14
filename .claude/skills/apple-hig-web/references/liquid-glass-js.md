# liquid-glass-js — 언제 쓰고 언제 쓰지 않나

- 저장소: https://github.com/dashersw/liquid-glass-js (MIT, Copyright (c) 2025 Armagan Amcalar)
- 검토한 커밋: `78cb6ccb0b9987bb60a88b14ccbd13a9e6e8ab2a` — `container.js`, `button.js`, `glass.css`, `README.md`, `LICENSE` 를 읽고 판단함
- 이 저장소에는 라이브러리 코드를 넣지 않았다. 아래 "옮긴 것"만 `docs/style.css` 의 `.glass` 재질에 반영.

## 동작 방식

1. 첫 `Container`/`Button` 이 만들어질 때 **html2canvas 로 `document.body` 를 한 번 캡처**한다 (`Container.pageSnapshot`).
2. 요소마다 `<canvas>` 와 **WebGL 컨텍스트를 하나씩** 만들고, 프래그먼트 셰이더가 그 스냅샷을 샘플링한다.
   - 가장자리 굴절(edge/rim/base intensity, 지수 감쇠), 모서리 보정, 잔물결
   - 13×13 가우시안 블러 + 위/중간/아래 줄을 수평으로 샘플링한 그라디언트 → 픽셀마다 수백 번 텍스처 읽기
   - 위(흰색 1.0)→아래(회색 0.7) 세로 그라디언트 틴트를 `tintOpacity` 만큼 섞음
   - 모양 마스크: 둥근 사각형 · 원 · 캡슐
3. 스크롤할 때 다시 그리지만 **스냅샷은 다시 찍지 않는다.** 위치만 옮겨서 같은 이미지를 비춘다.
4. `Button` 은 부모 `Container` 의 캔버스를 다시 샘플링하는 "중첩 유리"이며, 이 경우 rAF 루프가 계속 돈다.
5. 사용: `new Container({ type, borderRadius, tintOpacity })`, `new Button({ text, size, type, onClick, warp, tintOpacity })`,
   `container.addChild(button)`, 전역 `window.glassControls` 로 셰이더 값 조절. html2canvas 가 전역에 있어야 한다.

## 적합한 곳

- 내용이 거의 변하지 않는 **정적인 히어로/랜딩 화면**의 큰 장식용 유리, 데모, 쇼케이스
- 데스크톱 위주, 유리 요소 몇 개 이하

## 이 앱(여행메이트)에 직접 쓰지 않은 이유

- 화면 아래 내용이 계속 바뀐다(일정 목록, 검색 결과, 지도 타일, 시트). 스냅샷 방식이라 **유리에 옛 화면이 비친다.**
- 지도(Leaflet)는 이동할 때마다 타일이 바뀌어 스냅샷과 어긋난다.
- 요소마다 WebGL 컨텍스트 + 픽셀당 수백 번 샘플링 + 상시 rAF 루프 → 저가형 Android 에서 배터리·발열 부담.
  모바일 브라우저는 동시 WebGL 컨텍스트 수에도 제한이 있다.
- `Button` 은 `div` + click 리스너라 키보드 포커스·역할(role)·라벨이 없고, 크기가 px 고정이라 Dynamic Type 을 따르지 않는다.
- 투명도 줄이기·대비 증가·동작 줄이기에 대한 처리가 없다 (`apple-design-skill` › liquid-glass 체크리스트 5번).
- html2canvas 를 CDN 에서 불러와야 한다 (오프라인 PWA 와 맞지 않음).

## 옮긴 것 (CSS, 실시간)

`backdrop-filter` 는 아래 내용을 매 프레임 실시간으로 비추므로 위 문제를 피한다. 셰이더의 층을 이렇게 대응시켰다.

| liquid-glass-js | `docs/style.css` |
| --- | --- |
| `u_blurRadius` 가우시안 블러 | `backdrop-filter: blur(28px) saturate(150%)` |
| 위→아래 그라디언트 틴트 (1.0 → 0.7, `tintOpacity`) | `linear-gradient(var(--glass-top), var(--glass-bottom))` 를 반투명 채움 위에 |
| rim 라이트 (가장자리에서 지수 감쇠) | `inset 0 1px 0 var(--glass-rim)` |
| edge 굴절광 | `inset 0 -1px 1px var(--glass-edge)` |
| 캡슐/원 모양 (`type: 'pill' / 'circle'`) | `border-radius` = 높이의 절반 (탭 바, 지도 버튼, 바 버튼 그룹) |
| 컨테이너 안의 중첩 버튼 | 탭 바 안에서 미끄러지는 선택 렌즈 (`.tabbar::before`) |

굴절(배경이 휘어 보이는 효과)은 CSS 로 모든 브라우저에서 안정적으로 낼 수 없어 넣지 않았다.
정적인 화면에 진짜 굴절이 필요하면 그때 이 라이브러리를 쓰되, 위의 접근성 대체 경로를 직접 붙인다.
