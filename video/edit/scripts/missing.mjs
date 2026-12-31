// Lists shots that have no usable clip yet, and the length of both films as they stand.
import { DIR, plans, SHOTS, time } from "./lib.mjs";
const { missing, films } = await plans();
console.log(`클립 폴더: ${DIR}/clips\n준비된 장면 ${SHOTS.length - missing.length} / ${SHOTS.length}`);
for (const { shot, why } of missing) console.log(`  ${shot.bundle}/${shot.id}  ${shot.title}  (${why})`);
const used = new Set(Object.values(films).flatMap((f) => f.ids));
const unused = SHOTS.filter((s) => !used.has(s.id));
if (unused.length) console.log(`편집에 안 쓰인 장면: ${unused.map((s) => s.id).join(", ")}`);
for (const [name, film] of Object.entries(films))
  console.log(
    `${name}  ${time(film.total)}  (${film.scenes.length}컷${missing.length ? ", 빠진 장면은 추정 길이" : ""})`,
  );
