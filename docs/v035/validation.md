# Ver.0.35 検証結果 — 2026-12-20

## コード・資産
- 基準 0.34: v025/index.html (blob 7b3e305e6e7510ddbe4e55e2ef7d616ed9991310)。
- 試験版: v035/index.html、flight-v035.webp、bank-v035.webp。旧公開版・BGM・既存ヒーロー素材・旧コードを変更しない。
- 0.35は0.34から一度だけコピーし、その後独立。0.34未使用時のみ旧安定版からコピー。初期化済みでデータが空なら安定版を誤復元しない。バックアップ形式互換。
- 改修途中は review/v035 に保存。中断前に生成された画像を再利用し、失われた未公開コードを記録から復元した。

## 自動回帰の結果
- 12石 × 対岸/ENDLESS × Lv1/Lv50 × チャージ740/1050ms × PERFECT/混在戦略 = 192条件を旧/新版で比較、全一致。固定ステップの石座標・速度・軌跡、石特性状態、スコア、XP、トロフィー、記録。ENDLESS理想入力は最大160跳躍まで継続を試験。時間計測はシミュレーション。
- 移行、独立書込、再読込、旧セーブへの影響なし、バックアップ JSON 正規化往復、旧版初期化済み/未使用時のフォールバック: PASS。
- 初回投擲、同石長押し→離す、長押しキャンセル、ウィンドウのフォーカス喪失、新しい石選択、強化が残っていると河原へ進めない: PASS（DOMモック）。
- 44.1/48 kHz × PERFECT/GOOD × 5ランク = 20波形検査: PASS。ピーク0.93未満・短い持続・開始/終了無音付近。実機スピーカー音質・好みは未判定。
- 実画像を読み込んだCanvas描画: 393×852、320×693、432×936、210×455、昼夜位相5点と対岸着地画面: PASS。検証で見つけた対岸の画像下端切れを修正。光・判定・リングの位置を確認。DOMレイアウトは別途実ブラウザ確認が必要。
- 予測計算同一状態1000回のNode内マイクロベンチ: 旧112.99ms、新1.07ms（1回の測定値）。メモ化による重複計算削減の確認。端末全体FPSや描画性能の改善率とは異なる。
- JavaScript構文検査: PASS。
- 最終候補の本体blob: 4e222c757a21735aae74953c697b2411bc4a332f。
- 音量調整はプレイ前/結果で行う（飛行中は設定ボタンを隠して誤タップを予防）。物理・判定は旧版と同じ。

## 再現手順
リポジトリのルートに Node.js と @napi-rs/canvas を用意して `node docs/v035/regression.js` を実行。旧版と新版のHTMLから実際のゲームスクリプトを抽出し比較する。Canvas画像は docs/v035/test-output に出力（MIZ_TEST_OUTPUTで変更可）。実ブラウザ・スマホ実機はこのスクリプトとは別の試験。
Validated 16/192
Validated 32/192
Validated 48/192
Validated 64/192
Validated 80/192
Validated 96/192
Validated 112/192
Validated 128/192
Validated 144/192
Validated 160/192
Validated 176/192
Validated 192/192
Exact physics/trajectory, trait, record, XP and trophy regression: 192 runs (endless perfect runs up to 160 hops)
Save migration, independent writes, second-load isolation, backup round trip: PASS
First launch, same stone direct replay, cancel/blur, shore selection, mandatory upgrade: PASS
Audio synthesis 44.1/48 kHz, both grades and five ranks: 20 waveforms, headroom and tail PASS
Canvas smoke test: 4 viewport sizes, 5 day phases and finish shoreline rendered.
ALL TESTS PASSED
