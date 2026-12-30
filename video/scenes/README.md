# 장면 촬영 안내

`video/shots.json`에 찍을 장면 목록이 있어요. 장면 하나가 클립 하나예요.

    node video/capture/record.mjs video/scenes/combat/traits.mjs                 # 파일 안의 장면 전부
    node video/capture/record.mjs --only trait-magnet video/scenes/combat/traits.mjs
    node video/capture/record.mjs --fps 10 --out <임시 폴더> ...                  # 빠른 확인용
    node video/capture/record.mjs --lang en ...                                  # 영어판. 결과는 ~/Movies/its-my-turn-check/en/clips

결과는 `~/Movies/its-my-turn-check/clips/<장면 폴더 이름>/`에 생겨요.
`<id>.mp4`(무음 60fps), `<id>.sfx.wav`, `<id>.bgm.wav`, `<id>.json`(길이, 크기, 표시 시점).
2인 온라인 장면은 `<id>.p1.mp4`, `<id>.p2.mp4` 두 개예요.

## 원리

게임 시계를 한 프레임씩 움직이며 찍어요. 컴퓨터가 느려도 영상은 60fps이고, 실제 시간 `setTimeout`이나 `sleep`은 쓰면 안 돼요. 기다림은 `t.wait(ms)`로 해요.
서버 통신은 모두 가짜 응답이에요. 게임 파일은 고치지 않고, `video/capture/server.mjs`가 내보낼 때 연결부를 붙여요.

## 장면 형식

```js
export default [{
  id: "chain", title: "처치하면 한 번 더", seed: 7,
  view: "close",        // close(1280×720을 1.5배, 보드 장면 기본) | pc(1920×1080) | portrait | landscape | half(2인 한쪽)
  page: "solo",         // solo(기본) | coop(coop.html 한 장) | online(두 장, view는 half)
  async run(t) {        // online은 run(t, a, b): a가 방장
    await t.stage({ ... }); await t.cursor(); await t.wait(300);
    await t.roll();                       // 여기부터 녹화
    await t.wait(500); await t.clickCell(2, 0); t.mark("kill"); await t.wait(900);
  },
}];
```

`t` (online은 `a`, `b`): `ev(식)`, `stage(옵션)`, `cursor(켬)`, `move(대상, ms)`, `click(대상, {time, hold, frame})`, `clickCell(x, y)`, `type(글)`, `until(식, 최대ms)`.
대상은 CSS 선택자, `{cell:[x,y], frame:"#coopFrame0"}`, `{x, y}` 중 하나예요. `t`에는 `wait`, `frame`, `roll`, `mark(이름)`, `still(이름)`도 있어요.

입력하는 글은 `t.T("한국어", "English")`로 써요. 화면 글자는 언어마다 다르니, 기다림은 글자 대신 id나 게임 상태로 확인해요.

페이지 안에서 `__S`(게임 상태)와 `__G`(게임 함수. 이름과 모듈은 `video/capture/server.mjs`의 `GAME`에 있어요)를 쓸 수 있어요. 2인은 `document.querySelector("#coopFrame0").contentWindow.__S`처럼 보드마다 따로 있어요.
`__noSpawn = true`면 새 적과 아이템이 나오지 않아요. `__autoDelay`(초, 기본 0.28)와 `__autoPick`(기본 0.55)은 `__S.autoPlay = true`일 때 AUTO의 속도예요.

`stage` 옵션(1인): `piece`, `player:{x,y}`, `level`, `xp`, `traits:{id:레벨}`, `mastered:[id]`, `enemies:[{x,y,type,hp,maxHp,traits:["guardian"|"ember"|"healer"|"split"]}]`, `items:[{x,y,type}]`, `terrain:[{x,y,type,pair}]`, `boss:"rook"` 또는 `{kind,x,y,hp,bossAxis}`, `wave`, `score`, `grace`, `riskBeats`, `elapsedPlaySeconds`, `noSpawn`(기본 true), `phase:"enemy"`(적 턴부터), `quiet:false`(시너지 알림 표시), `fresh:false`(지금 판을 유지하고 일부만 바꿈).
XP가 차면 카드 창이 떠서 장면이 끊겨요. 레벨업이 필요 없는 장면은 `level: 20`처럼 높게 두세요.

## 좋은 장면의 기준

- 첫 0.5초는 상황을 읽을 시간, 마지막 1초는 결과를 보여주는 시간이에요. 보통 4~9초예요.
- 무엇이 달라졌는지 한눈에 보여야 해요. 빈 보드에 적 하나보다, 효과가 드러나는 배치를 써요.
- 개발자 도구, 빈 화면, "DEV" 문구가 보이면 안 돼요.
- 끝나면 `ffmpeg -i x.mp4 -vf "fps=2,scale=640:-2,tile=4x4" -frames:v 1 sheet.png`로 모아 놓고 눈으로 확인해요.
