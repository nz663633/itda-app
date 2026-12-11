# ITDA (잇다)

> 취향과 장소를 잇고, 순간과 기록을 잇는 통합 여행 플래너

<br>

## 📌 프로젝트 소개

**itda**는 사용자가 고른 취향 태그를 바탕으로 맞는 여행지를 추천하고, 추천받은 여행지로 여행 코스를 만들어 주는 모바일 앱입니다.

여행을 계획할 때 "어디를 가야 할지" 막막한 순간이 많습니다. itda는 한국관광공사 TourAPI의 여행지 데이터를 태그와 연결해, 사용자가 **취향만 고르면** 어울리는 여행지를 찾고 바로 코스로 엮을 수 있도록 돕습니다.

- 취향 태그 선택 → 맞춤 여행지 추천
- 추천 여행지로 나만의 여행 코스 생성
- 트래블 보드에 여행 이미지 기록

<br>

## 🛠 기술 스택

| 구분 | 기술 |
| --- | --- |
| **Frontend** | React Native, Expo (expo-router), TypeScript |
| **Backend** | Spring Boot, Java 21 |
| **Database** | PostgreSQL (Supabase) |
| **Cloud / BaaS** | Firebase (Storage) |
| **Deploy** | Render (Spring Boot 서버 배포) |
| **Dev Environment** | 로컬 Spring Boot 서버 + Expo 개발 서버 (앱 개발 시 로컬 서버에 연결) |
| **Open API** | 한국관광공사 TourAPI |
| **Social Login** | 카카오 로그인, 네이버 로그인, 구글 로그인 |
| **Collaboration** | Git, GitHub |

> 서버는 Render에 배포되어 있으며, 앱은 개발 단계에서 로컬 서버에 연결해 테스트합니다.

<br>

## 주요 기능

### 1. 취향 태그 기반 여행지 추천
- 사용자가 관심 있는 취향 태그를 선택하면, 태그와 연결된 여행지를 추천합니다.
- TourAPI 데이터를 기반으로 태그–여행지 관계를 DB에 구축했습니다.

### 2. 여행 코스 생성
- 추천받은 여행지를 조합해 나만의 여행 코스를 만들 수 있습니다.

### 3. 간편 로그인
- 카카오 · 네이버 · 구글 소셜 로그인을 지원합니다.

### 4. 트래블 보드
- 여행 사진을 Firebase Storage에 업로드하고 보드 형태로 기록합니다.

<br>

## 🚀 실행 방법

각 파트의 실행 방법은 아래 문서를 참고해 주세요.

- [Frontend 실행 가이드](./frontend/README.md)

<br>

## 👥 팀원 및 역할

| 이름 | 역할 | 담당 |
| --- | --- | --- |
| 심현지 | Database | TourAPI 기반 DB 구축, ERD 설계, Firebase 연동, Render 배포 |
| 유효지 | Backend | 명세 작성(Postman), Spring Boot 서버 구축, API 개발 |
| 류다인 | Frontend | UI 설계, React Native 앱 개발 |