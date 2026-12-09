const $ = s => document.querySelector(s);
const zoneLabels=['モンスターゾーン','モンスターゾーン','モンスターゾーン','モンスターゾーン','モンスターゾーン'];
const cards=[
 {id:'darkmage',name:'黒魔道士',type:'monster',level:7,atk:2500,def:2100,text:'闇属性の伝説的魔術師。\nその杖先に秘めた力は、全てを焼き尽くす。',art:'mage'},
 {id:'dragoon',name:'蒼眼の銀龍',type:'monster',level:8,atk:3000,def:2500,text:'古き契約を守りし龍。\nこのカードは一度の戦闘では破壊されない。',art:'dragon'},
 {id:'knight',name:'黒の騎士',type:'monster',level:4,atk:1800,def:1700,text:'召喚成功時、相手は手札を1枚捨てる。',art:'knight'},
 {id:'assassin',name:'影縫いの刺客',type:'monster',level:3,atk:1200,def:1000,text:'相手モンスターに直接攻撃できる。',art:'assassin'},
 {id:'beast',name:'鉄壁の獣',type:'monster',level:5,atk:1500,def:2300,text:'守備表示で表側表示になったターンは、効果では破壊されない。',art:'beast'},
 {id:'priest',name:'灰の祭司',type:'monster',level:2,atk:900,def:700,text:'召喚時、自分LPを300回復する。',art:'priest'},
 {id:'golem',name:'石像の巨人',type:'monster',level:6,atk:2100,def:2800,text:'守備力が高く、前線を守る重装モンスター。',art:'golem'},
 {id:'wisp',name:'闇の精霊',type:'monster',level:1,atk:500,def:500,text:'フィールドに出たターン、相手に200ダメージ。',art:'wisp'},
 {id:'raid',name:'黒騎士の突撃',type:'magic',text:'自分フィールドのモンスターを攻撃表示にし、各々1000ATKアップ。ターン終了時元に戻る。',art:'raid'},
 {id:'mirror',name:'黒鏡の結界',type:'trap',text:'相手の攻撃を無効にする。相手に500ダメージ。',art:'mirror'},
 {id:'darkhole',name:'闇の穴',type:'magic',text:'フィールドのモンスターを全て破壊する。',art:'darkhole'},
 {id:'charge',name:'夜明けの祈り',type:'magic',text:'自分LPを1000回復する。',art:'charge'}
];
let state;
function cloneDeck(){let d=[];for(let i=0;i<16;i++){let c=cards[i%cards.length];d.push({...c,uid:c.id+'-'+i,atkBase:c.atk||0,defBase:c.def||0,position:'attack',set:false,wasSummoned:false});}return d.sort(()=>Math.random-.5)}
function init(){
 state={playerLp:4000,enemyLp:4000,turn:1,side:'player',phase:'main1',playerDeck:cloneDeck(),enemyDeck:cloneDeck(),playerHand:[],enemyHand:[],playerField:[null,null,null,null,null],enemyField:[null,null,null,null,null],selected:null,playerSummoned:false,enemySummoned:false,playerAttacks:new Set(),log:[]};
 for(let i=0;i<5;i++)draw('player');for(let i=0;i<5;i++)draw('enemy');
 render();addLog('決闘開始。自分のターン。');
}
function draw(side){let deck=side==='player'?state.playerDeck:state.enemyDeck,hand=side==='player'?state.playerHand:state.enemyHand;if(deck.length)hand.push(deck.shift())}
function addLog(t){state.log.unshift(t);$('#log').innerHTML='<span>'+state.log[0]+'</span>'}
function cardEl(c,opts={}){let div=document.createElement('div');div.className='card '+(c.type||'');if(opts.back)return div.outerHTML;let level=c.type==='monster'?`★${c.level}`:'';
 div.innerHTML=`<div class="card-name">${c.name}</div><div class="card-level">${level}</div><div class="card-art"></div><div class="card-text">${c.text||''}</div>${c.type==='monster'?`<div class="card-stats">${c.atk}/${c.def}</div>`:''}`;
 div.dataset.uid=c.uid;if(opts.zone)div.classList.toggle('defense',c.position==='defense');if(opts.selected)div.classList.add('selected');return div.outerHTML}
