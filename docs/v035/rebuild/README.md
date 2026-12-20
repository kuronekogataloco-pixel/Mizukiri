# 0.35 rebuild
再開時には公開 v035/index.html を直接利用できるため、必ずしも再生成不要。
修正の再現が必要なら、作業フォルダにこのディレクトリの build.py、stage-c.py、polish.css、draw-p35.js をコピーする。baseline/index.html に旧版 v025/index.html（SHA 7b3e305e6e7510ddbe4e55e2ef7d616ed9991310）をコピー、tests/ と v035/ を作成し、Python 3で build.py を実行。素材 flight-v035.webp と bank-v035.webp は公開版から保持する。
計画: ../review-plan.md、検証: ../validation.md、試験: ../regression.js。改修済みコードは review/v035 にも保存。新たな変更をするなら旧版を上書きしない。
