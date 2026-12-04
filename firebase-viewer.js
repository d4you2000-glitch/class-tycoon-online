import {auth,db} from './firebase-core.js';
import {onAuthStateChanged,signOut} from 'https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js';
import {doc,getDoc,onSnapshot} from 'https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js';
const ref=doc(db,'rooms','main_board');let unsubscribe=null;
window.addEventListener('tycoon-logout',async()=>{await signOut(auth);location.replace('./index.html')});
window.addEventListener('tycoon-view-refresh',async()=>{try{const snap=await getDoc(ref);window.applyViewSnapshot(snap.exists()?snap.data():null)}catch(e){window.showViewStatus('🔴 새로고침 실패: '+e.message)}});
onAuthStateChanged(auth,async u=>{if(unsubscribe){unsubscribe();unsubscribe=null}if(!u){location.replace('./index.html');return}
try{const roleDoc=await getDoc(doc(db,'roles',u.uid));if(!roleDoc.exists()||!['admin','viewer'].includes(roleDoc.data().role))throw Error('열람 권한이 없습니다.');
unsubscribe=onSnapshot(ref,snap=>{window.applyViewSnapshot(snap.exists()?snap.data():null);window.showViewStatus('🟢 실시간 연결 · 읽기 전용')},e=>window.showViewStatus('🔴 동기화 실패: '+e.message));}
catch(e){window.showViewStatus('🔴 접속 실패: '+e.message)}});
