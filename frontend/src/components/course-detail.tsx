// 코스 상세 (풀스크린)
// - 위: 코스 경로 지도 (순서 번호 마커 + 선)
// - 여행지 목록: ▲▼ 순서 변경, 삭제
// - 제목 수정 / 코스 삭제는 ⋮ 메뉴
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  
ActivityIndicator,
  
Alert,
  
Animated,
  
useWindowDimensions,
  
KeyboardAvoidingView,
  
Modal,
  
Platform,
  
Pressable,
  
ScrollView,
  
StyleSheet,
  
Text,
  
TextInput,
  
View,
} from 'react-native';
import { useRouter } from 'expo-router';
import CourseRouteMap, {
  
type CourseRouteMapHandle,
  
type RoutePoint,
  
type RouteSelection,
} from '@/components/course-route-map';
import {
  
getCourseDetail,
  
updateCourse,
  
deleteCourse,
  
removeDestinationFromCourse,
  
updateCourseDestinationOrder,
  
optimizeCourse,
  
type CourseDestination,
  
type CourseOptimizeResult,
} from '@/api/course';
import { getDestinationDetail } from '@/api/recommend';
const PRIMARY = '#5EB1BF';
const PRIMARY_TINT = '#DCEFF2';
type CourseDetail = {
  
course_id: number;
  
course_title: string;
  
destinations: CourseDestination[];
};
type Coord = { latitude: number; longitude: number };
type Props = {
  
visible: boolean;
  
courseId: number | null;
  
onClose: () => void;
  
onChanged: () => void; // 목록 다시 불러오기 (제목·여행지 수 변경)
};
// 서버 에러 메시지 꺼내기 ({ error: '...' })
const getErrorMessage = (error: any, fallback: string) =>
  
