const $ = s => document.querySelector(s);
const monsters = [
  ['灰色の騎士','GUARDIAN','戦士族',1800,1200],['無貌の密偵','SPECTER','魔法使い族',1400,900],['鉄壁の番人','BULWARK','戦士族',1600,1900],
  ['沈黙の炎鳥','ASHEN BIRD','鳥獣族',1700,1000],['虚数の甲虫','NULL BUG','昆虫族',1100,1500],['白眼の狼','WHITE WOLF','獣族',1500,1200],
  ['終末の騎兵','RIDER','アンデット族',1900,1100],['石碑の守護者','MONOLITH','岩石族',2000,1600]
];
const spells = [
  ['黒の封印','魔法','自分のモンスターの攻撃力を500アップする。'],['雷の裁き','魔法','相手に700ダメージを与える。'],['静寂の帳','魔法','相手フィールドのモンスターを500ダウンさせる。'],['銀の円環','魔法','デッキからカードを1枚ドローする。']
];
const traps=[['反射の壁','罠','相手モンスターの攻撃を無効にする。'],['虚無の鋼鉄','罠','攻撃中のモンスターを破壊する。']];
function makeCard(i,name,kind,sub,atk,def){return {id:i++,name,kind,sub,atk,def,baseAtk:atk||0,faceUp:true,attacked:false}}
function buildDeck(){let d=[],id=1;for(let i=0;i<18;i++){let m=monsters[i%monsters.length];d.push(makeCard(id++,m[0],m[1],m[2],m[3],m[4]))}for(let i=18;i<25;i++){let s=spells[(i-18)%spells.length];d.push(makeCard(id++,s[0],'魔法',s[1],null,null))}for(let i=25;i<30;i++){let t=traps[(i-25)%traps.length];d.push(makeCard(id++,t[0],'罠',t[2],null,null))}return d.sort(()=>Math.random()-0.5)}
const state={turn:1,phase:'main',player:{lp:8000,deck:[],hand:[],field:[],grave:[]},enemy:{lp:8000,deck:[],hand:[],field:[],grave:[]},selected:null,enemySelected:null,summoned:false};

function draw(side,n=1){for(let i=0;i<n&&side.deck.length;i++)side.hand.push(side.deck.pop())}
function init(){state.player.deck=buildDeck();state.enemy.deck=buildDeck();state.player.lp=state.enemy.lp=8000;state.player.hand=[];state.enemy.hand=[];state.player.field=[];state.enemy.field=[];state.player.grave=[];state.enemy.grave=[];state.turn=1;state.phase='main';state.summoned=false;draw(state.player,5);draw(state.enemy,5);$('#modal').classList.add('hidden');render();log('接続完了。決闘を開始する。')}

function cardHTML(c,hidden=false){if(hidden)return '<div class="card hand-card card-back"></div>';if(c.kind==='魔法'||c.kind==='罠')return `<div class="card hand-card" data-id="${c.id}"><div class="card-top"><span>${c.kind}</span><span>□</span></div><div class="card-name">${c.name}</div><div class="card-kind">${c.sub}</div></div>`;return `<div class="card hand-card" data-id="${c.id}"><div class="card-top"><span>${c.sub}</span><span>◼</span></div><div class="card-name">${c.name}</div><div class="card-kind">ATK ${c.atk}</div></div>`}
function fieldHTML(c,hidden=false){if(hidden)return '<div class="card field-card back-card"></div>';if(c.kind==='魔法'||c.kind==='罠')return `<div class="card field-card" data-id="${c.id}"><div class="card-top"><span>${c.kind}</span><span>□</span></div><div class="card-name">${c.name}</div><div class="card-kind">${c.sub}</div></div>`;return `<div class="card field-card" data-id="${c.id}"><div class="card-top"><span>${c.sub}</span><span>◼</span></div><div class="card-name">${c.name}</div><div class="card-atk">ATK ${c.atk}</div></div>`}
function render(){
  $('#enemyLp').textContent=state.enemy.lp;$('#playerLp').textContent=state.player.lp;
  $('#enemyLife').style.width=(state.enemy.lp/8000*100)+'%';$('#playerLife').style.width=(state.player.lp/8000*100)+'%';
  $('#enemyHand').innerHTML=state.enemy.hand.map(()=>'<div class="card hand-card card-back"></div>').join('');
  $('#playerHand').innerHTML=state.player.hand.map(c=>cardHTML(c,false)).join('');
  $('#enemyField').innerHTML=state.enemy.field.map(c=>fieldHTML(c,!c.faceUp)).join('');
  $('#playerField').innerHTML=state.player.field.map(c=>fieldHTML(c,!c.faceUp)).join('');
  $('#enemyGrave').textContent=state.enemy.grave.length;$('#playerGrave').textContent=state.player.grave.length;
  $('#deckCount').textContent=state.player.deck.length;$('#turnLabel').textContent=`TURN ${String(state.turn).padStart(2,'0')}`;
  $('#phaseLabel').textContent=state.phase==='main'?'メインフェイズ 1':'バトルフェイズ';
  document.queryAll?.();
  document.querySelectorAll('#playerHand .card').forEach(el=>el.onclick=()=>selectHand(+el.dataset.id));
  document.querySelectorAll('#playerField .card').forEach(el=>el.onclick=()=>selectField(+el.dataset.id));
  updateButtons();
}
function selectHand(id){if(state.phase!=='main'||state.turn%2===0)return;state.selected=state.player.hand.find(c=>c.id===id);render();$('#battleText').textContent=state.selected.name;$('#battleCode').textContent='/// CARD SELECTED ///';}
function selectField(id){if(state.phase!=='battle')return;state.enemySelected=state.player.field.find(c=>c.id===id);render();$('#battleText').textContent=(state.enemySelected?.name||'カード')+' を選択';$('#battleCode').textContent='/// ATTACKER LOCKED ///';}
function updateButtons(){const sel=state.selected;$('#summonBtn').disabled=!(sel&&state.phase==='main'&&!state.summoned);$('#attackBtn').disabled=!(state.phase==='battle'&&state.enemySelected&&!state.enemySelected.attacked);}
function log(t){$('#log').innerHTML=`<span>${String(state.turn).padStart(2,'0')}</span><p>${t}</p>`}

