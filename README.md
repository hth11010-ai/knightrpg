# KNIGHT RPG — 오프라인 완전판 (Multi-File Package)

인터넷 연결 없이 모든 그래픽·효과음·스타일·로직이 로컬에서 동작하는 **KNIGHT RPG** 오프라인 패키지입니다.

## 실행 방법
1. 압축을 푼 뒤 `knight_rpg` 폴더 안의 **`index.html`** 파일을 브라우저(Chrome, Edge, Safari, Firefox 등)로 바로 열면 실행됩니다.
2. 별도의 웹 서버나 인터넷 연결이 전혀 필요하지 않습니다.
3. 개발자 테스트 모드는 시작 화면의 `KNIGHT RPG` 제목 위 **금색 방패를 10번 클릭(터치)**하면 활성화/해제됩니다.

## 폴더 및 파일 구조
- `index.html` : 메인 진입점 HTML
- `css/tailwind-offline.css` : CDN 없이 동작하는 오프라인 전용 유틸리티 스타일시트
- `css/game.css` : 전투 아레나, 4프레임 스프라이트 엔진, 강제 가로 모드 스타일
- `js/config.js` : 밸런스 상수 및 성장 규칙 (`GameConfig`)
- `js/data.js` : 보석·스킬 14종·몬스터 12종·30층 스테이지 데이터 (`BlockData`, `SkillData`, `MonsterData`, `StageData`)
- `js/systems.js` : 층수 성장·스탯 계산·퍼즐 엔진 (`FloorProgressSystem`, `CharacterStats`, `BoardSizeManager`, `PuzzleSystem`)
- `js/audio.js` : Web Audio API 기반 오프라인 효과음 합성기 (`SoundEngine`)
- `js/assets.js` : 로컬 `./assets/` 경로 매핑 및 스프라이트 렌더러 (`ASSET_MAP`, `AssetRenderer`)
- `js/game.js` : 전투 턴·콤보·저장·개발자 테스트 엔진 (`GameApp`, `DevTestModule`)
- `js/ui.js` : 화면·HUD·보드·모달 렌더링 (`UIManager`)
- `js/main.js` : 앱 초기화 및 이벤트 바인딩
- `assets/` : 배경(`bg/`), 기사(`knight/`), 몬스터(`monsters/`), 스킬(`skills/`), 보석(`gems/`), 이펙트(`fx/`), UI(`ui/`) WebP 리소스 78종
