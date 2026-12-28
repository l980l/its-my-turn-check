# 게임 영상

장면을 촬영해 소개 영상(`Trailer`)과 기능 영상(`Features`)을 만들어요. 촬영은 [scenes/README.md](scenes/README.md), 편집은 [edit/README.md](edit/README.md)에 자세히 있어요.

## 한국어판

```sh
node video/capture/record.mjs video/scenes/basic/{menus,pieces,play}.mjs video/scenes/combat/{enemies,field,growth,traits}.mjs video/scenes/coop/{online,growth,traits}.mjs
cd video/edit && npm run render -- Trailer && npm run render -- Features
```

## 영어판

```sh
node video/capture/record.mjs --lang en <위와 같은 장면 파일>
cd video/edit && export IMTC_LANG=en
npm run missing                                  # 빠진 영어 클립 확인
npm run render -- Trailer && npm run render -- Features
```

영어 클립과 완성본(`its-my-turn-check-trailer-en.mp4`, `its-my-turn-check-features-en.mp4`)은 `~/Movies/its-my-turn-check/en`에 따로 생겨서 한국어판을 덮어쓰지 않아요. 음악과 효과음은 한국어 폴더의 것을 링크로 같이 써요.