error?.response?.data?.error ?? fallback;
export default function CourseDetailModal({ visible, courseId, onClose, onChanged }: Props) {
  
const router = useRouter();
  
// onClose를 ref로 들고 있어서, 부모가 매번 새 함수를 넘겨도 다시 불러오지 않게
  
const onCloseRef = useRef(onClose);
  
useEffect(() => {
    
onCloseRef.current = onClose;
  
}, [onClose]);
  
const [course, setCourse] = useState<CourseDetail | null>(null);
  
const [loading, setLoading] = useState(false);
  
// 여행지 좌표 (destination_id → 위경도). 코스 상세 응답엔 좌표가 없어서 따로 모음
  
const [coords, setCoords] = useState<Record<number, Coord>>({});
  
// ⋮ 메뉴, 제목 수정
  
const [menuOpen, setMenuOpen] = useState(false);
  
const [editingTitle, setEditingTitle] = useState(false);
  
const [titleInput, setTitleInput] = useState('');
  
// 동선 최적화
  
const [optimizing, setOptimizing] = useState(false);
  
const [preview, setPreview] = useState<CourseOptimizeResult | null>(null);
  
const [savingOrder, setSavingOrder] = useState(false);
  
const [notice, setNotice] = useState<string | null>(null);
  
// 지도 크게 보기 (지도를 누르면 아래 목록이 내려가면서 지도가 커짐)
  
const { height: screenHeight } = useWindowDimensions();
  
const MAP_SMALL = 270;
  
const MAP_LARGE = Math.round(screenHeight * 0.68);
  
const [mapExpanded, setMapExpanded] = useState(false);
  
const [mapHeight] = useState(() => new Animated.Value(MAP_SMALL));
  
// 지도에서 고른 구간 (목록에서 눌러도 똑같이 동작)
  
const mapRef = useRef<CourseRouteMapHandle>(null);
  
const [mapSel, setMapSel] = useState<RouteSelection>({ pending: null, range: null });
  
const isSelected = (order: number) =>
    
mapSel.pending === order ||
    
(mapSel.range !== null && order >= mapSel.range[0] && order <= mapSel.range[1]);
  
const setMapSize = useCallback(
    
(expand: boolean) => {
      
setMapExpanded(expand);
      
Animated.spring(mapHeight, {
        
toValue: expand ? MAP_LARGE : MAP_SMALL,
        
useNativeDriver: false,
        
bounciness: 0,
      
}).start();
    
},
    
[mapHeight, MAP_LARGE]
  
);
  
// 여행지 좌표 채우기
  
// - 코스 상세 응답에 latitude/longitude가 있으면 그대로 사용
  
// - 없는 여행지만 /destinations/{id}로 따로 조회 (옛 서버에서도 동작하도록)
  
const loadCoords = useCallback(async (destinations: CourseDestination[]) => {
    
const next: Record<number, Coord> = {};
    
const missing: CourseDestination[] = [];
    
destinations.forEach((d) => {
      
if (d.latitude != null && d.longitude != null) {
        
next[d.destination_id] = { latitude: d.latitude, longitude: d.longitude };
      
} else {
        
missing.push(d);
      
}
    
});
    
if (missing.length > 0) {
      
const results = await Promise.allSettled(
        
missing.map((d) => getDestinationDetail(d.destination_id))
      
);
      
results.forEach((res) => {
        
if (res.status === 'fulfilled' && res.value.latitude && res.value.longitude) {
          
next[res.value.destination_id] = {
            
latitude: res.value.latitude,
            
longitude: res.value.longitude,
          
};
        
}
      
});
    
}
    
setCoords((prev) => ({ ...prev, ...next }));
  
}, []);
  
// 코스 상세 불러오기
  
const loadCourse = useCallback(
    
async (id: number) => {
      
try {
        
const data = await getCourseDetail(id);
        
const destinations: CourseDestination[] = [...(data.destinations ?? [])].sort(
          
(a, b) => a.visit_order - b.visit_order
        
);
        
setCourse({ ...data, destinations });
        
setTitleInput(data.course_title);
        
loadCoords(destinations);
      
} catch (error) {
        
console.error('코스 상세 조회 실패:', error);
        
Alert.alert('오류', '코스 상세 정보를 불러오지 못했습니다.');
        
onCloseRef.current();
      
}
    
},
    
[loadCoords]
  
);
  
// 열릴 때마다 초기화 후 불러오기
  
useEffect(() => {
    
if (!visible || courseId === null) return;
    
const init = async () => {
      
setCourse(null);
      
setPreview(null);
      
setEditingTitle(false);
      
setNotice(null);
      
setMapExpanded(false);
      
mapHeight.setValue(MAP_SMALL);
      
setLoading(true);
      
await loadCourse(courseId);
      
setLoading(false);
    
};
    
init();
  
}, [visible, courseId, loadCourse, mapHeight]);
  
// 잠깐 보여주는 안내 문구
  
useEffect(() => {
    
if (!notice) return;
    
const timer = setTimeout(() => setNotice(null), 2500);
    
return () => clearTimeout(timer);
  
}, [notice]);
  
// 지도에 찍을 점 (미리보기 중이면 최적화된 순서)
  
const routePoints: RoutePoint[] = useMemo(() => {
    
if (preview) {
      
return preview.destinations.map((d) => ({
        
order: d.visit_order,
        
name: d.destination_name,
        
latitude: d.latitude,
        
longitude: d.longitude,
      
}));
    
}
    
if (!course) return [];
    
return course.destinations
      
.map((d, index) => {
        
const c = coords[d.destination_id];
        
return c ? { order: index + 1, name: d.destination_name, ...c } : null;
      
})
      
.filter((p): p is RoutePoint => p !== null);
  
}, [preview, course, coords]);
  
/* ───── 동선 최적화 ───── */
  
const handleOptimize = async () => {
    
if (!course) return;
    
try {
      
setOptimizing(true);
      
const result = await optimizeCourse(course.course_id);
      
setPreview(result);
    
} catch (error) {
      
console.error('동선 최적화 실패:', error);
      
Alert.alert('알림', getErrorMessage(error, '동선을 계산하지 못했습니다.'));
    
} finally {
      
setOptimizing(false);
    
}
  
};
  
// 최적화된 순서 저장 (기존 순서 변경 API)
  
const handleSaveOptimized = async () => {
    
if (!course || !preview) return;
    
try {
      
setSavingOrder(true);
      
await updateCourseDestinationOrder(course.course_id, preview.destination_ids);
      
setPreview(null);
      
await loadCourse(course.course_id);
      
setNotice('최적화한 순서로 저장했어요');
    
} catch (error) {
      
console.error('순서 저장 실패:', error);
      
Alert.alert('오류', getErrorMessage(error, '순서를 저장하지 못했습니다.'));
    
} finally {
      
setSavingOrder(false);
    
}
  
};
  
/* ───── 순서 변경 (▲▼) ───── */
  
const handleChangeOrder = async (destinationId: number, direction: 'up' | 'down') => {
    
if (!course) return;
    
const list = [...course.destinations];
    
const from = list.findIndex((d) => d.destination_id === destinationId);
    
const to = direction === 'up' ? from - 1 : from + 1;
    
if (to < 0 || to >= list.length) return;
    
[list[from], list[to]] = [list[to], list[from]];
    
// 화면 먼저 바꾸고 서버 저장
    
setCourse({ ...course, destinations: list });
    
try {
      
await updateCourseDestinationOrder(
        
course.course_id,
        
list.map((d) => d.destination_id)
      
);
    
} catch (error) {
      
console.error('여행지 순서 변경 실패:', error);
      
Alert.alert('오류', '여행지 순서 변경에 실패했습니다.');
    
}
    
await loadCourse(course.course_id);
  
};
  
/* ───── 여행지 삭제 ───── */
  
const confirmRemove = (destination: CourseDestination) => {
    
if (!course) return;
    
Alert.alert('여행지 삭제', `'${destination.destination_name}'을(를) 코스에서 뺄까요?`, [
      
{ text: '취소', style: 'cancel' },
      
{
        
text: '삭제',
        
style: 'destructive',
        
onPress: async () => {
          
try {
            
await removeDestinationFromCourse(course.course_id, destination.destination_id);
            
await loadCourse(course.course_id);
            
onChanged();
          
} catch (error) {
            
console.error('여행지 삭제 실패:', error);
            
Alert.alert('오류', '여행지 삭제에 실패했습니다.');
          
}
        
},
      
},
    
]);
  
};
  
/* ───── 제목 수정 ───── */
  
const handleSaveTitle = async () => {
    
if (!course) return;
    
const title = titleInput.trim();
    
if (!title) {
      
Alert.alert('알림', '코스 제목을 입력해 주세요.');
      
return;
    
}
    
try {
      
await updateCourse(course.course_id, title);
      
setEditingTitle(false);
      
await loadCourse(course.course_id);
      
onChanged();
      
setNotice('코스 제목을 바꿨어요');
    
} catch (error) {
      
console.error('코스 수정 실패:', error);
      
Alert.alert('오류', '코스 수정에 실패했습니다.');
    
}
  
};
  
/* ───── 코스 삭제 ───── */
  
const confirmDeleteCourse = () => {
    
if (!course) return;
    
setMenuOpen(false);
    
Alert.alert('코스 삭제', `'${course.course_title}' 코스를 삭제할까요?`, [
      
{ text: '취소', style: 'cancel' },
      
{
        
text: '삭제',
        
style: 'destructive',
        
onPress: async () => {
          
try {
            
await deleteCourse(course.course_id);
            
onChanged();
            
onClose();
          
} catch (error) {
            
console.error('코스 삭제 실패:', error);
            
Alert.alert('오류', '코스 삭제에 실패했습니다.');
          
}
        
},
      
},
    
]);
  
};
  
/* ───── 다른 화면으로 ───── */
  
const goRecommend = () => {
    
onClose();
    
router.push('/recommend');
  
};
  
// 뒤로: 미리보기 중이면 미리보기만 닫기
  
const handleBack = () => {
    
if (mapExpanded) {
      
setMapSize(false);
      
return;
    
}
    
if (preview) {
      
setPreview(null);
      
return;
    
}
    
onClose();
  
};
  
const destinations = course?.destinations ?? [];
  
const canOptimize = destinations.length >= 3;
  
// 거리 감소율
  
const savedPercent =
    
preview && preview.before_distance_km > 0
      
? Math.round(
          
((preview.before_distance_km - preview.after_distance_km) /
            
preview.before_distance_km) *
            
100
        
)
      
: 0;
  
return (
    
<Modal visible={visible} animationType="slide" onRequestClose={handleBack}>
      
<KeyboardAvoidingView
        
style={styles.container}
        
behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      
>
        
{/* 지도 */}
        
<Animated.View style={{ height: mapHeight }}>
          
<CourseRouteMap
            
ref={mapRef}
            
points={routePoints}
            
animate={preview !== null}
            
onSelectionChange={setMapSel}
            
onMapPress={() => {
              
if (!mapExpanded) setMapSize(true);
            
}}
          
/>
          
{/* 크게 보기 / 접기 */}
          
{routePoints.length > 0 && (
            
<Pressable
              
style={styles.mapToggle}
              
onPress={() => setMapSize(!mapExpanded)}
              
hitSlop={6}
            
>
              
<Text style={styles.mapToggleText}>{mapExpanded ? '접기' : '크게 보기'}</Text>
            
</Pressable>
          
)}
          
<Pressable style={[styles.roundButton, styles.backButton]} onPress={handleBack}>
            
<Text style={styles.roundButtonText}>‹</Text>
          
</Pressable>
          
{!preview && course && (
            
<Pressable
              
style={[styles.roundButton, styles.menuButton]}
              
onPress={() => setMenuOpen(true)}
              
accessibilityLabel="더보기"
            
>
              
<Text style={[styles.roundButtonText, { fontSize: 20 }]}>⋮</Text>
            
</Pressable>
          
)}
        
</Animated.View>
        
{loading || !course ? (
          
<ActivityIndicator color={PRIMARY} style={{ marginTop: 40 }} />
        
) : (
          
<>
            
<ScrollView
              
style={styles.body}
              
contentContainerStyle={[styles.bodyContent, !preview && { paddingBottom: 40 }]}
              
showsVerticalScrollIndicator={false}
              
keyboardShouldPersistTaps="handled"
            
>
              
{/* 제목 */}
              
{editingTitle ? (
                
<View style={styles.titleEditRow}>
                  
<TextInput
                    
style={styles.titleInput}
                    
value={titleInput}
                    
onChangeText={setTitleInput}
                    
maxLength={50}
                    
autoFocus
                    
returnKeyType="done"
                    
onSubmitEditing={handleSaveTitle}
                  
/>
                  
<Pressable style={styles.smallButton} onPress={handleSaveTitle}>
                    
<Text style={styles.smallButtonText}>저장</Text>
                  
</Pressable>
                  
<Pressable
                    
style={[styles.smallButton, styles.smallButtonGray]}
                    
onPress={() => {
                      
setTitleInput(course.course_title);
                      
setEditingTitle(false);
                    
}}
                  
>
                    
<Text style={[styles.smallButtonText, { color: '#5B6470' }]}>취소</Text>
                  
</Pressable>
                
</View>
              
) : (
                
<Text style={styles.title} numberOfLines={2}>
                  
{course.course_title}
                
</Text>
              
)}
              
{preview ? (
                
/* ───── 최적화 미리보기 ───── */
                
<>
                  
<View style={styles.resultCard}>
                    
<Text style={styles.resultLabel}>동선 최적화 결과</Text>
                    
{preview.changed ? (
                      
<>
                        
<Text style={styles.resultDistance}>
                          
총 거리 {preview.before_distance_km}km → {preview.after_distance_km}km
                        
</Text>
                        
{savedPercent > 0 && (
                          
<Text style={styles.resultSub}>
                            
이동 거리 {savedPercent}% 줄어요 · 첫 여행지에서 출발
                          
</Text>
                        
)}
                      
</>
                    
) : (
                      
<>
                        
<Text style={styles.resultDistance}>
                          
총 거리 {preview.before_distance_km}km
                        
</Text>
                        
<Text style={styles.resultSub}>지금 순서가 이미 가장 짧아요</Text>
                      
</>
                    
)}
                  
</View>
                  
<Text style={styles.listLabel}>바뀐 순서</Text>
                  
{preview.destinations.map((d) => (
                    
<Pressable
                      
key={d.destination_id}
                      
style={[
                        
styles.placeRow,
                        
isSelected(d.visit_order) && styles.placeRowSelected,
                      
]}
                      
onPress={() => mapRef.current?.selectStop(d.visit_order)}
                    
>
                      
<View style={styles.orderBadge}>
                        
<Text style={styles.orderBadgeText}>{d.visit_order}</Text>
                      
</View>
                      
<Text style={styles.placeName} numberOfLines={1}>
                        
{d.destination_name}
                      
</Text>
                    
</Pressable>
                  
))}
                  
<Text style={styles.hint}>
                    
거리는 위경도 직선거리 기준이라 실제 이동 거리와 다를 수 있어요.
                  
</Text>
                
</>
              
) : (
                
/* ───── 기본 목록 ───── */
                
<>
                  
<Text style={styles.subTitle}>
                    
여행지 {destinations.length}곳
                    
{destinations.length > 1 && ' · 순서대로 지도에 이어져요'}
                  
</Text>
                  
{canOptimize ? (
                    
<Pressable
                      
style={({ pressed }) => [styles.optimizeButton, pressed && { opacity: 0.8 }]}
                      
onPress={handleOptimize}
                      
disabled={optimizing}
                    
>
                      
{optimizing ? (
                        
<ActivityIndicator color={PRIMARY} />
                      
) : (
                        
<>
                          
<Text style={styles.optimizeTitle}>동선 최적화</Text>
                          
<Text style={styles.optimizeDesc}>가까운 순서로 다시 정리해요</Text>
                        
</>
                      
)}
                    
</Pressable>
                  
) : (
                    
destinations.length > 0 && (
                      
<Text style={styles.hint}>
                        
여행지가 3곳 이상이면 동선 최적화를 쓸 수 있어요
                      
</Text>
                    
)
                  
)}
                  
{destinations.length === 0 && (
                    
<View style={styles.emptyBox}>
                      
<Text style={styles.emptyText}>아직 담긴 여행지가 없어요</Text>
                    
</View>
                  
)}
                  
{destinations.map((destination, index) => {
                    
const isFirst = index === 0;
                    
const isLast = index === destinations.length - 1;
                    
return (
                      
<View
                        
key={destination.destination_id}
                        
style={[styles.placeRow, isSelected(index + 1) && styles.placeRowSelected]}
                      
>
                        
{/* 번호·이름을 누르면 지도에서 그 여행지 선택 */}
                        
<Pressable
                          
style={styles.placeTap}
                          
onPress={() => mapRef.current?.selectStop(index + 1)}
                        
>
                          
<View style={styles.orderBadge}>
                            
<Text style={styles.orderBadgeText}>{index + 1}</Text>
                          
</View>
                          
<Text style={styles.placeName} numberOfLines={1}>
                            
{destination.destination_name}
                          
</Text>
                        
</Pressable>
                        
<Pressable
                          
style={styles.iconButton}
                          
disabled={isFirst}
                          
onPress={() => handleChangeOrder(destination.destination_id, 'up')}
                          
accessibilityLabel="위로"
                        
>
                          
<Text style={[styles.iconText, isFirst && styles.iconDisabled]}>▲</Text>
                        
</Pressable>
                        
<Pressable
                          
style={styles.iconButton}
                          
disabled={isLast}
                          
onPress={() => handleChangeOrder(destination.destination_id, 'down')}
                          
accessibilityLabel="아래로"
                        
>
                          
<Text style={[styles.iconText, isLast && styles.iconDisabled]}>▼</Text>
                        
</Pressable>
                        
<Pressable
                          
style={styles.iconButton}
                          
onPress={() => confirmRemove(destination)}
                          
accessibilityLabel="삭제"
                        
>
                          
<Text style={styles.removeText}>✕</Text>
                        
</Pressable>
                      
</View>
                    
);
                  
})}
                  
<Pressable style={styles.addRow} onPress={goRecommend}>
                    
<View style={styles.addBadge}>
                      
<Text style={styles.addBadgeText}>+</Text>
                    
</View>
                    
<Text style={styles.addText}>여행지 추가하기</Text>
                  
</Pressable>
                
</>
              
)}
            
</ScrollView>
            
{/* 하단 고정 버튼 (최적화 미리보기 중에만) */}
            
{preview && (
              
<View style={styles.bottomBar}>
                
{preview.changed ? (
                  
<View style={styles.bottomRow}>
                    
<Pressable
                      
style={[styles.bottomButton, styles.bottomButtonGray]}
                      
onPress={() => setPreview(null)}
                      
disabled={savingOrder}
                    
>
                      
<Text style={[styles.bottomButtonText, { color: '#3D4752' }]}>취소</Text>
                    
</Pressable>
                    
<Pressable
                      
style={[styles.bottomButton, { flex: 2 }]}
                      
onPress={handleSaveOptimized}
                      
disabled={savingOrder}
                    
>
                      
{savingOrder ? (
                        
<ActivityIndicator color="#FFFFFF" />
                      
) : (
                        
<Text style={styles.bottomButtonText}>이 순서로 저장</Text>
                      
)}
                    
</Pressable>
                  
</View>
                
) : (
                  
<Pressable style={styles.bottomButton} onPress={() => setPreview(null)}>
                    
<Text style={styles.bottomButtonText}>확인</Text>
                  
</Pressable>
                
)}
              
</View>
            
)}
          
</>
        
)}
        
{/* 안내 문구 */}
        
{notice && (
          
<View style={styles.notice} pointerEvents="none">
            
<Text style={styles.noticeText}>{notice}</Text>
          
</View>
        
)}
        
{/* ⋮ 메뉴 */}
        
<Modal
          
visible={menuOpen}
          
transparent
          
animationType="fade"
          
onRequestClose={() => setMenuOpen(false)}
        
>
          
<Pressable style={styles.menuBackdrop} onPress={() => setMenuOpen(false)}>
            
<View style={styles.menuBox}>
              
<Pressable
                
style={styles.menuItem}
                
onPress={() => {
                  
setMenuOpen(false);
                  
setEditingTitle(true);
                
}}
              
>
                
<Text style={styles.menuText}>제목 수정</Text>
              
</Pressable>
              
<Pressable style={styles.menuItem} onPress={confirmDeleteCourse}>
                
<Text style={[styles.menuText, { color: '#E5484D' }]}>코스 삭제</Text>
              
</Pressable>
              
<Pressable style={styles.menuItem} onPress={() => setMenuOpen(false)}>
                
<Text style={[styles.menuText, { color: '#8A939B' }]}>취소</Text>
              
</Pressable>
            
</View>
          
</Pressable>
        
</Modal>
      
</KeyboardAvoidingView>
    
</Modal>
  
);
}
const styles = StyleSheet.create({
  
container: {
    
flex: 1,
    
backgroundColor: '#FFFFFF',
  
},
  
/* 지도 */
  
mapToggle: {
    
position: 'absolute',
    
right: 12,
    
bottom: 32,
    
paddingHorizontal: 12,
    
paddingVertical: 8,
    
borderRadius: 10,
    
backgroundColor: '#FFFFFF',
    
elevation: 3,
    
shadowColor: '#000',
    
shadowOpacity: 0.15,
    
shadowRadius: 4,
    
shadowOffset: { width: 0, height: 1 },
  
},
  
mapToggleText: {
    
fontSize: 13,
    
fontWeight: 'bold',
    
color: '#2F7F8C',
  
},
  
roundButton: {
    
position: 'absolute',
    
top: 44,
    
width: 44,
    
height: 44,
    
borderRadius: 22,
    
backgroundColor: '#FFFFFF',
    
justifyContent: 'center',
    
alignItems: 'center',
    
elevation: 3,
    
shadowColor: '#000',
    
shadowOpacity: 0.15,
    
shadowRadius: 4,
    
shadowOffset: { width: 0, height: 1 },
  
},
  
backButton: {
    
left: 12,
  
},
  
menuButton: {
    
right: 12,
  
},
  
roundButtonText: {
    
fontSize: 28,
    
lineHeight: 30,
    
color: '#1A1D1F',
  
},
  
/* 본문 */
  
body: {
    
flex: 1,
    
marginTop: -20,
    
borderTopLeftRadius: 22,
    
borderTopRightRadius: 22,
    
backgroundColor: '#FFFFFF',
  
},
  
bodyContent: {
    
paddingHorizontal: 20,
    
paddingTop: 22,
    
paddingBottom: 120, // 하단 버튼 높이만큼
  
},
  
title: {
    
fontSize: 22,
    
fontWeight: 'bold',
    
color: '#1A1D1F',
  
},
  
subTitle: {
    
marginTop: 4,
    
fontSize: 13,
    
color: '#5B6470',
  
},
  
titleEditRow: {
    
flexDirection: 'row',
    
alignItems: 'center',
    
gap: 6,
  
},
  
titleInput: {
    
flex: 1,
    
height: 44,
    
paddingHorizontal: 12,
    
borderRadius: 10,
    
borderWidth: 1,
    
borderColor: '#DDE1E4',
    
fontSize: 16,
  
},
  
smallButton: {
    
height: 44,
    
paddingHorizontal: 14,
    
borderRadius: 10,
    
backgroundColor: PRIMARY,
    
justifyContent: 'center',
  
},
  
smallButtonGray: {
    
backgroundColor: '#F1F3F4',
  
},
  
smallButtonText: {
    
fontSize: 14,
    
fontWeight: 'bold',
    
color: '#FFFFFF',
  
},
  
/* 동선 최적화 버튼 */
  
optimizeButton: {
    
marginTop: 16,
    
marginBottom: 6,
    
minHeight: 60,
    
paddingHorizontal: 16,
    
paddingVertical: 12,
    
borderRadius: 14,
    
borderWidth: 1.5,
    
borderColor: PRIMARY,
    
backgroundColor: PRIMARY_TINT,
    
justifyContent: 'center',
  
},
  
optimizeTitle: {
    
fontSize: 16,
    
fontWeight: 'bold',
    
color: '#2F7F8C',
  
},
  
optimizeDesc: {
    
marginTop: 2,
    
fontSize: 12,
    
color: '#2F7F8C',
  
},
  
/* 미리보기 결과 */
  
resultCard: {
    
marginTop: 14,
    
padding: 16,
    
borderRadius: 14,
    
backgroundColor: PRIMARY_TINT,
  
},
  
resultLabel: {
    
fontSize: 12,
    
fontWeight: 'bold',
    
color: '#2F7F8C',
  
},
  
resultDistance: {
    
marginTop: 6,
    
fontSize: 19,
    
fontWeight: 'bold',
    
color: '#1A1D1F',
  
},
  
resultSub: {
    
marginTop: 4,
    
fontSize: 13,
    
color: '#3D4752',
  
},
  
listLabel: {
    
marginTop: 20,
    
marginBottom: 2,
    
fontSize: 13,
    
fontWeight: 'bold',
    
color: '#5B6470',
  
},
  
hint: {
    
marginTop: 12,
    
fontSize: 12,
    
color: '#6B747D',
  
},
  
/* 여행지 목록 */
  
placeRow: {
    
flexDirection: 'row',
    
alignItems: 'center',
    
minHeight: 56,
    
borderBottomWidth: 1,
    
borderBottomColor: '#F0F2F3',
  
},
  
placeRowSelected: {
    
marginHorizontal: -8,
    
paddingHorizontal: 8,
    
borderRadius: 10,
    
backgroundColor: '#DCEFF2',
  
},
  
placeTap: {
    
flex: 1,
    
flexDirection: 'row',
    
alignItems: 'center',
    
minHeight: 56,
  
},
  
orderBadge: {
    
width: 26,
    
height: 26,
    
marginRight: 12,
    
borderRadius: 13,
    
backgroundColor: PRIMARY,
    
justifyContent: 'center',
    
alignItems: 'center',
  
},
  
orderBadgeText: {
    
fontSize: 13,
    
fontWeight: 'bold',
    
color: '#FFFFFF',
  
},
  
placeName: {
    
flex: 1,
    
fontSize: 15,
    
fontWeight: '500',
    
color: '#1A1D1F',
  
},
  
iconButton: {
    
width: 36,
    
height: 44,
    
justifyContent: 'center',
    
alignItems: 'center',
  
},
  
iconText: {
    
fontSize: 13,
    
color: '#5B6470',
  
},
  
iconDisabled: {
    
color: '#D0D5D9',
  
},
  
removeText: {
    
fontSize: 14,
    
color: '#9AA3AB',
  
},
  
addRow: {
    
flexDirection: 'row',
    
alignItems: 'center',
    
height: 56,
  
},
  
addBadge: {
    
width: 26,
    
height: 26,
    
marginRight: 12,
    
borderRadius: 13,
    
borderWidth: 1.5,
    
borderStyle: 'dashed',
    
borderColor: '#9AA3AB',
    
justifyContent: 'center',
    
alignItems: 'center',
  
},
  
addBadgeText: {
    
fontSize: 16,
    
color: '#5B6470',
  
},
  
addText: {
    
fontSize: 15,
    
fontWeight: '500',
    
color: '#2F7F8C',
  
},
  
emptyBox: {
    
marginTop: 16,
    
paddingVertical: 24,
    
borderRadius: 14,
    
backgroundColor: '#F7F8F9',
    
alignItems: 'center',
  
},
  
emptyText: {
    
fontSize: 14,
    
color: '#5B6470',
  
},
  
/* 하단 고정 버튼 */
  
bottomBar: {
    
position: 'absolute',
    
left: 0,
    
right: 0,
    
bottom: 0,
    
paddingHorizontal: 20,
    
paddingTop: 12,
    
paddingBottom: 28,
    
backgroundColor: '#FFFFFF',
    
borderTopWidth: 1,
    
borderTopColor: '#EEF0F2',
  
},
  
bottomRow: {
    
flexDirection: 'row',
    
gap: 10,
  
},
  
bottomButton: {
    
flex: 1,
    
height: 54,
    
borderRadius: 14,
    
backgroundColor: PRIMARY,
    
justifyContent: 'center',
    
alignItems: 'center',
  
},
  
bottomButtonGray: {
    
backgroundColor: '#F1F3F4',
  
},
  
bottomButtonText: {
    
fontSize: 16,
    
fontWeight: 'bold',
    
color: '#FFFFFF',
  
},
  
/* 안내 문구 */
  
notice: {
    
position: 'absolute',
    
left: 16,
    
right: 16,
    
bottom: 104,
    
paddingVertical: 14,
    
paddingHorizontal: 18,
    
borderRadius: 14,
    
backgroundColor: '#1F2A30',
  
},
  
noticeText: {
    
fontSize: 14,
    
color: '#FFFFFF',
  
},
  
/* ⋮ 메뉴 */
  
menuBackdrop: {
    
flex: 1,
    
backgroundColor: 'rgba(0,0,0,0.35)',
    
justifyContent: 'flex-end',
  
},
  
menuBox: {
    
paddingHorizontal: 12,
    
paddingTop: 8,
    
paddingBottom: 30,
    
borderTopLeftRadius: 20,
    
borderTopRightRadius: 20,
    
backgroundColor: '#FFFFFF',
  
},
  
menuItem: {
    
height: 54,
    
paddingHorizontal: 12,
    
justifyContent: 'center',
  
},
  
menuText: {
    
fontSize: 16,
    
fontWeight: '500',
    
color: '#1A1D1F',
  
},
});
