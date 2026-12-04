import {auth,db} from './firebase-core.js';
import {onAuthStateChanged,signOut} from 'https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js';
import {doc,getDoc,onSnapshot} from 'https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js';
const adapter=window.tycoonCloudAdapter;
const stateRef=doc(db,'rooms','main_state'),screenRef=doc(db,'rooms','main_screen');
let subscriptions=[];
function stop(){subscriptions.forEach(f=>f());subscriptions=[]}
window.addEventListener('tycoon-logout',async()=>{await signOut(auth);location.replace('./index.html')});
function syncTab(value){const tab=String(value||'board');const button=document.querySelector(`.tab[data-tab="${tab}"]`);if(!button)return; // programmatic event dispatch is not a real user click
button.click()}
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
  subscriptions.push(onSnapshot(screenRef,snap=>{if(snap.exists())syncTab(snap.data().tab)},err=>adapter.status('화면 전환 동기화 실패: '+err.message,'#c22')));
  adapter.ready();
 }catch(e){adapter.lock('열람자 로그인 또는 권한 확인 실패: '+e.message)}
});
