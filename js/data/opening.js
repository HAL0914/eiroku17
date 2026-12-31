// オープニングの動画。H.264 の mp4(iPhoneでも動く形)。vol は、ゲームの曲と大きさをそろえる倍率
// null にすると、動画なしですぐにメニューが出る。住所の終わりに #menu を付けても、動画を飛ばせる
var SG = typeof SG !== 'undefined' ? SG : {};
// エンディングは、天下統一と、天下人として幕を下ろしたときだけ。end は、動画の後に結果の画面の背景にする、最後の空の絵
SG.OPENING = { src: 'video/opening.mp4', poster: 'img/op_poster.webp', vol: .7 };
SG.ENDING = { src: 'video/ending.mp4', poster: 'img/ed_poster.webp', vol: .65, end: 'img/ed_end.webp', on: ['unify', 'tenka'] };
