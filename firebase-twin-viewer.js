import {auth,db} from './firebase-core.js';
import {onAuthStateChanged,signOut} from 'https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js';
import {doc,getDoc,onSnapshot} from 'https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js';
const adapter=window.tycoonCloudAdapter;
const stateRef=doc(db,'rooms','main_state'),screenRef=doc(db,'rooms','main_screen');
let subscriptions=[];let lastTab='',lastTimestamp='',screenPoll=null;
function stop(){subscriptions.forEach(f=>f());subscriptions=[];if(screenPoll)clearInterval(screenPoll);screenPoll=null}
window.addEventListener('tycoon-logout',async()=>{await signOut(auth);location.replace('./index.html')});
function screenMessage(msg,color){const el=document.getElementById('viewerScreenSync');if(el){el.textContent=msg;el.style.color=color||'#1763b4'}}
function syncTab(value,when){
 const tab=String(value||'board');
 if(tab!==lastTab || String(when||'')!==lastTimestamp){
  try{adapter.setScreen(tab); lastTab=tab;lastTimestamp=String(when||'');screenMessage('✓ 학년부장 화면 수신: '+tab,'#17743b')}
  catch(e){screenMessage('⚠ 화면 적용 실패: '+e.message,'#c22')}
 }
}
async function verifyScreen(){try{const snap=await getDoc(screenRef);if(snap.exists())syncTab(snap.data().tab,snap.data().updatedAt)}catch(e){screenMessage('⚠ 화면 확인 실패: '+e.message,'#c22')}}
onAuthStateChanged(auth,async user=>{
 stop();if(!user){location.replace('./index.html');return}
 try{
  const roleDoc=await getDoc(doc(db,'roles',user.uid));
  if(!roleDoc.exists()||!['admin','viewer'].includes(roleDoc.data().role))throw Error('열람 권한이 없습니다.');
  // Subscribe to full source document. All approved viewers therefore receive all V165 student detail fields.
  subscriptions.push(onSnapshot(stateRef,snap=>{
   if(snap.exists()){adapter.apply(snap.data().data);adapter.saved();adapter.status('✓ 실시간 동기화 · #'+String(snap.data().revision||0),'#17743b')}
   else adapter.status('학년부장이 학생 자료를 게시하기 전입니다.','#9a6400');
  },err=>adapter.lock('자료 열람 실패: '+err.message)));
  subscriptions.push(onSnapshot(screenRef,snap=>{if(snap.exists())syncTab(snap.data().tab,snap.data().updatedAt);else screenMessage('화면 게시 대기 중','#9a6400')},err=>screenMessage('⚠ 화면 수신 실패: '+err.message,'#c22')));
  screenPoll=setInterval(verifyScreen,5000);await verifyScreen();
  adapter.ready();
 }catch(e){adapter.lock('열람자 로그인 또는 권한 확인 실패: '+e.message)}
});
