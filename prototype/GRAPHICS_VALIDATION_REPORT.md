# 그래픽 비교 검증 보고서

## 결과

**통과 · 가중 평균 4.00/5 · 최저 항목 4/5**

2026-12-06에 `feature/redesign-tree-decorating-screen`의 기준 커밋 `d705e37`과 개편 작업 트리를 Orca 내장 Chromium의 WebGL 렌더링으로 비교했다. 뷰포트는 데스크톱 1440×1000, 모바일 390×844다. 기본 화면은 밝기 70%, 야간은 방 조명 끔, 배치 비교는 샴페인 골드를 선택한 상태다. 각 버전의 초기 장식 구성을 사용했다. 개편하면서 기본 볼 장식은 72개에서 30개, 전구는 190개에서 66개로 줄였고, 카메라는 약 9°에서 31° 하향으로, 수직 FOV는 38°에서 32°로 조정했다.

## 실제 게임 레퍼런스

| ID | 장면과 선정 이유 | 출처 |
|---|---|---|
| R1 | 크리스마스 실내 전경. 트리 주변에 낮은 소품을 두고 상부 시점에서 이동 영역을 확보한 구성. | [lifeofness의 실제 플레이 영상과 전경 프레임](https://www.youtube.com/watch?v=gb5_0FMXfqU) |
| R2 | 트리·가구 근접 화면. 매트한 큰 표면, 둥근 가구, 층마다 읽히는 트리 장식. | [같은 플레이어가 올린 게임 화면](https://www.reddit.com/r/AnimalCrossingNewHor/comments/kj9cnh/cozy_festive_living_room/) |
| R3 | 가구 인벤토리와 꾸미기 모드. 둥근 밝은 패널, 작은 아이콘, 조작 중 실내가 보이는 배치. | [인벤토리 프레임이 있는 플레이 영상](https://www.youtube.com/watch?v=gb5_0FMXfqU) · [Nintendo의 꾸미기 모드 화면](https://play.nintendo.com/news-tips/tips-tricks/animal-crossing-new-horizons-discover-tips/) |
| R4 | 나무를 흔들었을 때 눈과 장식이 떨어지고 모닥불이 움직이는 장면. 조작 직후 반응과 배경 모션의 참조. | [Nintendo Direct 게임 영상 발췌본](https://animalcrossingworld.com/wp-content/uploads/2020/02/animal-crossing-new-horizons-feb-direct-details-features-analysis-christmas-tree-ornaments.mp4) |

## 비교 증거

| 장면 | 실제 게임 | 개선 전 | 개선 후 |
|---|---|---|---|
| 데스크톱 기본 | ![R1 실내 전경](docs/graphics/reference-inventory.jpg) | ![개선 전 실내](docs/graphics/before-desktop.png) | ![개선 후 실내](docs/graphics/after-desktop.png) |
| 모바일 기본 | ![R3 높은 꾸미기 시점](docs/graphics/reference-ui.jpg) | ![개선 전 모바일](docs/graphics/before-mobile.png) | ![개선 후 모바일](docs/graphics/after-mobile.png) |
| 야간 | ![R2 겨울 실내](docs/graphics/reference-detail.jpg) | ![개선 전 야간](docs/graphics/before-night.png) | ![개선 후 야간](docs/graphics/after-night.png) |
| 장식 선택 및 배치 | ![R3 인벤토리](docs/graphics/reference-inventory.jpg) | ![개선 전 배치 안내](docs/graphics/before-placement.png) | ![개선 후 배치 안내](docs/graphics/after-placement.png) |
| 애니메이션 | ![R4 원작 프레임](docs/graphics/reference-motion.jpg) | ![개선 전 연속 프레임](docs/graphics/before-motion.jpg) | ![개선 후 연속 프레임](docs/graphics/after-motion.jpg) |

게임 레퍼런스의 모바일·야간 행은 구도와 시각적 분위기를 비교하기 위한 자료다. 모바일 전후 비교에는 동일한 브라우저 터치 에뮬레이션을 적용했다. [모바일 배치 안내](docs/graphics/after-mobile-placement.png)에서는 기본 화면과 트리의 위치가 같고, 아래쪽에 바닥이 더 보인다. [창문과 바닥에 배치한 장식](docs/graphics/after-placed.png), [회전·줌 후 화면](docs/graphics/after-orbit.png), [모바일 터치 배치 성공](docs/graphics/touch-tree.png)도 확인했다.

## 항목별 평가

| 항목 | 가중치 | 전 | 후 | 관찰 근거 및 남은 차이 |
|---|---:|---:|---:|---|
| 모델링 | 20% | 3 | 4 | 데스크톱 기본 화면에서 작은 가지가 몰려 있던 표면이 둥근 6개 층으로 정리됐다. 창틀과 서랍 손잡이도 두껍고 둥글다. R2의 장식용 트리보다 가지 끝이 매끈하다. |
| 비율 | 15% | 3 | 4 | 데스크톱과 모바일에서 볼과 별이 각각 읽히고, 낮은 벽난로와 선물이 트리 아래에서 구분된다. R1보다 트리가 세로로 길다. |
| 색상 | 15% | 2 | 4 | 기본 화면이 적갈색 중심에서 크림·연녹·밝은 목재 중심으로 이동했다. 금색과 크랜베리가 포인트로 남고, 전체 채도는 R2보다 낮다. |
| 조명 및 그림자 | 15% | 2 | 4 | 기본 조명에서는 벽과 바닥의 형태가 넓게 드러난다. 야간에는 이전보다 장식과 가구 윤곽을 읽기 쉽다. 기본 화면에서 벽에 드리운 트리 그림자는 R1보다 두드러진다. |
| 재질 및 텍스처 | 10% | 3 | 4 | 데스크톱 기본에서 잔가지와 벽돌 무늬 대신 무광 면과 가장자리 곡률이 먼저 읽힌다. R2보다 나뭇결과 직물의 디테일이 간결하다. |
| 카메라 | 10% | 2 | 4 | 모바일 기본에서 트리와 창틀이 화면에 들어오고 바닥 배치 영역이 보인다. R3의 더 높은 실내 편집 시점과 비교하면 왼쪽 가구 일부는 모바일 기본 구도 밖에 있다. |
| UI | 10% | 3 | 4 | 배치 캡처에서 크림 패널과 녹색 선택 윤곽을 확인했고 야간 캡처에도 선택 상태가 보인다. R3는 격자 인벤토리이며 이 프로젝트는 가로 한 줄로 탐색한다. |
| 애니메이션 | 5% | 3 | 4 | 연속 프레임에서 새 장식이 작게 나타나 제 크기로 안착하고, 창밖 눈과 벽난로 불꽃도 움직인다. R4처럼 주변 소품까지 반응하는 연출은 범위에 포함되지 않는다. |
| 가중 평균 | 100% | **2.60** | **4.00** | 항목별 관찰에 근거한 내부 평가. |

## 기능 회귀 검증

- `npm run build` 및 `node --test tests/*.test.mjs` 통과. 기존 테스트 7개와 Sites 패키징 확인. Vite의 500 kB 번들 크기 안내가 출력됐다.
- 데스크톱에서 볼 선택 → 트리 배치 → 선택 → 삭제, 꼭대기 별 교체, 눈송이 창문 배치, 테디 바닥 배치, 카메라 드래그 및 휠 줌을 확인했다.
- 키보드로 밝기를 70에서 68로 변경했다. 방 조명을 끄면 슬라이더가 비활성화되고, 다시 켜면 68이 유지됐다. 조명이 꺼진 상태에서도 트리 전구와 벽난로 불꽃이 보였다.
- 모바일 에뮬레이션에서 실제 브라우저 터치 이벤트로 카탈로그 선택과 트리 배치를 확인했다. 가로 넘침 없이 배치 바가 전환됐고, Escape 후 카탈로그 스크롤 528px 및 꼭대기 장식 카드 포커스가 복원됐다.
- 화살표 키로 카테고리와 포커스를 이동했고 Canvas PNG 인코딩을 확인했다. 기능 검증 중 브라우저 콘솔에서 애플리케이션 오류를 관찰하지 않았다. 프로토타입 화면에 다운로드 버튼이 없어 브라우저 다운로드 동작은 별도로 확인하지 않았다. 물리 모바일 기기 검증은 이번 비교에 포함하지 않았다.
