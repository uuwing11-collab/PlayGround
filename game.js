const allCards=[
 {name:'灰影の騎士',kind:'MONSTER',atk:1800,def:1200,text:'影を纏う孤高の騎士。'},
 {name:'白銀の竜',kind:'MONSTER',atk:2200,def:1700,text:'古代の銀竜。攻撃力が高い。'},
 {name:'黒檀の狼',kind:'MONSTER',atk:1400,def:800,text:'闇に潜む狩人。'},
 {name:'時計塔の守護者',kind:'MONSTER',atk:1000,def:2100,text:'時間を守る石造の守護者。'},
 {name:'死鉄の兵',kind:'MONSTER',atk:1600,def:1400,text:'錆びた鎧をまとった戦士。'},
 {name:'月光の剣士',kind:'MONSTER',atk:1900,def:1300,text:'月明かりを帯びた剣士。'},
 {name:'黒曜の巨像',kind:'MONSTER',atk:2400,def:2000,text:'山を裂く巨大な石像。'},
 {name:'霧の鳥獣',kind:'MONSTER',atk:1200,def:900,text:'霧から現れる謎の生物。'},
 {name:'増幅の印',kind:'SPELL',atk:500,def:0,text:'選択したモンスターの攻撃力を+500する。'},
 {name:'集中の儀式',kind:'SPELL',atk:700,def:0,text:'選択したモンスターの攻撃力を+700する。'}
];
let state;
const $=s=>document.querySelector(s);

