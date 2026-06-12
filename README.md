# Flick Guardian Battle

スマホブラウザ向けの9:16縦画面ソロ専用ボス討伐フリックゲームです。画面中央より少し下に出るタスク矢印を見て、正しい方向へフリックすると敵にダメージを与えます。90秒以内に冥石の守護者のHPを0にできればクリアです。

## 起動方法

`index.html` をブラウザで開くだけで動きます。ローカルサーバーで確認する場合は以下を実行してください。

```bash
cd ~/Desktop/flick-guardian-battle
python3 -m http.server 8000
```

その後、ブラウザで `http://localhost:8000` にアクセスします。

## 操作方法

- 矢印と同じ方向へフリックすると攻撃します。
- 違う方向へフリックしても何も起きません。
- 敵がガード中のときに攻撃すると、ダメージ0、コンボ0、残り時間-3秒になります。
- 必殺ゲージがMAXになると左右に必殺技カードが2枚出ます。
- 必殺技カード上で上フリックすると、その必殺技を発動します。

## フォルダ構成

```text
flick-guardian-battle/
├─ index.html
├─ README.md
├─ assets/
│  ├─ images/
│  │  ├─ enemies/
│  │  ├─ tasks/
│  │  ├─ skills/
│  │  ├─ backgrounds/
│  │  └─ ui/
│  └─ audio/
│     ├─ se/
│     └─ bgm/
└─ src/
   ├─ main.js
   ├─ core/
   ├─ scenes/
   ├─ battle/
   ├─ data/
   ├─ ui/
   └─ utils/
```

## データ追加場所

- ステージ追加: `src/data/stageDefinitions.js`
- ボス追加: `src/data/enemyDefinitions.js`
- お邪魔行動追加: `src/data/interferenceDefinitions.js`
- タスク追加: `src/data/taskDefinitions.js`
- 必殺技追加: `src/data/skillDefinitions.js`
- 画像素材: `assets/images/`

## ステージ追加方法

`src/data/stageDefinitions.js` に1件追加します。`enemyId`、`taskPool`、`skillPool` で使うIDは、それぞれの定義ファイルに存在するIDを指定してください。

## ボス追加方法

`src/data/enemyDefinitions.js` にボス定義を追加します。HP、画像パス、ガード前兆時間、ガード時間、ガード間隔、ガードペナルティ、お邪魔行動の使用間隔と使用アクションを差し替えられます。

## ボスのお邪魔行動追加方法

`src/data/interferenceDefinitions.js` に定義を追加します。MVPでは `taskScale` が動作します。将来的な `taskShake`、`taskOpacity`、`taskWobbleRotation` は `src/battle/BossInterferenceController.js` の `apply` と `clear` に処理を追加してください。

## タスクオブジェクト追加方法

`src/data/taskDefinitions.js` にタスクを追加し、ステージの `taskPool` にIDを入れます。冥石ステージの矢印素材は `assets/images/tasks/stone_arrow_meiseki.png` を使っています。右向き1枚を基本素材として、ゲーム側で回転して上下左右に対応します。

## 必殺技追加方法

`src/data/skillDefinitions.js` に定義を追加し、ステージの `skillPool` にIDを入れます。MVPでは `addTime`、`damageBoost`、`damage` が動作します。新しい効果タイプは `src/battle/SkillController.js` に処理を追加してください。

## 画像素材の差し替え場所

- 敵画像: `assets/images/enemies/`
- 冥石の守護者ボス素材: `assets/images/enemies/stone_guardian/head.png`
- 冥石の守護者ボス素材: `assets/images/enemies/stone_guardian/body.png`
- 冥石の守護者ボス素材: `assets/images/enemies/stone_guardian/leftarm.png`
- 冥石の守護者ボス素材: `assets/images/enemies/stone_guardian/rightarm.png`
- 冥石の守護者ガードエフェクト: `assets/images/enemies/stone_guardian/guard_effect.png`
- ボス定義: `src/data/enemyDefinitions.js`
- タスク画像: `assets/images/tasks/`
- タスク矢印素材: `assets/images/tasks/stone_arrow_meiseki.png`
- タスク定義: `src/data/taskDefinitions.js`
- 必殺技画像: `assets/images/skills/`
- 背景画像: `assets/images/backgrounds/`
- UI画像: `assets/images/ui/`

画像が存在しない場合でもCSSの仮表示で動くようにしています。

冥石の守護者は `head` / `body` / `leftarm` / `rightarm` の4パーツを親オブジェクトに同期させて表示します。`guard_effect.png` はガード中にボス前面へ重ねます。`leftarm` / `rightarm` は画面基準で、`leftarm` が画面左側の腕、`rightarm` が画面右側の腕です。
