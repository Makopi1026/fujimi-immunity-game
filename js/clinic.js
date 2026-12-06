// ============================================================================
// Clinical Simulation Mode: 総合診療・臨床カンファレンス（全6症例）
// - Real-time animated ECG Vital Monitor (Canvas PQRST waveform tied to HR & status)
// - Custom expressive patient portraits (distressed -> treating -> recovered)
// - 4-Phase authentic clinical workflow:
//   1. 問診・診察 (History & Physical)  2. 臨床検査オーダー (Lab Tests w/ Scan FX)
//   3. 鑑別診断 (Diagnosis)             4. 治療プロトコル実行 (Treatment & Outcome)
// - Full integration with My Avatar, Fujijika Mentor, Play Log & Certificate
// ============================================================================
(function () {
  'use strict';

  const CLINICAL_CASES = [
    {
      id: 'case1',
      no: 'CASE 01',
      dept: 5,
      difficulty: '★☆☆',
      urgency: '超緊急・救急搬入',
      title: '合宿中に2度目のハチ刺傷！急激な息苦しさと血圧低下',
      patient: {
        name: '佐藤 健太',
        age: '17歳・男性（高校2年 陸上部）',
        avatarKind: 'bee',
        chiefComplaint: '「ハアッ…ハアッ…山合宿の練習中にスズメバチに刺されて…急に全身がかゆくなって、息が吸いづらいです…クラクラする…」',
        recoveredLine: '「はぁ…息がすごく楽になりました！目がはっきり見えます。先生の素早い判断のおかげです、本当にありがとうございます！」'
      },
      initialVitals: { hr: 136, bpSys: 74, bpDia: 46, spo2: 90, temp: 36.7, stability: 42, status: 'critical' },
      recoveredVitals: { hr: 82, bpSys: 116, bpDia: 72, spo2: 99, temp: 36.6, stability: 96, status: 'stable' },
      interviews: [
        {
          id: 'h1', icon: '🗣️', label: '過去のハチ刺傷歴を聞く',
          speaker: '患者（佐藤さん）',
          text: '「実は去年も山でスズメバチに1回刺されたことがあります。その時は少し腫れただけで治ったんですが…今回は刺されて10分で全身がヤバくなりました！」',
          clue: '過去に1度スズメバチに刺された既往あり（2度目の侵入で10分以内に急激発症）'
        },
        {
          id: 'h2', icon: '🩺', label: '皮膚の視診・肺の聴診をする',
          speaker: '身体診察所見',
          text: '体幹・腕に膨疹（じんましん）が多発。聴診で両肺に「ヒューヒュー」という強い喘鳴（気道狭窄）あり。顔面蒼白・冷や汗。',
          clue: '全身のじんましん・気道狭窄（喘鳴）・末梢血管拡張による急激な血圧低下'
        },
        {
          id: 'h3', icon: '⏱️', label: 'アレルギー歴・服用薬を確認',
          speaker: '引率の顧問の先生',
          text: '「普段の持病や飲み薬はありません。刺された直後から見る見るうちに顔色が悪くなり、立てなくなりました。」',
          clue: 'アレルゲン侵入直後に全身症状が多臓器（皮膚・呼吸器・循環器）へ波及'
        }
      ],
      tests: [
        {
          id: 't1', icon: '🧪', label: '急性期バイオマーカー・特異IgE確認',
          keyTest: true,
          summary: '血中トリプターゼ・ヒスタミン著増 ／ ハチ毒特異的 IgE抗体 強陽性（+++）',
          detail: 'マスト細胞（肥満細胞）の脱顆粒による大量のヒスタミン放出を確認！（※実際の救急現場では検査を待たず症状から即座にアドレナリン筋注を行いますが、実習では免疫機序確認のため緊急解析を表示しています）',
          barData: [
            { label: 'ハチ毒特異 IgE', pct: 95, val: '強陽性 (+++)', alert: true },
            { label: 'トリプターゼ/ヒスタミン', pct: 92, val: '著明高値 ↑↑', alert: true }
          ]
        },
        {
          id: 't2', icon: '🔬', label: '一般血算・炎症反応（CRP）',
          keyTest: false,
          summary: '白血球 7,800 /μL（正常）／ CRP 0.1 mg/dL（陰性）',
          detail: '細菌感染による敗血症ではなく、数分で起きた即時型アレルギー反応を示唆。',
          barData: [
            { label: '白血球数', pct: 48, val: '7,800 (正常)', alert: false },
            { label: 'CRP (炎症)', pct: 10, val: '0.1 (正常)', alert: false }
          ]
        },
        {
          id: 't3', icon: '🫁', label: '動脈血酸素飽和度・気道評価',
          keyTest: true,
          summary: 'SpO2 90%（低酸素血症）／ 気管支平滑筋の強い収縮を確認',
          detail: 'ヒスタミンの作用で気管支が収縮し、血管透過性亢進＋血管拡張でショック状態に！',
          barData: [
            { label: 'SpO2 酸素飽和度', pct: 55, val: '90% (低下↓)', alert: true },
            { label: '気道開通度', pct: 35, val: '強い狭窄 ↓', alert: true }
          ]
        }
      ],
      diagnosisPrompt: '問診・診察・検査データから、佐藤さんの危機的状態の正体（診断名）を確定せよ！',
      diagnoses: [
        {
          text: 'アナフィラキシーショック（ハチ毒に対する即時型アレルギーの重篤反応）',
          correct: true,
          feedback: '大正解！1回目の刺傷で作られたIgE抗体がマスト細胞に結合しており、2回目の侵入でヒスタミンが一気に放出されて血圧低下と呼吸困難を引き起こしています！'
        },
        {
          text: '細菌性肺炎による敗血症性ショック',
          correct: false,
          feedback: 'CRP陰性・発熱なし・刺傷10分後の急発症＋じんましん＋IgE強陽性なので、細菌感染ではありません！カルテを再確認しよう。'
        },
        {
          text: '自己免疫疾患による急性腎炎',
          correct: false,
          feedback: '外来のハチ毒（アレルゲン）に対する即時反応なので、自己細胞を攻撃する自己免疫疾患とは異なります！'
        },
        {
          text: 'ツベルクリン反応と同様の遅延型アレルギー（48時間型）',
          correct: false,
          feedback: 'ツベルクリン反応はT細胞による遅延型（24〜48時間後）ですが、これは刺傷10分で発症したIgE・マスト細胞による即時型です！'
        }
      ],
      treatmentPrompt: '血圧 74/46・SpO2 90% の超緊急事態！命を救う第一選択の緊急処置を実行せよ！',
      treatments: [
        {
          text: '💉 アドレナリン筋肉注射（自己注射薬ではエピペン等）＋ 酸素投与・下肢挙上',
          correct: true,
          actionLabel: 'アドレナリン筋注・気道＆循環サポート実行中…',
          feedback: '完璧な救命処置！アドレナリンが血管を収縮させて血圧を回復し、気管支を拡張して呼吸を劇的に改善させました！'
        },
        {
          text: '💊 ハチ毒ワクチンを今すぐ接種して免疫記憶をつくる',
          correct: false,
          feedback: '危険！ショック状態でアレルゲンをさらに体へ入れると症状が悪化し、能動免疫の誘導も間に合いません。まず気道と血圧を即座に戻す薬が必要です！'
        },
        {
          text: '🧊 刺された場所を冷やしながら安静にして翌日まで経過観察する',
          correct: false,
          feedback: '危ない！アナフィラキシーショックは数分で心停止に至る超緊急事態です。経過観察は厳禁！即効性のある救命薬を投与しよう！'
        },
        {
          text: '🦠 抗生物質（抗菌薬）を点滴して細菌を殺菌する',
          correct: false,
          feedback: '原因は細菌ではなく、マスト細胞から大量放出されたヒスタミン等の化学物質です。抗生物質では血圧低下や気道狭窄は止められません！'
        }
      ],
      conferenceNote: '【プリント No.5：アレルギーとアナフィラキシー】1回目のハチ刺傷で産生された IgE抗体 が マスト細胞（肥満細胞） 表面に結合（感作）。2回目の侵入でアレルゲンがIgEに結合すると、マスト細胞から ヒスタミン 等が大量放出され、全身の血管拡張・血圧低下・気道狭窄（アナフィラキシーショック）を起こします。第一選択治療は アドレナリン（エピペン）の速やかな筋肉注射 です！'
    },

    {
      id: 'case2',
      no: 'CASE 02',
      dept: 5,
      difficulty: '★☆☆',
      urgency: '緊急・中毒救急',
      title: '農作業中にマムシに咬まれた！広がる腫れと猛毒への緊急対応',
      patient: {
        name: '高橋 陽子',
        age: '54歳・女性（農家）',
        avatarKind: 'snake',
        chiefComplaint: '「草むしりをしていたらマムシに右手をガブッと咬まれて…2時間ほどで肘のあたりまでパンパンに腫れてズキズキ痛みます！吐き気も出てきました…」',
        recoveredLine: '「右手の激しい痛みと腫れの広がりがピタッと止まりました！素早く毒を中和していただいて本当に助かりました！」'
      },
      initialVitals: { hr: 118, bpSys: 94, bpDia: 58, spo2: 96, temp: 37.3, stability: 52, status: 'warning' },
      recoveredVitals: { hr: 78, bpSys: 120, bpDia: 74, spo2: 99, temp: 36.8, stability: 95, status: 'stable' },
      interviews: [
        {
          id: 'h1', icon: '🗣️', label: '咬まれた状況とヘビの特徴を聞く',
          speaker: '患者（高橋さん）',
          text: '「2時間半ほど前に畑の草むらで咬まれました。銭形（丸い模様）のある茶色い短いヘビ…間違いなくマムシです！」',
          clue: '2時間半前のマムシ咬傷（体内で蛇毒が急速に広がっている状態）'
        },
        {
          id: 'h2', icon: '🩺', label: '咬傷部位（右手〜前腕）を視診する',
          speaker: '身体診察所見',
          text: '右手背に約7mm間隔の牙痕が2点。紫色の皮下出血斑と強い腫脹がすでに肘関節まで拡大（局所腫脹 Grade III）。さらに吐き気と血圧低下傾向の全身症状も出現。',
          clue: '明らかな毒牙痕2点と肘関節まで広がる強い腫脹・全身症状（重症度 Grade V相当）'
        },
        {
          id: 'h3', icon: '📋', label: '過去の抗毒素血清の投与歴を確認',
          speaker: '患者（高橋さん）',
          text: '「ヘビに咬まれたのも、ウマ由来の血清注射を受けたのも人生で初めてです。」',
          clue: '異種血清（ウマ抗体）の投与歴なし（初回投与・ただしアレルギー監視は必要）'
        }
      ],
      tests: [
        {
          id: 't1', icon: '🔬', label: '血中筋逸脱酵素（CK）・組織障害検査',
          keyTest: true,
          summary: 'CK（クレアチンキナーゼ）急上昇開始 ／ 局所の出血毒・細胞障害が進行中',
          detail: 'マムシ毒（タンパク質性毒素）が血管壁や筋組織を破壊し始めている。一刻も早い毒素の中和が必要！',
          barData: [
            { label: '毒素拡散スコア', pct: 86, val: '急速進行中 ↑↑', alert: true },
            { label: '組織障害マーカー', pct: 74, val: '上昇開始 ↑', alert: true }
          ]
        },
        {
          id: 't2', icon: '🩸', label: '血液・全身状態評価（重症度Grade判定）',
          keyTest: true,
          summary: '血小板減少傾向あり ／ 肘関節への腫脹拡大（Grade III）に加え全身症状も出現しており重症度 Grade V相当と判定',
          detail: '全身症状や組織障害が急進行しており、患者自身のB細胞が新たに抗体をつくる（1〜2週間）のを待つ余裕はない！即効性のある抗体補充が必要！',
          barData: [
            { label: '重症度グレード', pct: 90, val: 'Grade V相当 (要抗毒素)', alert: true },
            { label: '血小板数', pct: 42, val: '低下傾向 ↓', alert: true }
          ]
        }
      ],
      diagnosisPrompt: '高橋さんの病態と、いま免疫学的に求められる対処方針を診断せよ！',
      diagnoses: [
        {
          text: 'マムシ蛇毒による急性中毒（自前の抗体産生では間に合わず、即効性の受動免疫が必要）',
          correct: true,
          feedback: '素晴らしい臨床推論！体内で猛毒が広がっている今、自分の免疫系が抗体を作るのを待っていたら手遅れになります。外から完成した抗体を補う「受動免疫」が必要です！'
        },
        {
          text: '花粉や食物による軽度の接触性皮膚炎',
          correct: false,
          feedback: '2点の明らかな毒牙痕と急速に広がる出血斑・血圧低下傾向があり、単なる皮膚炎ではありません！'
        },
        {
          text: 'ウイルス性感染症による一次応答期',
          correct: false,
          feedback: '病原体が増殖するウイルス感染ではなく、マムシが注入した「毒素（抗原）」による急性中毒です！'
        },
        {
          text: '自己免疫疾患による慢性炎症',
          correct: false,
          feedback: '2時間半前のマムシ咬傷が明確な原因であり、自己免疫疾患ではありません。'
        }
      ],
      treatmentPrompt: '体内のマムシ毒を直ちに中和し、重症化を防ぐ治療プロトコルを実行せよ！',
      treatments: [
        {
          text: '💉 乾燥まむし抗毒素（抗毒素血清）の投与【血清療法・受動免疫】',
          correct: true,
          actionLabel: 'マムシ抗毒素血清（中和抗体）を慎重に点滴投与中…',
          feedback: '大成功！ウマ等にマムシ毒を少量ずつ接種して作らせた「抗体を含む血清」を投与し、体内の蛇毒を抗原抗体反応で速やかに中和しました！'
        },
        {
          text: '🛡️ マムシ毒の弱毒ワクチンを接種し、自分の記憶細胞を育てる【予防接種】',
          correct: false,
          feedback: '惜しいけれど緊急時はNG！予防接種（能動免疫）は抗体が十分に増えるまで1〜2週間かかるため、すでに毒が回っている緊急治療には間に合いません！'
        },
        {
          text: '🧬 免疫抑制剤を大量投与して患者のT細胞を止める',
          correct: false,
          feedback: '免疫抑制剤は蛇毒を中和できません！むしろ毒そのものを無力化する「抗体」が必要です。'
        },
        {
          text: '🩸 血液型に関係なく他人の全血を緊急輸血する',
          correct: false,
          feedback: '無関係な輸血では蛇毒を中和できない上、不適合輸血で致命的な凝集反応を起こす危険があります！'
        }
      ],
      conferenceNote: '【プリント No.5：北里柴三郎と血清療法（受動免疫）】マムシ毒や破傷風・ジフテリアなどの緊急治療では、あらかじめウマなどの動物に毒素を接種して作らせた 抗体を含む血清（抗毒素） を投与し、即座に毒素を中和する 血清療法 を行います。予防接種（能動免疫・長期持続）と違い、即効性がある代わりに効果は一時的で、2回目以降の同種動物血清投与ではアナフィラキシーや血清病などの副作用に注意が必要です！'
    },

    {
      id: 'case3',
      no: 'CASE 03',
      dept: 5,
      difficulty: '★★☆',
      urgency: '準緊急・代謝＆免疫内科',
      title: '急激なのどの渇きと体重減少！高校生に起きた「味方からの誤射」',
      patient: {
        name: '鈴木 美咲',
        age: '16歳・女性（高校1年）',
        avatarKind: 'diabetes',
        chiefComplaint: '「この3週間で急にすごい喉が渇いて、夜も何度もトイレに起きます…しっかり食べてるのに体重が5kgも落ちて、今日は強いだるさと吐き気が…」',
        recoveredLine: '「頭がスッキリしてだるさが消えました！自分の免疫がすい臓を攻撃していたなんて驚きです…これからはインスリンを上手に使って学校生活を楽しみたいです！」'
      },
      initialVitals: { hr: 106, bpSys: 102, bpDia: 64, spo2: 98, temp: 36.6, stability: 56, status: 'warning' },
      recoveredVitals: { hr: 74, bpSys: 114, bpDia: 70, spo2: 99, temp: 36.6, stability: 95, status: 'stable' },
      interviews: [
        {
          id: 'h1', icon: '🗣️', label: '生活習慣・発症のスピードを聞く',
          speaker: '患者（鈴木さん）',
          text: '「普段から標準体型で部活も毎日やってました。なのに1ヶ月ほど前の風邪のあと、急に猛烈な喉の渇きと頻尿・体重減少が始まったんです。」',
          clue: '肥満のない若年者での急激な発症（口渇・多飲・多尿・体重減少）'
        },
        {
          id: 'h2', icon: '🩺', label: '脱水所見・呼吸のにおいを確認',
          speaker: '身体診察所見',
          text: '口腔粘膜が強く乾燥（脱水）。呼吸がやや深く速い（ケトアシドーシス傾向）。皮膚の感染症や発疹はなし。',
          clue: '高血糖による強い脱水とエネルギー不足（細胞がグルコースを取り込めていない）'
        }
      ],
      tests: [
        {
          id: 't1', icon: '🩸', label: '血糖値 ＆ 血中インスリン測定',
          keyTest: true,
          summary: '随時血糖値 386 mg/dL（基準値 70〜140 を大幅超過！）／ 血中インスリン・Cペプチド（内因性インスリン分泌の指標）ほぼ枯渇！',
          detail: '血糖を下げて細胞へ取り込ませるホルモン「インスリン」が、すい臓からほとんど分泌されていない！',
          barData: [
            { label: '随時血糖値', pct: 95, val: '386 mg/dL ↑↑', alert: true },
            { label: '血中インスリン分泌', pct: 6, val: 'ほぼゼロ ↓↓', alert: true }
          ]
        },
        {
          id: 't2', icon: '🔬', label: 'すい島関連自己抗体検査（抗GAD抗体）',
          keyTest: true,
          summary: '抗GAD抗体（膵島関連自己抗体）強陽性（＋＋）！',
          detail: '血中インスリン・Cペプチド（内因性インスリン分泌の指標）の枯渇と合わせ、本来は非自己を攻撃する免疫系が自分自身の「すい臓ランゲルハンス島B細胞」を破壊している自己免疫機序が強く示唆される！',
          barData: [
            { label: '膵島自己抗体(抗GAD)', pct: 90, val: '強陽性 (++)', alert: true },
            { label: '内因性インスリン能', pct: 10, val: '著明低下 ↓↓', alert: true }
          ]
        },
        {
          id: 't3', icon: '🧪', label: 'ウイルス・細菌の血液培養',
          keyTest: false,
          summary: '血液培養：陰性（現在、血液中に病原体の増殖なし）',
          detail: '現在の高血糖は感染症そのものではなく、免疫寛容の破綻による自己組織破壊が原因。',
          barData: [
            { label: '血液培養', pct: 5, val: '陰性 (病原体なし)', alert: false }
          ]
        }
      ],
      diagnosisPrompt: '高血糖・インスリン枯渇・膵島自己抗体陽性から、美咲さんの病態を診断せよ！',
      diagnoses: [
        {
          text: '1型糖尿病（免疫寛容の破綻により、自身のすい臓B細胞を破壊してしまう自己免疫疾患）',
          correct: true,
          feedback: '完璧な診断！自分の細胞を攻撃しないしくみ（免疫寛容）が崩れ、すい臓ランゲルハンス島のB細胞が免疫系に破壊されてインスリンが出なくなる典型的な自己免疫疾患です！'
        },
        {
          text: '花粉症と同じIgE介在性アレルギー疾患',
          correct: false,
          feedback: 'アレルギーは「無害な外来異物（アレルゲン）」への過剰反応ですが、今回は「自分自身のすい臓の細胞」を攻撃しているので区別しよう！'
        },
        {
          text: 'HIVによる後天性免疫不全症候群',
          correct: false,
          feedback: '免疫力が低下する免疫不全ではなく、逆に自分の細胞へ向かって免疫が誤作動している状態です！'
        },
        {
          text: '生活習慣のみによる一時的な低血糖症',
          correct: false,
          feedback: '血糖値は386 mg/dLと非常に高く（高血糖）、膵島自己抗体が強陽性になっています！'
        }
      ],
      treatmentPrompt: 'インスリンが枯渇し高血糖・脱水状態の美咲さんへ、最適な治療プロトコルを実行せよ！',
      treatments: [
        {
          text: '💉 生理食塩水による補液 ＋ 不足したインスリンの補充（インスリン療法）',
          correct: true,
          actionLabel: '脱水補正の補液とインスリン持続補充を実行中…',
          feedback: '見事な治療！失われたインスリンを体外から補うことで細胞が再びグルコースを利用できるようになり、血糖値も脱水も安定しました！'
        },
        {
          text: '🍬 ブドウ糖を大量に点滴してエネルギーを補う',
          correct: false,
          feedback: '危険！血糖値がすでに 386 mg/dL もあります。インスリンがない状態でブドウ糖を入れると高血糖昏睡が悪化してしまいます！'
        },
        {
          text: '💉 アドレナリンを注射して血糖値をさらに上げる',
          correct: false,
          feedback: 'アドレナリンは血糖値を上昇させるホルモンです！アナフィラキシーには有効ですが、高血糖の1型糖尿病には逆効果です！'
        },
        {
          text: '🦠 抗生物質のみを処方してすい臓の再生を待つ',
          correct: false,
          feedback: '細菌感染ではないため抗生物質では血糖値が下がりません。不足しているホルモンそのものを補う必要があります！'
        }
      ],
      conferenceNote: '【プリント No.5：免疫寛容と自己免疫疾患】正常な免疫系は「自己」の細胞には反応しない 免疫寛容 というしくみを持ちます。これが破綻して自己の組織を攻撃してしまう病気が 自己免疫疾患 です。すい臓のランゲルハンス島B細胞が破壊される 1型糖尿病 や、関節の滑膜が攻撃される 関節リウマチ が代表例です。'
    },

    {
      id: 'case4',
      no: 'CASE 04',
      dept: 4,
      difficulty: '★★☆',
      urgency: '外来・感染スクリーニング',
      title: '48時間後に腕が赤く腫れた！？ツベルクリン反応と記憶免疫の謎',
      patient: {
        name: '中村 蓮',
        age: '15歳・男性（高校1年）',
        avatarKind: 'tuberculin',
        chiefComplaint: '「約3ヶ月前に地域の教室で結核の方と接したことがわかり健診を受けたんですが、一昨日打った皮内注射の跡が今朝（48時間後）になって赤く腫れて硬くなりました！僕、結核にかかっちゃったんでしょうか…！？」',
        recoveredLine: '「なるほど！赤ちゃんの頃のBCGで作られた『記憶T細胞』がちゃんと僕を守ってくれていた証拠なんですね！結核じゃなくてホッとしました！」'
      },
      initialVitals: { hr: 88, bpSys: 118, bpDia: 72, spo2: 99, temp: 36.7, stability: 76, status: 'warning' },
      recoveredVitals: { hr: 72, bpSys: 114, bpDia: 70, spo2: 99, temp: 36.6, stability: 98, status: 'stable' },
      interviews: [
        {
          id: 'h1', icon: '🗣️', label: '咳・微熱・寝汗などの症状を聞く',
          speaker: '患者（中村さん）',
          text: '「咳も痰もまったく出ていません。熱もずっと平熱で、食欲もバッチリです！ただ腕が48時間後に赤くなって不安で…」',
          clue: '呼吸器症状（咳・痰・発熱・体重減少）は一切なし'
        },
        {
          id: 'h2', icon: '📘', label: '母子手帳の予防接種歴（BCG）を確認',
          speaker: '母子手帳の記録',
          text: '生後6ヶ月時に「BCGワクチン（弱毒化したウシ型結核菌の生ワクチン）」を確実に接種済み。左上腕にハンコ注射の跡あり。',
          clue: '乳児期にBCG（結核予防の生ワクチン）を接種済み → 記憶T細胞が存在する可能性大！'
        },
        {
          id: 'h3', icon: '🩺', label: '前腕のツベルクリン注射部位を計測',
          speaker: '身体診察所見',
          text: '注射直後は無反応だったが、48時間後に発赤径 15mm・硬結あり（ツベルクリン反応 陽性）。じんましんや呼吸苦はなし。',
          clue: '24〜48時間後にピークを迎える「細胞性免疫（記憶T細胞）」による典型的な遅延型陽性反応！'
        }
      ],
      tests: [
        {
          id: 't1', icon: '🩻', label: '胸部X線検査（レントゲン）',
          keyTest: true,
          summary: '両肺野クリア（結核を疑う陰影・空洞病変なし）',
          detail: '肺に活動性の結核病変は認められない！',
          barData: [
            { label: '肺の異常陰影', pct: 4, val: '異常なし (クリア)', alert: false }
          ]
        },
        {
          id: 't2', icon: '🧪', label: '血液IGRA検査（BCGの影響を受けない結核菌特異検査）',
          keyTest: true,
          summary: 'IGRA（インターフェロンγ遊離試験）：陰性（−）',
          detail: '結核菌そのものへの感染は否定！つまり今回のツベルクリン陽性は、幼少期の「BCGワクチン由来の記憶T細胞」による反応（偽陽性／適応免疫（獲得免疫）の証）と確定！',
          barData: [
            { label: 'ツベルクリン反応(48h)', pct: 82, val: '中等度陽性 (++・15mm)', alert: true },
            { label: '結核菌特異 IGRA検査', pct: 6, val: '陰性 (−・非感染)', alert: false }
          ]
        }
      ],
      diagnosisPrompt: '48時間後の皮膚発赤と各種検査結果から、中村さんの正確な医学的解釈を確定せよ！',
      diagnoses: [
        {
          text: '幼少期のBCG接種でできた「記憶T細胞（細胞性免疫）」によるツベルクリン陽性であり、結核菌への感染（活動性結核など）ではない',
          correct: true,
          feedback: 'お見事！ツベルクリン反応は「細胞性免疫（T細胞）」の有無を48時間後の発赤で調べる検査。BCG接種済みの日本人では健康でも陽性になるため、X線やIGRAで正しく鑑別することが大切です！'
        },
        {
          text: '抗体（IgE）がマスト細胞を刺激した即時型アレルギー反応である',
          correct: false,
          feedback: 'IgEとマスト細胞による即時型は数分〜数十分で起きます。48時間後にピークを迎えるツベルクリン反応は「記憶T細胞（細胞性免疫）」の反応です！'
        },
        {
          text: '重症の肺結核を発症しており、直ちに緊急隔離が必要である',
          correct: false,
          feedback: '咳や発熱はなく、胸部X線もクリア、BCGの影響を受けないIGRA検査も陰性です！検査データを総合して落ち着いて判断しよう。'
        },
        {
          text: '免疫力が完全に失われた免疫不全状態である',
          correct: false,
          feedback: 'むしろ記憶T細胞がしっかり働いて反応を起こしているため、細胞性免疫は正常に機能しています！'
        }
      ],
      treatmentPrompt: '診断が確定しました！中村さんと保護者へ最適な対応方針を実行せよ！',
      treatments: [
        {
          text: '📋 BCGによる記憶免疫の正常な陽性反応であることを説明し、不要な投薬・隔離を行わず安心してもらう',
          correct: true,
          actionLabel: '検査結果と免疫記憶のしくみを丁寧に説明中…',
          feedback: 'パーフェクトな臨床対応！根拠ある検査と「免疫記憶・BCG」の正確な知識で患者さんの不安を取り除き、過剰治療も防ぎました！'
        },
        {
          text: '💉 アドレナリンを筋肉注射して発赤を直ちに消す',
          correct: false,
          feedback: 'バイタルは完全正常でショック症状はありません。遅延型反応の局所発赤にアドレナリン注射は不要です！'
        },
        {
          text: '🏥 念のため強力な免疫抑制剤を処方して記憶T細胞を消去する',
          correct: false,
          feedback: '危険！大切な感染防御の記憶T細胞を抑え込んでしまうと、かえって感染症にかかりやすくなってしまいます！'
        },
        {
          text: '💉 マムシ抗毒素血清を投与する',
          correct: false,
          feedback: '蛇毒に対する血清療法はまったく無関係です！'
        }
      ],
      conferenceNote: '【プリント No.4：免疫記憶・BCGとツベルクリン反応】ツベルクリン反応は結核菌由来の抗原を皮内注射し、48時間後の発赤・硬結を見ることで 細胞性免疫（記憶T細胞） の有無を調べる検査です。結核の予防接種である BCG（生ワクチン） を接種した人でも陽性になるため、現代の医療では胸部X線やIGRA検査と組み合わせて正確に判定します！'
    },

    {
      id: 'case5',
      no: 'CASE 05',
      dept: 5,
      difficulty: '★★★',
      urgency: '緊急・感染症科',
      title: '免疫の「司令塔」が激減！？普段はかからない病原体による重症肺炎',
      patient: {
        name: '田中 誠',
        age: '32歳・男性（会社員）',
        avatarKind: 'hiv',
        chiefComplaint: '「3ヶ月前から微熱と口の中の白い苔がずっと治らなくて…数日前から少し歩くだけで息切れがひどく、乾いた咳が止まりません…」',
        recoveredLine: '「呼吸がすごく楽になりました！今は薬をしっかり飲み続ければウイルスを抑え込んで普通に生きられると知って、前向きに治療に向き合えます！」'
      },
      initialVitals: { hr: 112, bpSys: 102, bpDia: 66, spo2: 88, temp: 38.3, stability: 46, status: 'critical' },
      recoveredVitals: { hr: 78, bpSys: 118, bpDia: 74, spo2: 98, temp: 36.8, stability: 92, status: 'stable' },
      interviews: [
        {
          id: 'h1', icon: '🗣️', label: 'これまでの体調変化と感染症歴を聞く',
          speaker: '患者（田中さん）',
          text: '「半年ほどで体重が8kg減り、帯状疱疹や口の中のカンジダを繰り返していました。健康だった頃には一度もなかったのに…」',
          clue: '健康な人なら発症しにくい感染症（口腔カンジダ等）を繰り返している＝重度の免疫低下！'
        },
        {
          id: 'h2', icon: '🩺', label: '口腔内・呼吸状態を診察する',
          speaker: '身体診察所見',
          text: '口腔内に白い偽膜（口腔カンジダ症）。呼吸数増加・SpO2 88%の低酸素血症。全身リンパ節の軽度腫脹。',
          clue: '口腔カンジダ症＋急速進行する呼吸不全（日和見肺炎を強く疑う）'
        }
      ],
      tests: [
        {
          id: 't1', icon: '🔬', label: 'リンパ球サブセット検査（ヘルパーT細胞数）',
          keyTest: true,
          summary: 'ヘルパーT細胞（CD4+）数：78 /μL（基準値 700〜1,200 から劇的に激減！！）',
          detail: '適応免疫の「司令塔」であるヘルパーT細胞が破壊され、体液性免疫も細胞性免疫も機能不全に陥っている！',
          barData: [
            { label: 'ヘルパーT細胞 (CD4)', pct: 8, val: '78 /μL (激減↓↓)', alert: true },
            { label: '免疫司令機能', pct: 12, val: '重度不全 ↓↓', alert: true }
          ]
        },
        {
          id: 't2', icon: '🧪', label: 'HIVスクリーニング＆確認検査（RNA定量）',
          keyTest: true,
          summary: 'HIV抗体・抗原 陽性（＋）／ 血中HIVウイルス量 高値',
          detail: 'ヒト免疫不全ウイルス（HIV）がヘルパーT細胞に感染・破壊したことが根本原因と確定！',
          barData: [
            { label: '血中HIVウイルス量', pct: 88, val: '高値 (増殖中↑)', alert: true }
          ]
        },
        {
          id: 't3', icon: '🩻', label: '胸部CT ＆ 喀痰微生物検査',
          keyTest: true,
          summary: '両肺にびまん性すりガラス陰影 ／ ニューモシスチス（真菌の一種）検出！',
          detail: '健康な人では免疫で完全に抑えられる弱毒の微生物（真菌など）が暴れ出す「日和見感染（ニューモシスチス肺炎）」を発症！',
          barData: [
            { label: '肺酸素交換能', pct: 34, val: '重度低下 (SpO2 88%)', alert: true }
          ]
        }
      ],
      diagnosisPrompt: 'ヘルパーT細胞の激減と日和見肺炎から、田中さんの正確な病態を診断せよ！',
      diagnoses: [
        {
          text: 'HIV感染による後天性免疫不全症候群（エイズ）および日和見感染（ニューモシスチス肺炎）',
          correct: true,
          feedback: '完璧な診断！HIVは免疫の司令塔である「ヘルパーT細胞」に感染して破壊するため、体液性免疫・細胞性免疫の両方が大きく低下し、普段は発症しない「日和見感染」を引き起こします！'
        },
        {
          text: 'スギ花粉による季節性アレルギー性鼻炎',
          correct: false,
          feedback: 'ヘルパーT細胞が78/μLまで激減しHIV陽性・SpO2 88%の重症肺炎を起こしています。アレルギーではありません！'
        },
        {
          text: '好中球が暴走して自己のすい臓を攻撃する自己免疫疾患',
          correct: false,
          feedback: '免疫が過剰なのではなく、HIVによりヘルパーT細胞が破壊された「免疫不全」状態です！'
        },
        {
          text: '血液型不適合による溶血性貧血',
          correct: false,
          feedback: '輸血歴はなく、原因はHIVウイルスによるヘルパーT細胞の破壊です。'
        }
      ],
      treatmentPrompt: 'SpO2 88% の日和見肺炎とHIV増殖の両方に対処する最適な治療プロトコルを実行せよ！',
      treatments: [
        {
          text: '🫁 酸素投与＆日和見肺炎の治療薬（ST合剤等）を直ちに開始し、続いて多剤併用抗HIV療法（ART）でウイルス増殖を抑える',
          correct: true,
          actionLabel: '酸素投与・日和見肺炎の緊急治療＆抗HIV療法プラン開始…',
          feedback: '卓越した臨床判断！まず命に直結する日和見肺炎と低酸素を緊急治療し、さらに多剤併用抗HIV療法（ART）でHIV増殖を抑えることで、ヘルパーT細胞数を回復させ長期の健康維持が可能になります！'
        },
        {
          text: '🧬 免疫抑制剤を大量投与して炎症を抑え込む',
          correct: false,
          feedback: '厳禁！すでに免疫不全状態なのに免疫をさらに抑え込むと、日和見感染症が致命的に悪化してしまいます！'
        },
        {
          text: '💉 生ワクチン（BCGなど）を接種して免疫を刺激する',
          correct: false,
          feedback: '危険！重度の免疫不全患者に弱毒生ワクチンを打つと、ワクチン株そのものが体内で増殖してしまう恐れがあります！'
        },
        {
          text: '🧴 うがい薬だけで経過観察する',
          correct: false,
          feedback: 'SpO2 88% の重症日和見肺炎を起こしており、うがい薬だけでは命に関わります！'
        }
      ],
      conferenceNote: '【プリント No.5：エイズ（AIDS）と日和見感染】HIV（ヒト免疫不全ウイルス）は、免疫系の司令塔である ヘルパーT細胞 に感染して破壊します。その結果、B細胞（体液性免疫）もキラーT細胞（細胞性免疫）も十分に活性化できなくなり、健康な人なら発症しない弱毒の微生物（真菌・細菌・ウイルスなど）による 日和見感染 が起きます。現在は 抗HIV薬の多剤併用療法（ART） でウイルス増殖を抑え、発症を防ぎながら日常生活を送ることができます。'
    },

    {
      id: 'case6',
      no: 'CASE 06',
      dept: 6,
      difficulty: '★★★',
      urgency: '高度専門・移植＆輸血総合',
      title: '【最終症例】腎移植後の急性拒絶反応 ＆ B型Rh(−)緊急輸血の二重危機！',
      patient: {
        name: '山本 健二',
        age: '45歳・男性（腎臓移植術後10日目）',
        avatarKind: 'transplant',
        chiefComplaint: '「おとといから急に38℃台の熱が出て、移植してもらったお腹のあたりがズキズキ腫れてきました…おしっこも急に減って、めまいもひどいです…」',
        recoveredLine: '「熱も腫れもスッと引いて、尿もしっかり出るようになりました！安全な輸血もしていただいて、移植した大切な腎臓が守られました！本当にありがとう！」'
      },
      initialVitals: { hr: 118, bpSys: 148, bpDia: 92, spo2: 96, temp: 38.5, stability: 44, status: 'critical' },
      recoveredVitals: { hr: 76, bpSys: 122, bpDia: 76, spo2: 99, temp: 36.7, stability: 95, status: 'stable' },
      interviews: [
        {
          id: 'h1', icon: '🗣️', label: '移植手術の経過と服薬状況を確認',
          speaker: '病棟看護師',
          text: '「10日前に他者ドナーからの腎移植を受けました。術後は順調でしたが、2日前から免疫抑制剤の血中濃度が低下していたタイミングで発熱と尿量減少が出現しました。」',
          clue: '他者臓器の移植後10日目＋免疫抑制剤濃度低下タイミングで移植腎の腫脹・機能低下'
        },
        {
          id: 'h2', icon: '🩸', label: '貧血症状と血液型カルテを確認',
          speaker: '輸血管理室カルテ',
          text: '患者血液型：【B型・Rh(−)】。術後出血による急性貧血（Hb 6.4 g/dL）を合併しており、至急の赤血球輸血も必要です！',
          clue: '患者は【B型 Rh(−)】（血しょうに抗A凝集素あり・Rh(−)のためRh(+)抗原の感作も厳禁！）'
        }
      ],
      tests: [
        {
          id: 't1', icon: '🔬', label: '移植腎の組織生検（顕微鏡検査）',
          keyTest: true,
          summary: '移植腎の尿細管周囲に、患者自身の「キラーT細胞」が大量に浸潤・攻撃している所見！',
          detail: 'ドナー臓器の表面の HLA（MHC） を「非自己」と認識したキラーT細胞による、典型的な「急性拒絶反応（細胞性免疫）」！',
          barData: [
            { label: 'キラーT細胞浸潤度', pct: 94, val: '高度浸潤 (+++)', alert: true },
            { label: '腎機能 (尿量維持)', pct: 26, val: '急激低下 ↓↓', alert: true }
          ]
        },
        {
          id: 't2', icon: '🩸', label: 'ABO式 ＆ Rh式 血液型交差適合テスト',
          keyTest: true,
          summary: '患者赤血球：抗A血清(−)／抗B血清(＋)／抗D(Rh)血清(−) → 【B型・Rh(−)】確定！',
          detail: '凝集原Bを持ち、血しょうに凝集素α（抗A）を持つ。さらにRh(−)なので、A型やAB型、およびRh(+)血の輸血は絶対にNG！',
          barData: [
            { label: 'ヘモグロビン (Hb)', pct: 32, val: '6.4 g/dL (要輸血↓)', alert: true },
            { label: '適合血：B型 Rh(−)', pct: 100, val: '交差適合 OK！', alert: false }
          ]
        }
      ],
      diagnosisPrompt: '生検結果と血液型検査から、山本さんに起きている病態を総合診断せよ！',
      diagnoses: [
        {
          text: '他者HLAに対するキラーT細胞（細胞性免疫）による「急性拒絶反応」＋ B型Rh(−)患者の急性貧血',
          correct: true,
          feedback: '圧巻の総合診断！臓器移植の拒絶反応は、他人の細胞表面のHLAを異物とみなす「キラーT細胞（細胞性免疫）」が主役。さらにB型Rh(−)の安全な輸血判断まで完璧に見抜きました！'
        },
        {
          text: 'ヒスタミン放出によるアナフィラキシーとA型Rh(+)の貧血',
          correct: false,
          feedback: '生検でキラーT細胞の大量浸潤があり、血液型も抗B陽性・抗D陰性の「B型 Rh(−)」です！検査結果を見直そう。'
        },
        {
          text: '移植腎に対する抗体（IgE）のみによる即時型反応',
          correct: false,
          feedback: '移植臓器の急性拒絶反応の主役はIgEではなく、他者のHLAを直接攻撃する「キラーT細胞（細胞性免疫）」です！'
        },
        {
          text: 'HIV感染によるヘルパーT細胞減少症',
          correct: false,
          feedback: '免疫が低下しているのではなく、移植臓器に向かってキラーT細胞が活発に攻撃してしまっている状態です！'
        }
      ],
      treatmentPrompt: '移植腎を拒絶反応から守りつつ、B型Rh(−)の山本さんへ安全に輸血する最適プロトコルを実行せよ！',
      treatments: [
        {
          text: '💊 免疫抑制剤（T細胞抑制）の強化投与 ＋ 適合確認済みの「B型 Rh(−)」赤血球輸血',
          correct: true,
          actionLabel: 'T細胞免疫抑制プロトコル ＆ B型Rh(−)適合赤血球を安全輸血中…',
          feedback: '最高レベルの総合医療！免疫抑制剤でキラーT細胞の拒絶攻撃を鎮め、さらにB型Rh(−)の適合血で凝集反応もRh感作も防ぎながら貧血を完全回復させました！'
        },
        {
          text: '🩸 免疫抑制剤 ＋ 「AB型 Rh(+)」の全血を輸血する',
          correct: false,
          feedback: '超危険！！B型患者の抗A凝集素がAB型のA凝集原と激しく凝集し、さらにRh(−)患者にRh(+)血を入れると抗Rh抗体が作られてしまいます！'
        },
        {
          text: '💉 免疫を強めるワクチンを大量投与 ＋ 「A型 Rh(−)」を輸血する',
          correct: false,
          feedback: '二重に危険！免疫を強めると拒絶反応が悪化し、A型血はB型患者の抗A凝集素で致命的な凝集反応を起こします！'
        },
        {
          text: '🩸 免疫抑制剤をすべて中止して「B型 Rh(+)」を輸血する',
          correct: false,
          feedback: '免疫抑制剤を止めると移植腎が破壊され、さらにRh(−)患者へのRh(+)輸血は感作（抗Rh抗体産生）の原因になります！'
        }
      ],
      conferenceNote: '【プリント No.3・No.5・No.6 総合：拒絶反応と輸血の原則】他人の臓器を移植すると、細胞表面の HLA（ヒトの主要組織適合遺伝子複合体：MHC） の違いを キラーT細胞（細胞性免疫） が「非自己」と認識して攻撃します（拒絶反応）。これを防ぐため 免疫抑制剤 が使われます。また輸血では、患者の血しょう中の凝集素と反応せず、かつRh(−)患者にRh(+)抗原を入れない適合血（本症例では B型 Rh(−)）を選ぶことが鉄則です！'
    }
  ];

  // Live simulation session state
  let sim = null;

  function esc(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function cleanup() {
    if (sim) {
      if (sim.ecgRaf) cancelAnimationFrame(sim.ecgRaf);
      if (sim.scanTimer) clearTimeout(sim.scanTimer);
      sim = null;
    }
  }

  // Expressive Watercolor-storybook SVG Patient Portrait (3 moods: distressed / treating / recovered)
  function renderPatientSVG(kind, mood, size) {
    const sz = size || 124;
    const isOk = mood === 'recovered';
    const isWarn = mood === 'distressed';
    const bgMap = {
      bee:        isOk ? '#e3f7ef' : '#fee2e2',
      snake:      isOk ? '#e3f7ef' : '#fef3c7',
      diabetes:   isOk ? '#e3f7ef' : '#e0f2fe',
      tuberculin: isOk ? '#e3f7ef' : '#fce7f3',
      hiv:        isOk ? '#e3f7ef' : '#ede9fe',
      transplant: isOk ? '#e3f7ef' : '#ffedd5'
    };
    const hairMap = {
      bee: '#2f241c', snake: '#4a3525', diabetes: '#3b271c',
      tuberculin: '#2b2b36', hiv: '#332924', transplant: '#4a4744'
    };
    const shirtMap = {
      bee: '#3b82f6', snake: '#65a30d', diabetes: '#f472b6',
      tuberculin: '#2563eb', hiv: '#64748b', transplant: '#93c5fd'
    };
    const bg = bgMap[kind] || '#f5efe6';
    const hair = hairMap[kind] || '#3c2f24';
    const shirt = shirtMap[kind] || '#5ea3d0';

    // Hair silhouette variations
    const longHair = (kind === 'snake' || kind === 'diabetes')
      ? '<path d="M28 56 C24 84 26 106 34 114 L86 114 C94 106 96 84 92 56 Z" fill="' + hair + '" stroke="#3c2f24" stroke-width="2.2"/>'
      : '';
    // Expression (eyes, brows, mouth)
    const eyes = isOk
      ? '<path d="M44 62 Q48 56 52 62" fill="none" stroke="#3c2f24" stroke-width="2.8" stroke-linecap="round"/>'
        + '<path d="M68 62 Q72 56 76 62" fill="none" stroke="#3c2f24" stroke-width="2.8" stroke-linecap="round"/>'
      : (isWarn
        ? '<path d="M43 58 L53 62 L43 65" fill="none" stroke="#3c2f24" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>'
          + '<path d="M77 58 L67 62 L77 65" fill="none" stroke="#3c2f24" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>'
        : '<circle cx="48" cy="61" r="3" fill="#3c2f24"/><circle cx="72" cy="61" r="3" fill="#3c2f24"/>');

    const mouth = isOk
      ? '<path d="M51 74 Q60 83 69 74" fill="none" stroke="#c95550" stroke-width="2.8" stroke-linecap="round"/>'
      : (isWarn
        ? '<path d="M52 78 Q60 72 68 78" fill="none" stroke="#3c2f24" stroke-width="2.5" stroke-linecap="round"/>'
        : '<path d="M53 76 Q60 74 67 76" fill="none" stroke="#3c2f24" stroke-width="2.4" stroke-linecap="round"/>');

    // Symptom overlays when not yet recovered
    let symptomOverlay = '';
    if (!isOk) {
      // Sweat drop
      symptomOverlay += '<path d="M88 46 Q92 54 88 58 Q84 54 88 46 Z" fill="#60a5fa" stroke="#2563eb" stroke-width="1.4"/>';
      if (kind === 'bee') {
        symptomOverlay += '<circle cx="40" cy="70" r="3" fill="#f87171" opacity="0.75"/><circle cx="80" cy="68" r="3.2" fill="#f87171" opacity="0.75"/><circle cx="75" cy="76" r="2.2" fill="#f87171" opacity="0.75"/>';
        symptomOverlay += '<text x="96" y="34" font-size="16">🐝</text>';
      } else if (kind === 'snake') {
        symptomOverlay += '<text x="94" y="34" font-size="16">🐍</text>';
      } else if (kind === 'diabetes') {
        symptomOverlay += '<text x="94" y="34" font-size="15">💧</text>';
      } else if (kind === 'tuberculin') {
        symptomOverlay += '<circle cx="96" cy="96" r="9" fill="#fda4af" stroke="#e11d48" stroke-width="2"/><circle cx="96" cy="96" r="3.5" fill="#e11d48"/>';
      } else if (kind === 'hiv') {
        symptomOverlay += '<rect x="44" y="69" width="32" height="16" rx="5" fill="#fff" stroke="#94a3b8" stroke-width="1.8"/>';
      } else if (kind === 'transplant') {
        symptomOverlay += '<rect x="38" y="36" width="44" height="10" rx="5" fill="#bfdbfe" stroke="#60a5fa" stroke-width="1.6"/>';
      }
    } else {
      // Sparkles when recovered!
      symptomOverlay += '<text x="16" y="30" font-size="15">✨</text><text x="92" y="30" font-size="15">✨</text>';
    }

    return '<svg width="' + sz + '" height="' + sz + '" viewBox="0 0 120 120" class="clinic-patient-svg" aria-label="患者イラスト">'
      + '<circle cx="60" cy="60" r="56" fill="' + bg + '" stroke="#d4b48c" stroke-width="3"/>'
      + longHair
      + '<path d="M24 116 C28 92 42 86 60 86 C78 86 92 92 96 116 Z" fill="' + shirt + '" stroke="#3c2f24" stroke-width="2.4"/>'
      + '<path d="M51 86 L60 98 L69 86" fill="#fffdf8" stroke="#3c2f24" stroke-width="1.8"/>'
      + '<rect x="53" y="78" width="14" height="12" rx="5" fill="#fde2c8" stroke="#3c2f24" stroke-width="2"/>'
      + '<ellipse cx="60" cy="60" rx="26" ry="27" fill="' + (isWarn && kind === 'bee' ? '#fce7e7' : '#fde2c8') + '" stroke="#3c2f24" stroke-width="2.5"/>'
      + '<path d="M33 56 C33 32 87 32 87 56 C80 45 70 43 60 44 C49 43 40 46 33 56 Z" fill="' + hair + '" stroke="#3c2f24" stroke-width="2.2"/>'
      + (isOk ? '<ellipse cx="42" cy="70" rx="5" ry="3" fill="#fca5a5" opacity="0.65"/><ellipse cx="78" cy="70" rx="5" ry="3" fill="#fca5a5" opacity="0.65"/>' : '')
      + eyes
      + mouth
      + symptomOverlay
      + '</svg>';
  }

  // ==================== Real-time ECG Vital Monitor Engine ====================
  function startEcgLoop() {
    if (!sim) return;
    if (sim.ecgRaf) cancelAnimationFrame(sim.ecgRaf);

    const drawFrame = function (ts) {
      if (!sim) return;
      const canvas = document.getElementById('clinicEcgCanvas');
      if (!canvas) {
        sim.ecgRaf = requestAnimationFrame(drawFrame);
        return;
      }
      const ctx = canvas.getContext('2d');
      const w = canvas.width;
      const h = canvas.height;
      const v = sim.vitals;

      // Dark ICU monitor grid background
      ctx.fillStyle = '#071422';
      ctx.fillRect(0, 0, w, h);

      // Subtle medical oscilloscope grid
      ctx.strokeStyle = v.status === 'critical' ? 'rgba(239, 68, 68, 0.16)' : 'rgba(52, 211, 153, 0.12)';
      ctx.lineWidth = 1;
      for (let gx = 0; gx < w; gx += 20) {
        ctx.beginPath(); ctx.moveTo(gx, 0); ctx.lineTo(gx, h); ctx.stroke();
      }
      for (let gy = 0; gy < h; gy += 16) {
        ctx.beginPath(); ctx.moveTo(0, gy); ctx.lineTo(w, gy); ctx.stroke();
      }

      // PQRST ECG Wave Generator
      const bpm = Math.max(55, Math.min(165, v.hr || 80));
      const beatPeriodPx = Math.max(56, (60 / bpm) * 118);
      const scrollPx = (ts * 0.095) % beatPeriodPx;
      const midY = h * 0.56;
      const amp = v.status === 'critical' ? h * 0.36 : h * 0.32;

      const waveColor = v.status === 'critical' ? '#f87171' : (v.status === 'warning' ? '#fbbf24' : '#34d399');
      const glowColor = v.status === 'critical' ? 'rgba(248, 113, 113, 0.45)' : (v.status === 'warning' ? 'rgba(251, 191, 36, 0.4)' : 'rgba(52, 211, 153, 0.45)');

      const ecgSample = function (phase) {
        // phase in [0, 1)
        if (phase > 0.10 && phase < 0.18) {
          return -0.16 * Math.sin(((phase - 0.10) / 0.08) * Math.PI); // P wave
        }
        if (phase >= 0.22 && phase < 0.25) {
          return 0.18 * ((phase - 0.22) / 0.03); // Q dip
        }
        if (phase >= 0.25 && phase < 0.29) {
          return 0.18 - 1.18 * ((phase - 0.25) / 0.04); // R sharp spike up
        }
        if (phase >= 0.29 && phase < 0.33) {
          return -1.0 + 1.32 * ((phase - 0.29) / 0.04); // S drop
        }
        if (phase >= 0.33 && phase < 0.36) {
          return 0.32 * (1 - (phase - 0.33) / 0.03); // return to baseline
        }
        if (phase > 0.44 && phase < 0.58) {
          return -0.26 * Math.sin(((phase - 0.44) / 0.14) * Math.PI); // T wave
        }
        return 0;
      };

      // Glow pass
      ctx.save();
      ctx.strokeStyle = glowColor;
      ctx.lineWidth = 4.5;
      ctx.beginPath();
      for (let x = 0; x <= w; x += 2) {
        const phase = ((x + scrollPx) % beatPeriodPx) / beatPeriodPx;
        const y = midY + ecgSample(phase) * amp;
        if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.stroke();

      // Sharp phosphor trace
      ctx.strokeStyle = waveColor;
      ctx.lineWidth = 2;
      ctx.beginPath();
      for (let x = 0; x <= w; x += 2) {
        const phase = ((x + scrollPx) % beatPeriodPx) / beatPeriodPx;
        const y = midY + ecgSample(phase) * amp;
        if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.stroke();

      // Sweep head dot
      const headX = (ts * 0.14) % w;
      const headPhase = ((headX + scrollPx) % beatPeriodPx) / beatPeriodPx;
      const headY = midY + ecgSample(headPhase) * amp;
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(headX, headY, 3.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Lead label
      ctx.fillStyle = waveColor;
      ctx.font = 'bold 10px ui-monospace, Menlo, monospace';
      ctx.fillText('II  ECG LIVE', 8, 13);

      sim.ecgRaf = requestAnimationFrame(drawFrame);
    };
    sim.ecgRaf = requestAnimationFrame(drawFrame);
  }

  // ==================== Case Selection Menu ====================
  function openMenu() {
    if (window.FujimiApp && window.FujimiApp.isClinicUnlocked && !window.FujimiApp.isClinicUnlocked()) {
      if (window.playTone) window.playTone('ng');
      if (window.goLobby) window.goLobby();
      return;
    }
    cleanup();
    if (window.FujimiBattle) window.FujimiBattle.cleanup();
    if (window.FujimiPatrol) window.FujimiPatrol.stop();
    if (window.playTone) window.playTone('tap');
    if (window.FujimiAudio) window.FujimiAudio.playSceneBgm('lobby');

    const state = window.FujimiApp.state;
    const clinicBest = state.clinicBest || {};
    const clearedCount = CLINICAL_CASES.filter(function (c) { return !!clinicBest[c.id]; }).length;

    const cardsHtml = CLINICAL_CASES.map(function (c) {
      const best = clinicBest[c.id];
      const rankHtml = best
        ? '<span class="rank-badge rank-' + esc(best.rank) + '">' + esc(best.rank) + '</span>'
        : '<span class="rank-badge rank-none">未診察</span>';
      return '<div class="clinic-case-card ' + (best ? 'is-cleared' : '') + '">'
        + '<div class="clinic-case-top">'
        + '<div class="clinic-case-avatar">' + renderPatientSVG(c.patient.avatarKind, best ? 'recovered' : 'distressed', 72) + '</div>'
        + '<div style="flex:1;min-width:0;">'
        + '<div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;margin-bottom:3px;">'
        + '<span class="clinic-case-no">' + esc(c.no) + '</span>'
        + '<span class="clinic-urgency-pill">' + esc(c.urgency) + '</span>'
        + '<span style="font-size:11px;font-weight:900;color:var(--amber-dark);">' + esc(c.difficulty) + '</span>'
        + '</div>'
        + '<h3 class="clinic-case-title">' + esc(c.title) + '</h3>'
        + '<div style="font-size:11.5px;font-weight:800;color:var(--ink-soft);">患者：' + esc(c.patient.name) + '（' + esc(c.patient.age) + '）</div>'
        + '</div>'
        + rankHtml
        + '</div>'
        + '<div class="clinic-case-foot">'
        + '<span style="font-size:11.5px;font-weight:800;color:var(--oak-dark);">プリント No.' + c.dept + ' 関連症例' + (best ? ' ／ 最高 ' + best.score + '点' : '') + '</span>'
        + '<button class="btn btn-coral btn-sm" onclick="FujimiClinic.startCase(\'' + c.id + '\')">🩺 診察室へ入る →</button>'
        + '</div>'
        + '</div>';
    }).join('');

    const app = document.getElementById('app');
    app.innerHTML = ''
      + '<div class="chart-card pop-in">'
      + '<div class="quiz-header">'
      + '<div>'
      + '<div style="font-size:12px;font-weight:900;color:var(--coral-dark);">🏥 富士見高校附属病院 第6科修了者限定 ／ 本格臨床シミュレーション</div>'
      + '<h2 style="margin:2px 0 0;font-size:20px;font-weight:900;color:var(--ink);">🩺 ふじじか先生と行く！本番臨床実習！（クリア ' + clearedCount + ' / ' + CLINICAL_CASES.length + ' 症例）</h2>'
      + '</div>'
      + '<button class="btn btn-cream btn-sm" onclick="goLobby()">ロビーへ戻る</button>'
      + '</div>'
      + '<div class="sensei-bar">'
      + '<div style="display:flex;align-items:center;gap:6px;flex-shrink:0;">'
      + '<div class="avatar-medallion avatar-medallion-sm">' + window.FujimiAvatar.render(56) + '</div>'
      + window.FujimiArt.getFujijikaHTML('happy', 56)
      + '</div>'
      + '<div style="font-size:13px;font-weight:800;color:var(--ink);line-height:1.55;">'
      + '<strong style="color:var(--coral-dark);">ふじじか指導医：</strong>「ここは実際の患者さんを <strong>①問診・診察 → ②検査オーダー → ③鑑別診断 → ④緊急治療</strong> の流れで救う本格・臨床シミュレーションだよ！リアルタイム心電図モニターと電子カルテを見ながら、生物基礎の免疫知識で命を救おう！」'
      + '</div>'
      + '</div>'
      + '<div class="clinic-case-grid">' + cardsHtml + '</div>'
      + '</div>';
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  // ==================== Start Clinical Case ====================
  function startCase(caseId) {
    if (window.FujimiApp && window.FujimiApp.isClinicUnlocked && !window.FujimiApp.isClinicUnlocked()) {
      if (window.playTone) window.playTone('ng');
      if (window.goLobby) window.goLobby();
      return;
    }
    cleanup();
    const c = CLINICAL_CASES.find(function (x) { return x.id === caseId; }) || CLINICAL_CASES[0];
    if (window.playTone) window.playTone('fanfare');
    if (window.FujimiAudio) {
      window.FujimiAudio.playSceneBgm(c.initialVitals.status === 'critical' ? 'er' : 'battle');
    }

    // Shuffle diagnosis & treatment choices while keeping original feedback
    const shuffleArr = function (list) {
      const a = list.slice();
      for (let i = a.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        const t = a[i]; a[i] = a[j]; a[j] = t;
      }
      return a;
    };

    sim = {
      c: c,
      step: 1, // 1: 問診・診察, 2: 臨床検査, 3: 鑑別診断, 4: 治療プロトコル, 5: カンファレンス完了
      vitals: Object.assign({}, c.initialVitals),
      doneInterviews: {},
      doneTests: {},
      clues: [],
      log: [
        { speaker: '🚑 救急受付・電子カルテ', text: c.patient.name + 'さん（' + c.patient.age + '）が診察室へ搬入されました。まずは問診・身体診察で手がかりを集めましょう！', kind: 'sys' },
        { speaker: '🗣 患者の訴え（主訴）', text: c.patient.chiefComplaint, kind: 'patient' }
      ],
      scanningLabel: null,
      diagChoices: shuffleArr(c.diagnoses),
      treatChoices: shuffleArr(c.treatments),
      diagWrongIdx: {},
      treatWrongIdx: {},
      diagSolved: false,
      treatSolved: false,
      mistakes: 0,
      alertMsg: null,
      alertType: 'ng',
      flashRed: false,
      treatingAnim: false,
      resultData: null,
      ecgRaf: null,
      scanTimer: null
    };

    renderSim();
    startEcgLoop();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function doInterview(interviewId) {
    if (!sim || sim.scanningLabel || sim.treatingAnim) return;
    const item = sim.c.interviews.find(function (x) { return x.id === interviewId; });
    if (!item || sim.doneInterviews[interviewId]) return;
    sim.doneInterviews[interviewId] = true;
    sim.clues.push(item.clue);
    sim.log.push({ speaker: item.icon + ' ' + item.speaker, text: item.text, kind: 'info' });
    sim.alertMsg = null;
    if (window.playTone) window.playTone('ok');
    renderSim();
  }

  function goToStep(stepNum) {
    if (!sim || sim.scanningLabel || sim.treatingAnim) return;
    if (stepNum === 2 && Object.keys(sim.doneInterviews).length === 0) {
      if (window.playTone) window.playTone('ng');
      sim.alertMsg = 'まずは最低1つ「問診・身体診察」を行って患者さんの状態を確認しましょう！';
      sim.alertType = 'ng';
      renderSim();
      return;
    }
    if (stepNum === 3 && Object.keys(sim.doneTests).length === 0) {
      if (window.playTone) window.playTone('ng');
      sim.alertMsg = 'まずは最低1つ「臨床検査」をオーダーして客観的なデータを確認しましょう！';
      sim.alertType = 'ng';
      renderSim();
      return;
    }
    sim.step = stepNum;
    sim.alertMsg = null;
    if (window.playTone) window.playTone('tap');
    renderSim();
  }

  function orderTest(testId) {
    if (!sim || sim.scanningLabel || sim.treatingAnim) return;
    const item = sim.c.tests.find(function (x) { return x.id === testId; });
    if (!item || sim.doneTests[testId]) return;

    sim.scanningLabel = item.icon + ' ' + item.label + ' を緊急解析中…';
    sim.alertMsg = null;
    if (window.playTone) window.playTone('drop');
    renderSim();

    sim.scanTimer = setTimeout(function () {
      if (!sim) return;
      sim.scanningLabel = null;
      sim.doneTests[testId] = true;
      sim.clues.push('【検査】' + item.summary);
      sim.log.push({
        speaker: item.icon + ' 検査結果：' + item.label,
        text: item.summary + ' ―― ' + item.detail,
        kind: 'lab'
      });
      if (window.playTone) window.playTone('ok');
      renderSim();
    }, 520);
  }

  function pickDiagnosis(idx) {
    if (!sim || sim.diagSolved || sim.treatingAnim) return;
    const ch = sim.diagChoices[idx];
    if (!ch || sim.diagWrongIdx[idx]) return;

    if (ch.correct) {
      sim.diagSolved = true;
      sim.alertMsg = '📋 鑑別診断 確定！ ―― ' + ch.feedback;
      sim.alertType = 'ok';
      sim.log.push({ speaker: '✅ 鑑別診断 確定', text: ch.text, kind: 'ok' });
      if (window.playTone) window.playTone('crit');
      renderSim();
    } else {
      sim.mistakes += 1;
      sim.diagWrongIdx[idx] = true;
      sim.flashRed = true;
      sim.vitals.stability = Math.max(18, sim.vitals.stability - 10);
      sim.vitals.hr = Math.min(158, sim.vitals.hr + 6);
      sim.alertMsg = '⚠️ 再考しよう！ ―― ' + ch.feedback;
      sim.alertType = 'ng';
      if (window.playTone) window.playTone('ng');
      renderSim();
      setTimeout(function () { if (sim) { sim.flashRed = false; } }, 450);
    }
  }

  function pickTreatment(idx) {
    if (!sim || sim.treatSolved || sim.treatingAnim) return;
    const ch = sim.treatChoices[idx];
    if (!ch || sim.treatWrongIdx[idx]) return;

    if (ch.correct) {
      sim.treatSolved = true;
      sim.treatingAnim = true;
      sim.scanningLabel = '🩺 ' + (ch.actionLabel || '治療プロトコルを実行中…');
      sim.alertMsg = null;
      if (window.playTone) window.playTone('heal');
      renderSim();

      sim.scanTimer = setTimeout(function () {
        if (!sim) return;
        sim.treatingAnim = false;
        sim.scanningLabel = null;
        sim.vitals = Object.assign({}, sim.c.recoveredVitals);
        sim.step = 5;
        sim.log.push({ speaker: '💊 治療成功！', text: ch.feedback, kind: 'ok' });
        sim.log.push({ speaker: '😊 ' + sim.c.patient.name + 'さん', text: sim.c.patient.recoveredLine, kind: 'patient' });
        completeCase(ch.feedback);
      }, 900);
    } else {
      sim.mistakes += 1;
      sim.treatWrongIdx[idx] = true;
      sim.flashRed = true;
      sim.vitals.stability = Math.max(12, sim.vitals.stability - 15);
      sim.vitals.hr = Math.min(162, sim.vitals.hr + 10);
      sim.vitals.spo2 = Math.max(82, sim.vitals.spo2 - 2);
      sim.vitals.status = 'critical';
      sim.alertMsg = '🚨 指導医ストップ！処置を再選択してください ―― ' + ch.feedback;
      sim.alertType = 'ng';
      if (window.playTone) window.playTone('heartbeat');
      renderSim();
      setTimeout(function () { if (sim) { sim.flashRed = false; } }, 450);
    }
  }

  function completeCase(treatFeedback) {
    if (!sim) return;
    const c = sim.c;
    const state = window.FujimiApp.state;
    const keyTestsTotal = c.tests.filter(function (t) { return t.keyTest; }).length;
    const keyTestsDone = c.tests.filter(function (t) { return t.keyTest && sim.doneTests[t.id]; }).length;
    const thoroughBonus = (Object.keys(sim.doneInterviews).length >= 2 && keyTestsDone >= keyTestsTotal) ? 10 : 0;
    const score = Math.max(40, Math.min(100, 90 + thoroughBonus - sim.mistakes * 15));
    const rank = score >= 95 ? 'S' : (score >= 80 ? 'A' : (score >= 65 ? 'B' : 'C'));

    const prevBest = state.clinicBest && state.clinicBest[c.id];
    const isFirstClear = !prevBest;
    const rankOrder = { C: 1, B: 2, A: 3, S: 4 };
    if (!state.clinicBest) state.clinicBest = {};
    if (!prevBest || score > prevBest.score || (rankOrder[rank] > rankOrder[prevBest.rank])) {
      state.clinicBest[c.id] = { rank: rank, score: score };
    }

    const coinGain = (rank === 'S' ? 140 : (rank === 'A' ? 110 : 80)) + (isFirstClear ? 50 : 0);
    state.coins = (state.coins || 0) + coinGain;
    state.totalAnswered += 2;
    state.totalCorrect += Math.max(0, 2 - Math.min(2, sim.mistakes));
    window.FujimiApp.recordDeptStat(c.dept, sim.mistakes === 0);

    if (window.FujimiApp && window.FujimiApp.logActivity) {
      window.FujimiApp.logActivity({
        cat: 'clinic',
        title: '🩺 ' + c.no + ' ' + c.patient.name + 'さん',
        detail: '評価 ' + score + '点（ミス' + sim.mistakes + '回）' + (isFirstClear ? '・初救命!' : ''),
        rank: rank,
        coins: coinGain
      });
    } else {
      window.FujimiApp.saveState();
    }

    if (window.playTone) window.playTone('bossDefeat');
    if (window.FujimiAudio) window.FujimiAudio.playSceneBgm('lobby');

    sim.resultData = {
      score: score,
      rank: rank,
      coinGain: coinGain,
      isFirstClear: isFirstClear,
      treatFeedback: treatFeedback
    };
    renderSim();
  }

  // ==================== Render Full Clinical Simulation View ====================
  function renderSim() {
    if (!sim) return;
    const app = document.getElementById('app');
    if (!app) return;

    const c = sim.c;
    const v = sim.vitals;
    const mood = sim.step === 5 ? 'recovered' : (v.status === 'critical' ? 'distressed' : 'treating');
    const statusLabel = v.status === 'critical' ? '🚨 危篤・緊急対応要' : (v.status === 'warning' ? '⚠️ 要注意・観察中' : '✅ バイタル安定');
    const statusCls = 'status-' + v.status;

    // 4-Step Progress Indicator
    const stepsMeta = [
      { n: 1, label: '1. 問診・診察' },
      { n: 2, label: '2. 臨床検査' },
      { n: 3, label: '3. 鑑別診断' },
      { n: 4, label: '4. 治療実行' }
    ];
    const stepBarHtml = '<div class="clinic-step-bar">' + stepsMeta.map(function (s) {
      const cls = sim.step === s.n ? 'active' : (sim.step > s.n ? 'done' : '');
      const clickable = (sim.step < 5 && s.n <= Math.max(sim.step, 2) && !(s.n === 4 && !sim.diagSolved))
        ? ' onclick="FujimiClinic.goToStep(' + s.n + ')"'
        : '';
      return '<button class="clinic-step-pill ' + cls + '"' + clickable + '>'
        + (sim.step > s.n ? '✓ ' : '') + s.label + '</button>';
    }).join('') + '</div>';

    // Vital Monitor Panel (Dark Medical ICU Monitor)
    const monitorHtml = ''
      + '<div class="clinic-monitor ' + statusCls + (sim.flashRed ? ' monitor-alarm' : '') + '">'
      + '<div class="clinic-monitor-top">'
      + '<div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">'
      + '<span class="clinic-case-badge">' + esc(c.no) + '</span>'
      + '<strong style="color:#f8fafc;font-size:13.5px;">' + esc(c.patient.name) + '（' + esc(c.patient.age) + '）</strong>'
      + '</div>'
      + '<span class="clinic-status-chip ' + statusCls + '">' + statusLabel + '</span>'
      + '</div>'
      + '<div class="clinic-monitor-body">'
      + '<div class="clinic-ecg-wrap">'
      + '<canvas id="clinicEcgCanvas" width="380" height="72"></canvas>'
      + '<div class="clinic-stab-row">'
      + '<span>患者安定度</span>'
      + '<div class="clinic-stab-track"><div class="clinic-stab-fill ' + statusCls + '" style="width:' + v.stability + '%;"></div></div>'
      + '<strong>' + v.stability + '%</strong>'
      + '</div>'
      + '</div>'
      + '<div class="clinic-vitals-grid">'
      + '<div class="vital-cell"><span class="vital-k">HR 心拍</span><strong class="vital-v ' + (v.hr >= 110 ? 'v-alert' : 'v-ok') + '">' + v.hr + '</strong><span class="vital-u">bpm</span></div>'
      + '<div class="vital-cell"><span class="vital-k">BP 血圧</span><strong class="vital-v ' + (v.bpSys < 90 || v.bpSys > 140 ? 'v-alert' : 'v-ok') + '">' + v.bpSys + '/' + v.bpDia + '</strong><span class="vital-u">mmHg</span></div>'
      + '<div class="vital-cell"><span class="vital-k">SpO2</span><strong class="vital-v ' + (v.spo2 < 94 ? 'v-alert' : 'v-sky') + '">' + v.spo2 + '%</strong><span class="vital-u">酸素</span></div>'
      + '<div class="vital-cell"><span class="vital-k">BT 体温</span><strong class="vital-v ' + (v.temp >= 37.8 ? 'v-warn' : 'v-ok') + '">' + v.temp.toFixed(1) + '</strong><span class="vital-u">℃</span></div>'
      + '</div>'
      + '</div>'
      + '</div>';

    // Patient Stage + Electronic Medical Chart Log
    const latestLogs = sim.log.slice(-5);
    const logHtml = latestLogs.map(function (entry) {
      return '<div class="clinic-log-entry kind-' + entry.kind + '">'
        + '<div class="clinic-log-sp">' + esc(entry.speaker) + '</div>'
        + '<div class="clinic-log-tx">' + esc(entry.text) + '</div>'
        + '</div>';
    }).join('');

    const cluesHtml = sim.clues.length > 0
      ? '<div class="clinic-clues-box">'
        + '<div style="font-size:11px;font-weight:900;color:var(--oak-dark);margin-bottom:4px;">📌 電子カルテに記録した重要所見（' + sim.clues.length + '件）</div>'
        + sim.clues.map(function (cl) { return '<div class="clinic-clue-item">・' + esc(cl) + '</div>'; }).join('')
        + '</div>'
      : '';

    // Active Lab Bars (shown whenever tests have been completed)
    const completedTestObjs = c.tests.filter(function (t) { return !!sim.doneTests[t.id]; });
    const labBarsHtml = completedTestObjs.length > 0
      ? '<div class="clinic-lab-bars">'
        + '<div style="font-size:11.5px;font-weight:900;color:var(--sky-dark);margin-bottom:6px;">📊 臨床検査データパネル</div>'
        + completedTestObjs.map(function (t) {
            return (t.barData || []).map(function (b) {
              return '<div class="lab-bar-row">'
                + '<span class="lab-bar-label">' + esc(b.label) + '</span>'
                + '<div class="lab-bar-track"><div class="lab-bar-fill ' + (b.alert ? 'is-alert' : 'is-normal') + '" style="width:' + b.pct + '%;"></div></div>'
                + '<span class="lab-bar-val ' + (b.alert ? 'is-alert' : '') + '">' + esc(b.val) + '</span>'
                + '</div>';
            }).join('');
          }).join('')
        + '</div>'
      : '';

    // Scanning / Treating Overlay Bar
    const scanHtml = sim.scanningLabel
      ? '<div class="clinic-scan-box pop-in">'
        + '<div style="font-size:14px;font-weight:900;color:var(--sky-dark);margin-bottom:8px;">' + esc(sim.scanningLabel) + '</div>'
        + '<div class="clinic-scan-track"><div class="clinic-scan-bar"></div></div>'
        + '</div>'
      : '';

    const alertHtml = sim.alertMsg
      ? '<div class="explain-box ' + sim.alertType + '" style="margin:10px 0;">'
        + '<div class="explain-body" style="font-weight:800;">' + esc(sim.alertMsg) + '</div>'
        + '</div>'
      : '';

    // Step-Specific Action Deck
    let actionHtml = '';
    if (sim.scanningLabel) {
      actionHtml = scanHtml;
    } else if (sim.step === 1) {
      const doneCnt = Object.keys(sim.doneInterviews).length;
      actionHtml = ''
        + '<div class="clinic-deck-head">🩺 STEP 1：問診 ＆ 身体診察（タップして患者から手がかりを集めよう）</div>'
        + '<div class="clinic-cmd-grid">'
        + c.interviews.map(function (it) {
            const done = !!sim.doneInterviews[it.id];
            return '<button class="clinic-cmd-btn ' + (done ? 'is-done' : '') + '" onclick="FujimiClinic.doInterview(\'' + it.id + '\')" ' + (done ? 'disabled' : '') + '>'
              + '<span class="clinic-cmd-icon">' + it.icon + '</span>'
              + '<span class="clinic-cmd-label">' + esc(it.label) + '</span>'
              + '<span class="clinic-cmd-state">' + (done ? '✓ 聴取済' : '実行する') + '</span>'
              + '</button>';
          }).join('')
        + '</div>'
        + '<div style="display:flex;justify-content:flex-end;margin-top:12px;">'
        + '<button class="btn btn-sky btn-lg" onclick="FujimiClinic.goToStep(2)" ' + (doneCnt === 0 ? 'disabled' : '') + '>🔬 STEP 2：臨床検査オーダーへ進む →</button>'
        + '</div>';
    } else if (sim.step === 2) {
      const doneTestsCnt = Object.keys(sim.doneTests).length;
      actionHtml = ''
        + '<div class="clinic-deck-head">🔬 STEP 2：臨床検査オーダー（必要な検査を選んでデータを確認しよう）</div>'
        + '<div class="clinic-cmd-grid">'
        + c.tests.map(function (t) {
            const done = !!sim.doneTests[t.id];
            return '<button class="clinic-cmd-btn cmd-lab ' + (done ? 'is-done' : '') + '" onclick="FujimiClinic.orderTest(\'' + t.id + '\')" ' + (done ? 'disabled' : '') + '>'
              + '<span class="clinic-cmd-icon">' + t.icon + '</span>'
              + '<span class="clinic-cmd-label">' + esc(t.label) + '</span>'
              + '<span class="clinic-cmd-state">' + (done ? '✓ 結果済' : '検査オーダー') + '</span>'
              + '</button>';
          }).join('')
        + '</div>'
        + '<div style="display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap;margin-top:12px;">'
        + '<button class="btn btn-cream btn-sm" onclick="FujimiClinic.goToStep(1)">← 問診に戻る</button>'
        + '<button class="btn btn-amber btn-lg" onclick="FujimiClinic.goToStep(3)" ' + (doneTestsCnt === 0 ? 'disabled' : '') + '>📋 STEP 3：鑑別診断を確定する →</button>'
        + '</div>';
    } else if (sim.step === 3) {
      const letters = ['A', 'B', 'C', 'D'];
      actionHtml = ''
        + '<div class="clinic-deck-head">📋 STEP 3：鑑別診断（Diagnosis）</div>'
        + '<div class="q-text" style="font-size:15.5px;margin-bottom:10px;">' + esc(c.diagnosisPrompt) + '</div>'
        + '<div class="stack-sm">'
        + sim.diagChoices.map(function (ch, idx) {
            let cls = 'choice-btn';
            let mark = '';
            if (sim.diagSolved && ch.correct) { cls += ' correct'; mark = '<span style="font-size:18px;">⭕</span>'; }
            else if (sim.diagWrongIdx[idx]) { cls += ' wrong'; mark = '<span style="font-size:18px;">❌</span>'; }
            else if (sim.diagSolved) { cls += ' dimmed'; }
            const disabled = sim.diagSolved || !!sim.diagWrongIdx[idx];
            return '<button class="' + cls + '" ' + (disabled ? 'disabled' : 'onclick="FujimiClinic.pickDiagnosis(' + idx + ')"') + '>'
              + '<span class="choice-letter">' + letters[idx] + '</span>'
              + '<span class="choice-text">' + esc(ch.text) + '</span>' + mark + '</button>';
          }).join('')
        + '</div>'
        + '<div style="display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap;margin-top:12px;">'
        + (!sim.diagSolved ? '<button class="btn btn-cream btn-sm" onclick="FujimiClinic.goToStep(2)">← 検査を追加する</button>' : '<span></span>')
        + (sim.diagSolved ? '<button class="btn btn-coral btn-lg pop-in" onclick="FujimiClinic.goToStep(4)">💉 STEP 4：治療プロトコルへ進む →</button>' : '')
        + '</div>';
    } else if (sim.step === 4) {
      const letters = ['A', 'B', 'C', 'D'];
      actionHtml = ''
        + '<div class="clinic-deck-head">💉 STEP 4：緊急治療・処置プロトコル（Treatment）</div>'
        + '<div class="q-text" style="font-size:15.5px;margin-bottom:10px;">' + esc(c.treatmentPrompt) + '</div>'
        + '<div class="stack-sm">'
        + sim.treatChoices.map(function (ch, idx) {
            let cls = 'choice-btn';
            let mark = '';
            if (sim.treatWrongIdx[idx]) { cls += ' wrong'; mark = '<span style="font-size:18px;">❌</span>'; }
            const disabled = !!sim.treatWrongIdx[idx];
            return '<button class="' + cls + '" ' + (disabled ? 'disabled' : 'onclick="FujimiClinic.pickTreatment(' + idx + ')"') + '>'
              + '<span class="choice-letter">' + letters[idx] + '</span>'
              + '<span class="choice-text">' + esc(ch.text) + '</span>' + mark + '</button>';
          }).join('')
        + '</div>';
    } else if (sim.step === 5 && sim.resultData) {
      const r = sim.resultData;
      const currIdx = CLINICAL_CASES.findIndex(function (x) { return x.id === c.id; });
      const nextCase = CLINICAL_CASES[(currIdx + 1) % CLINICAL_CASES.length];
      actionHtml = ''
        + '<div class="clinic-conference-card pop-in">'
        + '<div style="display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;margin-bottom:10px;">'
        + '<div style="display:flex;align-items:center;gap:10px;">'
        + '<span class="rank-badge rank-' + r.rank + '" style="width:48px;height:48px;font-size:24px;">' + r.rank + '</span>'
        + '<div>'
        + '<div style="font-size:12px;font-weight:900;color:var(--mint-dark);">🎉 患者救命・診療完了！</div>'
        + '<div style="font-size:19px;font-weight:900;color:var(--ink);">臨床評価スコア ' + r.score + ' / 100 点</div>'
        + '</div>'
        + '</div>'
        + '<span class="coin-pill">🪙 報酬 +' + r.coinGain + ' IP' + (r.isFirstClear ? '（初クリア+50込）' : '') + '</span>'
        + '</div>'
        + '<div class="explain-box ok" style="margin:8px 0 12px;">'
        + '<div class="explain-head">🩺 ふじじか指導医の臨床カンファレンス解説</div>'
        + '<div class="explain-body">' + esc(c.conferenceNote) + '</div>'
        + '</div>'
        + '<div style="display:flex;justify-content:center;gap:10px;flex-wrap:wrap;margin-top:12px;">'
        + '<button class="btn btn-coral btn-lg" onclick="FujimiClinic.startCase(\'' + nextCase.id + '\')">次の症例へ（' + esc(nextCase.no) + '）→</button>'
        + '<button class="btn btn-sky" onclick="FujimiClinic.openMenu()">症例一覧へ</button>'
        + '<button class="btn btn-cream" onclick="goLobby()">ロビーへ戻る</button>'
        + '</div>'
        + '</div>';
    }

    app.innerHTML = ''
      + '<div class="chart-card pop-in clinic-shell">'
      + '<div class="quiz-header" style="margin-bottom:10px;">'
      + '<div>'
      + '<div style="font-size:11.5px;font-weight:900;color:var(--coral-dark);">🏥 ふじじか先生と行く！本番臨床実習！ ／ ' + esc(c.no) + '</div>'
      + '<div style="font-size:16.5px;font-weight:900;color:var(--ink);">' + esc(c.title) + '</div>'
      + '</div>'
      + '<div style="display:flex;gap:6px;flex-wrap:wrap;">'
      + '<button class="btn btn-cream btn-sm" onclick="openHandbook(' + c.dept + ')">📖 プリントNo.' + c.dept + '</button>'
      + '<button class="btn btn-cream btn-sm" onclick="FujimiClinic.openMenu()">症例一覧</button>'
      + '</div>'
      + '</div>'
      + stepBarHtml
      + monitorHtml
      + '<div class="clinic-room-grid">'
      + '<div class="clinic-patient-stage">'
      + '<div class="clinic-portrait-wrap">' + renderPatientSVG(c.patient.avatarKind, mood, 118) + '</div>'
      + '<div class="clinic-doctor-duo">'
      + '<div class="avatar-medallion avatar-medallion-sm" title="担当実習医（あなた）">' + window.FujimiAvatar.render(48, { moodOverride: sim.step === 5 ? 'sparkle' : 'smile' }) + '</div>'
      + '<div style="font-size:11px;font-weight:900;color:var(--oak-dark);line-height:1.3;">担当医：あなた<br><span style="color:var(--mint-dark);">指導医：ふじじか先生</span></div>'
      + '</div>'
      + cluesHtml
      + '</div>'
      + '<div class="clinic-chart-col">'
      + '<div class="clinic-log-panel">'
      + '<div style="font-size:11.5px;font-weight:900;color:var(--oak-dark);margin-bottom:6px;">💻 電子カルテ ＆ 診察ログ</div>'
      + logHtml
      + '</div>'
      + labBarsHtml
      + '</div>'
      + '</div>'
      + alertHtml
      + '<div class="clinic-action-deck">' + actionHtml + '</div>'
      + '</div>';
  }

  window.FujimiClinic = {
    CASES: CLINICAL_CASES,
    openMenu: openMenu,
    startCase: startCase,
    doInterview: doInterview,
    orderTest: orderTest,
    goToStep: goToStep,
    pickDiagnosis: pickDiagnosis,
    pickTreatment: pickTreatment,
    cleanup: cleanup
  };
})();
