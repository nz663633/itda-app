// 트래블보드 사진 업로드
// 흐름: 사진 리사이즈 → Firebase 익명 로그인 → Storage 업로드 → getDownloadURL → 서버 등록
import { signInAnonymously } from 'firebase/auth';
import { ref, uploadBytes, getDownloadURL, deleteObject } from 'firebase/storage';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import type { ImagePickerAsset } from 'expo-image-picker';
import { auth, storage } from '@/firebase';
import { addBoardPhoto, type BoardPhoto } from '@/api/board';
// 보드당 최대 사진 수 (서버 제한과 동일)
export const MAX_BOARD_PHOTOS = 20;
// 긴 변 기준 최대 크기(px)
const MAX_SIDE = 1280;
// Firebase 익명 로그인 (이미 로그인돼 있으면 건너뜀)
const ensureFirebaseLogin = async () => {
  
if (!auth.currentUser) {
    
await signInAnonymously(auth);
  
}
};
// 큰 사진은 줄이고 JPEG로 압축
const resizeImage = async (asset: ImagePickerAsset) => {
  
const context = ImageManipulator.manipulate(asset.uri);
  
if (asset.width > MAX_SIDE || asset.height > MAX_SIDE) {
    
if (asset.width >= asset.height) {
      
context.resize({ width: MAX_SIDE });
    
} else {
      
context.resize({ height: MAX_SIDE });
    
}
  
}
  
const image = await context.renderAsync();
  
const result = await image.saveAsync({
    
compress: 0.7,
    
format: SaveFormat.JPEG,
  
});
  
return result.uri;
};
// 로컬 파일 uri → Blob 
const uriToBlob = (uri: string) =>
  
new Promise<Blob>((resolve, reject) => {
    
const xhr = new XMLHttpRequest();
    
xhr.onload = () => resolve(xhr.response as Blob);
    
xhr.onerror = () => reject(new Error('이미지 파일을 읽지 못했습니다.'));
    
xhr.responseType = 'blob';
    
xhr.open('GET', uri, true);
    
xhr.send(null);
  
});
// 사진 1장 업로드 + 서버 등록
export const uploadBoardPhoto = async (
  
boardId: number,
  
asset: ImagePickerAsset
): Promise<BoardPhoto> => {
  
await ensureFirebaseLogin();
  
const resizedUri = await resizeImage(asset);
  
const blob = await uriToBlob(resizedUri);
  
// 경로: boards/{boardId}/{시간}.jpg
  
const storageRef = ref(
    
storage,
    
`boards/${boardId}/${Date.now()}_${Math.floor(Math.random() * 1000)}.jpg`
  
);
  
try {
    
await uploadBytes(storageRef, blob, { contentType: 'image/jpeg' });
  
} finally {
    
// RN Blob은 메모리 해제를 직접 해줘야 함
    
(blob as Blob & { close?: () => void }).close?.();
  
}
  
// gs:// 주소가 아니라 꼭 getDownloadURL 결과를 서버에 보내야 함
  
const downloadUrl = await getDownloadURL(storageRef);
  
try {
    
return await addBoardPhoto(boardId, downloadUrl);
  
} catch (error) {
    
// 서버 등록 실패(20장 초과 등) 시 Storage에 올라간 파일 정리 (실패해도 무시)
    
await deleteObject(storageRef).catch(() => {});
    
throw error;
  
}
};
