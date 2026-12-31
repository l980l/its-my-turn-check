# 코드 구조와 규칙

게임 코드는 `src/`의 ES 모듈입니다. 빌드 과정은 없고, 브라우저가 파일을 그대로 읽습니다.
아래 규칙 가운데 도구로 확인할 수 있는 것은 `npm run check`가 확인합니다.

## 폴더

| 폴더 | 맡은 일 | 쓸 수 있는 폴더 |
| --- | --- | --- |
| `core` | 게임 상태, 좌표와 화면 크기, 색, 글, 이벤트 | 없음 |
| `net` | 서버 요청 | core |
| `audio` | 배경 음악과 효과음 | core |
| `rules` | 게임 규칙: 이동, 전투, 적, 보스, 특성, 보상, AUTO | core |
| `render` | 캔버스에 그리기 | core, rules |
| `ui` | HTML 화면: HUD, 메뉴, 보상, 결과, 설정 | core, rules, render, audio, net |
| `input` | 마우스, 터치, 키보드 | core, rules, render, ui |
| `dev` | 개발자 도구 | core, rules, ui |
| `coop` | 게임 한 판을 2인용으로 돌리는 엔진 (`index.html?coop=1`) | core, rules, render, audio, ui, dev |
| `app` | 매 프레임 도는 루프와 플레이 시계 | core, rules, render, ui |
| `coop-page` | `coop.html`의 화면: 로비, 방, 연결, 차례, 랭킹 | core, net, render |

`src/main.js`는 `index.html`의 시작점이고, `src/coop-page/main.js`는 `coop.html`의 시작점입니다.

게임 화면의 CSS는 `style.css`(공통)와 `styles/`(화면별)에, `coop.html`의 CSS는 `coop.css`에 있습니다. `index.html`에 적힌 순서대로 읽고, 뒤 파일이 앞 파일을 덮어쓰므로 순서를 바꾸지 않습니다.

## 설계 규칙

1. **한 모듈은 한 가지 일만 합니다.** 파일 이름만 보고 무엇을 고칠지 알 수 있어야 합니다. 450줄을 넘기지 않습니다. (단일 책임, 높은 응집도)
2. **의존은 위 표의 방향으로만 흐릅니다.** 순환 import는 없습니다. (낮은 결합도)
3. **규칙은 화면과 소리를 모릅니다.** `rules`는 `core/events.js`의 `emit`으로 일어난 일을 알리고, 화면과 소리가 `on`으로 받아 처리합니다. (의존 역전)
4. **종류가 늘어나는 곳은 표로 둡니다.** 새 종류를 넣을 때 조건문을 고치지 않고 표에 한 줄을 더합니다. (개방-폐쇄)
5. **필요한 것은 받아서 씁니다.** 다음에 할 일이나 다른 화면의 동작은 콜백 인자로 넘깁니다. (의존 주입)
6. **다른 모듈의 변수를 바꾸지 않습니다.** 바뀌는 값은 내보내지 않습니다. 여러 모듈이 함께 쓰는 값은 `state`, `view`, `party`, `room` 객체에 둡니다.
7. **가져오는 것만으로는 아무 일도 일어나지 않습니다.** 이벤트 연결은 `init…()`이 하고, 시작점이 순서대로 부릅니다.
8. **같은 지식은 한 곳에만 둡니다.** 방향, 시작 말의 배율, 서버 주소가 그런 예입니다.

상속은 쓰지 않으므로 리스코프 치환 원칙은 해당이 없습니다. 인터페이스 분리는 모듈마다 필요한 함수만 내보내는 것으로 지킵니다.

## 쓰인 디자인 패턴