$('#summonBtn').onclick=()=>{const c=state.selected;if(!c)return;if(c.kind==='魔法'||c.kind==='罠')playMagic(c);else summon(c)};
function summon(c){if(state.player.field.length>=5)return log('モンスターゾーンが満杯です。');state.player.hand=state.player.hand.filter(x=>x.id!==c.id);c.faceUp=true;c.attacked=false;state.player.field.push(c);state.summoned=true;state.selected=null;$('#battleText').textContent=c.name+' を召喚';$('#battleCode').textContent='/// NORMAL SUMMON ///';log(c.name+' を召喚した。');render()}
function playMagic(c){if(c.kind==='罠')setTrap(c);else{state.player.hand=state.player.hand.filter(x=>x.id!==c.id);if(c.name==='黒の封印'){const target=state.player.field[0];if(target)target.atk+=500;log('黒の封印発動。攻撃力が500アップした。')}else if(c.name==='雷の裁き'){damage(state.enemy,700);log('雷の裁き発動。相手に700ダメージ。')}else if(c.name==='静寂の帳'){state.enemy.field.forEach(m=>m.atk=Math.max(0,m.atk-500));log('静寂の帳発動。相手モンスターの攻撃力を500ダウン。')}else if(c.name==='銀の円環'){draw(state.player,1);log('銀の円環発動。カードを1枚ドロー。')}state.player.grave.push(c);state.selected=null;checkEnd();render()}}
function setTrap(c){if(state.player.field.length>=5)return log('ゾーンが満杯です。');state.player.hand=state.player.hand.filter(x=>x.id!==c.id);c.faceUp=false;state.player.field.push(c);state.summoned=true;state.selected=null;log(c.name+' をセットした。');render()}

$('#attackBtn').onclick=()=>attack(state.enemySelected);
function attack(attacker){if(!attacker||attacker.attacked||state.phase!=='battle')return;
  const targets=state.enemy.field.filter(c=>c.kind!=='魔法'&&c.kind==='罠'||c.kind!=='魔法'&&c.kind!=='罠'&&c.kind);
  let defender=targets.sort((a,b)=>a.atk-b.atk)[0];
  for(const trap of state.enemy.field.filter(c=>c.kind==='罠'&&!c.faceUp)){trap.faceUp=true;state.enemy.field=state.enemy.field.filter(x=>x.id!==trap.id);state.enemy.grave.push(trap);$('#battleText').textContent='罠発動：反射の壁';$('#battleCode').textContent='/// COUNTER TRAP ///';attacker.attacked=true;damage(state.player,600);log('相手の罠が攻撃を無効にした。自分が600ダメージ。');render();checkEnd();return}
  attacker.attacked=true;
  if(!defender){damage(state.enemy,attacker.atk);$('#battleText').textContent='DIRECT ATTACK';$('#battleCode').textContent=`/// ${attacker.atk} DAMAGE ///`;log(attacker.name+' が直接攻撃。'+attacker.atk+'ダメージ。')}
  else if(attacker.atk>defender.atk){damage(state.enemy,attacker.atk-defender.atk);state.enemy.field=state.enemy.field.filter(c=>c.id!==defender.id);state.enemy.grave.push(defender);$('#battleText').textContent='ATTACK SUCCESS';$('#battleCode').textContent=`/// ${attacker.atk-defender.atk} DAMAGE ///`;log(attacker.name+' が'+defender.name+'を破壊した。')}
  else if(attacker.atk<defender.atk){damage(state.player,defender.atk-attacker.atk);state.player.field=state.player.field.filter(c=>c.id!==attacker.id);state.player.grave.push(attacker);$('#battleText').textContent='ATTACK FAILED';$('#battleCode').textContent=`/// ${defender.atk-attacker.atk} DAMAGE ///`;log(defender.name+' が'+attacker.name+'を破壊した。')}
  else {state.player.field=state.player.field.filter(c=>c.id!==attacker.id);state.enemy.field=state.enemy.field.filter(c=>c.id!==defender.id);state.player.grave.push(attacker);state.enemy.grave.push(defender);$('#battleText').textContent='DOUBLE BREAK';$('#battleCode').textContent='/// NO DAMAGE ///';log('同じ攻撃力のモンスター同士が破壊された。')}
  state.enemySelected=null;render();checkEnd();
}
function damage(side,n){side.lp=Math.max(0,side.lp-n)}

