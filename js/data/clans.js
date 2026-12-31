// 十七の大名家。stars: 選んだときの難しさ(1やさしい〜5むずかしい)。pers: AI の性格(core/ai.js)。
// heir: 跡継ぎの候補。start: はじめの兵の厚み。trait: 家の強み(core/state.js の SG.traitMul で効く)
var SG = typeof SG !== 'undefined' ? SG : {};
SG.F = [
  { id: 'oda', n: '織田', L: '織田信長', col: '#c8361f', stars: 1, pers: 'haken', heir: ['織田信忠'], start: 1.0, trait: '鉄砲と足軽の銭が安い', open: '桶狭間に嵐が来る。うつけと笑った者どもに、天下の広さを見せてやる。' },
  { id: 'tokugawa', n: '徳川', L: '徳川家康', col: '#1f6f5c', stars: 5, pers: 'shincho', heir: ['徳川信康'], start: 0.85, trait: '大将の守りが固い', open: '長い人質の日々は終わった。焦らず、されど歩みは止めぬ。' },
  { id: 'imagawa', n: '今川', L: '今川義元', col: '#2f6fb5', stars: 2, pers: 'balance', heir: ['今川氏真'], start: 1.25, trait: '商業の実入りが多い', open: '海道一の弓取りとは、この義元のこと。京へのぼる道を掃き清めよ。' },
  { id: 'takeda', n: '武田', L: '武田信玄', col: '#7a1f3d', stars: 3, pers: 'haken', heir: ['武田勝頼', '武田信繁'], start: 1.2, trait: '騎馬が強い', open: '人は城、人は石垣、人は堀。風林火山の旗を、都に立てようぞ。' },
  { id: 'uesugi', n: '上杉', L: '上杉謙信', col: '#3f5fa8', stars: 2, pers: 'gi', heir: ['上杉景勝'], start: 1.15, trait: '士気が高い', open: '毘沙門天の加護は我にあり。乱れた世に、義の一文字を示さん。' },
  { id: 'hojo', n: '北条', L: '北条氏康', col: '#d08a1d', stars: 2, pers: 'shincho', heir: ['北条氏政'], start: 1.25, trait: '籠城に強い', open: '禄寿応穏。民の暮らしを守りきった者が、最後に笑うのだ。' },
  { id: 'saito', n: '斎藤', L: '斎藤義龍', col: '#7d7a1e', stars: 3, pers: 'balance', heir: ['斎藤龍興'], start: 1.0, trait: '長槍の足軽が強い', open: '父を超えてこその美濃の主。稲葉山からは、すべての国が見える。' },
  { id: 'azai', n: '浅井', L: '浅井長政', col: '#4d6172', stars: 1, pers: 'gi', heir: ['浅井久政'], start: 0.95, trait: '士気が高い', open: '湖北の若鷹、いま羽ばたく。古いしがらみは、この手で断つ。' },
  { id: 'asakura', n: '朝倉', L: '朝倉義景', col: '#5a7d3a', stars: 4, pers: 'hiyori', heir: ['朝倉景健'], start: 1.05, trait: '商業の実入りが多い', open: '一乗谷の花は今年も美しい。……だが、花見ばかりもしておれぬか。' },
  { id: 'honganji', n: '本願寺', L: '本願寺顕如', col: '#8a5fb0', stars: 4, pers: 'hametsu', heir: ['本願寺教如'], start: 1.2, trait: '足軽の銭が安く、民が離れにくい', open: '進めば極楽、退けば地獄。門徒の念仏は、地を揺らす。' },
  { id: 'hatakeyama', n: '畠山', L: '畠山義綱', col: '#7b8a8c', stars: 5, pers: 'hiyori', heir: ['畠山義慶'], start: 0.7, trait: '籠城に強い', open: '重臣どもに侮られ、能登の片隅で終わるものか。' },
  { id: 'anegakoji', n: '姉小路', L: '姉小路良頼', col: '#8a5a33', stars: 5, pers: 'shincho', heir: ['姉小路頼綱'], start: 0.65, trait: '山の国を攻められにくい', open: '飛騨の山は深い。大国どもが争ううちに、谷を抜けてみせよう。' },
  { id: 'momochi', n: '百地', L: '百地丹波', col: '#38424f', stars: 4, pers: 'hiyori', heir: ['藤林長門守'], start: 0.6, trait: '計略がよく決まる', open: '影に主はおらぬ。されど今宵より、影が天下を狙う。' },
  { id: 'kitabatake', n: '北畠', L: '北畠具教', col: '#2f9aa0', stars: 4, pers: 'balance', heir: ['北畠具房'], start: 0.85, trait: '商業の実入りが多い', open: '塚原卜伝より授かりし一の太刀、伊勢の国司の剣を見せん。' },
  { id: 'tsutsui', n: '筒井', L: '筒井順慶', col: '#9a4f8f', stars: 3, pers: 'hiyori', heir: ['筒井順国'], start: 0.8, trait: '籠城に強い', open: '幼き日に城を追われた。大和は、だれにも渡さぬ。' },
  { id: 'ashikaga', n: '足利', L: '足利義輝', col: '#b89422', stars: 3, pers: 'balance', heir: ['足利義昭'], start: 0.75, trait: '外交がまとまりやすい', open: '将軍とは名ばかりの世を、この剣で斬りひらく。' },
  { id: 'miyoshi', n: '三好', L: '三好長慶', col: '#2c7a3f', stars: 1, pers: 'hametsu', heir: ['三好義継', '三好長逸'], start: 0.85, trait: '鉄砲と足軽の銭が安い', open: '畿内はすでに三好のもの。残るは、諸国に知らしめることのみ。' }
];
SG.F.forEach(function (f, i) { f.i = i; });
SG.fid = function (id) { return SG.F.findIndex(function (f) { return f.id === id; }); };