| 패턴 | 어디에 | 왜 |
| --- | --- | --- |
| Observer | `core/events.js` | 규칙이 화면과 소리를 부르지 않게 |
| Strategy (표) | `rules/bosses.js`의 `ANNOUNCE`, `rules/rewards.js`의 `CHOICES`, `rules/trait-levels.js`의 `GROWTH`, `rules/trait-strikes.js`의 `SHAPE_COVERS`, `session.js`의 `TIME_UP`, `render/effect-painters.js`의 `PAINTERS` | 보스 공격, 보상, 특성, 효과를 한 줄로 늘리게 |
| State (표) | `app/loop.js`와 `coop-page/autopilot.js`의 `PHASES` | 지금 단계에 할 일만 하게 |
| Command | `rules`의 `forwardToSession`, `coop-page/commands.js` | 1인용과 2인용이 같은 동작을 다른 곳으로 보내게 |
| Facade | `rules/traits.js` | 특성 파일 여섯 개를 다른 코드가 한 이름으로 쓰게 |
| Factory | `createCoopRuntime`, `createPlayerSwap`, `createSnapshots`, `createTeamTraits`, `createChoiceView`, `createHistory`, `session.js`의 `create` | 판마다 따로 가진 상태를 감추게 |
| Composition root | `src/main.js`, `src/coop-page/main.js` | 조립하는 곳을 한 군데로 |

## 코딩 컨벤션

**형식**은 Prettier가 정합니다. 기본값에 한 줄 120자만 바꿨습니다(`.prettierrc.json`): 들여쓰기 두 칸, 큰따옴표, 세미콜론, 여러 줄 목록의 끝 쉼표.

**문법**은 ESLint가 확인합니다(`eslint.config.mjs`).

- `const`를 쓰고, 다시 넣을 때만 `let`을 씁니다. `var`는 쓰지 않습니다. 선언 하나에 변수 하나만 둡니다.
- 삼항식은 겹치지 않습니다. `else` 앞에서 이미 끝났으면 `else`를 쓰지 않습니다.
- 비교는 `===`를 씁니다. `null`과 `undefined`를 함께 볼 때만 `== null`을 씁니다.
- 문자열은 템플릿으로 잇습니다. 콜백은 화살표 함수로 씁니다.
- 쓰지 않는 변수를 남기지 않습니다.
- `src/`의 함수는 분기 18개, 중첩 4단계까지입니다.

**이름**

| 대상 | 규칙 | 예 |
| --- | --- | --- |
| 파일 | 소문자와 붙임표 | `board-input.js` |
| 함수, 변수 | `camelCase`. 함수는 동사로 시작 | `spawnEnemy`, `moveReach` |
| 바뀌지 않는 값과 표 | `UPPER_SNAKE_CASE` | `BOSS_EVERY` |
| 참·거짓 함수 | `is`, `has`, `can`, `would` | `isWall`, `wouldBeCaptured` |
| 이벤트 연결 | `init` + 화면 이름 | `initHud` |
| 만들어 돌려주는 함수 | `create` + 이름 | `createTeamTraits` |

**파일 안의 순서**: import(경로 순서), 상수, 상태, 함수, `init…()`. 함수 사이는 한 줄 띄웁니다. 기본 내보내기(`export default`)는 쓰지 않습니다.

**주석**은 영어로, 코드만 보아서는 알 수 없는 까닭을 적습니다.

**화면 글**은 모두 `T("한국어", "English")`로 씁니다. 문구 규칙은 [i18n.md](i18n.md)에 있습니다.

## 고친 뒤 할 일

```sh
npm run format        # 형식을 맞추고 두 페이지의 파일 버전을 새로 씁니다
npm run check         # 린트, 형식, 파일 버전, 노드 테스트
npm run test:browser  # 브라우저 테스트 (README 참고)
```

`src/`, CSS, `i18n.js`를 고치면 **반드시 `npm run stamp`를 실행합니다.** `index.html`과 `coop.html`에는 파일마다 내용으로 만든 버전이 적혀 있습니다. 브라우저가 예전 파일과 새 파일을 섞어 쓰는 일을 막기 위해서입니다. 빠뜨리면 `test-pages-stamped.cjs`가 실패합니다.

PR을 열면 `.github/workflows/check.yml`이 노드 테스트와 브라우저 테스트를 모두 돌립니다.

새 폴더를 만들면 `scripts/test-architecture.cjs`의 `MAY_USE`와 위 표에 함께 적습니다.

## 시험이 코드를 읽는 방법

`scripts/link-game.cjs`가 모듈을 하나로 이어 브라우저 없이 실행합니다. 그래서 순환 import를 쓸 수 없고, 내보낸 이름에 값을 다시 넣을 수 없습니다. 브라우저 시험과 영상 촬영은 `scripts/expose-modules.mjs`와 `video/capture/server.mjs`로 모듈 안의 함수를 꺼내 씁니다.
