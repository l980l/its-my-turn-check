(() => {
  "use strict";
  const { T } = I18n;
  const URL="https://ganvrpzlsmvbmcilerpq.supabase.co", KEY="sb_publishable_9VAPG9uz4EonoI_naGXemw_PCGDqOc4";
  const $=selector=>document.querySelector(selector), me=crypto.randomUUID();
  const lobby=$("#lobby"),gameScreen=$("#gameScreen"),endScreen=$("#endScreen");
  const frames=[$("#coopFrame0"),$("#coopFrame1")], apis=[];
  let channel=null, client, host=false, localDev=false, slot=0, roomCode="", peer=null;
  let session=null, remote=null, generation=0, runId=null, joinTimer, submittedKey="";
  let auto=false, autos=[true,true], speed=1, paused=false, controlled=0, votedKey="", chat=[];
  // Free-text room chat over the broadcast channel; the last three lines show.
  const CHAT_MAX=60, CHAT_LINES=3, CHAT_WINDOW=10000;
  // At most `limit` messages per window; returns the wait in ms, 0 when this one may pass.
  const chatGate=limit=>{let times=[];return()=>{const now=performance.now();times=times.filter(t=>now-t<CHAT_WINDOW);if(times.length>=limit)return times[0]+CHAT_WINDOW-now;times.push(now);return 0;};};
  // The receiver limits too, since a partner can edit its own client. It allows a few more,
  // because a slow connection can deliver messages in a bunch.
  const sendGate=chatGate(5), receiveGate=chatGate(8);let chatNoteTimer;
  function chatNote(ms){clearTimeout(chatNoteTimer);$("#chatNote").textContent=ms?T("잠시 후 다시 보내주세요.","Wait a moment, then send again."):"";if(ms)chatNoteTimer=setTimeout(chatNote,ms,0);}
  function showChat(line){
    chat=line?[...chat,line].slice(-CHAT_LINES):[];
    $("#chatLog").replaceChildren(...chat.map(({who,text,mine})=>{const li=document.createElement("li"),b=document.createElement("b");b.textContent=who;li.append(b,text);li.classList.toggle("mine",mine);return li;}));
  }
  // Online AUTO is a developer tool: only after the DEV password (same tab, see game.js),
  // and even then hidden until the connection badge is tapped 5 times within a second.
  const devUnlocked=()=>{try{return sessionStorage.getItem("its-my-turn-dev-unlocked")==="1";}catch(_){return false;}};
  let devShown=false,devTaps=[];
  // Host handoff: each authority change raises the epoch; a device that hears a
  // newer epoch follows it. Silence longer than PEER_TIMEOUT counts as leaving.
  const PEER_TIMEOUT=5000, BEAT_MS=1000;
  // Ping rides on the beats both sides already send: no extra messages, only a
  // few bytes. A beat carries its send time and echoes the partner's last one
  // with how long it was held, so the round trip needs no shared clock.
  const QUIET_MS=2500;
  let peerBeat=0, peerBeatAt=0, rtt=null;
  let epoch=0, lastHeard=0, lastBeat=0, peerAway=false;
  // Co-op ranking: the authority holds a server run ticket, collects both
  // names after the run and submits the team score once.
  let ticket=null, names=[null,null], ranked=false, rankText="";
  // Start pieces: both players pick in the room, and the host starts once both are ready.
  // Multipliers match game.js START_PIECES; the team score uses the mean of both.
  const PIECES=[
    ["queen",T("퀸","Queen"),T("8방향 직선 3칸","3 tiles in any direction"),1],
    ["rook",T("룩","Rook"),T("상하좌우 직선 3칸","3 tiles orthogonally"),1.5],
    ["bishop",T("비숍","Bishop"),T("대각선 3칸 · 위로 1칸","3 tiles diagonally ·\u00a01\u00a0up"),1.5],
    ["knight",T("나이트","Knight"),T("L자로 뛰어넘기","Jumps in an L"),1.5],
    ["king",T("킹","King"),T("8방향 1칸","1 tile in any direction"),2],
  ];
  // English counts: 1 turn, 2 turns.
  const count=(n,one)=>n+" "+one+(n===1?"":"s");
  // The host's records arrive in Korean; each player reads them in their own language.
  const deathText=player=>I18n.record(player.deathReason||"적에게 잡혔습니다.");
  const pieceName=piece=>PIECES.find(p=>p[0]===piece)?.[1]||"";
  const validPiece=piece=>PIECES.some(p=>p[0]===piece)?piece:null;
  const pieceMultiplier=piece=>PIECES.find(p=>p[0]===piece)?.[3]||1;
  // Runs started without chosen pieces (pawn promotion) keep the raw score.
  const teamMultiplier=game=>game.world.startPiece==="coop"?(pieceMultiplier(game.players[0]?.piece)+pieceMultiplier(game.players[1]?.piece))/2:1;
  const finalScore=game=>Math.round(game.world.score*teamMultiplier(game));
  let myPiece=validPiece(localStorage.getItem("its-my-turn-start-piece"))||"queen", picks=[];
  const cameras=[0,1].map(i=>window.CoopSession.createCamera(i));
  const cameraStates=[];
  let replays=[null,null],sentReplays=[false,false],deathNotified=[false,false],reviewSlot=0,reviewIndex=0,replayReady=null,replayApi=null;
  const enginesReady=frames.map((frame,i)=>new Promise(resolve=>{
    frame.addEventListener("load",()=>{if(frame.contentWindow.CoopGame){apis[i]=frame.contentWindow.CoopGame;apis[i].onInput=event=>input({...event,slot:localDev?i:slot});resolve(apis[i]);}});
  }));
  // Chat, room code, connection and leaving live in one panel, so nothing but two corner buttons sits on the board.
  function openPanel(open){$("#roomPanel").hidden=!open;$("#menuButton").setAttribute("aria-expanded",String(open));}
  function closeDialogs(){for(const d of [$("#joinDialog"),$("#helpDialog")])if(d.open)d.close();}
  function show(which){[lobby,gameScreen,endScreen].forEach(n=>n.classList.toggle("hidden",n!==which&&!(n===gameScreen&&which===endScreen)));$("#coopApp").dataset.screen=which.id;openPanel(false);$("#devRestartEnd").hidden=!localDev;closeDialogs();}
  function status(message){$("#lobbyStatus").textContent=message;if($("#joinDialog").open)$("#joinStatus").textContent=message;}
  function resetReviews(){
    replays=[null,null];sentReplays=[false,false];deathNotified=[false,false];
    for(const id of ["deathDialog","replayDialog"])if($("#"+id).open)$("#"+id).close();
    if(replayApi)replayApi.suspended=true;
    for(const i of [0,1])$("#endReview"+i).disabled=true;
  }
  function updateDeaths(){
    for(const i of [0,1])$("#endReview"+i).disabled=!replays[i];
    if(!remote)return;
    const players=remote.game.players,view=localDev?controlled:slot;
    $("#endDeaths").textContent=players.filter(p=>!p.alive).map(p=>"P"+(players.indexOf(p)+1)+" · "+deathText(p)).join("\n");
    $("#reviewDeathButton").hidden=Boolean(players[view]?.alive);
    $("#reviewDeathButton").disabled=!replays[view];
    if(!players.some(p=>p.alive)||remote.flow.phase==="over"){
      if($("#deathDialog").open)$("#deathDialog").close();return;
    }
    if(players[view]?.alive&&deathNotified[view]){
      // Revived by the ally: close the death views so the player can move again.
      deathNotified[view]=false;
      for(const id of ["deathDialog","replayDialog"])if($("#"+id).open)$("#"+id).close();
    }
    if(!players[view]?.alive&&!deathNotified[view]){
      deathNotified[view]=true;reviewSlot=view;
      $("#deathTitle").textContent="P"+(view+1)+" · CHECKMATE";
      $("#deathReason").textContent=deathText(players[view]);
      $("#deathReview").disabled=!replays[view];
      if(!$("#deathDialog").open)$("#deathDialog").showModal();
    }
    $("#deathReview").disabled=!replays[view];
  }
  async function openReview(player){
    const record=replays[player];if(!record?.frames.length)return;
    reviewSlot=player;reviewIndex=record.frames.length-1;
    if($("#deathDialog").open)$("#deathDialog").close();
    $("#replayTitle").textContent="P"+(player+1)+T(" · 사망 직전 10수"," · Last 10 moves");
    $("#replayReason").textContent=I18n.record(record.reason)+T(" · "+record.wave+"턴\n청록 실선: 플레이어 이동 · 붉은 점선: 적 이동 · ×: 사망 위치"," · Turn "+record.wave+"\nCyan: player moves · Red dashes: enemy moves · ×: death");
    if(!$("#replayDialog").open)$("#replayDialog").showModal();
    replayReady??=new Promise(resolve=>{const frame=$("#replayFrame");frame.addEventListener("load",()=>{if(frame.contentWindow.CoopGame){replayApi=frame.contentWindow.CoopGame;resolve();}},{once:true});frame.src="index.html?coop=1";});
    await replayReady;if($("#replayDialog").open)renderReview();
  }
  function renderReview(){
    const record=replays[reviewSlot];if(!replayApi||!record)return;
    const frame=record.frames[reviewIndex];replayApi.replay(frame.game,reviewSlot);
    $("#replayLabel").textContent=(reviewIndex+1)+" / "+record.frames.length+" · "+I18n.record(frame.label);
    $("#replayPrev").disabled=reviewIndex===0;$("#replayNext").disabled=reviewIndex===record.frames.length-1;
  }
  async function ready(){show(gameScreen);await Promise.all(enginesReady);apis[0].audio();}
  function send(event,payload={}){return channel?.send({type:"broadcast",event,payload:{...payload,from:me,runId,epoch}});}
  function packet(){return session?{runId,epoch,ticket,names,ranked,rankText,flow:structuredClone(session.flow()),game:apis[0].snapshot(),paused,speed,...(session.flow().phase==="over"?{replays}: {})}:remote;}
  // The guest becomes the authority from the last state it received and plays
  // the absent player with AUTO until someone rejoins with the room code.
  function takeOver(){
    if(host||!remote||remote.flow.phase==="over")return;
    host=true;epoch=(remote.epoch||0)+1;peer=null;peerAway=true;submittedKey="";
    ticket=remote.ticket||null;names=remote.names||[null,null];ranked=Boolean(remote.ranked);rankText=remote.rankText||"";
    session=window.CoopSession.create(apis[0],publish);session.resume(remote.flow,replays);
    if(!ticket||ticket.failed)requestTicket();
    sentReplays=replays.map(Boolean);publish();
  }
  function publish(){
    if(!session)return;
    session.replays().forEach((record,i)=>{if(!record&&sentReplays[i]){replays[i]=null;sentReplays[i]=false;}if(record&&!sentReplays[i]){replays[i]=record;sentReplays[i]=true;if(!localDev)send("death-replay",{slot:i,record});}});
    remote=packet();render(remote);if(!localDev)send("state",{snapshot:remote});
  }
  function present(api,view,flow){
    const state=cameraStates[view]=cameras[view].update(flow,api.players()),focus=state.focus;
    const planning=flow.phase==="planning";
    api.present({view,focus,paused,interactive:planning&&flow.eligible.includes(view)&&api.players()[view]?.alive,
      // While the partner plans, this player may suggest one of the partner's moves.
      planner:planning&&flow.current!==view?flow.current:null,hint:planning?flow.hint||null:null,
      vote:flow.phase==="risk"?{voters:flow.voters||[],votes:flow.votes||{}}:null});
  }
  function render(snapshot){
    if(!snapshot)return;
    const flow=snapshot.flow;
    if(snapshot.replays)replays=snapshot.replays;
    if(!session)apis[0].apply(snapshot.game);
    present(apis[0],localDev?0:slot,flow);
    if(localDev){apis[1].apply(snapshot.game);present(apis[1],1,flow);}
    const multiplier=teamMultiplier(snapshot.game);
    const me=localDev?controlled:slot,myTurn=flow.phase==="planning"&&flow.eligible.includes(me);
    // The status line names the partner by P1/P2, and the local player as "내" ("your").
    const mine=flow.actor===me,actor="P"+(flow.actor+1);
    $("#phaseText").textContent=paused?"PAUSED":flow.phase==="planning"?(myTurn?"YOUR TURN":"P"+(flow.current+1)+" TURN"):flow.phase==="acting"?(mine?"YOUR MOVE":actor+" MOVE"):flow.phase==="upgrade"?(mine?"YOUR LEVEL UP":actor+" LEVEL UP"):flow.phase==="risk"?"RISK":"ENEMY TURN";
    $("#actionHint").dataset.turn=flow.phase==="planning"?(myTurn?"mine":"ally"):"";
    $("#actionHint").textContent=flow.phase==="planning"?(myTurn?T("내 차례 · 이동할 칸을 고르세요","Your turn · Choose a tile"):T("P"+(flow.current+1)+" 차례 · 칸을 누르면 이동을 추천해요","P"+(flow.current+1)+"’s turn · Tap a tile to suggest a move")):flow.phase==="upgrade"?(mine?T("내 보상 선택 중","Choose your reward"):T(actor+" 보상 선택 중",actor+" is choosing a reward")):flow.phase==="acting"?(mine?T("내 기물이 움직이는 중입니다.","Your piece is moving."):T(actor+"의 행동을 보고 있습니다.","Watching "+actor+"’s move.")):flow.phase==="risk"?T("위험 계약 투표 · 둘 다 수락해야 계약이 걸립니다","Risky Contract vote · Both must accept"):T("몬스터 이동","Enemies are moving");
    if(host&&peerAway&&!localDev&&flow.phase!=="over")$("#actionHint").textContent=T("동료 연결이 끊겨 AUTO가 대신 움직입니다 · ","Partner disconnected, AUTO is playing · ")+$("#actionHint").textContent;
    if(flow.phase==="over"){
      $("#rankForm").hidden=localDev;$("#rankStatus").textContent=I18n.record(snapshot.rankText||"");
      $("#rankSubmit").disabled=Boolean(snapshot.ranked||snapshot.names?.[slot]);
    }
    if(flow.phase==="over"){for(const api of apis)if(api)api.suspended=true;
      const {score,wave,kills}=snapshot.game.world,times=multiplier===1?"":" × "+multiplier.toFixed(2).replace(/0$/,"");
      $("#endScore").textContent=finalScore(snapshot.game).toLocaleString()+T("점"," pts");
      $("#endText").textContent=T("팀 점수"+(times&&" "+score.toLocaleString()+"점"+times)+" · "+wave+"턴 · "+kills+"개 처치","Team score"+(times&&" "+score.toLocaleString()+times)+" · "+count(wave,"turn")+" · "+count(kills,"kill"));
      show(endScreen);
    }
    updateDeaths();
    updateTools();
  }
  async function leaderboard(body){
    const response=await fetch(URL+"/functions/v1/leaderboard",{method:"POST",headers:{apikey:KEY,Authorization:"Bearer "+KEY,"Content-Type":"application/json"},body:JSON.stringify(body)});
    const result=await response.json().catch(()=>({}));if(!response.ok)throw new Error(result.error||"랭킹 서버 오류");return result;
  }
  // Retries with backoff while this device runs the game: a dropped connection
  // or a waking server would otherwise cost the whole run its ranking.
  function requestTicket(attempt=0){
    const id=runId;
    leaderboard({action:"start",mode:"coop"}).then(t=>{if(runId===id)ticket={runId:t.runId,runToken:t.runToken};}).catch(()=>{
      if(runId!==id)return;ticket={failed:true};
      setTimeout(()=>{if(runId===id&&host&&session&&ticket?.failed&&session.flow().phase!=="over")requestTicket(attempt+1);},Math.min(60000,5000*2**attempt));
    });
  }
  // A partner who leaves after the run no longer holds up the ranking entry.
  // The host vanished before the run began: nothing to take over, so the room closes.
  function hostGone(){leaveRoom();status(T("방장 연결이 끊겨 방이 닫혔습니다.","The host disconnected, so the room closed."));}
  function partnerGone(){peer=null;peerAway=true;if(!session){picks[1-slot]={piece:null,ready:false};renderPicks();return;}if(names[slot]&&!ranked)tryRank();}
  // rankText goes to the partner too, so it is made in Korean and shown through I18n.record.
  // Authority only. Waits for both names; a partner who left is listed as P1/P2.
  function setName(i,name){if(ranked||!session)return;names[i]=name;tryRank();}
  function tryRank(){
    const partner=1-slot,missing=[0,1].filter(i=>!names[i]);
    if(missing.includes(slot)||(missing.includes(partner)&&peer&&!peerAway)){rankText="P"+(missing[0]+1)+"의 이름을 기다리는 중…";publish();return;}
    if(!ticket||ticket.failed){rankText="랭킹 서버에 연결하지 못해 등록할 수 없어요.";publish();return;}
    const game=apis[0].snapshot(),{world,players}=game,team=names.map((n,i)=>n||"P"+(i+1));
    ranked=true;rankText="등록하는 중…";publish();
    leaderboard({action:"submit",runId:ticket.runId,runToken:ticket.runToken,score:finalScore(game),wave:world.wave,names:team,pieces:players.map(p=>p.piece)})
      .then(()=>{rankText="2인 랭킹에 등록했어요. 메인 화면 랭킹의 2인 탭에서 볼 수 있어요.";})
      .catch(error=>{ranked=false;rankText="등록하지 못했어요. "+error.message;})
      .finally(publish);
  }
  function startAuthority(pieces){
    remote=null;runId=crypto.randomUUID();submittedKey="";cameras.forEach(c=>c.reset());resetReviews();
    ticket=null;names=[null,null];ranked=false;rankText="";if(!localDev)requestTicket();
    $("#pickScreen").hidden=true;
    session=window.CoopSession.create(apis[0],publish);
    session.start(pieces);apis[0].audio();publish();
  }
  const waitingText=()=>host?T("초대 코드를 친구에게 보내세요.","Send the invite code to a friend."):T("방에 접속하는 중입니다.","Joining the room…");
  function renderPicks(){
    $("#pickScreen").hidden=false;
    const mine=picks[slot]||{};
    for(const button of $("#pickList").children){button.setAttribute("aria-pressed",String(button.dataset.piece===mine.piece));button.disabled=Boolean(mine.ready);}
    $("#pickPlayers").replaceChildren(...[0,1].map(i=>{
      const row=document.createElement("li"),pick=picks[i]||{},waiting=i!==slot&&!peer;
      row.textContent="P"+(i+1)+(i===slot?T(" (나)"," (you)"):"")+" · "+(waiting?T("참가 대기 중","Not here yet"):(pieceName(pick.piece)||T("고르는 중","Choosing"))+(pick.ready?T(" · 준비 완료"," · Ready"):""));
      row.classList.toggle("ready",Boolean(pick.ready));return row;
    }));
    $("#pickReady").textContent=mine.ready?T("준비 취소","Cancel Ready"):T("준비","Ready");
    $("#pickReady").disabled=!mine.piece||!peer;
    $("#pickStatus").textContent=!peer?waitingText():picks.every(p=>p?.ready)?T("곧 시작합니다.","Starting now."):T("둘 다 준비하면 바로 시작합니다.","Starts when you are both ready.");
  }
  function sendPick(){
    picks[slot]={piece:myPiece,ready:Boolean(picks[slot]?.ready)};
    if(host)picksChanged();else{send("pick",picks[slot]);renderPicks();}
  }
  // Host only: shares the picks, or starts the run once both players are ready.
  function picksChanged(){
    if(session)return;
    if(peer&&picks.every(p=>p?.piece&&p.ready)){startAuthority(picks.map(p=>p.piece));send("welcome",{to:peer,slot:1-slot,snapshot:packet()});return;}
    if(peer)send("picks",{picks});renderPicks();
  }
  async function startLocalDev(){
    generation++;clearTimeout(joinTimer);channel?.unsubscribe();channel=null;
    host=true;localDev=true;slot=0;controlled=0;paused=false;speed=1;autos=[true,true];session=null;
    $("#coopApp").dataset.dev="true";$("#boardViews").classList.add("split");
    await ready();roomCode="LOCAL DEV";$("#roomCode").textContent=roomCode;$("#pickScreen").hidden=true;
    $("#devControls").hidden=false;$("#devToolsToggle").textContent=T("도구 숨기기","Hide Tools");$("#devToolsToggle").setAttribute("aria-expanded","true");
    if(!$("#devTraitSelect").options.length)for(const trait of apis[0].catalog){const option=document.createElement("option");option.value=trait.id;option.textContent=trait.name;$("#devTraitSelect").append(option);}
    startAuthority([myPiece,myPiece]);
  }
  function input(event,fromPeer=false){
    const snapshot=remote;if(!snapshot)return;
    if(!localDev&&!fromPeer)event.slot=slot;
    if(host){
      if(!session)return;
      if(event.type==="move")session.move(event.slot,event.move,session.flow().roundId);
      else if(event.type==="hint")session.hint(event.slot,event.move,session.flow().roundId);
      else if(event.type==="recommend")session.recommend(event.slot,event.index);
      else session.choose(event.slot,event.index,event.type);
    }else send("intent",{event,roundId:snapshot.flow.roundId});
  }
  function updateTools(){
    const view=localDev?controlled:slot,state=cameraStates[view];
    $("#cameraButton").disabled=!state?.canToggle;
    $("#cameraButton").textContent=state?.focus===view?T("동료 보기","Partner view"):T("내 기물 보기","My view");
    $("#cameraButton").setAttribute("aria-label",(localDev?"P"+(view+1)+T(" 시점 · "," screen · "):"")+$("#cameraButton").textContent);
    $("#devTools").hidden=!localDev;$("#autoButton").hidden=localDev||!devUnlocked()||!devShown;$("#copyButton").hidden=localDev;
    $("#devAutoBoth").textContent="AUTO BOTH "+(autos.every(Boolean)?"ON":"OFF");$("#devAutoBoth").setAttribute("aria-pressed",String(autos.every(Boolean)));
    for(let i=0;i<2;i++){$("#devAuto"+i).textContent="P"+(i+1)+" AUTO "+(autos[i]?"ON":"OFF");$("#devAuto"+i).setAttribute("aria-pressed",String(autos[i]));}
    $("#devPause").textContent=paused?T("재개","Resume"):T("일시정지","Pause");$("#devPause").setAttribute("aria-pressed",String(paused));
    $("#devSpeed").textContent="SPEED ×"+speed;$("#devPlayer").textContent=T("조작 P","Control P")+(controlled+1);
    $("#devPiece").textContent=T("기물 ","Piece ")+(apis[0]?.players()[controlled]?.piece||"pawn").toUpperCase();
  }
  const away=i=>host&&peerAway&&!localDev&&i===1-slot;
  function automation(immediate=false){
    if(paused)return;
    const snapshot=remote;if(!snapshot)return;
    const flow=snapshot.flow;
    if(flow.phase==="planning"){
      // AUTO thinks for a solo-like 0.28s so the turn stays readable. The turn
      // began at deadline - duration; an untimed turn has duration 0.
      const waited=Date.now()-(flow.deadline-flow.duration);
      if(!immediate&&waited<280/speed)return;
      for(const i of flow.eligible){
        if(!(localDev?autos[i]:(auto&&i===slot)||away(i))||flow.actions[i])continue;
        const key=flow.roundId+":"+i;if(!host&&submittedKey===key)continue;
        const api=apis[0],move=api.auto(i);
        // An away partner's AUTO move keeps its slot: input() would otherwise claim it for this player.
        if(move){submittedKey=key;input({type:"move",move,slot:i},away(i));}
      }
    }else if(flow.phase==="risk"){
      // AUTO and an away partner each cast a decline vote once.
      for(const i of flow.voters||[]){
        const key="risk"+flow.roundId+":"+i;
        if(i in (flow.votes||{})||votedKey===key||!(localDev?autos[i]:(auto&&i===slot)||away(i)))continue;
        votedKey=key;input({type:"risk",index:false,slot:i},away(i));
      }
    }else if(flow.phase==="upgrade"&&(localDev?autos[flow.actor]:(auto&&slot===flow.actor)||away(flow.actor))&&apis[0].choiceReady())input({type:flow.phase,index:0,slot:flow.actor},away(flow.actor));
  }
  function tick(){
    requestAnimationFrame(tick);netStatus();
    if(gameScreen.classList.contains("hidden"))return;
    if(session){automation();session.update();}else if(remote)automation();
    // Beats run from the moment both players are in the room, so a partner who
    // vanishes while picking pieces is noticed too.
    if(channel&&!localDev&&(remote||peer)){
      const time=Date.now();
      if(time-lastBeat>=BEAT_MS){lastBeat=time;send("beat",{t:time,echo:peerBeat,held:peerBeat?time-peerBeatAt:0});}
      if(time-lastHeard>PEER_TIMEOUT){if(host){if(peer)partnerGone();}else if(remote)takeOver();else hostGone();}
    }
    const snapshot=remote;if(!snapshot)return;
    const f=snapshot.flow,left=session?session.timeLeft():Math.max(0,f.deadline-Date.now());
    // Untimed turns (the default) keep the bar full while someone is choosing.
    const fraction=f.phase!=="planning"?0:f.duration?Math.max(0,Math.min(1,left/f.duration)):1;
    $("#timerText").value=fraction*100;$("#timerText").setAttribute("aria-valuetext",f.phase==="planning"&&!f.duration?T("시간 제한 없음","No time limit"):T("남은 선택 시간 ","Time left ")+Math.round(fraction*100)+"%");
  }
  // Connection badge for online rooms, in the room panel; the menu button carries its colour: the partner's ping, or why it is missing.
  function netStatus(){
    const badge=$("#netStatus"),online=Boolean(channel&&!localDev&&remote&&$("#coopApp").dataset.screen==="gameScreen");
    badge.hidden=!online;if(!online){delete $("#menuButton").dataset.state;return;}
    const quiet=Date.now()-lastHeard>QUIET_MS,state=!peer||peerAway?"lost":quiet?"quiet":rtt==null?"wait":rtt<150?"good":rtt<400?"slow":"bad";
    badge.dataset.state=$("#menuButton").dataset.state=state;
    badge.querySelector("span").textContent={lost:T("연결 끊김","Offline"),quiet:T("응답 없음","No reply"),wait:T("측정 중","Checking")}[state]||rtt+"ms";
    badge.title=state==="lost"?T("동료 연결이 끊겨 AUTO가 대신 움직입니다","Partner disconnected, AUTO is playing"):T("동료와의 왕복 지연 시간","Round-trip delay to your partner");
  }
  async function leaveRoom(){
    resetReviews();
    generation++;clearTimeout(joinTimer);
    if(channel)send(host?"host-left":"guest-left");channel?.unsubscribe();channel=null;
    session=null;remote=null;runId=null;paused=false;localDev=false;auto=false;devShown=false;cameras.forEach(c=>c.reset());$("#pickScreen").hidden=true;
    for(const api of apis)if(api)api.suspended=true;
    $("#coopApp").dataset.dev="false";$("#boardViews").classList.remove("split");updateTools();show(lobby);status(T("방에서 나왔습니다.","You left the room."));
  }
  async function connect(code,asHost){
    resetReviews();
    showChat(null);const token=++generation;host=asHost;localDev=false;slot=asHost?0:1;peer=null;session=null;remote=null;runId=null;auto=false;devShown=false;paused=false;epoch=0;peerAway=false;lastHeard=Date.now();peerBeat=0;rtt=null;cameras.forEach(c=>c.reset());
    $("#autoButton").textContent="AUTO OFF";$("#autoButton").setAttribute("aria-pressed","false");$("#coopApp").dataset.dev="false";$("#boardViews").classList.remove("split");
    client??=window.supabase?.createClient(URL,KEY);if(!client){status(T("연결 모듈을 불러오지 못했습니다. 다시 시도해주세요.","Couldn’t load the online module. Please try again."));return;}
    await ready();if(token!==generation)return;
    roomCode=code;$("#roomCode").textContent=code;$("#pickRoomCode").textContent=code;updateTools();$("#phaseText").textContent="WAITING";
    picks=[0,1].map(i=>({piece:i===slot?myPiece:null,ready:false}));renderPicks();
    $("#actionHint").textContent=waitingText();
    channel=client.channel("coop:"+code,{config:{broadcast:{self:false}}});
    const welcome=to=>{peer=to;peerAway=false;lastHeard=Date.now();if(!session)startAuthority();send("welcome",{to,slot:1-slot,snapshot:packet()});};
    channel.on("broadcast",{event:"hello"},({payload})=>{
      if(token!==generation||!host||peer)return;
      if(session){welcome(payload.from);return;}
      peer=payload.from;peerAway=false;lastHeard=Date.now();picks[1-slot]={piece:null,ready:false};
      send("room",{to:peer,slot:1-slot,picks});renderPicks();
    }).on("broadcast",{event:"room"},({payload})=>{
      if(token!==generation||host||payload.to!==me||remote)return;
      peer=payload.from;slot=payload.slot??1;clearTimeout(joinTimer);picks=payload.picks;sendPick();
    }).on("broadcast",{event:"picks"},({payload})=>{
      if(token!==generation||host||payload.from!==peer||remote)return;
      picks=[0,1].map(i=>i===slot?picks[i]:payload.picks[i]);renderPicks();
    }).on("broadcast",{event:"pick"},({payload})=>{
      if(token!==generation||!host||payload.from!==peer||session)return;
      picks[1-slot]={piece:validPiece(payload.piece),ready:Boolean(payload.ready&&validPiece(payload.piece))};picksChanged();
    }).on("broadcast",{event:"beat"},({payload})=>{
      if(token!==generation)return;
      if(payload.from===peer){
        const time=Date.now();lastHeard=time;
        if(Number.isFinite(payload.t)){peerBeat=payload.t;peerBeatAt=time;}
        if(payload.echo>0&&Number.isFinite(payload.held)){const sample=Math.max(0,time-payload.echo-payload.held);rtt=rtt==null?sample:Math.round(rtt*.7+sample*.3);}
        return;
      }
      // A player of this run reappears (e.g. the old host after the takeover): seat it again.
      if(host&&!peer&&session&&payload.runId===runId)welcome(payload.from);
    }).on("broadcast",{event:"welcome"},({payload})=>{
      if(token!==generation||payload.to!==me)return;
      // A host that comes back after the guest took over follows the newer authority.
      if(host){if(!session||(payload.epoch||0)<=epoch)return;host=false;session=null;submittedKey="";}
      peer=payload.from;runId=payload.runId;epoch=payload.epoch||0;slot=payload.slot??1;peerAway=false;lastHeard=Date.now();remote=payload.snapshot;clearTimeout(joinTimer);$("#pickScreen").hidden=true;render(remote);apis[0].audio();
    }).on("broadcast",{event:"state"},({payload})=>{
      if(token!==generation||payload.runId!==runId)return;
      if(host)return;
      if(payload.from!==peer)return;lastHeard=Date.now();
      if(remote&&((payload.epoch||0)<(remote.epoch||0)||(payload.epoch===remote.epoch&&payload.snapshot.flow.revision<remote.flow.revision)))return;remote=payload.snapshot;render(remote);
    }).on("broadcast",{event:"death-replay"},({payload})=>{
      if(token!==generation||host||payload.from!==peer||payload.runId!==runId||![0,1].includes(payload.slot))return;
      replays[payload.slot]=payload.record;updateDeaths();
    }).on("broadcast",{event:"intent"},({payload})=>{
      if(token!==generation||!host||payload.from!==peer||payload.runId!==runId||!session)return;
      lastHeard=Date.now();if(payload.roundId!==session.flow().roundId)return;
      const event={...payload.event,slot:1-slot};input(event,true);
    }).on("broadcast",{event:"host-left"},({payload})=>{
      if(token!==generation||host||payload.from!==peer)return;
      if(!remote){leaveRoom();status(T("방장이 나가서 방이 닫혔습니다.","The host left, so the room closed."));return;}
      takeOver();
    }).on("broadcast",{event:"chat"},({payload})=>{
      // Partner text is untrusted: textContent only, trimmed to the same limit.
      const text=String(payload.text??"").trim().slice(0,CHAT_MAX);
      if(token!==generation||payload.from!==peer||!text||receiveGate())return;showChat({who:"P"+(2-slot),text,mine:false});
    }).on("broadcast",{event:"rank-name"},({payload})=>{
      if(token!==generation||!host||payload.from!==peer||payload.runId!==runId)return;setName(1-slot,String(payload.name).slice(0,18));
    }).on("broadcast",{event:"guest-left"},({payload})=>{
      if(token!==generation||!host||payload.from!==peer)return;partnerGone();
    }).subscribe(value=>{
      if(value!=="SUBSCRIBED"||token!==generation)return;
      // The host may subscribe a moment later, so say hello again until it answers.
      if(!host){const started=Date.now(),hello=()=>{if(token!==generation||remote||peer)return;if(Date.now()-started>=6000){leaveRoom();status(T("방을 찾지 못했습니다. 코드를 확인해주세요.","Room not found. Check the code."));return;}send("hello");joinTimer=setTimeout(hello,1000);};hello();}
    });
  }
  $("#pickList").replaceChildren(...PIECES.map(([piece,name,move,multiplier])=>{
    const button=document.createElement("button");button.type="button";button.className="pick-choice";button.dataset.piece=piece;
    button.innerHTML='<span class="pick-glyph">'+PieceArt.icon(piece)+'</span><strong>'+name+'</strong><small>'+move+'</small><em>×'+multiplier.toFixed(1)+'</em>';
    button.addEventListener("click",()=>{myPiece=piece;try{localStorage.setItem("its-my-turn-start-piece",piece);}catch(_){}sendPick();});
    return button;
  }));
  $("#pickReady").addEventListener("click",()=>{if(!picks[slot]?.piece)return;picks[slot].ready=!picks[slot].ready;sendPick();});
  $("#devButton").addEventListener("click",startLocalDev);$("#devRestart").addEventListener("click",startLocalDev);$("#devRestartEnd").addEventListener("click",startLocalDev);
  $("#chatForm").addEventListener("submit",event=>{
    event.preventDefault();const input=$("#chatInput"),text=input.value.trim().slice(0,CHAT_MAX);
    if(!text||!channel||localDev)return;
    const wait=sendGate();chatNote(wait);if(wait)return;
    send("chat",{text});showChat({who:T("나","You"),text,mine:true});input.value="";
  });
  $("#cameraButton").addEventListener("click",()=>{const view=localDev?controlled:slot;if(remote&&cameras[view].toggle(apis[0].players()))render(remote);});
  $("#devAutoBoth").addEventListener("click",()=>{autos=autos.every(Boolean)?[false,false]:[true,true];updateTools();});
  for(let i=0;i<2;i++)$("#devAuto"+i).addEventListener("click",()=>{autos[i]=!autos[i];updateTools();});
  $("#devPause").addEventListener("click",()=>{if(session){paused=!paused;session.pause(paused);updateTools();}});
  $("#devStep").addEventListener("click",()=>{if(!session)return;paused=false;automation(true);paused=true;session.pause(true);session.step();publish();});
  $("#devSpeed").addEventListener("click",()=>{if(!session)return;speed=[1,2,4,8,16][([1,2,4,8,16].indexOf(speed)+1)%5]||1;session.speed(speed);updateTools();});
  $("#devPlayer").addEventListener("click",()=>{controlled=1-controlled;if(remote)render(remote);else updateTools();});
  const debug=(action,value)=>{if(localDev&&session){session.debug(action,value,controlled);publish();}};
  $("#devPiece").addEventListener("click",()=>{const pieces=["pawn","knight","bishop","rook","queen","king"],current=apis[0].players()[controlled].piece;debug("piece",pieces[(pieces.indexOf(current)+1)%pieces.length]);});
  $("#devXp").addEventListener("click",()=>debug("xp"));
  $("#devTrait").addEventListener("click",()=>debug("trait",$("#devTraitSelect").value));
  $("#devMaster").addEventListener("click",()=>debug("master",$("#devTraitSelect").value));
  $("#devBoss").addEventListener("click",()=>debug("boss",$("#devBossSelect").value));
  for(const type of ["pawn","rook"])$("#devSpawn"+type).addEventListener("click",()=>debug("spawn",{type,hp:Number($("#devEnemyHp").value)}));
  $("#devClear").addEventListener("click",()=>debug("clear"));
  $("#devToolsToggle").addEventListener("click",()=>{const node=$("#devControls");node.hidden=!node.hidden;$("#devToolsToggle").textContent=node.hidden?T("도구 보기","Show Tools"):T("도구 숨기기","Hide Tools");$("#devToolsToggle").setAttribute("aria-expanded",String(!node.hidden));});
  const devTap=()=>{
    if(!devUnlocked())return;
    const now=Date.now();devTaps=devTaps.filter(t=>now-t<1000);devTaps.push(now);
    if(devTaps.length<5)return;
    devTaps=[];devShown=!devShown;updateTools();
  };
  $("#netStatus").addEventListener("click",devTap);
  $("#autoButton").addEventListener("click",()=>{auto=!auto;$("#autoButton").textContent="AUTO "+(auto?"ON":"OFF");$("#autoButton").setAttribute("aria-pressed",String(auto));});
  for(const i of [0,1])$("#endReview"+i).addEventListener("click",()=>openReview(i));
  $("#deathReview").addEventListener("click",()=>openReview(localDev?controlled:slot));
  $("#reviewDeathButton").addEventListener("click",()=>openReview(localDev?controlled:slot));
  $("#deathSpectate").addEventListener("click",()=>$("#deathDialog").close());
  $("#replayPrev").addEventListener("click",()=>{reviewIndex=Math.max(0,reviewIndex-1);renderReview();});
  $("#replayNext").addEventListener("click",()=>{reviewIndex=Math.min(replays[reviewSlot].frames.length-1,reviewIndex+1);renderReview();});
  $("#replayClose").addEventListener("click",()=>$("#replayDialog").close());
  $("#replayDialog").addEventListener("close",()=>{if(replayApi)replayApi.suspended=true;});
  $("#hostButton").addEventListener("click",()=>connect(Array.from({length:6},()=>"ABCDEFGHJKLMNPQRSTUVWXYZ23456789"[Math.floor(Math.random()*32)]).join(""),true));
  $("#openJoinButton").addEventListener("click",()=>{closeDialogs();$("#joinStatus").textContent="";$("#joinDialog").showModal();$("#roomInput").focus();$("#roomInput").select();});
  $("#joinForm").addEventListener("submit",event=>{event.preventDefault();const code=$("#roomInput").value.trim().toUpperCase();if(!/^[A-Z2-9]{6}$/.test(code)){ $("#joinStatus").textContent=T("6자리 초대 코드를 입력하세요.","Enter the 6-character invite code.");return;}connect(code,false);});
  $("#howToPlayButton").addEventListener("click",()=>{closeDialogs();$("#helpDev").hidden=!devUnlocked();$("#helpDialog").showModal();});
  $("#joinClose").addEventListener("click",()=>$("#joinDialog").close());$("#helpClose").addEventListener("click",()=>$("#helpDialog").close());
  for(const dialog of [$("#joinDialog"),$("#helpDialog")])dialog.addEventListener("click",event=>{const r=dialog.getBoundingClientRect();if(event.target===dialog&&(event.clientX<r.left||event.clientX>r.right||event.clientY<r.top||event.clientY>r.bottom))dialog.close();});
  $("#rankForm").addEventListener("submit",event=>{
    event.preventDefault();const name=$("#rankName").value.trim();if(!name||!remote)return;
    $("#rankSubmit").disabled=true;if(host)setName(slot,name);else send("rank-name",{name});
  });
  $("#menuButton").addEventListener("click",()=>{const open=$("#roomPanel").hidden;openPanel(open);if(open&&matchMedia("(hover: hover)").matches)$("#chatInput").focus();});
  addEventListener("keydown",event=>{if(event.key==="Escape"&&!$("#roomPanel").hidden){openPanel(false);$("#menuButton").focus();}});
  // Tapping the board moves focus into its frame: get the panel out of the way.
  addEventListener("blur",()=>{if(frames.includes(document.activeElement))openPanel(false);});
  // A frame does not know about notches, so tell its HUD how far to stay in.
  function safeSides(){const style=getComputedStyle($(".stage"));for(const frame of frames)for(const side of ["left","right"])frame.contentDocument?.documentElement?.style.setProperty("--safe-"+side,style.getPropertyValue("scroll-padding-"+side));}
  addEventListener("resize",safeSides);Promise.all(enginesReady).then(safeSides);
  // The picker covers the room panel, so it repeats the room code with its own COPY.
  function copyRoomCode(button){
    navigator.clipboard?.writeText(roomCode).then(()=>{button.textContent="COPIED";setTimeout(()=>{button.textContent="COPY";},1500);}).catch(()=>{});
  }
  // Closing the tab or app tells the partner at once instead of waiting out PEER_TIMEOUT.
  addEventListener("pagehide",()=>{if(channel&&!localDev)send(host?"host-left":"guest-left");});
  for(const id of ["#copyButton","#pickCopy"])$(id).addEventListener("click",event=>copyRoomCode(event.currentTarget));for(const id of ["#leaveButton","#pickLeave"])$(id).addEventListener("click",leaveRoom);$("#backToLobby").addEventListener("click",leaveRoom);
  tick();
})();
