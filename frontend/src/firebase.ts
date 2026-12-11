import { initializeApp, getApp, getApps } from "firebase/app";
import { initializeAuth, getAuth, type Auth } from "firebase/auth";
// firebase 타입 정의에 RN 전용 함수가 빠져 있어서 TS 오류만 무시 (실행 시엔 RN용 빌드가 로드돼서 정상 동작)
// @ts-expect-error getReactNativePersistence는 React Native 빌드에만 있음
import { getReactNativePersistence } from "firebase/auth";
import { getStorage } from "firebase/storage";
import AsyncStorage from "@react-native-async-storage/async-storage";
const firebaseConfig = {
  
apiKey: process.env.EXPO_PUBLIC_FIREBASE_API_KEY,
  
authDomain: "itda-1a07d.firebaseapp.com",
  
projectId: "itda-1a07d",
  
storageBucket: "itda-1a07d.firebasestorage.app",
  
messagingSenderId: "438336496525",
  
appId: "1:438336496525:web:fdd148633fac05be1013c4",
};
// [변경] 핫리로드 때 두 번 초기화되지 않도록
export const app = getApps().length ? getApp() : initializeApp(firebaseConfig);
// [추가] Firebase Auth (익명 로그인용)
// AsyncStorage에 로그인 상태를 저장해서 앱을 껐다 켜도 같은 익명 계정을 유지
let firebaseAuth: Auth;
try {
  
firebaseAuth = initializeAuth(app, {
    
persistence: getReactNativePersistence(AsyncStorage),
  
});
} catch {
  
// 이미 초기화된 경우(핫리로드 등)에는 기존 인스턴스 사용
  
firebaseAuth = getAuth(app);
}
export const auth = firebaseAuth;
// [추가] Firebase Storage (트래블보드 사진 저장용)
export const storage = getStorage(app);
