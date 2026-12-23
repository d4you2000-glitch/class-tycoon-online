import {auth,db} from './firebase-core.js?v=school168a';
import {onAuthStateChanged,signOut} from 'https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js';
import {doc,getDocFromServer,onSnapshot} from 'https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js';
const a=window.tycoonCloudAdapter;let off=()=>{},started=false,source=null,focus=null;
function blank(message){
 started=false;source=null;a.clear();a.lock(message);
 const p=document.getElementById('onlineBlocking');p.style.flexDirection='column';
 const button=document.createElement('button');button.textContent='로그아웃';button.onclick=()=>signOut(auth);p.append(button)
}
window.addEventListener('tycoon-logout',()=>signOut(auth));
window.addEventListener('offline',()=>blank('연결 끊김 · 재접속 대기'));
onAuthStateChanged(auth,async u=>{
 off();blank('열람 권한 확인 중…');
 if(!u){location.replace('./index.html');return}
 try{
 const role=await getDocFromServer(doc(db,'roles',u.uid));if(!['admin','viewer'].includes(role.data()?.role))throw Error('담임 열람 권한이 없습니다.');
 const grade=role.data()?.grade;if(!['1','2','3','4','5'].includes(grade))throw Error('학년 권한이 없습니다.');
 const stopScreen=onSnapshot(doc(db,'grades',grade,'rooms','main_screen'),{includeMetadataChanges:true},s=>{
 focus=s.metadata.fromCache?null:s.data();if(focus&&source===focus.id)a.screen(focus)
 },()=>{focus=null});
 const stopLive=onSnapshot(doc(db,'grades',grade,'rooms','school_live'),{includeMetadataChanges:true},snap=>{
 if(snap.metadata.fromCache)return blank('서버 연결 확인 중…');
 if(!snap.exists())return blank('담임 공유 대기 중\n학년부장이 공유를 시작하면 자동으로 열립니다.');
 try{const r=snap.data();a.apply(JSON.parse(r.payload));if(!started){a.ready();started=true}source=r.id;if(focus&&source===focus.id)a.screen(focus);a.saved();a.status(grade+'학년 · 실시간 · #'+r.revision,'#086557')}
 catch(e){blank('자료 확인 실패 · '+e.message)}
 },e=>blank('공유 연결 중단 · '+e.message))
 off=()=>{stopScreen();stopLive()};
 }catch(e){blank(e.message)}
});
