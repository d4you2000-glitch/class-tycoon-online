import { initializeApp } from 'https://www.gstatic.com/firebasejs/13.4.0/firebase-app.js';
import { getAuth, setPersistence, browserSessionPersistence } from 'https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js';
import { getFirestore } from 'https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js';
import { firebaseConfig } from './firebase-config.js';
if(!firebaseConfig.apiKey || firebaseConfig.apiKey.includes('PASTE_')) {
 throw new Error('firebase-config.js에 Firebase 웹 앱 설정을 먼저 입력하세요.');
}
const app=initializeApp(firebaseConfig);
export const auth=getAuth(app);
await setPersistence(auth,browserSessionPersistence);
export const db=getFirestore(app);