function render(){
 $('#playerLp').textContent=state.playerLp;$('#enemyLp').textContent=state.enemyLp;
 $('#enemyLp').parentElement.onclick=()=>{if(attackerIndex!=null&&state.phase==='battle')attackTarget(-1)};$('#turnLabel').textContent=`ターン ${state.turn}`;$('#turnOwner').textContent=state.side==='player'?'自分ターン':'相手ターン';
 const phases=['ドロー','メイン','バトル','メイン','エンド'];$('#phaseTrack').innerHTML=phases.map((p,i)=>`<div class="phase-chip ${((state.phase==='main1'||state.phase==='main2')&&i===1)||state.phase===(['draw','main1','battle','main2','end'][i])?'active':''}">${p}</div>`).join('');
 $('#playerHand').innerHTML=state.playerHand.map(c=>cardEl(c)).join('');
 $('#enemyHand').innerHTML=state.enemyHand.map(()=>'<div class="card-back"></div>').join('');
 for(let row of ['player','enemy']){let el=$('#'+row+'Row'),field=state[row+'Field'];el.innerHTML='';for(let i=0;i<5;i++){let z=document.createElement('div');z.className='card-zone';z.dataset.side=row;z.dataset.i=i;let c=field[i];if(c)z.innerHTML=cardEl(c,{zone:true});else z.setAttribute('title',zoneLabels[i]);el.appendChild(z)}}
 bindCards();updateButtons();
}
function bindCards(){
 document.querySelectorAll('#playerHand .card').forEach(el=>el.onclick=()=>selectHand(el.dataset.uid));
 document.querySelectorAll('#enemyField .card, #playerField .card').forEach(el=>el.onclick=()=>selectZone(el.closest('.card-zone')));
 document.querySelectorAll('.card-zone').forEach(z=>z.onclick=()=>clickZone(z));
}
function selectHand(uid){if(state.side!='player'||(state.phase!='main1'&&state.phase!='main2'))return;let c=state.playerHand.find(x=>x.uid===uid);if(!c)return;state.selected=c.uid;addLog(`${c.name}を選択。配置先を選んでください。`);render();
 if(c.type==='monster')document.querySelectorAll('.player-row .card-zone').forEach(z=>z.classList.toggle('valid',!state.playerField[+z.dataset.i]));else document.querySelectorAll('.player-row .card-zone').forEach(z=>z.classList.toggle('valid',true));}
