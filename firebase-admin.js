import {auth,db} from './firebase-core.js?v=school168a';
import {onAuthStateChanged,signOut} from 'https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js';
import {doc,getDocFromServer,runTransaction} from 'https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js';
const a=window.tycoonCloudAdapter,$=x=>document.getElementById(x),modal=$('meeting');
let lastScreen='',sending=false;
let assignedGrade,state,live;
const room=x=>doc(db,'grades',assignedGrade,'rooms',x);
let sharing=false,rev=0,stamp=null,busy=false,dirty=false,ready=false,timer;
function current(s){return s.exists()?s.data().id||'old-'+(s.data().revision||0):null}
function payload(){return JSON.stringify(a.read())}
function show(head,html){
 modal.innerHTML='<button id="dismiss" style="float:right">닫기</button><h2>'+head+'</h2>'+html;
 $('dismiss').onclick=()=>modal.close();modal.showModal()
}
function status(){
 $('shareBtn').textContent=sharing?'공유 중지':'공유 시작';
 a.status(assignedGrade+'학년 · '+(sharing?'● 상세 공유 중':'부장 전용')+' · '+(rev?'저장 #'+rev:'연결됨'),sharing?'#a23314':'#136854')
}
function backup(text){
 const link=document.createElement('a');link.href=URL.createObjectURL(new Blob([text],{type:'application/json'}));link.download='School167_'+Date.now()+'.json';link.click();setTimeout(()=>URL.revokeObjectURL(link.href),15000)
}
function fail(e){
 ready=false;a.block();a.lock('저장 또는 연결 중단 · '+e.message+'\n현재 작업을 백업한 뒤 다시 접속하세요. 공유 중지 여부는 재접속해서 확인하세요.');
 const panel=$('onlineBlocking');panel.style.flexDirection='column';
 const b=document.createElement('button');b.textContent='현재 작업 JSON 백업';b.onclick=()=>backup(payload());panel.append(b);
 const logout=document.createElement('button');logout.textContent='로그아웃';logout.onclick=()=>signOut(auth);panel.append(logout)
}
async function save(next=sharing,erase=false){
 if(!ready||busy)return;
 busy=true;dirty=false;clearTimeout(timer);window.tycoonCloudPending=true;
 const screen=a.screen(),raw=payload(),record={app:'school167',id:crypto.randomUUID(),revision:rev+1,sharing:next,updatedAt:new Date().toISOString(),payload:raw};
 a.status('서버 확인 중…');
 try{
 if(!erase&&(String(a.read().config.currentGrade)!==assignedGrade||Number(a.read().config.nextGrade)!==Number(assignedGrade)+1))throw Error('계정의 학년과 편성 학년이 다릅니다. 해당 학년의 자료만 사용하세요.');
 if(!erase&&new TextEncoder().encode(raw).length>975000)throw Error('자료가 너무 큽니다. 백업 후 확인하세요.');
 await runTransaction(db,async tx=>{
 const old=await tx.get(state);
 if(current(old)!==stamp)throw Error('다른 부장 창에서 자료를 변경했습니다.');
 if(erase){for(const ref of [state,live,room('main_board'),room('main_screen')])tx.delete(ref)}
 else{tx.set(state,record);if(next){tx.set(live,record);tx.set(room('main_screen'),{...screen,id:record.id})}else{tx.delete(live);tx.delete(room('main_screen'))}}
 });
 lastScreen=JSON.stringify(screen);stamp=record.id;rev++;sharing=next;status();
 if(!dirty)a.saved();
 if(erase){ready=false;a.block();a.lock('회의가 종료되고 서버의 편성 자료가 삭제됐습니다.');window.tycoonCloudPending=false;await signOut(auth)}
 }catch(e){fail(e)}
 finally{busy=false;window.tycoonCloudPending=dirty;if(ready&&dirty)timer=setTimeout(()=>save(),220)}
}
function canAct(){if(!ready||busy||dirty){alert('저장 완료 후 다시 눌러 주세요.');return false}return true}
window.addEventListener('tycoon-local-change',()=>{if(!ready)return;dirty=window.tycoonCloudPending=true;clearTimeout(timer);a.status('저장 대기 중…');timer=setTimeout(()=>save(),450)});
$('shareBtn').onclick=()=>{
 if(!canAct())return;
 if(sharing){save(false);return}
 if(!a.read().students.length){alert('학생 자료를 먼저 불러오세요.');return}
 show('담임에게 전체 기록 공유','<p>이 학년의 viewer 권한을 가진 <b>계정</b>에 이름·석차·특수교육·분리 관계·상담 메모 등 전체 자료가 전송됩니다. 담임 화면에서는 수정할 수 없습니다.</p><p>공유 대상과 학교의 이용 기준을 확인하세요. 부장 창을 닫아도 공유는 계속됩니다.</p><button id="agree">확인하고 공유 시작</button>');
 $('agree').onclick=()=>{modal.close();if(canAct())save(true)}
};
$('qrBtn').onclick=()=>{
 const url=new URL('./index.html',location.href).href,q=qrcode(0,'M');q.addData(url);q.make();
 show('담임 접속 QR','<div style="text-align:center">'+q.createImgTag(6,24)+'</div><p>태블릿에서 스캔하고 해당 학년 담임 계정으로 로그인하세요. 공유 시작 후 자료가 보입니다.</p><input id="address" readonly style="width:100%"><button id="copy">주소 복사</button>');
 $('address').value=url;$('copy').onclick=async()=>{try{await navigator.clipboard.writeText(url);$('copy').textContent='복사 완료'}catch{$('address').select()}}
};
$('finishBtn').onclick=()=>{
 if(!canAct())return;
 const raw=payload(),text=JSON.stringify({version:1,exported:new Date().toISOString(),...JSON.parse(raw)},null,2);
 show('회의 종료 및 삭제','<p>자료를 보관하려면 닫고 <b>공유 중지</b>만 누르세요. 아래 작업은 부장 자료와 담임 공유본, 이전 버전의 배치판·화면 자료까지 삭제합니다. 계정은 유지됩니다.</p><button id="getBackup">① 최신 JSON 백업 받기</button><p>② 방금 받은 파일을 선택해 확인하세요.</p><input id="verify" type="file" accept=".json"><p id="result"></p><button disabled id="purge" style="background:#a72c28;color:white">③ 서버 자료 삭제</button>');
 $('getBackup').onclick=()=>backup(text);
 $('verify').onchange=async e=>{const f=e.target.files[0];$('purge').disabled=true;const ok=!!f&&await f.text()===text;if(!$('result'))return;$('result').textContent=ok?'최신 백업 일치':'이번에 내려받은 파일을 선택하세요.';$('purge').disabled=!ok};
 $('purge').onclick=async()=>{if(!canAct()||payload()!==raw||!confirm('서버의 해당 학년 전체 편성 자료를 삭제하고 로그아웃할까요?'))return;modal.close();a.lock('삭제 결과 확인 중…');await save(false,true)}
};
window.addEventListener('tycoon-logout',async()=>{if(!canAct())return;if(sharing){if(!confirm('담임 공유를 중지하고 로그아웃할까요?'))return;await save(false);if(sharing||!ready||dirty)return}await signOut(auth)});
onAuthStateChanged(auth,async u=>{
 if(!u){location.replace('./index.html');return}
 try{
 const role=await getDocFromServer(doc(db,'roles',u.uid));if(role.data()?.role!=='admin')throw Error('학년부장 권한이 없습니다.');
 assignedGrade=role.data()?.grade;if(!['1','2','3','4','5'].includes(assignedGrade))throw Error('roles 문서의 grade 문자열을 확인하세요.');
 state=room('main_state');live=room('school_live');a.setGrade(Number(assignedGrade));
 const snap=await getDocFromServer(state);stamp=current(snap);
 if(snap.exists()){let r=snap.data();rev=Number(r.revision)||0;sharing=r.sharing===true;const model=r.app==='school167'?JSON.parse(r.payload):r.data;if(!model?.students)throw Error('기존 자료 형식 확인 필요');a.apply(model)}
 a.ready();ready=true;status()
 }catch(e){fail(e)}
});

setInterval(async()=>{
 if(!ready||!sharing||busy||dirty||sending)return;
 const screen=a.screen(),raw=JSON.stringify(screen),id=stamp;
 if(raw===lastScreen)return;
 sending=true;
 try{
 await runTransaction(db,async tx=>{
 const old=await tx.get(state);
 if(current(old)!==id||!old.data()?.sharing)return;
 tx.set(room('main_screen'),{...screen,id})
 });
 if(id===stamp)lastScreen=raw
 }catch(e){a.status('화면 전환 동기화 지연 · 연결 확인','#a23314')}finally{sending=false}
},650);
