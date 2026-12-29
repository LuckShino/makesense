
/* RPG edition fixed story, first encounters and expansion vocabulary. */
window.MS_RPG = {
  tutorial:[
    {name:'スウ・チー',line:'異論に挑みたいんだって？ それなら、まずは私と勝負してみようか。',winLine:'やるじゃない。次の相手を紹介するよ。',enemy:'せいち',options:['きろく','えいち','きれい']},
    {name:'シュウ・キ・ヒョウ',line:'次は私が相手だ。準備はいいかな？',winLine:'見事だ。それでは、次に進みたまえ。',enemy:'たんそ',options:['さんそ','すいそ','ほうそ']},
    {name:'タ・イジュウ',line:'おっ、次は俺の番か！ さあ、勝負だ！',winLine:'ははっ、負けちまった！ 次もその調子でいけよ！',enemy:'たぬき',options:['きりん','あひる','こねこ']},
    {name:'ケタチ・ガイ',line:'ふむ。ここまで勝ち進んできたのか。では、私の問題はどうかな？',winLine:'お見事。私の負けだ。',enemy:'ふまん',options:['おくら','すまん','らせん']},
    {name:'ゼン・アーク',line:'私が最後の相手だ。君の答えを聞かせてもらおう。',winLine:'見事だ。君は5人全員に勝利した。',enemy:'あくま',options:['てんし','まもの','ふつう']}
  ],
  randomizer:{name:'ランダ・マイザ',line:'へえ。5人全員に勝ったんだ。じゃあ、次は僕とも遊ぼうよ。',enemy:'せんす',options:['まほう','むてき','きせき']},
  places:[
    {id:'veg',name:'八百屋',person:'ヤオさん',icon:'✿',tag:'青果',line:'いらっしゃい！ 今日は何を探してるんだい？ 言葉の勝負か。いいよ、相手になろう！',first:{enemy:'あおな',options:['もやし','めろん','たかな']},quest:{title:'自慢の果物',text:'うちのみかんより強い果物、どこかにないかねえ？',type:'higher',base:'みかん',category:'fruit'}},
    {id:'fish',name:'魚屋',person:'ウオスケ',icon:'≋',tag:'魚介',line:'らっしゃい！ 魚のことなら任せとけ。ひと勝負しようぜ！',first:{enemy:'いわし',options:['かつお','かれい','さんま']},quest:{title:'同じ強さの言葉',text:'「さかな」と同じ強さの、別の言葉を探してるんだ。魚じゃなくても構わねえ。',type:'equal',base:'さかな'}},
    {id:'animal',name:'動物小屋',person:'ミオ',icon:'♧',tag:'生き物',line:'こんにちは。動物たちに会いに来たの？ せっかくだから、言葉の勝負もしていかない？',first:null,quest:{title:'小さな挑戦者',text:'きつねより弱い動物って、どんな子がいるかな？',type:'lower',base:'きつね',category:'animal'}},
    {id:'goods',name:'雑貨屋',person:'ヨロズ',icon:'◇',tag:'日用品',line:'いらっしゃい。何でもあるよ、うちの店には。言葉の勝負？ それも取り扱ってるよ。',first:{enemy:'まくら',options:['あれい','はかり','かたな']},quest:{title:'倍の強さ',text:'この「はかり」の、ちょうど2倍の強さを持つ道具を探しているんだ。',type:'double',base:'はかり',category:'goods'}},
    {id:'print',name:'印刷所',person:'カツジ',icon:'▤',tag:'共通の二文字',line:'……言葉を作りに来たのか。二文字あれば、いろいろ作れる。試してみるか？',first:{enemy:'へいわ',options:['れいわ','かいわ','いわて']},quest:{title:'二文字の可能性',text:'「きれい」より強く、「れいわ」より弱い、「れい」を含む別の言葉を探してくれ。',type:'between',low:'きれい',high:'れいわ',pair:'れい'}}
  ],
  extra:'せいち きろく えいち きれい たんそ さんそ すいそ ほうそ ふまん すまん おくら らせん あくま てんし まもの ふつう せんす まほう むてき きせき あおな もやし めろん たかな まくら はかり かたな あれい かれい れいわ かいわ へいわ いわて きつね こねこ みかん さかな あんこ あんよ ほあん あもん あんと そあん いろん',
  bossAnswers:['あんこ','あんよ','ほあん','あもん','あんと','そあん']
};

