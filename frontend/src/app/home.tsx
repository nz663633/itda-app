//홈 화면.
import AppTabs from '@/components/app-tabs';
import { Text, View, Image, Pressable, ScrollView, StyleSheet, Animated, PanResponder, Modal, TextInput} from 'react-native';
import { useCallback, useRef, useState } from 'react';
import { useFocusEffect, useRouter } from 'expo-router';
import KakaoMap, { KakaoMapHandle, Place } from '@/components/kakao-map';
import { getMyProfile, UserProfile } from '@/api/user';
import { getCourses, Course } from '@/api/course';
import { getBoards, getBoardDetail, Board } from '@/api/board';
// 추억 카드에 쓸 데이터 (보드 + 대표 사진)
type MemoryItem = Board & { thumbnail: string | null };
// "2026-09-20" 또는 ISO 문자열 -> "2026.09.20"
const formatDate = (value?: string | null) => {
  
if (!value) return '';
  
return value.slice(0, 10).replace(/-/g, '.');
};
export default function HomeScreen() {
const router = useRouter();
  
{/* 서버 데이터 */}
const [profile, setProfile] = useState<UserProfile | null>(null);
const [courses, setCourses] = useState<Course[]>([]);
const [memories, setMemories] = useState<MemoryItem[]>([]);
const [loading, setLoading] = useState(true);
const loadHome = useCallback(async () => {
  
// 하나가 실패해도 나머지는 보이도록 allSettled 사용
  
const [profileRes, courseRes, boardRes] = await Promise.allSettled([
    
getMyProfile(),
    
getCourses(),
    
getBoards(),
  
]);
  
if (profileRes.status === 'fulfilled') setProfile(profileRes.value);
  
else console.log('프로필 조회 실패', profileRes.reason);
  
if (courseRes.status === 'fulfilled') {
    
// 최근에 만든 코스가 앞에 오도록 id 내림차순, 3개만
    
const recent = [...(courseRes.value ?? [])]
      
.sort((a, b) => b.course_id - a.course_id)
      
.slice(0, 3);
    
setCourses(recent);
  
} else console.log('코스 조회 실패', courseRes.reason);
  
if (boardRes.status === 'fulfilled') {
    
// 최근 방문일 순으로 2개
    
const recentBoards = [...(boardRes.value ?? [])]
      
.sort((a, b) => (b.visited_at ?? '').localeCompare(a.visited_at ?? ''))
      
.slice(0, 2);
    
// 목록 API에는 사진이 없어서 상세에서 첫 사진만 가져옴
    
const withPhotos = await Promise.all(
      
recentBoards.map(async (board) => {
        
try {
          
const detail = await getBoardDetail(board.board_id);
          
return { ...board, thumbnail: detail.photos?.[0]?.image_url ?? null };
        
} catch {
          
return { ...board, thumbnail: null };
        
}
      
})
    
);
    
setMemories(withPhotos);
  
} else console.log('보드 조회 실패', boardRes.reason);
  
setLoading(false);
}, []);
// 다른 화면 갔다가 돌아오면 다시 불러오기
useFocusEffect(
  
useCallback(() => {
    
loadHome();
  
}, [loadHome])
);
  
{/* 지도 드래그 설정 */}
const mapHeight = useRef(new Animated.Value(90)).current;
const mapRef = useRef<KakaoMapHandle>(null);
const [searchVisible, setSearchVisible] = useState(false);
const [keyword, setKeyword] = useState('');
const [results, setResults] = useState<Place[]>([]);
const handleSearch = () => {
  
if (!keyword.trim()) return;
  
mapRef.current?.searchPlace(keyword);
};
const handleSelect = (place: Place) => {
  
mapRef.current?.addMarker(place);
  
setSearchVisible(false);
  
setKeyword('');
  
setResults([]);
  
// 지도 영역 펼치기
  
Animated.spring(mapHeight, { toValue: 700, useNativeDriver: false }).start();
};
const panResponder = PanResponder.create({  //panResponder : 사용자 터치, 드래그 동작 감지
  
onMoveShouldSetPanResponder: (_, gesture) => {
    
return Math.abs(gesture.dy) > 5;
  
},
  
onPanResponderMove: (_, gesture) => {
    
const newHeight = 90 - gesture.dy;
    
if (newHeight >= 90 && newHeight <= 700) { //지도 부분 최대높이 700
      
mapHeight.setValue(newHeight);
    
}
  
},
  
onPanResponderRelease: (_, gesture) => {
    
const targetHeight =
      
gesture.dy < -100 ? 700 : 90;
    
Animated.spring(mapHeight, {
      
toValue: targetHeight,
      
useNativeDriver: false,
    
}).start();
  
},
});
  
return (
    
<View style={styles.container}>
      
<ScrollView
        
style={styles.scroll}
        
contentContainerStyle={styles.content}
        
showsVerticalScrollIndicator={false}
      
>
        
<View style={styles.header}>
          
<Text style={styles.subTitle}>안녕하세요</Text>
          
<Text style={styles.title}>{profile?.user_name ?? '여행자'}님.</Text>
        
</View>
        
{/* 1. 인사 + 여행지 추천 */}
        
<View style={styles.section}>
          
<View style={styles.greetingCard}>
            
<Text style={styles.greetingText}>오늘은 어디로 떠나볼까요?</Text>
            
<Pressable style={styles.primaryButton} onPress={() => router.push('/recommend')}>
              
<Text style={styles.primaryButtonText}>여행지 추천받기 ›</Text>
            
</Pressable>
          
</View>
        
</View>
        
{/* 2. 내 코스 */}
        
<View style={styles.section}>
          
<View style={styles.sectionHeader}>
            
<Text style={styles.sectionTitle}>내 코스</Text>
            
<Pressable onPress={() => router.push('/course')}>
              
<Text style={styles.moreText}>전체보기 ›</Text>
            
</Pressable>
          
</View>
          
{loading ? (
            
<Text style={styles.loadingText}>불러오는 중...</Text>
          
) : courses.length === 0 ? (
            
<View style={styles.emptyBox}>
              
<Text style={styles.emptyText}>아직 만든 코스가 없어요</Text>
              
<Pressable style={styles.primaryButton} onPress={() => router.push('/course')}>
                
<Text style={styles.primaryButtonText}>코스 만들기</Text>
              
</Pressable>
            
</View>
          
) : (
            
<ScrollView
              
horizontal
              
showsHorizontalScrollIndicator={false}
              
contentContainerStyle={styles.courseList}
            
>
              
{courses.map((course) => (
                
<Pressable
                  
key={course.course_id}
                  
style={styles.courseCard}
                  
onPress={() => router.push('/course')}
                
>
                  
<View style={styles.courseImage}>
                    
<Text style={styles.courseImageText}>{course.destination_count}</Text>
                  
</View>
                  
<View style={styles.courseInfo}>
                    
<Text style={styles.courseTitle} numberOfLines={1}>{course.course_title}</Text>
                    
<Text style={styles.courseLocation}>여행지 {course.destination_count}곳</Text>
                  
</View>
                
</Pressable>
              
))}
            
</ScrollView>
          
)}
        
</View>
        
{/* 3. 추억 돌아보기 */}
        
<View style={styles.section}>
          
<View style={styles.sectionHeader}>
            
<Text style={styles.sectionTitle}>추억 돌아보기</Text>
            
<Pressable onPress={() => router.push('/board')}>
              
<Text style={styles.moreText}>전체보기 ›</Text>
            
</Pressable>
          
</View>
          
{loading ? (
            
<Text style={styles.loadingText}>불러오는 중...</Text>
          
) : memories.length === 0 ? (
            
<View style={styles.emptyBox}>
              
<Text style={styles.emptyText}>아직 남긴 여행 기록이 없어요</Text>
              
<Pressable style={styles.primaryButton} onPress={() => router.push('/board')}>
                
<Text style={styles.primaryButtonText}>기록 남기기</Text>
              
</Pressable>
            
</View>
          
) : (
            
memories.map((memory, index) => (
              
<View key={memory.board_id}>
                
{index > 0 && <View style={styles.memoryGap} />}
                
<Pressable style={styles.memoryCard} onPress={() => router.push('/board')}>
                  
<View style={styles.memoryImage}>
                    
{memory.thumbnail && (
                      
<Image source={{ uri: memory.thumbnail }} style={styles.memoryPhoto} />
                    
)}
                  
</View>
                  
<View style={styles.memoryInfo}>
                    
<Text style={styles.memoryLocation} numberOfLines={1}>
                      
{memory.places?.[0]?.destination_name ?? memory.course_title}
                    
</Text>
                    
<View style={styles.memoryBottom}>
                      
<Text style={styles.memoryName} numberOfLines={1}>{memory.board_title}</Text>
                      
<Text style={styles.memoryDate}>{formatDate(memory.visited_at)}</Text>
                    
</View>
                  
</View>
                
</Pressable>
              
</View>
            
))
          
)}
        
</View>
        
</ScrollView>
        
<Animated.View style={[styles.mapSection, { height: mapHeight}]}>
            
<KakaoMap ref={mapRef} onSearchResult={setResults}/>
            
<View style={styles.mapOverlay}>
              
<View style={styles.mapHandle} {...panResponder.panHandlers}>
                
<View style={styles.handle} />
              
</View>
              
              
<Text style={styles.mapTitle}>내 여행 지도</Text>
              
<Text style={styles.mapSubTitle}>
              
위로 올려 여행 기록을 확인해보세요
              
</Text>
             
</View>
            
<Pressable
              
style={styles.addMarkerButton}
              
onPress={() => {
                    
setSearchVisible(true)
              
}}
            
>
                
<Text style={styles.addMarkerText}>+</Text>
            
</Pressable>
        
</Animated.View>
      
      
<Modal visible={searchVisible} animationType="slide" onRequestClose={() => setSearchVisible(false)}>
  
<View style={styles.searchContainer}>
    
<View style={styles.searchHeader}>
      
<TextInput
        
style={styles.searchInput}
        
placeholder="다녀온 장소를 검색해보세요"
        
value={keyword}
        
onChangeText={setKeyword}
        
onSubmitEditing={handleSearch}
        
returnKeyType="search"
        
autoFocus
      
/>
      
<Pressable onPress={() => setSearchVisible(false)}>
        
<Text style={styles.searchClose}>닫기</Text>
      
</Pressable>
    
</View>
    
<ScrollView keyboardShouldPersistTaps="handled">
      
{results.map((place) => (
        
<Pressable key={place.id} style={styles.resultItem} onPress={() => handleSelect(place)}>
          
<Text style={styles.resultName}>{place.name}</Text>
          
<Text style={styles.resultAddress}>{place.address}</Text>
        
</Pressable>
      
))}
    
</ScrollView>
  
</View>
</Modal>
      
      
<AppTabs />
    
</View>
  
);
}
const styles = StyleSheet.create({
  
container: {
    
flex: 1,
    
backgroundColor: '#FFFFFF',
  
},
  
scroll: {
    
flex: 1,
  
},
  
content: {
    
paddingTop: 85,
    
paddingHorizontal: 24,
    
paddingBottom: 110,
  
},
  
/* 상단 */
  
header: {
    
marginBottom: 30,
  
},
  
title: {
    
fontSize: 25,
    
fontWeight: '700',
    
color: '#222222',
    
marginBottom: 8,
  
},
  
subTitle: {
    
fontSize: 14,
    
color: '#888888',
  
},
  
/* 공통 섹션 */
  
section: {
    
marginBottom: 32,
  
},
  
sectionHeader: {
    
flexDirection: 'row',
    
justifyContent: 'space-between',
    
alignItems: 'center',
    
marginBottom: 14,
  
},
  
sectionTitle: {
    
fontSize: 20,
    
fontWeight: '700',
    
color: '#222222',
    
marginBottom: 14,
  
},
  
moreText: {
    
fontSize: 13,
    
color: '#999999',
  
},
  
/* 내 코스 */
  
courseList: {
    
gap: 12,
  
},
  
courseCard: {
    
width: 180,
    
height: 220,
    
backgroundColor: '#FFFFFF',
    
borderRadius: 18,
    
borderWidth: 1,
    
borderColor: '#EEEEEE',
    
padding: 10,
  
},
  
courseImage: {
    
width: '100%',
    
height: 120,
    
borderRadius: 12,
    
backgroundColor: '#DCEFF2',
    
justifyContent: 'center',
    
alignItems: 'center',
  
},
  
courseInfo: {
    
padding: 12,
  
},
  
courseTitle: {
    
fontSize: 15,
    
fontWeight: '600',
    
color: '#333333',
    
marginBottom: 5,
  
},
  
courseLocation: {
    
fontSize: 12,
    
color: '#999999',
  
},
  
/* 추억 돌아보기 */
  
memoryCard: {
    
width: '100%',
    
borderRadius: 18,
    
backgroundColor: '#FFFFFF',
    
borderWidth: 1,
    
borderColor: '#EEEEEE',
    
padding: 10,
  
},
  
memoryImage: {
    
width: '100%',
    
height: 180,
    
borderRadius: 12,
    
backgroundColor: '#DCEFF2',
    
justifyContent: 'center',
    
alignItems: 'center',
  
},
  
memoryInfo: {
    
padding: 16,
    
paddingTop: 14,
  
},
  
memoryLocation: {
    
fontSize: 22,
    
fontWeight: '700',
    
color: '#222222',
    
marginBottom: 10,
  
},
  
memoryBottom: {
    
flexDirection: 'row',
    
alignItems: 'center',
  
},
  
memoryName: {
    
flex: 1,
    
fontSize: 13,
    
color: '#777777',
  
},
  
memoryDate: {
    
fontSize: 12,
    
color: '#999999',
  
},
  
/* 인사 + 추천 */
  
greetingCard: {
    
borderRadius: 18,
    
backgroundColor: '#F4FAFB',
    
padding: 20,
  
},
  
greetingText: {
    
fontSize: 16,
    
fontWeight: '600',
    
color: '#333333',
    
marginBottom: 14,
  
},
  
primaryButton: {
    
alignSelf: 'flex-start',
    
backgroundColor: '#5EB1BF',
    
borderRadius: 12,
    
paddingVertical: 10,
    
paddingHorizontal: 16,
  
},
  
primaryButtonText: {
    
fontSize: 14,
    
fontWeight: '700',
    
color: '#FFFFFF',
  
},
  
/* 빈 상태 */
  
emptyBox: {
    
borderRadius: 18,
    
borderWidth: 1,
    
borderColor: '#EEEEEE',
    
padding: 20,
    
alignItems: 'center',
  
},
  
emptyText: {
    
fontSize: 13,
    
color: '#999999',
    
marginBottom: 12,
  
},
  
courseImageText: {
    
fontSize: 28,
    
fontWeight: '700',
    
color: '#5EB1BF',
  
},
  
memoryPhoto: {
    
width: '100%',
    
height: '100%',
    
borderRadius: 12,
  
},
  
memoryGap: {
    
height: 12,
  
},
  
loadingText: {
    
fontSize: 13,
    
color: '#999999',
  
},
  
/* 여행 지도 */
  
mapSection: {
  
position: 'absolute',
  
left: 0,
  
right: 0,
  
bottom: 70,
  
backgroundColor: '#FFFFFF',
  
borderTopLeftRadius: 24,
  
borderTopRightRadius: 24,
  
shadowColor: '#000',
  
shadowOffset: {
    
width: 0,
    
height: -3,
  
},
  
shadowOpacity: 0.12,
  
shadowRadius: 8,
  
elevation: 5,
  
},
  
mapHandle: {
  
height: 35,
  
justifyContent: 'center',
  
alignItems: 'center',
  
},
  
handle: {
    
width: 42,
    
height: 5,
    
borderRadius: 3,
    
backgroundColor: '#CCCCCC',
    
marginBottom: 18,
  
},
  
mapTitle: {
    
fontSize: 18,
    
fontWeight: '700',
    
color: '#333333',
    
marginBottom: 6,
  
},
  
mapSubTitle: {
    
fontSize: 12,
    
color: '#999999',
  
},
mapOverlay: {
  
position: 'absolute',
  
top: 0,
  
left: 0,
  
right: 0,
  
zIndex: 10,
},
/*마커 추가 버튼 */
addMarkerButton: {
  
position: 'absolute',
  
right: 20,
  
bottom: 20,
  
width: 52,
  
height: 52,
  
borderRadius: 26,
  
backgroundColor: '#FFFFFF',
  
justifyContent: 'center',
  
alignItems: 'center',
  
elevation: 5,
  
shadowColor: '#000',
  
shadowOpacity: 0.15,
  
shadowRadius: 5,
  
shadowOffset: {
    
width: 0,
    
height: 2,
  
},
},
addMarkerText: {
  
fontSize: 30,
  
fontWeight: '300',
  
color: '#208AEF',
  
lineHeight: 32,
},
searchContainer: { flex: 1, backgroundColor: '#fff', paddingTop: 60 },
searchHeader: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, gap: 12 },
searchInput: { flex: 1, height: 44, borderRadius: 12, backgroundColor: '#f2f2f2', paddingHorizontal: 14, fontSize: 16 },
searchClose: { fontSize: 16, color: '#555' },
resultItem: { paddingHorizontal: 16, paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: '#eee' },
resultName: { fontSize: 16, fontWeight: '600' },
resultAddress: { fontSize: 13, color: '#888', marginTop: 2 }
});
