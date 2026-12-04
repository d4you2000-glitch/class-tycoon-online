import { auth, db } from './firebase-core.js';
import { onAuthStateChanged,signOut } from 'https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js';
import { doc,getDoc,runTransaction,setDoc } from 'https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js';
const adapter=window.tycoonCloudAdapter;
const stateRef=doc(db,'rooms','main_state'),boardRef=doc(db,'rooms','main_board'),screenRef=doc(db,'rooms','main_screen');
let expectedRevision=0,dirty=false,saving=false,timer=null,blocked=false,screenLast='',screenQueued=false,screenBusy=false;
const validTabs=new Set(['import','assign','board','originBoard','summary','input','guide']);
// Screen sync is independent of student-data writes. Explicitly verify the current tab,
// retry missed navigation, and show a visible delivery status.
async function publishScreen(tab, force=false){
 if(blocked||!validTabs.has(tab))return;
 if(screenBusy){screenQueued=true;return;}
 if(!force && screenLast===tab)return;
 screenBusy=true;
 try{
   await setDoc(screenRef,{tab,updatedAt:new Date().toISOString()});
   screenLast=tab;
   screenMessage('✓ 화면 전송: '+tab,'#17743b');
 }catch(e){screenMessage('⚠ 화면 전송 실패: '+e.message,'#c22');}
 finally {screenBusy=false; if(screenQueued){screenQueued=false;const latest=adapter.screen();if(latest!==screenLast)publishScreen(latest,true)}}
}
function screenMessage(msg,color){
 const el=document.getElementById('onlineScreenSync');
 if(el){el.textContent=msg;el.style.color=color||'#1964a9'}
}
window.addEventListener('tycoon-screen-change',e=>publishScreen(e.detail?.tab,true));
// Fallback for in-app navigation that bypasses the tab click handler.
setInterval(()=>{if(!blocked && adapter.screen()!==screenLast)publishScreen(adapter.screen(),true)},2500);
window.tycoonCloudPending=false;
function errorStop(e){blocked=true;adapter.block();adapter.status('⚠ 저장 중단: '+e.message,'#c22');adapter.lock('⚠ 온라인 저장이 중단됐습니다.\n'+e.message+'\nJSON 백업 후 페이지를 새로고침하세요.');}
function safeBoard(state){return {config:{targetCount:Number(state?.config?.targetCount)||7},students:(state?.students||[]).map(s=>({name:String(s.name||''),sex:String(s.sex||''),grade:Number(s.grade)||0,number:Number(s.number)||0,newClass:String(s.newClass||''),transfer:Boolean(s.transfer)}))};}
async function flush(){if(blocked||!dirty||saving)return;saving=true;dirty=false;window.tycoonCloudPending=true;
const snapshot=adapter.read();const board=safeBoard(snapshot);adapter.status('● Firebase 저장 중…','#9a6400');
try{const newRevision=await runTransaction(db,async tx=>{const server=await tx.get(stateRef);const revision=server.exists()?Number(server.data().revision)||0:0;
if(revision!==expectedRevision)throw Error('다른 관리자 화면에서 변경되었습니다. 재접속하여 최신 자료를 확인하세요.');
const next=revision+1,updatedAt=new Date().toISOString();
tx.set(stateRef,{revision:next,updatedAt,data:snapshot});tx.set(boardRef,{revision:next,updatedAt,data:board});return next;});
expectedRevision=newRevision;adapter.saved();adapter.status('✓ Firebase 저장 완료 · #'+newRevision,'#17743b');}
catch(e){dirty=true;errorStop(e)}finally{saving=false;window.tycoonCloudPending=dirty||saving;if(dirty&&!blocked){clearTimeout(timer);timer=setTimeout(flush,350)}}}
window.addEventListener('tycoon-local-change',()=>{if(blocked)return;dirty=true;window.tycoonCloudPending=true;clearTimeout(timer);timer=setTimeout(flush,600)});
window.addEventListener('tycoon-logout',async()=>{if(window.tycoonCloudPending){alert('저장이 끝나지 않았습니다. 상태 표시를 확인하세요.');return}await signOut(auth);location.replace('./index.html')});
onAuthStateChanged(auth,async u=>{if(!u){location.replace('./index.html');return}try{const roleDoc=await getDoc(doc(db,'roles',u.uid));if(!roleDoc.exists()||roleDoc.data().role!=='admin')throw Error('관리자 계정이 아닙니다.');
const latest=await getDoc(stateRef);if(latest.exists()){expectedRevision=Number(latest.data().revision)||0;adapter.apply(latest.data().data)}
adapter.ready();await publishScreen(adapter.screen(),true);adapter.status('✓ Firebase 연결 · #'+expectedRevision,'#17743b');}
catch(e){adapter.status('접속 실패: '+e.message,'#c22');adapter.lock('관리자 인증 또는 연결 실패: '+e.message)}});
