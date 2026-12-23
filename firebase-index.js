import { auth,db } from './firebase-core.js?v=school168a';
import { signInWithEmailAndPassword, onAuthStateChanged } from 'https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js';
import { doc,getDoc } from 'https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js';
const $=id=>document.getElementById(id), status=$('status');
onAuthStateChanged(auth,async u=>{if(!u)return;try{const snap=await getDoc(doc(db,'roles',u.uid));const role=snap.exists()?snap.data().role:'';
 if(!['1','2','3','4','5'].includes(snap.data()?.grade)){status.textContent='학년 권한이 없습니다. roles의 grade를 확인하세요.';return}
 if(role==='admin') location.replace('./admin.html');else if(role==='viewer')location.replace('./viewer.html');
 else status.textContent='등록된 역할이 없는 계정입니다. Firebase roles 문서를 확인하세요.';
}catch(e){status.textContent='권한 확인 실패: '+e.message}});
$('login').onsubmit=async e=>{e.preventDefault();status.textContent='로그인 중…';try{await signInWithEmailAndPassword(auth,$('email').value.trim(),$('password').value)}catch(err){status.textContent='로그인 실패: '+err.message}};
