# ITDA — Frontend
이 폴더(`frontend/`)는 React Native(Expo) 기반 Android 앱 코드입니다. 

---

## 기술 스택

| 구분 | 사용 기술 |
| --- | --- |
| 프레임워크 | React Native, Expo (Expo Dev Client) |
| 라우팅 | Expo Router (파일 기반 라우팅) |
| 언어 | TypeScript |
| API 통신 | Axios (요청/응답 인터셉터) |
| 토큰 저장 | Expo SecureStore |
| 소셜 로그인 | expo-auth-session (Google), @react-native-seoul/naver-login, @react-native-seoul/kakao-login |
| 지도 | Kakao Map JavaScript SDK + react-native-webview |
| 이미지 | expo-image-picker, expo-image-manipulator |
| 사진 저장소 | Firebase Storage (Firebase 익명 인증) |

---

## 실행 방법

### 1. 사전 준비

- Node.js, npm
- Android Studio + Android 에뮬레이터
- 백엔드 서버(`backend/spring`)가 로컬 `3000` 포트에서 실행 중이어야 함.

### 2. 패키지 설치

```bash
cd frontend
npm install
```

### 3. 환경 변수 설정

`frontend/.env` 파일을 만들고 아래 항목을 채우기. (`.env`는 `.gitignore`에 포함되어 저장소에 올라가지 않음. 값은 팀 내부에서 공유.)

```env
EXPO_PUBLIC_GOOGLE_ANDROID_CLIENT_ID=
EXPO_PUBLIC_NAVER_CLIENT_ID=
EXPO_PUBLIC_NAVER_CLIENT_SECRET=
EXPO_PUBLIC_KAKAO_MAP_KEY=
EXPO_PUBLIC_FIREBASE_API_KEY=
```

| 변수 | 용도 |
| --- | --- |
| `EXPO_PUBLIC_GOOGLE_ANDROID_CLIENT_ID` | Google 로그인 |
| `EXPO_PUBLIC_NAVER_CLIENT_ID` / `EXPO_PUBLIC_NAVER_CLIENT_SECRET` | Naver 로그인 |
| `EXPO_PUBLIC_KAKAO_MAP_KEY` | 카카오맵 JavaScript SDK |
| `EXPO_PUBLIC_FIREBASE_API_KEY` | Firebase(사진 업로드) |

### 4. 개발 빌드 설치 (최초 1회 / 네이티브 패키지 추가 시)

소셜 로그인 SDK, 이미지 피커 등 네이티브 모듈을 사용하므로 Expo Go가 아닌 **Dev Client 빌드**가 필요함.

```bash
npx expo run:android
```

### 5. 개발 서버 실행

```bash
npx expo start --dev-client
```

### API 서버 주소

Android 에뮬레이터에서는 PC의 `localhost`를 `10.0.2.2`로 접근. API 기본 주소는 `src/api/axios.ts`에 정의됨.

```
http://10.0.2.2:3000/api
```

---

## 폴더 구조

```
frontend/
├── app.json                 # Expo 설정 (플러그인, Android 패키지명 등)
├── assets/images/           # 시작 화면 배경, 탭 아이콘 등
└── src/
    ├── app/                 # Expo Router 화면 (파일 = 화면 경로)
    │   ├── _layout.tsx      # 루트 Stack 레이아웃, Firebase 초기화
    │   ├── index.tsx        # 시작 화면 (소셜 로그인)
    │   ├── home.tsx         # 홈
    │   ├── recommend.tsx    # 여행지 추천
    │   ├── course.tsx       # 내 코스
    │   ├── board.tsx        # 트래블보드
    │   ├── profile.tsx      # 프로필 수정
    │   └── setting.tsx      # 설정 (로그아웃, 회원 탈퇴)
    ├── api/                 # 서버 API 호출 함수
    │   ├── axios.ts         # Axios 인스턴스, 토큰 인터셉터, 로그아웃
    │   ├── course.ts        # 코스
    │   ├── board.ts         # 트래블보드, 사진 등록/삭제
    │   ├── board-photo.ts   # Firebase Storage 사진 업로드
    │   ├── preference.ts    # 취향 옵션
    │   ├── recommend.ts     # 지역, 추천, 여행지 상세
    │   └── user.ts          # 내 정보
    ├── components/
    │   ├── app-tabs.tsx     # 공통 하단 탭 (홈 / 코스 / 보드 / 설정)
    │   └── kakao-map.tsx    # 카카오맵 WebView 컴포넌트
    ├── utils/token.ts       # SecureStore 토큰 저장/조회/삭제
    └── firebase.ts          # Firebase App, Auth, Storage 초기화
```









