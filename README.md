# JSTQBトレ

[JSTQBトレを開く](https://andoyuri1105-boop.github.io/jstqb-quiz-app/)

日本語版2023V4.0.J02に対応した非公式の自習教材。通常400問、専用模試40問×5回、章頭キーワード94語を収録します。

## 学び方

「演習」で章・節・問題数を選び、選択肢をタップして「回答する」を押します。選択肢別の解説と復習予定日を確認できます。不正解と初回正解は翌日、連続正解2回は3日後、3回以上は7日後に復習します。「復習」では間違い・期限・苦手目標・3種類のブックマークから選択できます。疑問メモには問題IDが付き、解説と一緒にコピーできます。

「模試」は60分・40問で、26問正解から合格です。未回答は得点0。中断中も時間は経過し、閉じたまま期限を過ぎた試験は次回起動時に採点します。未受験の模試は通常演習に出ません。Excel・JSONには模試の解答も含みます。

「暗記」では用語と意味の出題方向を切り替えられます。タップ後は具体例を確認し、習得度を記録してください。定義は学習用の要約です。iPhoneはSafariの共有メニューからホーム画面へ追加できます。初回オンライン読込・キャッシュ完了後にオフライン学習できます。Excelはオンラインで別途ダウンロードしてください。

## 記録の移行

ホームの「記録を書き出す」でJSONを保存し、移行先の「記録を読み込む」で選びます。確認後、端末内の記録を置換します。通常の更新は同じ保存キーを維持します。サイトデータを削除する前にバックアップを保管してください。

## 教材の編集

[Excel](downloads/JSTQB-600.xlsx)には章・節・学習目標・Kレベル別件数、網羅状況、用語比較、参照資料を掲載。問題の参照ページは関連節の開始ページです。全件の独立した専門家校閲は未実施です。分類・計算の反復学習用に類似形式の問題を含みます。

data/questions.jsonが問題のマスターです。既存IDを維持し、選択肢変更時は正解キー・理由・計算式も確認してください。新規は新しいIDを使います。data/syllabus.jsonは学習目標と配分、data/flashcards.jsonは用語データです。総数を変える場合は配分、ホームの目標件数、検査も更新します。

1. ルートで python tests/validate.py --release と python tests/check_calculations.py を実行します。
2. python tools/workbook_data.py /tmp/jstqb-sheets.json で各シートを出力し、Node.jsと @oai/artifact-tool のある環境で node tools/workbook.mjs /tmp/jstqb-sheets.json downloads/JSTQB-600.xlsx を実行します。
3. sw.jsのキャッシュ名を更新し、静的サーバーで確認します。Playwright Pythonで python tests/browser.py http://localhost:8000/ を実行できます。使用するChromiumは環境変数CHROMIUM_BINで指定できます。
4. 公開先はmainのルートです。公開後のブラウザテストには公開URLを渡します。

## 参照

- [JSTQB 試験実施案内](https://www.jstqb.jp/guidance/)
- [JSTQB シラバス・用語集](https://www.jstqb.jp/syllabus/)
- [日本語シラバス 2023V4.0.J02](https://jstqb.jp/dl/JSTQB-SyllabusFoundation_VersionV40.J02.pdf)
- [ISTQB 試験構成表 v1.21、CTFLはpp.4–6](https://istqb.org/wp-content/uploads/2026/11/ISTQB_Exam-Structure-Tables_v1.21.pdf)
- [ISTQB CTFL v4.0 サンプルA v1.7、英語版シラバスv4.0.1](https://istqb.org/sdm_categories/certified-tester-foundation-level-ctfl-v4-0/)
- [ISTQB Glossary](https://glossary.istqb.org/)

シラバスの出典・原著作権者はISTQBおよびシラバス著者、日本語訳の著作権者はJSTQBです。
