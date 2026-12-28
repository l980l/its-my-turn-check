# 영상 편집

`video/shots.json`의 장면으로 영상 두 개를 만들어요.

- `Features`: 기능 전체 영상. 장면 111개가 모두 나와요. 8분 안팎이에요.
- `Trailer`: 소개 영상. 약 81초이고 길이가 고정이에요.

둘 다 1920×1080, 60fps예요. 클립과 결과는 저장소 밖 `~/Movies/its-my-turn-check/`에 있어요.

| 위치 | 내용 |
| --- | --- |
| `clips/<bundle>/` | 촬영한 클립 (`video/capture/record.mjs`가 만들어요) |
| `edit/` | 영상용 음악 5곡과 효과음 (`npm run bgm`이 만들어요) |
| `its-my-turn-check-features.mp4`, `its-my-turn-check-trailer.mp4` | 최종 결과 |

## 처음 한 번

Node 24 이상, ffmpeg, Google Chrome이 있어야 해요.

```sh
cd video/edit
npm install
npm run bgm
```

## 미리보기

```sh
npm run studio       # http://localhost:3123 에서 Features / Trailer 선택
npm run missing      # 아직 없는 클립과 두 영상의 현재 길이
npm run stills -- Features --first              # 장마다 구성별로 한 장씩, out/stills/
npm run stills -- Features --clip boss-rook --at 0.8
```

없는 클립은 "촬영 대기" 자리 표시로 나오고 렌더는 멈추지 않아요. `stills`에는 `--chapter`, `--layout`, `--scale 0.5`, `--out <폴더>`도 쓸 수 있어요.

## 최종 렌더

```sh
npm run missing                                  # 빠진 클립이 0개인지 먼저 확인
npm run render -- Trailer --concurrency 4
npm run render -- Features --concurrency 4
```

촬영 중이거나 컴퓨터가 바쁘면 `--concurrency 2`(기본값)로 두세요. 렌더가 끝나면 전체 음량을 -14 LUFS, 최대 -1 dBTP 이하로 맞추고 다시 잰 값을 출력해요.

일부만 뽑으면 `out/`에 저장돼요.

```sh
npm run render -- Features --chapter boss
npm run render -- Trailer --from 28 --to 36
```

장 이름: `open basic traits growth enemies boss items risk coop menus devices outro`

## 영어판

앞에 `IMTC_LANG=en`을 붙이면 같은 구성에 영어 자막이 나와요. `studio`, `missing`, `stills`, `render` 모두 돼요.

```sh
IMTC_LANG=en npm run missing
IMTC_LANG=en npm run render -- Trailer --concurrency 4     # its-my-turn-check-trailer-en.mp4
IMTC_LANG=en npm run render -- Features --concurrency 4    # its-my-turn-check-features-en.mp4
```

클립과 결과는 `~/Movies/its-my-turn-check/en`에 있어요(`IMTC_DIR`로 바꿀 수 있어요). 클립은 `record.mjs --lang en`으로 찍어요.
영어 자막은 `src/core/en.ts`에 있어요. 한국어 자막을 고치거나 더하면 여기에도 영어를 넣어요. 빠진 것이 있으면 `npm run check`가 실패해요.

## 클립을 다시 찍었을 때

다시 렌더만 하면 돼요. 렌더할 때마다 클립 json의 길이와 `marks`를 읽어 컷 길이, 자막 시점, 처치 순간의 화면 튐을 다시 계산해요. 컷은 모두 BGM 음표(190ms)에 맞춰요.

`marks` 이름 가운데 쓰는 것:

- `lv1`, `lv5`: 화면의 Lv. 1 / Lv. 5 표시. `lv5`가 없는 클립에서는 표시를 숨겨요.
- `telegraph1`, `open1`, `hit1`, `sealN`, `rageN`, `kill`: 긴 보스전에서 남길 구간
- `levelup`, `detail`, `reroll`, `offer`, `accept`, `pick`, `my turn`: 자막과 확대 시점
- `kill xN`: 실제 플레이에서 가장 긴 연속 처치
- 그 밖의 이름: 마지막 표시를 가장 좋은 순간으로 보고 짧은 컷에 써요

## 고칠 곳

- `src/core/features.ts`, `src/core/trailer.ts`: 순서, 길이, 자막
- `src/core/en.ts`: 영어 자막. 한국어 자막의 시간을 그대로 쓰니 짧게 적어요
- `src/ui/layouts.tsx`: 화면 구성, 처치 순간 확대(`useCloser`, 1.3배)
- `scripts/songs.mjs`: 음악 5곡의 멜로디, 화음, 악기. 고친 뒤 `npm run bgm -- --only rush`처럼 그 곡만 다시 만들 수 있어요. 게임에서 고르는 곡(`assets/bgm`)까지 바꾸려면 `--game`을 붙여요
- `f.song("rush", 12)`: 그 자리에서 곡을 바꿔요. 숫자는 몇 음표 뒤에 본격적으로 시작할지예요. 한 곡은 약 100초라 그보다 길게 쓰면 렌더가 멈추고 알려 줘요
- `src/Film.tsx`: 전환, 음악과 효과음 크기

음악은 게임 BGM과 빠르기가 같아요. 게임 BGM의 속도가 바뀌면 `npm run bgm`이 멈추고 알려 줘요.