$('#phaseBtn').onclick=()=>{if(state.phase==='main'){state.phase='battle';$('#phaseBtnText').textContent='ターン終了';$('#battleText').textContent='攻撃モンスターを選択';$('#battleCode').textContent='/// BATTLE PHASE ///';log('バトルフェイズへ。');render()}else endPlayerTurn()};
function endPlayerTurn(){state.phase='enemy';$('#phaseBtnText').textContent='処理中';$('#phaseBtn').disabled=true;state.enemy.field.forEach(c=>c.attacked=false);log('相手ターン。');render();setTimeout(enemyTurn,700)}
function enemyTurn(){if(state.enemy.field.length<5){const monster=state.enemy.hand.find(c=>c.kind!=='魔法'&&c.kind!=='罠');if(monster){state.enemy.hand=state.enemy.hand.filter(c=>c.id!==monster.id);monster.faceUp=true;state.enemy.field.push(monster);log('相手が'+monster.name+'を召喚した。')}}else {const spell=state.enemy.hand.find(c=>c.kind==='魔法');if(spell){state.enemy.hand=state.enemy.hand.filter(c=>c.id!==spell.id);state.enemy.grave.push(spell)}}render();setTimeout(enemyAttack,650)}
function enemyAttack(){let attackers=[...state.enemy.field].filter(c=>c.kind!=='魔法'&&c.kind!=='罠');let i=0;function attackNext(){if(i>=attackers.length||state.player.lp<=0||state.enemy.lp<=0)return finishEnemyTurn();let atk=attackers[i++];setTimeout(()=>{
  for(const trap of state.player.field.filter(c=>c.kind==='罠'&&!c.faceUp)){trap.faceUp=true;state.player.field=state.player.field.filter(x=>x.id!==trap.id);state.player.grave.push(trap);$('#battleText').textContent='罠発動：'+trap.name;damage(state.enemy,600);render();checkEnd();setTimeout(attackNext,700);return}
  let target=[...state.player.field].filter(c=>c.kind!=='魔法'&&c.kind!=='罠').sort((a,b)=>a.atk-b.atk)[0];if(!target){damage(state.player,atk.atk);log('相手の'+atk.name+'が直接攻撃。'+atk.atk+'ダメージ。')}else if(atk.atk>target.atk){damage(state.player,atk.atk-target.atk);state.player.field=state.player.field.filter(c=>c.id!==target.id);state.player.grave.push(target);log('相手の'+atk.name+'が'+target.name+'を破壊した。')}else if(atk.atk<target.atk){damage(state.enemy,target.atk-atk.atk);state.enemy.field=state.enemy.field.filter(c=>c.id!==atk.id);state.enemy.grave.push(atk);log(target.name+'が相手の'+atk.name+'を破壊した。')}else{state.enemy.field=state.enemy.field.filter(c=>c.id!==atk.id);state.player.field=state.player.field.filter(c=>c.id!==target.id);state.enemy.grave.push(atk);state.player.grave.push(target)}render();checkEnd();setTimeout(attackNext,700)},650)}attackNext()}
function finishEnemyTurn(){if(checkEnd())return;state.turn++;state.phase='main';state.summoned=false;state.enemy.field.forEach(c=>c.attacked=false);draw(state.player,1);state.player.field.forEach(c=>c.attacked=false);$('#phaseBtn').disabled=false;$('#phaseBtnText').textContent='ターン終了';$('#battleText').textContent='次のターン開始';$('#battleCode').textContent='/// MAIN PHASE 1 ///';log('ターン'+state.turn+'。メインフェイズ。');render()}
function checkEnd(){if(state.enemy.lp<=0||state.player.lp<=0){showResult(state.enemy.lp<=0);return true}return false}
function showResult(win){$('#modal').classList.remove('hidden');$('#resultTitle').textContent=win?'勝利':'敗北';$('#resultText').textContent=win?'相手のライフポイントがゼロになった。':'ライフポイントがゼロになった。';$('#battleText').textContent=win?'VICTORY':'DEFEAT';$('#battleCode').textContent='/// DUEL ENDED ///'}
$('#restartBtn').onclick=init;init();