function shuffle(a){return [...a].sort(()=>Math.random()-0.5)}
function newGame(){
 const deck=shuffle(Array.from({length:20},()=>({...allCards[Math.floor(Math.random()*allCards.length)],uid:crypto.randomUUID?.()||Math.random()})));
 const enemy=shuffle(Array.from({length:12},()=>({...allCards[Math.floor(Math.random()*8)],uid:crypto.randomUUID?.()||Math.random()})));
 state={playerLife:8000,enemyLife:8000,deck,enemyDeck:enemy,hand:deck.splice(0,5),enemyHand:enemy.splice(0,5),playerBoard:[null,null,null],enemyBoard:[null,null,null],playerGrave:[],enemyGrave:[],turn:1,phase:'MAIN',selected:null,gameOver:false};
 render();
}
function cardHtml(c,owner='player',zoneIndex=null){
 if(!c)return '';
 const bonus=c.bonus||0;
 return `<div class="card ${state.selected?.uid===c.uid?'selected':''}" data-card="${c.uid}" data-owner="${owner}" ${zoneIndex!==null?`data-zone="${zoneIndex}"`:''}>
 <div class="kind"><b>${c.kind==='SPELL'?'魔':'モ'}</b><span>${c.kind}</span></div><h3>${c.name}</h3><p class="text">${c.text}</p><div class="power">${c.kind==='MONSTER'?c.atk+bonus:'MAGIC'} / ${c.def||'—'}</div></div>`;
}
function render(){
 $('#playerLife').textContent=state.playerLife; $('#enemyLife').textContent=state.enemyLife;
 $('#deckCount').textContent=state.deck.length; $('#handCount').textContent=state.hand.length;
 $('#enemyExtra').textContent=state.enemyDeck.length; $('#playerGrave').textContent=state.playerGrave.length; $('#enemyGrave').textContent=state.enemyGrave.length;
 $('#turnCount').textContent=`TURN ${String(state.turn).padStart(2,'0')}`; $('#phaseName').textContent=state.phase==='MAIN'?'MAIN 1':'BATTLE';
 $('#enemyHand').innerHTML=state.enemyHand.map(()=>'<div class="mini-card"></div>').join('');
 $('#playerHand').innerHTML=state.hand.map(c=>cardHtml(c)).join('');
 [0,1,2].forEach(i=>{const z=$(`.player-board [data-zone="player${i+1}"]`);z.innerHTML=state.playerBoard[i]?cardHtml(state.playerBoard[i],'player',i):'';z.className='zone-slot '+(state.playerBoard[i]?'':'empty');});
 [0,1,2].forEach(i=>{const z=$(`.enemy-board [data-zone="enemy${i+1}"]`);z.innerHTML=state.enemyBoard[i]?cardHtml(state.enemyBoard[i],'enemy',i):'<span>S</span>';z.className='zone-slot '+(state.enemyBoard[i]?'':'empty');});
 $('#summonBtn').disabled=!state.selected || state.gameOver || state.phase!=='MAIN';
 $('#summonBtn').textContent=state.selected?.kind==='SPELL'?'発動':'召喚する';
 $('#attackBtn').disabled=!state.selected || state.selected.kind!=='MONSTER' || state.gameOver || state.phase!=='MAIN';
}
function log(t){$('#battleLog').textContent=t}
function summonOrActivate(card){
 if(card.kind==='SPELL'){if(!state.playerBoard.some(Boolean)){log('魔法カードには召喚済みモンスターが必要です。');return}state.selected={...card};log('強化するモンスターを選択してください。');render();return}
 const free=state.playerBoard.findIndex(c=>!c); if(free<0){log('モンスターゾーンが満杯です。');return}
 state.playerBoard[free]={...card,bonus:0,canAttack:true,uid:card.uid}; state.hand=state.hand.filter(c=>c.uid!==card.uid);state.selected=null;log(`${card.name} を召喚した。`);render();
}
function setCardClicks(){
 $('#playerHand').onclick=e=>{const el=e.target.closest('.card');if(!el)return;const c=state.hand.find(x=>x.uid===el.dataset.card);if(!c)return;state.selected=c;render();};
 $('#playerBoard').onclick=e=>{const el=e.target.closest('.card');if(!el)return;const idx=Number(el.dataset.zone);const c=state.playerBoard[idx];if(state.selected?.kind==='SPELL'&&c){c.bonus=(c.bonus||0)+state.selected.atk;state.hand=state.hand.filter(x=>x.uid!==state.selected.uid);log(`${c.name} の攻撃力が一時的に上昇した。`);state.selected=null;render();}else if(c){state.selected=c;render()}};
}
function attack(){
 if(!state.selected)return;
 const index=state.playerBoard.findIndex(c=>c?.uid===state.selected.uid);if(index<0)return;
 const attacker={...state.playerBoard[index]};
 if(!attacker.canAttack){log('このターンは攻撃できません。');return}
 attacker.canAttack=false;
 const target=state.enemyBoard[index]||state.enemyBoard.find(Boolean);
 if(target){const ai={...target};const a=attacker.atk+(attacker.bonus||0),b=ai.atk+(ai.bonus||0);if(a>b){const idx=state.enemyBoard.findIndex(c=>c?.uid===ai.uid);state.enemyBoard[idx]=null;state.enemyGrave.push(ai);state.enemyLife-=a-b;log(`${attacker.name} が勝利。相手に${a-b}ダメージ！`)}else if(a<b){state.playerBoard[index]=null;state.playerGrave.push(attacker);state.playerLife-=b-a;log(`${attacker.name} は破壊され、${b-a}ダメージを受けた。`)}else{const idx=state.enemyBoard.findIndex(c=>c?.uid===ai.uid);state.enemyBoard[idx]=null;state.playerBoard[index]=null;state.enemyGrave.push(ai);state.playerGrave.push(attacker);log('互角。両モンスターは破壊された。')}}
 else{const dmg=attacker.atk+(attacker.bonus||0);state.enemyLife-=dmg;log(`ダイレクトアタック！${dmg}ダメージ！`)}
 state.selected=null;render();checkGame();
}
function enemyTurn(){
 if(state.gameOver)return;
 state.phase='ENEMY';render();setTimeout(()=>{
 const alive=state.enemyBoard.filter(Boolean);
 if(alive.length<2&&state.enemyDeck.length){const c=state.enemyDeck.shift();const free=state.enemyBoard.findIndex(x=>!x);if(free>=0)state.enemyBoard[free]={...c,bonus:0,canAttack:true,uid:c.uid||Math.random()};}
 const enemies=state.enemyBoard.filter(Boolean);const pIndex=state.playerBoard.findIndex(Boolean);
 if(enemies.length){const ai=shuffle(enemies)[0];const targetIndex=state.playerBoard.findIndex(c=>c?.uid!==undefined);if(targetIndex>=0){const target=state.playerBoard[targetIndex];if(ai.atk>target.atk){state.playerBoard[targetIndex]=null;state.playerGrave.push(target);const dmg=ai.atk-target.atk;state.playerLife-=dmg;log(`相手のターン：${ai.name} が攻撃し${dmg}ダメージ！`)}else if(ai.atk<target.atk){const idx=state.enemyBoard.findIndex(c=>c?.uid===ai.uid);if(idx>=0){state.enemyBoard[idx]=null;state.enemyGrave.push(ai)}state.enemyLife-=target.atk-ai.atk;log(`相手の${ai.name} は破壊された。`)}else{const idx=state.enemyBoard.findIndex(c=>c?.uid===ai.uid);state.enemyBoard[idx]=null;state.playerBoard[targetIndex]=null;state.enemyGrave.push(ai);state.playerGrave.push(target);log('相手ターン：互角で両モンスターが破壊された。')}}else{const dmg=ai.atk;state.playerLife-=dmg;log(`相手ターン：ダイレクトアタック！${dmg}ダメージ！`)}}
 else log('相手はモンスターを召喚した。');
 if(state.deck.length&&state.hand.length<7){state.hand.push(state.deck.shift())}
 if(state.enemyDeck.length&&state.enemyHand.length<7){state.enemyHand.push(state.enemyDeck.shift())}
 if(!state.gameOver){state.turn++;state.phase='MAIN';state.playerBoard.forEach(c=>{if(c)c.canAttack=true});state.enemyBoard.forEach(c=>{if(c)c.canAttack=true});state.phase='MAIN';state.selected=null;log('あなたのターン。');render();checkGame()}
 },850)
}
function checkGame(){if(state.enemyLife<=0){state.enemyLife=0;state.gameOver=true;log('勝利！ デュエルに勝利した。');$('#summonBtn').textContent='もう一度';$('#summonBtn').disabled=false;render()}else if(state.playerLife<=0){state.playerLife=0;state.gameOver=true;log('敗北。デュエルに負けた。');$('#summonBtn').textContent='もう一度';$('#summonBtn').disabled=false;render()}}

$('#summonBtn').onclick=()=>{if(state.gameOver){newGame();return}if(state.selected)summonOrActivate(state.selected)};
$('#attackBtn').onclick=()=>{if(state.selected?.kind==='MONSTER')attack()};
$('#endBtn').onclick=()=>{if(state.gameOver)return;state.phase='ENEMY';log('相手ターン…');render();enemyTurn()};
$('#helpBtn').onclick=()=>$('#modal').classList.remove('hidden');$('#closeModal').onclick=()=>$('#modal').classList.add('hidden');$('#modal').onclick=e=>{if(e.target===e.currentTarget)e.currentTarget.classList.add('hidden')};
newGame();setCardClicks();