function clickZone(z){let side=z.dataset.side,i=+z.dataset.i,c=state.selected?state.playerHand.find(x=>x.uid===state.selected):null;
 if(side==='player'&&c&&state.selected){if(c.type==='monster'){if(state.playerField[i]||state.playerSummoned)return;if(state.phase!='main1'&&state.phase!='main2')return;state.playerField[i]={...c,position:'attack',set:false,wasSummoned:true};state.playerHand=state.playerHand.filter(x=>x.uid!=c.uid);state.playerSummoned=true;state.selected=null;addLog(`${c.name}を通常召喚。`);if(c.id==='priest')state.playerLp+=300;if(c.id==='wisp')state.enemyLp-=200}else playSpell(c,i);render();return}
 if(state.phase==='battle'&&state.side==='player'){let card=state.playerField[i];if(card&&side==='player')selectAttacker(i);else if(card&&side==='enemy')attackTarget(i)}
}
function playSpell(c,i){if(c.id==='charge'){state.playerLp=Math.min(4000,state.playerLp+1000);addLog('夜明けの祈り：LPが回復した。')}else if(c.id==='darkhole'){state.playerField=state.playerField.map(()=>null);state.enemyField=state.enemyField.map(()=>null);addLog('闇の穴：フィールドのモンスターを破壊。')}else if(c.id==='raid'){state.playerField.forEach(x=>{if(x)x.atk+=1000});addLog('黒騎士の突撃：モンスターのATKが上昇。')}else{let card={...c,position:'faceup',set:false};state.playerField[i]=card;addLog(`${c.name}をセット。`);state.playerHand=state.playerHand.filter(x=>x.uid!=c.uid);state.selected=null;render();return}state.playerHand=state.playerHand.filter(x=>x.uid!=c.uid);state.selected=null}
function selectZone(z){if(state.phase!='battle'||state.side!='player')return;let i=+z.dataset.i,side=z.dataset.side;if(side==='player')selectAttacker(i)}
let attackerIndex=null;
function selectAttacker(i){let c=state.playerField[i];if(!c||c.type!='monster'||state.playerAttacks.has(i)||c.position=='defense')return;attackerIndex=i;state.selected='attack-'+i;addLog(`${c.name}が攻撃対象を選択中。相手モンスターを選ぶか、直接攻撃。`);document.querySelectorAll('#enemyRow .card-zone').forEach(z=>z.classList.toggle('valid',!!state.enemyField[+z.dataset.i]));render()}
function attackTarget(i){if(attackerIndex==null)return;let a=state.playerField[attackerIndex];let d=i>=0?state.enemyField[i]:null;if(d){resolveAttack(attackerIndex,i,d)}else{state.enemyLp-=a.atk;addLog(`${a.name}が直接攻撃！ ${a.atk}ダメージ。`);state.playerAttacks.add(attackerIndex)}attackerIndex=null;state.selected=null;render();checkWin()}
function resolveAttack(ai,ei,d){let a=state.playerField[ai];if(d.position==='defense'){let dmg=a.atk-d.def;if(dmg>0){state.enemyField[ei]=null;addLog(`${a.name}が守備表示の${d.name}を破壊。`)}else if(dmg<0){state.playerLp+=dmg;addLog(`${d.name}の守備を突破できず、${-dmg}ダメージ。`)}}else if(a.atk>d.atk){state.enemyField[ei]=null;state.enemyLp-=a.atk-d.atk;addLog(`${a.name}が${d.name}を破壊。`)}else if(a.atk<d.atk){state.playerField[ai]=null;state.playerLp-=d.atk-a.atk;addLog(`${a.name}は${d.name}に破壊された。`)}else{state.playerField[ai]=null;state.enemyField[ei]=null;addLog('互いのモンスターが破壊された。')}state.playerAttacks.add(ai);checkWin()}
function updateButtons(){let pb=$('#phaseBtn'),end=$('#endBtn');pb.disabled=state.side!='player';end.disabled=state.side!='player';if(state.phase==='main1'||state.phase==='main2'){pb.textContent='バトルフェイズへ';pb.onclick=()=>startBattle()}else if(state.phase==='battle'){pb.textContent='メインフェイズへ';pb.onclick=()=>{state.phase='main2';render()}}else pb.textContent='フェイズ移行';}
function startBattle(){if(state.phase!='main1'&&state.phase!='main2')return;state.phase='battle';attackerIndex=null;state.selected=null;addLog('バトルフェイズ開始。モンスターを選んで攻撃先を選択。');render()}
function endPhase(){state.phase='end';render();setTimeout(enemyTurn,500)}
$('#endBtn').onclick=endPhase;
$('#phaseBtn').onclick=startBattle;
$('#rulesBtn').onclick=()=>showModal('決闘ルール','モンスターカードをフィールドへ通常召喚し、攻撃表示で戦闘します。攻撃力が守備力以上なら守備表示モンスターを破壊。ダメージを与えて相手LPを0にしてください。魔法カードは選択後にフィールドをタップすると発動。');
$('#modalClose').onclick=()=>$('#modal').hidden=true;
function showModal(title,body){$('#modalTitle').textContent=title;$('#modalBody').innerHTML='<p>'+body+'</p>';$('#modal').hidden=false}
function enemyTurn(){state.side='enemy';state.phase='main1';state.enemySummoned=false;draw('enemy');let empty=state.enemyField.findIndex(x=>!x),m=state.enemyHand.findIndex(c=>c.type==='monster');if(empty>=0&&m>=0){let c=state.enemyHand.splice(m,1)[0];state.enemyField[empty]={...c,position:Math.random>.55?'defense':'attack',set:false};addLog(`相手が${c.name}を召喚。`)}render();setTimeout(()=>{enemyBattle()},700)}
function enemyBattle(){state.phase='battle';render();let attacks=state.enemyField.map((c,i)=>c?i:-1).filter(i=>i>=0);let playerTargets=state.playerField.map((c,i)=>c?i:-1).filter(i=>i>=0);for(let ei of attacks){let a=state.enemyField[ei];if(!a||a.position=='defense')continue;let pi=playerTargets.shift();if(pi!=null){let d=state.playerField[pi];if(d.position==='defense'){let dmg=a.atk-d.def;if(dmg>0){state.playerField[pi]=null;addLog(`相手の${a.name}が守備表示モンスターを破壊。`)}else if(dmg<0)state.playerLp+=dmg}else if(a.atk>d.atk){state.playerField[pi]=null;state.playerLp-=a.atk-d.atk}else if(a.atk<d.atk){state.enemyField[ei]=null;state.enemyLp-=d.atk-a.atk}else{state.playerField[pi]=null;state.enemyField[ei]=null}}else{state.playerLp-=a.atk;addLog(`相手の${a.name}が直接攻撃！`)}}checkWin();render();setTimeout(playerTurn,900)}
function playerTurn(){if(state.playerLp<=0||state.enemyLp<=0)return;state.side='player';state.turn++;state.phase='main1';state.playerSummoned=false;state.playerAttacks=new Set();draw('player');for(let c of state.playerField)if(c&&c.id==='raid'){}addLog(`ターン${state.turn}。自分ターン。`);render()}
function checkWin(){if(state.playerLp<=0||state.enemyLp<=0){let win=state.enemyLp<=0;showModal(win?'勝利':'敗北',win?'相手のLPが0になり、決闘に勝利した。':'自分のLPが0になり、決闘に敗北した。<br><button id="againBtn">もう一度</button>');setTimeout(()=>{let b=$('#againBtn');if(b)b.onclick=()=>{location.reload()}},50)}}
init();