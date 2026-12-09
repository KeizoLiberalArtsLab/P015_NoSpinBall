# P015 ブレ球ラボ | No-Spin Ball Lab

[**ブラウザで開く（配布用URL）**](https://keizoliberalartslab.github.io/P015_NoSpinBall/)

力学学習シリーズ P015。サッカーで「ブレ球」と呼ばれる、無回転に近いボールの飛び方を題材に、**気流 → 横力 → ボールの横ずれ**の関係を学ぶアプリです。配布用ページは、ChatGPT・GitHubのどちらにもログインせずに使えます。

## 使い方

1. **固定して観察**：無回転のボールを固定し、流線、後流の渦、抗力・横力・合力の矢印を見比べます。
2. **拡大表示**：横力で動くボールと、それに応じて変わる気流を観察します。球と流線を同じ倍率で約2.7倍に表示し、初期位置の点線と横ずれを確認できます。チェックを外すと全体表示に戻ります。
3. **再生位置**のスライダーで停止時刻を変え、上の流れ・下の軌道・横力係数を同じ時刻で比べます。力が反転しても、横速度は直ちには反転しません。

## オフラインで使う

このリポジトリをダウンロードまたはcloneし、`dist/index.html` をブラウザで開きます。`dist/` 内のファイルはまとめて保存してください。再生に外部ライブラリやサーバーは不要です。

## モデルと限界

- 無回転球を、2次元の円柱で近似しています。気流は格子ボルツマン法（D2Q9、Re ≈ 112）による事前計算です。
- 固定モードの下の図では、固定円柱の横力を使って運動を計算します。拡大表示モードでは円柱が流れに垂直な方向に動き、位置と速度が気流の計算に反映されます。上の図の拡大率は見せ方だけの変更で、変位や力の値は変えません。
- 力は無次元係数です。実球の3次元乱流や縫い目は再現していません。実測データや飛翔軌道の予測ではなく、原理を観察する教材です。

## 開発メモ

`dist/` がブラウザ用、`simulation/` がデータの作成用コードです。`main` の `dist/` に変更が入ると GitHub Actions が GitHub Pages に自動配布します。データを再計算する場合は、リポジトリのルートで実行します。

```sh
g++ -O3 -std=c++17 simulation/wake.cpp -o /tmp/p015-wake
/tmp/p015-wake
python3 simulation/package.py

g++ -O3 -std=c++17 simulation/mobile.cpp -o /tmp/p015-mobile
/tmp/p015-mobile
/tmp/p015-mobile fixed
python3 simulation/package-mobile.py
```

## 参考文献

- Hong・Asai（2010）[サッカーのナックルボールにおける非定常流体力](https://doi.org/10.5432/jjpehss.09053)
- Hong & Asai（2014）[Effect of panel shape of soccer ball on its flight characteristics](https://pubmed.ncbi.nlm.nih.gov/24875291/)
