# عقد وحدة اللعبة (Game Module Contract)

أي لعبة جديدة = مجلد داخل `games/<name>/` فيه ثلاثة ملفات. لا حاجة لتعديل أي ملف آخر:
المنصة تكتشفها تلقائياً وتربطها بالهوية والغرفة والنقاط المستمرة والألقاب.

```
games/<name>/
  <name>.game.js     ← منطق الخادم (يُصدّر الكائن أدناه)
  <name>.rules.js    ← ملف المعايير المستقل (نقاط، ألقاب، محتوى) — للتعديل اليدوي من الكود
  <name>.client.js   ← واجهة اللاعب والشاشة الكبيرة (تُحمَّل تلقائياً في المتصفح)
```

## 1) ما يصدّره `<name>.game.js`
```js
module.exports = {
  id: 'name', name: 'الاسم', icon: 'tiles', tagline: 'وصف قصير',
  clientScript: 'name.client.js',
  rules: require('./name.rules.js'),
  createInstance(ctx) { return { startRound(n){}, onAction(pid,type,data){}, view(role,pid){}, forceEnd(){}, onPresence(){}, dispose(){} }; },
};
```
يتحقق `server/registry.js` من هذه الحقول عند الإقلاع ويرمي خطأً عربياً واضحاً عند أي نقص.

## 2) المطلوب من `rules`
`rounds` (ثابت)، `minPlayers`، `gameWeight`، و `titles: { round:[…], game:[…] }` (معايير الألقاب).
باقي المفاتيح (النقاط، المحتوى، الأوقات) حرّة حسب اللعبة.

## 3) الكائن `ctx` الذي تستلمه اللعبة
| العضو | الوظيفة |
|---|---|
| `ctx.rules`, `ctx.platform` | ملف المعايير وإعدادات المنصة |
| `ctx.round`, `ctx.totalRounds` | رقم الجولة الحالية والإجمالي |
| `ctx.participants()` / `ctx.active()` | كل المشاركين / المتصلين منهم الآن |
| `ctx.player(id)` | `{id,name,avatar,teamId}` |
| `ctx.award(pid, pts)` | منح نقاط (تُضرب بالأوزان وتُسجَّل في الجولة واللعبة والمجموع التراكمي) |
| `ctx.stat(pid, key, value)` | تسجيل إحصائية (`answers`, `wrong`, `time`, `place` …) تُغذّي الألقاب |
| `ctx.setTimer(fn, ms)` / `ctx.clearTimer(h)` | مؤقتات تُلغى تلقائياً عند نهاية الجولة |
| `ctx.update()` | طلب بث الحالة بعد تغيير داخلي |
| `ctx.cue(name, {to})` | مؤثر صوتي/بصري: `to` = `'tv'` \| `'all'` \| `'players'` \| playerId |
| `ctx.notify(pid, msg, kind)` | رسالة منبثقة للاعب |
| `ctx.takeItems(list, n, keyFn)` | اختيار عناصر محتوى دون تكرار داخل الغرفة |
| `ctx.memory` | كائن دائم لهذه اللعبة داخل الغرفة (مثلاً تاريخ المختلفين) |
| `ctx.finishRound()` | إنهاء الجولة والانتقال للكشف (بعد منح النقاط) |

## 4) دوال الكائن المُنشأ
- `startRound(n)`: بداية الجولة (بعد شاشة المقدمة).
- `onAction(pid, type, data)`: مدخلات اللاعب من `api.act(type, data)`.
- `view(role, pid)`: `role` = `'player'` أو `'tv'` (الهوست يستلم نسخة `host`). **لا تُسرّب أي سرّ** في نسخة `'tv'`.
  يجب أن يحتوي على `progress: [{id, done}]` و `phaseLabel` لعرضها في لوحة الهوست.
- `forceEnd()`: زر الهوست «إنهاء المرحلة الآن» (يحسم المرحلة الحالية بأمان).
- `onPresence()` (اختياري): عند اتصال/انقطاع لاعب — أعد فحص شرط اكتمال المرحلة.
- `dispose()` (اختياري).

## 5) الواجهة `<name>.client.js`
```js
Jalsa.games.name = {
  player(root, ctx) { /* ctx: { view, game, state, me, act(type,data), cfg } */ },
  tv(root, ctx)     { /* نفس الشكل، للشاشة الكبيرة */ },
};
```
تُستدعى عند كل تحديث للحالة؛ استخدم `Jalsa.mountKeyed(root, key, build, ctx)` لبناء الواجهة مرة واحدة
لكل مفتاح (مرحلة/جولة): `build(root, ctx)` يرجع دالة `update(ctx)` خفيفة تُستدعى مع كل حالة. استعمل أصناف `globals.css` فقط ولا ألوان HEX.


## ملحق: الأيقونات وبيانات المراجعة (التحديث الأخير)

- `icon` اسم أيقونة SVG من `public/js/icons.js` (مثل `tiles` أو `quill` أو `search`)، وليس رمزاً نصياً ولا إيموجي. الواجهة تعرضها بـ `Jalsa.icon(name)`.
- يُنصح أن يضيف `view` في مرحلة الكشف مصفوفة `review` من عناصر `{ id, ok, text, reason }` ليعرض `Jalsa.ui.review(...)` سبب القبول أو الرفض لكل لاعب.
- الاحتساب والتحقق يبقيان في `*.rules.js` و`*.game.js`؛ لا تُعرض إعدادات النقاط أو الألقاب في واجهة الهوست.


## ملحق: امتدادات العقد (إلقطها وجرّهم)

اختيارية — الألعاب القديمة لا تحتاجها:
- `mod.canStart({ teams, online, teamCount, solo })` على وحدة اللعبة: ترجع نص خطأ عربي لمنع البدء (مثلاً «إلقطها» تحتاج فرقاً).
- `instance.onHostAction(type, data)`: قرارات الهوست الموجّهة للعبة (يرسلها `Jalsa.hostAct(type, data)` → `h:gameAct`). تُنفَّذ أثناء مرحلة اللعب فقط.
- `view(role)` يستلم الآن `'host'` للهوست (كان `'tv'`). الألعاب التي لا تميّز تعامله كالشاشة. أسرار الهوست (مثل كلمة «إلقطها») لا تظهر لغيره.
- `ctx.teams()` فرق المشاركين `[{id, members}]`، `ctx.random()` مصدر عشوائية قابل للتثبيت في الاختبارات، `ctx.setTotalRounds(n)` لإنهاء اللعبة مبكراً (يستعملها «جرّهم» عند حسم الفوز).
- واجهة العميل: `Jalsa.games.<id>.host(root, ctx)` اختيارية: لوحة تُعرض أعلى صفحة الهوست أثناء اللعب.
- `Jalsa.ui.timer({endsAt,total} | {paused:true,remainingMs,total}, big)` عدّاد متزامن مع حالة الإيقاف المؤقت.
- حالة كل لعبة تُحفظ داخل الكائن الذي يُنشئه `createInstance` (لا في `ctx.memory`) فتُعزل بين الألعاب والجلسات.
