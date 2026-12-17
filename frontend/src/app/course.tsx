// 내 코스 화면
<<<<<<< Updated upstream
import { useEffect, useState } from 'react';
=======
import { useCallback, useEffect, useRef, useState } from 'react';
>>>>>>> Stashed changes
import {
  
ActivityIndicator,
  
Alert,
  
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
import { useLocalSearchParams, useRouter } from 'expo-router';
import AppTabs from '@/components/app-tabs';
import CourseDetailModal from '@/components/course-detail'
import {
<<<<<<< Updated upstream
  
getCourses,
  
createCourse,
  
getCourseDetail,
  
removeDestinationFromCourse,
  
updateCourse,
  
deleteCourse,
  
updateCourseDestinationOrder,
  
type Course,
  
type CourseDestination,
=======
    getCourses,
    createCourse,
    deleteCourse,
    type Course,
>>>>>>> Stashed changes
} from '@/api/course';
export default function CourseScreen() {
<<<<<<< Updated upstream
  
// 내 코스 목록
  
const [courses, setCourses] = useState<Course[]>([]);
  
const [loadingCourses, setLoadingCourses] = useState(false);
  
// 코스 생성 UI
  
const [showCreateCourse, setShowCreateCourse] = useState(false);
  
const [courseTitle, setCourseTitle] = useState('');
  
const [creatingCourse, setCreatingCourse] = useState(false);
  
// 선택한 코스 상세 정보
  
const [selectedCourse, setSelectedCourse] = useState<{
    
course_id: number;
    
course_title: string;
    
destinations: CourseDestination[];
  
} | null>(null);
  
// 코스 제목 수정
  
const [editingCourseTitle, setEditingCourseTitle] = useState('');
  
// 코스 상세 바텀시트
  
const [showDetail, setShowDetail] = useState(false);
  
const [loadingDetail, setLoadingDetail] = useState(false);
  
// 케밥 메뉴
  
const [menuCourse, setMenuCourse] = useState<Course | null>(null);
  
// 내 코스 목록 조회
  
const loadCourses = async () => {
    
try {
      
setLoadingCourses(true);
      
const data = await getCourses();
      
setCourses(data);
      
console.log('내 코스 조회 성공:', data);
    
} catch (error) {
      
console.error('내 코스 조회 실패:', error);
      
Alert.alert('오류', '코스 목록을 불러오지 못했습니다.');
    
} finally {
      
setLoadingCourses(false);
    
}
  
};
  
useEffect(() => {
    
loadCourses();
  
}, []);
  
// 코스 상세 조회
  
const handleCourseDetail = async (courseId: number) => {
    
try {
      
const data = await getCourseDetail(courseId);
      
setSelectedCourse(data);
      
setEditingCourseTitle(data.course_title);
      
console.log('코스 상세 조회 성공:', data);
    
} catch (error) {
      
console.error('코스 상세 조회 실패:', error);
      
Alert.alert('오류', '코스 상세 정보를 불러오지 못했습니다.');
    
}
  
};
  
// 코스 상세 열기 (코스 카드 클릭)
  
const openCourseDetail = async (courseId: number) => {
    
setSelectedCourse(null);
    
setShowDetail(true);
    
setLoadingDetail(true);
    
try {
      
const data = await getCourseDetail(courseId);
      
setSelectedCourse(data);
      
setEditingCourseTitle(data.course_title);
    
} catch (error) {
      
console.error('코스 상세 조회 실패:', error);
      
setShowDetail(false);
      
Alert.alert('오류', '코스 상세 정보를 불러오지 못했습니다.');
    
} finally {
      
setLoadingDetail(false);
    
}
  
};
  
// 코스 상세 닫기
  
const closeCourseDetail = () => {
    
setShowDetail(false);
  
};
  
// 케밥 메뉴에서 코스 삭제
  
const confirmDeleteCourse = (course: Course) => {
    
setMenuCourse(null);
    
Alert.alert(
      
'코스 삭제',
      
`'${course.course_title}' 코스를 삭제할까요?`,
      
[
        
{ text: '취소', style: 'cancel' },
        
{
          
text: '삭제',
          
style: 'destructive',
          
onPress: () => handleDeleteCourse(course.course_id),
        
},
      
]
    
);
  
};
  
// 코스에서 여행지 삭제
  
const handleRemoveDestination = async (destinationId: number) => {
    
if (!selectedCourse) return;
    
try {
      
await removeDestinationFromCourse(
        
selectedCourse.course_id,
        
destinationId
      
);
      
Alert.alert('완료', '여행지를 삭제했습니다.');
      
await handleCourseDetail(selectedCourse.course_id);
      
await loadCourses();
    
} catch (error) {
      
console.error('여행지 삭제 실패:', error);
      
Alert.alert('오류', '여행지 삭제에 실패했습니다.');
    
}
  
};
  
// 여행지 순서 변경
  
const handleChangeDestinationOrder = async (
    
destinationId: number,
    
direction: 'up' | 'down'
  
) => {
    
if (!selectedCourse) return;
    
const destinations = [...selectedCourse.destinations];
    
const currentIndex = destinations.findIndex(
      
(item) => item.destination_id === destinationId
    
);
    
const targetIndex = direction === 'up' ? currentIndex - 1 : currentIndex + 1;
    
if (targetIndex < 0 || targetIndex >= destinations.length) return;
    
[destinations[currentIndex], destinations[targetIndex]] = [
      
destinations[targetIndex],
      
destinations[currentIndex],
    
];
    
const destinationIds = destinations.map((item) => item.destination_id);
    
try {
      
await updateCourseDestinationOrder(
        
selectedCourse.course_id,
        
destinationIds
      
);
      
await handleCourseDetail(selectedCourse.course_id);
    
} catch (error) {
      
console.error('여행지 순서 변경 실패:', error);
      
Alert.alert('오류', '여행지 순서 변경에 실패했습니다.');
    
}
  
};
  
// 코스 제목 수정
  
const handleUpdateCourse = async () => {
    
if (!selectedCourse || !editingCourseTitle.trim()) {
      
Alert.alert('알림', '코스 제목을 입력해 주세요.');
      
return;
    
}
    
try {
      
await updateCourse(
        
selectedCourse.course_id,
        
editingCourseTitle.trim()
      
);
      
Alert.alert('완료', '코스 제목을 수정했습니다.');
      
await handleCourseDetail(selectedCourse.course_id);
      
await loadCourses();
    
} catch (error) {
      
console.error('코스 수정 실패:', error);
      
Alert.alert('오류', '코스 수정에 실패했습니다.');
    
}
  
};
  
// 코스 생성
  
const handleCreateCourse = async () => {
    
if (!courseTitle.trim()) {
      
Alert.alert('알림', '코스 제목을 입력해 주세요.');
      
return;
    
}
    
try {
      
setCreatingCourse(true);
      
await createCourse(courseTitle.trim());
      
Alert.alert('완료', '코스가 생성되었습니다.');
      
setCourseTitle('');
      
setShowCreateCourse(false);
      
await loadCourses();
    
} catch (error) {
      
console.error('코스 생성 실패:', error);
      
Alert.alert('오류', '코스 생성에 실패했습니다.');
    
} finally {
      
setCreatingCourse(false);
    
}
  
};
  
// 코스 삭제
  
const handleDeleteCourse = async (courseId: number) => {
    
try {
      
await deleteCourse(courseId);
      
Alert.alert('완료', '코스를 삭제했습니다.');
      
setSelectedCourse(null);
      
await loadCourses();
    
} catch (error) {
      
console.error('코스 삭제 실패:', error);
      
Alert.alert('오류', '코스 삭제에 실패했습니다.');
    
}
  
};
  
const router = useRouter();
  
// 홈에서 '/course?create=1'로 들어오면 코스 만들기 팝업 바로 열기
  
const { create } = useLocalSearchParams<{ create?: string }>();
  
useEffect(() => {
    
if (create === '1') {
      
setShowCreateCourse(true);
      
router.replace('/course');
    
}
  
}, [create]);
  
// 코스 만들기 팝업 닫기
  
const closeCreateCourse = () => {
    
if (creatingCourse) return;
    
setShowCreateCourse(false);
    
setCourseTitle('');
  
};
  
return (
    
<View style={styles.container}>
      
<ScrollView
        
showsVerticalScrollIndicator={false}
        
contentContainerStyle={styles.content}
      
>
        
{/* 페이지 제목 */}
        
<Text style={styles.title}>여행</Text>
        
<Text style={styles.pageDescription}>
          
나만의 여행을 계획해보세요.
        
</Text>
        
{/* 여행지 추천 배너 */}
        
<Pressable
          
onPress={() => router.push('/recommend')}
          
style={({ pressed }) => [
            
styles.recommendBanner,
            
pressed && { opacity: 0.7 },
          
]}
        
>
          
<View style={styles.recommendBannerText}>
            
<Text style={styles.recommendBannerTitle}>
              
어디로 떠날지 고민되나요?
            
</Text>
            
<Text style={styles.recommendBannerDesc}>
              
취향을 고르면 딱 맞는 여행지를 찾아드려요
            
</Text>
          
</View>
          
<View style={styles.recommendBannerArrow}>
            
<Text style={styles.recommendBannerArrowText}>→</Text>
          
</View>
        
</Pressable>
        
{/* 내 코스 */}
        
<View style={styles.section}>
          
<View style={{
            
flexDirection: 'row',
            
justifyContent: 'space-between',
            
alignItems: 'center',
          
}}>
            
<Text style={styles.sectionTitle}>내 코스</Text>
            
<Pressable
              
onPress={() => setShowCreateCourse(true)}
              
style={styles.addDestinationButton}
            
>
              
<Text style={styles.addDestinationText}>
                
＋ 코스 만들기
              
</Text>
            
</Pressable>
          
</View>
          
<Text style={styles.description}>
            
저장한 여행 코스를 확인하고 관리할 수 있어요.
          
</Text>
          
{/* 내 코스 목록 */}
          
{loadingCourses ? (
            
<Text>코스 목록을 불러오는 중...</Text>
          
) : courses.length === 0 ? (
            
<Text>아직 생성한 코스가 없습니다.</Text>
          
) : (
            
courses.map((course) => (
              
<SavedTravelCard
                
key={course.course_id}
                
title={course.course_title}
                
destinationCount={course.destination_count}
                
onPress={() => openCourseDetail(course.course_id)}
                
onMenu={() => setMenuCourse(course)}
              
/>
            
))
          
)}
        
</View>
      
</ScrollView>
      
{/* 코스 만들기 팝업 */}
      
<Modal
        
visible={showCreateCourse}
        
transparent
        
animationType="fade"
        
statusBarTranslucent
        
onRequestClose={closeCreateCourse}
      
>
        
<KeyboardAvoidingView
          
style={styles.createWrapper}
          
behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        
>
          
<Pressable style={styles.sheetBackdrop} onPress={closeCreateCourse} />
          
<View style={styles.createCard}>
            
<Text style={styles.createTitle}>새 코스 만들기</Text>
            
<Text style={styles.createDescription}>
              
코스 이름을 정하고 여행지를 담아보세요.
            
</Text>
            
<TextInput
              
style={styles.input}
              
placeholder="코스 제목을 입력하세요."
              
placeholderTextColor="#AAAAAA"
              
value={courseTitle}
              
onChangeText={setCourseTitle}
              
maxLength={50}
              
autoFocus
              
returnKeyType="done"
              
onSubmitEditing={handleCreateCourse}
            
/>
            
<Text style={styles.createCounter}>{courseTitle.length}/50</Text>
            
<View style={styles.createButtonRow}>
              
<Pressable
                
style={({ pressed }) => [
                  
styles.createCancelButton,
                  
pressed && { opacity: 0.7 },
                
]}
                
onPress={closeCreateCourse}
                
disabled={creatingCourse}
              
>
                
<Text style={styles.createCancelText}>취소</Text>
              
</Pressable>
              
<Pressable
                
style={({ pressed }) => [
                  
styles.createConfirmButton,
                  
(!courseTitle.trim() || creatingCourse) &&
                    
styles.titleSaveButtonDisabled,
                  
pressed && { opacity: 0.7 },
                
]}
                
onPress={handleCreateCourse}
                
disabled={!courseTitle.trim() || creatingCourse}
              
>
                
{creatingCourse ? (
                  
<ActivityIndicator color="#FFFFFF" />
                
) : (
                  
<Text style={styles.createConfirmText}>만들기</Text>
                
)}
              
</Pressable>
            
</View>
          
</View>
        
</KeyboardAvoidingView>
      
</Modal>
      
{/* 코스 상세 바텀시트 */}
      
<Modal
        
visible={showDetail}
        
transparent
        
animationType="slide"
        
onRequestClose={closeCourseDetail}
      
>
        
<KeyboardAvoidingView
          
style={styles.sheetWrapper}
          
behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        
>
          
<Pressable style={styles.sheetBackdrop} onPress={closeCourseDetail} />
          
<View style={styles.sheet}>
            
<View style={styles.sheetHandle} />
            
{loadingDetail || !selectedCourse ? (
              
<ActivityIndicator color="#5EB1BF" style={{ marginVertical: 40 }} />
            
) : (
              
<>
                
<Text style={styles.sheetLabel}>코스 제목</Text>
                
<View style={styles.titleEditRow}>
                  
<TextInput
                    
style={[styles.input, { flex: 1 }]}
                    
value={editingCourseTitle}
                    
onChangeText={setEditingCourseTitle}
                    
placeholder="코스 제목"
                    
maxLength={50}
                  
/>
                  
<Pressable
                    
style={[
                      
styles.titleSaveButton,
                      
editingCourseTitle.trim() === selectedCourse.course_title &&
                        
styles.titleSaveButtonDisabled,
                    
]}
                    
onPress={handleUpdateCourse}
                    
disabled={
                      
editingCourseTitle.trim() === selectedCourse.course_title
                    
}
                  
>
                    
<Text style={styles.titleSaveText}>저장</Text>
                  
</Pressable>
                
</View>
                
<Text style={[styles.sheetLabel, { marginTop: 22 }]}>
                  
여행지 {selectedCourse.destinations.length}곳
                
</Text>
                
{selectedCourse.destinations.length === 0 ? (
                  
<View style={styles.emptyBox}>
                    
<Text style={styles.emptyText}>
                      
아직 담긴 여행지가 없어요.
                    
</Text>
                  
</View>
                
) : (
                  
<ScrollView style={{ maxHeight: 340 }}>
                    
{selectedCourse.destinations.map((destination, index) => {
                      
const isFirst = index === 0;
                      
const isLast =
                        
index === selectedCourse.destinations.length - 1;
                      
return (
                        
<View
                          
key={destination.destination_id}
                          
style={styles.placeItem}
                        
>
                          
<View style={styles.orderBadge}>
                            
<Text style={styles.orderBadgeText}>{index + 1}</Text>
                          
</View>
                          
<Text style={styles.placeName} numberOfLines={1}>
                            
{destination.destination_name}
                          
</Text>
                          
<Pressable
                            
style={styles.orderButton}
                            
disabled={isFirst}
                            
hitSlop={4}
                            
onPress={() =>
                              
handleChangeDestinationOrder(
                                
destination.destination_id,
                                
'up'
                              
)
                            
}
                          
>
                            
<Text
                              
style={[
                                
styles.orderButtonText,
                                
isFirst && styles.orderButtonDisabled,
                              
]}
                            
>
                              
▲
                            
</Text>
                          
</Pressable>
                          
<Pressable
                            
style={styles.orderButton}
                            
disabled={isLast}
                            
hitSlop={4}
                            
onPress={() =>
                              
handleChangeDestinationOrder(
                                
destination.destination_id,
                                
'down'
                              
)
                            
}
                          
>
                            
<Text
                              
style={[
                                
styles.orderButtonText,
                                
isLast && styles.orderButtonDisabled,
                              
]}
                            
>
                              
▼
                            
</Text>
                          
</Pressable>
                          
<Pressable
                            
hitSlop={6}
                            
onPress={() =>
                              
handleRemoveDestination(destination.destination_id)
                            
}
                          
>
                            
<Text style={styles.removeText}>삭제</Text>
                          
</Pressable>
                        
</View>
                      
);
                    
})}
                  
</ScrollView>
                
)}
                
<Pressable
                  
style={styles.closeButton}
                  
onPress={closeCourseDetail}
                
>
                  
<Text style={styles.closeButtonText}>닫기</Text>
                
</Pressable>
              
</>
            
)}
          
</View>
        
</KeyboardAvoidingView>
      
</Modal>
      
{/* 케밥 메뉴 */}
      
<Modal
        
visible={menuCourse !== null}
        
transparent
        
animationType="fade"
        
onRequestClose={() => setMenuCourse(null)}
      
>
        
<Pressable
          
style={styles.menuBackdrop}
          
onPress={() => setMenuCourse(null)}
        
>
          
<View style={styles.menuBox}>
            
<Text style={styles.menuTitle} numberOfLines={1}>
              
{menuCourse?.course_title}
            
</Text>
            
<Pressable
              
style={styles.menuItem}
              
onPress={() => menuCourse && confirmDeleteCourse(menuCourse)}
            
>
              
<Text style={styles.menuDeleteText}>코스 삭제</Text>
            
</Pressable>
            
<Pressable
              
style={styles.menuItem}
              
onPress={() => setMenuCourse(null)}
            
>
              
<Text style={styles.menuCancelText}>취소</Text>
            
</Pressable>
          
</View>
        
</Pressable>
      
</Modal>
      
<AppTabs />
    
</View>
  
);
=======
    // 내 코스 목록
    const [courses, setCourses] = useState<Course[]>([]);
    const [loadingCourses, setLoadingCourses] = useState(false);
    // 코스 생성 UI
    const [showCreateCourse, setShowCreateCourse] = useState(false);
    const [courseTitle, setCourseTitle] = useState('');
    const [creatingCourse, setCreatingCourse] = useState(false);
    //코스 상세
    const [detailCourseId, setDetailCourseId] = useState<number | null>(null);
    // 케밥 메뉴
    const [menuCourse, setMenuCourse] = useState<Course | null>(null);
    // 내 코스 목록 조회
    const loadCourses = async () => {
        try {
            setLoadingCourses(true);
            const data = await getCourses();
            setCourses(data);
            console.log('내 코스 조회 성공:', data);
        } catch (error) {
            console.error('내 코스 조회 실패:', error);
            Alert.alert('오류', '코스 목록을 불러오지 못했습니다.');
        } finally {
            setLoadingCourses(false);
        }
    };
    useEffect(() => {
        loadCourses();
    }, []);
    // 코스 상세 열기 
    const openCourseDetail = (courseId: number) => {
        setDetailCourseId(courseId);
    };
    // 코스 상세 닫기
    const closeCourseDetail = useCallback(() => {
        setDetailCourseId(null);
    }, []);
    // 케밥 메뉴에서 코스 삭제
    const confirmDeleteCourse = (course: Course) => {
        setMenuCourse(null);
        Alert.alert('코스 삭제', `'${course.course_title}' 코스를 삭제할까요?`, [
            { text: '취소', style: 'cancel' },
            {
                text: '삭제',
                style: 'destructive',
                onPress: () => handleDeleteCourse(course.course_id),
            },
        ]);
    };
    //코스 생성
    const handleCreateCourse = async () => {
        if (!courseTitle.trim()) {
            Alert.alert('알림', '코스 제목을 입력해 주세요.');
            return;
        }
        try {
            setCreatingCourse(true);
            await createCourse(courseTitle.trim());
            Alert.alert('완료', '코스가 생성되었습니다.');
            setCourseTitle('');
            setShowCreateCourse(false);
            await loadCourses();
        } catch (error) {
            console.error('코스 생성 실패:', error);
            Alert.alert('오류', '코스 생성에 실패했습니다.');
        } finally {
            setCreatingCourse(false);
        }
    };

    // 코스 삭제
    const handleDeleteCourse = async (courseId: number) => {
        try {
            await deleteCourse(courseId);
            Alert.alert('완료', '코스를 삭제했습니다.');
            await loadCourses();
        } catch (error) {
            console.error('코스 삭제 실패:', error);
            Alert.alert('오류', '코스 삭제에 실패했습니다.');
        }
    };
    const router = useRouter();
    // 홈에서 코스 만들기 팝업 바로 열기('/course?create=1'일 때)
    const { create, courseId } = useLocalSearchParams<{ create?: string; courseId?: string }>();
    useEffect(() => {
        if (create === '1') {
            setShowCreateCourse(true);
            router.replace('/course');
        }
    }, [create]);
    // 홈·추천에서 코스 상세 바로 열기
    const openedCourseId = useRef<string | null>(null);
    useEffect(() => {
        if (courseId && openedCourseId.current !== courseId) {
            openedCourseId.current = courseId;
            openCourseDetail(Number(courseId));
        }
    }, [courseId]);
    // 코스 만들기 팝업 닫기
    const closeCreateCourse = () => {
        if (creatingCourse) return;
        setShowCreateCourse(false);
        setCourseTitle('');
    };
    return (
        <View style={styles.container}>
            <ScrollView
                showsVerticalScrollIndicator={false}
                contentContainerStyle={styles.content}
            >
                {/* 페이지 제목 */}
                <Text style={styles.title}>여행</Text>
                <Text style={styles.pageDescription}>
                    나만의 여행을 계획해보세요.
                </Text>
                {/* 여행지 추천 배너 */}
                <Pressable
                    onPress={() => router.push('/recommend')}
                    style={({ pressed }) => [
                        styles.recommendBanner,
                        pressed && { opacity: 0.7 },
                    ]}
                >
                    <View style={styles.recommendBannerText}>
                        <Text style={styles.recommendBannerTitle}>
                            어디로 떠날지 고민되나요?
                        </Text>
                        <Text style={styles.recommendBannerDesc}>
                            취향을 고르면 딱 맞는 여행지를 찾아드려요
                        </Text>
                    </View>
                    <View style={styles.recommendBannerArrow}>
                        <Text style={styles.recommendBannerArrowText}>→</Text>
                    </View>
                </Pressable>
                {/* 내 코스 */}
                <View style={styles.section}>
                    <View style={{
                        flexDirection: 'row',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                    }}>
                        <Text style={styles.sectionTitle}>내 코스</Text>
                        <Pressable
                            onPress={() => setShowCreateCourse(true)}
                            style={styles.addDestinationButton}
                        >
                            <Text style={styles.addDestinationText}>
                                ＋ 코스 만들기
                            </Text>
                        </Pressable>
                    </View>
                    <Text style={styles.description}>
                        저장한 여행 코스를 확인하고 관리할 수 있어요.
                    </Text>
                    {/* 내 코스 목록 */}
                    {loadingCourses ? (
                        <Text>코스 목록을 불러오는 중...</Text>
                    ) : courses.length === 0 ? (
                        <Text>아직 생성한 코스가 없습니다.</Text>
                    ) : (
                        courses.map((course) => (
                            <SavedTravelCard
                                key={course.course_id}
                                title={course.course_title}
                                destinationCount={course.destination_count}
                                onPress={() => openCourseDetail(course.course_id)}
                                onMenu={() => setMenuCourse(course)}
                            />
                        ))
                    )}
                </View>
            </ScrollView>
            {/* 코스 만들기 팝업 */}
            <Modal
                visible={showCreateCourse}
                transparent
                animationType="fade"
                statusBarTranslucent
                onRequestClose={closeCreateCourse}
            >
                <KeyboardAvoidingView
                    style={styles.createWrapper}
                    behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
                >
                    <Pressable style={styles.sheetBackdrop} onPress={closeCreateCourse} />
                    <View style={styles.createCard}>
                        <Text style={styles.createTitle}>새 코스 만들기</Text>
                        <Text style={styles.createDescription}>
                            코스 이름을 정하고 여행지를 담아보세요.
                        </Text>
                        <TextInput
                            style={styles.input}
                            placeholder="코스 제목을 입력하세요."
                            placeholderTextColor="#AAAAAA"
                            value={courseTitle}
                            onChangeText={setCourseTitle}
                            maxLength={50}
                            autoFocus
                            returnKeyType="done"
                            onSubmitEditing={handleCreateCourse}
                        />
                        <Text style={styles.createCounter}>{courseTitle.length}/50</Text>
                        <View style={styles.createButtonRow}>
                            <Pressable
                                style={({ pressed }) => [
                                    styles.createCancelButton,
                                    pressed && { opacity: 0.7 },
                                ]}
                                onPress={closeCreateCourse}
                                disabled={creatingCourse}
                            >
                                <Text style={styles.createCancelText}>취소</Text>
                            </Pressable>
                            <Pressable
                                style={({ pressed }) => [
                                    styles.createConfirmButton,
                                    (!courseTitle.trim() || creatingCourse) &&
                                    styles.titleSaveButtonDisabled,
                                    pressed && { opacity: 0.7 },
                                ]}
                                onPress={handleCreateCourse}
                                disabled={!courseTitle.trim() || creatingCourse}
                            >
                                {creatingCourse ? (
                                    <ActivityIndicator color="#FFFFFF" />
                                ) : (
                                    <Text style={styles.createConfirmText}>만들기</Text>
                                )}
                            </Pressable>
                        </View>
                    </View>
                </KeyboardAvoidingView>
            </Modal>
            {/* 코스 상세 */}
            <CourseDetailModal
                visible={detailCourseId !== null}
                courseId={detailCourseId}
                onClose={closeCourseDetail}
                onChanged={loadCourses}
            />
            {/* 케밥 메뉴 */}
            <Modal
                visible={menuCourse !== null}
                transparent
                animationType="fade"
                onRequestClose={() => setMenuCourse(null)}
            >
                <Pressable
                    style={styles.menuBackdrop}
                    onPress={() => setMenuCourse(null)}
                >
                    <View style={styles.menuBox}>
                        <Text style={styles.menuTitle} numberOfLines={1}>
                            {menuCourse?.course_title}
                        </Text>
                        <Pressable
                            style={styles.menuItem}
                            onPress={() => menuCourse && confirmDeleteCourse(menuCourse)}
                        >
                            <Text style={styles.menuDeleteText}>코스 삭제</Text>
                        </Pressable>
                        <Pressable
                            style={styles.menuItem}
                            onPress={() => setMenuCourse(null)}
                        >
                            <Text style={styles.menuCancelText}>취소</Text>
                        </Pressable>
                    </View>
                </Pressable>
            </Modal>
            <AppTabs />
        </View>
    );
>>>>>>> Stashed changes
}
/* 저장한 코스 */
function SavedTravelCard({
  
title,
  
destinationCount,
  
onPress,
  
onMenu,
}: {
  
title: string;
  
destinationCount: number;
  
onPress: () => void;
  
onMenu: () => void;
}) {
  
return (
    
<Pressable
      
style={({ pressed }) => [
        
styles.savedTravelCard,
        
pressed && { backgroundColor: '#F7F7F7' },
      
]}
      
onPress={onPress}
    
>
      
<View style={styles.savedTravelInfo}>
        
<Text style={styles.savedTravelTitle} numberOfLines={1}>
          
{title}
        
</Text>
        
<Text style={styles.savedTravelPlaces}>
          
여행지 {destinationCount}곳
        
</Text>
      
</View>
      
<Pressable style={styles.kebabButton} onPress={onMenu} hitSlop={8}>
        
<Text style={styles.kebabText}>⋮</Text>
      
</Pressable>
    
</Pressable>
  
);
}
const styles = StyleSheet.create({
<<<<<<< Updated upstream
  
container: {
    
flex: 1,
    
backgroundColor: '#FFFFFF',
  
},
  
content: {
    
paddingHorizontal: 20,
    
paddingTop: 70,
    
paddingBottom: 100,
  
},
  
/* 페이지 */
  
title: {
    
fontSize: 28,
    
fontWeight: 'bold',
    
color: '#222222',
  
},
  
pageDescription: {
    
marginTop: 8,
    
fontSize: 14,
    
color: '#777777',
  
},
  
section: {
    
marginTop: 30,
  
},
  
sectionTitle: {
    
fontSize: 20,
    
fontWeight: 'bold',
    
color: '#222222',
    
marginBottom: 12,
  
},
  
description: {
    
fontSize: 13,
    
color: '#888888',
    
marginBottom: 14,
  
},
  
/* 여행지 추천 배너 */
  
recommendBanner: {
    
marginTop: 20,
    
padding: 18,
    
borderRadius: 16,
    
borderWidth: 1,
    
borderColor: '#E1EAEC',
    
backgroundColor: '#F2F6F7',
    
flexDirection: 'row',
    
alignItems: 'center',
  
},
  
recommendBannerText: {
    
flex: 1,
  
},
  
recommendBannerTitle: {
    
fontSize: 17,
    
fontWeight: 'bold',
    
color: '#222222',
  
},
  
recommendBannerDesc: {
    
marginTop: 5,
    
fontSize: 13,
    
color: '#888888',
  
},
  
recommendBannerArrow: {
    
width: 42,
    
height: 42,
    
marginLeft: 12,
    
borderRadius: 21,
    
backgroundColor: '#5EB1BF',
    
justifyContent: 'center',
    
alignItems: 'center',
  
},
  
recommendBannerArrowText: {
    
fontSize: 20,
    
color: '#FFFFFF',
  
},
  
/* 여행지 추천 */
  
recommendHeader: {
    
flexDirection: 'row',
    
alignItems: 'center',
  
},
  
recommendHeaderText: {
    
flex: 1,
  
},
  
recommendTitle: {
    
fontSize: 19,
    
fontWeight: 'bold',
    
color: '#222222',
  
},
  
recommendDescription: {
    
marginTop: 5,
    
fontSize: 13,
    
color: '#888888',
  
},
  
openButton: {
    
width: 42,
    
height: 42,
    
marginLeft: 12,
    
borderRadius: 21,
    
backgroundColor: '#EAF4F5',
    
justifyContent: 'center',
    
alignItems: 'center',
  
},
  
openButtonText: {
    
fontSize: 25,
    
fontWeight: '300',
    
color: '#5EB1BF',
  
},
  
findTravelContent: {
    
marginTop: 18,
  
},
  
/* 여행 스타일 */
  
filterSection: {
    
marginBottom: 24,
  
},
  
filterTitle: {
    
fontSize: 17,
    
fontWeight: 'bold',
    
color: '#222222',
    
marginBottom: 14,
  
},
  
preferenceGroup: {
    
marginBottom: 18,
  
},
  
categoryTitle: {
    
fontSize: 14,
    
fontWeight: '600',
    
color: '#666666',
    
marginBottom: 10,
  
},
  
loadingText: {
    
fontSize: 13,
    
color: '#999999',
    
marginBottom: 10,
  
},
  
tagContainer: {
    
flexDirection: 'row',
    
flexWrap: 'wrap',
    
gap: 8,
  
},
  
tag: {
    
paddingHorizontal: 18,
    
paddingVertical: 10,
    
borderRadius: 22,
    
backgroundColor: '#F2F6F7',
    
borderWidth: 1,
    
borderColor: '#E1EAEC',
  
},
  
tagText: {
    
fontSize: 14,
    
color: '#4C8F99',
    
fontWeight: '500',
  
},
  
selectedTag: {
    
backgroundColor: '#5EB1BF',
    
borderColor: '#5EB1BF',
  
},
  
selectedTagText: {
    
color: '#FFFFFF',
    
fontWeight: 'bold',
  
},
  
/* 추천받기 */
  
recommendButton: {
    
alignSelf: 'center',
    
alignItems: 'center',
    
marginTop: 20,
  
},
  
recommendIcon: {
    
width: 52,
    
height: 52,
    
borderRadius: 26,
    
backgroundColor: '#5EB1BF',
    
padding: 14,
    
tintColor: '#FFFFFF',
  
},
  
recommendButtonText: {
    
marginTop: 5,
    
fontSize: 11,
    
color: '#555555',
  
},
  
/* 추천 결과 */
  
recommendResult: {
    
marginTop: 24,
    
paddingTop: 20,
    
borderTopWidth: 1,
    
borderTopColor: '#EEEEEE',
  
},
  
resultHeader: {
    
flexDirection: 'row',
    
justifyContent: 'space-between',
    
alignItems: 'flex-start',
    
marginBottom: 14,
  
},
  
resultTitle: {
    
fontSize: 17,
    
fontWeight: 'bold',
    
color: '#222222',
  
},
  
resultDescription: {
    
marginTop: 4,
    
fontSize: 12,
    
color: '#888888',
  
},
  
resetText: {
    
fontSize: 12,
    
color: '#999999',
    
textDecorationLine: 'underline',
  
},
  
/* 추천 여행지 카드 */
  
destinationList: {
    
gap: 12,
  
},
  
destinationCard: {
    
width: 170,
    
padding: 10,
    
borderWidth: 1,
    
borderColor: '#EEEEEE',
    
borderRadius: 16,
    
backgroundColor: '#FFFFFF',
  
},
  
destinationImage: {
    
height: 100,
    
borderRadius: 10,
    
backgroundColor: '#E8F3F5',
    
justifyContent: 'center',
    
alignItems: 'center',
  
},
  
imageText: {
    
fontSize: 13,
    
color: '#9AAEB2',
  
},
  
destinationName: {
    
marginTop: 10,
    
fontSize: 17,
    
fontWeight: 'bold',
    
color: '#222222',
  
},
  
destinationDescription: {
    
marginTop: 5,
    
fontSize: 12,
    
lineHeight: 17,
    
color: '#777777',
  
},
  
addDestinationButton: {
    
marginTop: 10,
    
paddingVertical: 8,
    
borderRadius: 8,
    
backgroundColor: '#5EB1BF',
    
alignItems: 'center',
  
},
  
addDestinationText: {
    
fontSize: 12,
    
fontWeight: 'bold',
    
color: '#FFFFFF',
  
},
  
/* 내 코스 */
  
inputLabel: {
    
marginTop: 18,
    
marginBottom: 8,
    
fontSize: 14,
    
fontWeight: 'bold',
    
color: '#444444',
  
},
  
input: {
    
height: 48,
    
paddingHorizontal: 14,
    
borderWidth: 1,
    
borderColor: '#DDDDDD',
    
borderRadius: 10,
    
fontSize: 14,
    
color: '#222222',
  
},
  
dateRow: {
    
flexDirection: 'row',
    
alignItems: 'center',
  
},
  
dateBox: {
    
flex: 1,
    
height: 48,
    
paddingHorizontal: 14,
    
borderWidth: 1,
    
borderColor: '#DDDDDD',
    
borderRadius: 10,
    
justifyContent: 'center',
  
},
  
dateText: {
    
fontSize: 14,
    
color: '#444444',
  
},
  
dateSeparator: {
    
marginHorizontal: 10,
    
color: '#777777',
  
},
  
placeList: {
    
gap: 8,
  
},
  
placeItem: {
    
height: 50,
    
marginBottom: 8,
    
paddingHorizontal: 14,
    
borderRadius: 10,
    
backgroundColor: '#F7F7F7',
    
flexDirection: 'row',
    
alignItems: 'center',
  
},
  
placeNumber: {
    
width: 25,
    
fontSize: 14,
    
fontWeight: 'bold',
    
color: '#5EB1BF',
  
},
  
placeName: {
    
flex: 1,
    
fontSize: 14,
    
color: '#333333',
  
},
  
dragIcon: {
    
fontSize: 16,
    
color: '#AAAAAA',
  
},
  
addPlaceButton: {
    
height: 48,
    
marginTop: 12,
    
borderWidth: 1,
    
borderColor: '#5EB1BF',
    
borderRadius: 10,
    
justifyContent: 'center',
    
alignItems: 'center',
  
},
  
addPlaceText: {
    
fontSize: 14,
    
fontWeight: 'bold',
    
color: '#5EB1BF',
  
},
  
saveButton: {
    
height: 52,
    
marginTop: 12,
    
borderRadius: 12,
    
backgroundColor: '#5EB1BF',
    
justifyContent: 'center',
    
alignItems: 'center',
  
},
  
saveButtonText: {
    
fontSize: 15,
    
fontWeight: 'bold',
    
color: '#FFFFFF',
  
},
  
/* 내 여행 */
  
savedTravelCard: {
    
marginTop: 12,
    
padding: 16,
    
borderWidth: 1,
    
borderColor: '#EEEEEE',
    
borderRadius: 16,
    
flexDirection: 'row',
    
alignItems: 'center',
  
},
  
savedTravelInfo: {
    
flex: 1,
  
},
  
savedTravelTitle: {
    
fontSize: 17,
    
fontWeight: 'bold',
    
color: '#222222',
  
},
  
savedTravelDate: {
    
marginTop: 5,
    
fontSize: 13,
    
color: '#777777',
  
},
  
savedTravelPlaces: {
    
marginTop: 8,
    
fontSize: 13,
    
color: '#555555',
  
},
  
editText: {
    
fontSize: 13,
    
fontWeight: 'bold',
    
color: '#5EB1BF',
  
},
  
kebabButton: {
    
width: 32,
    
height: 32,
    
marginLeft: 8,
    
borderRadius: 16,
    
justifyContent: 'center',
    
alignItems: 'center',
  
},
  
kebabText: {
    
fontSize: 20,
    
fontWeight: 'bold',
    
color: '#999999',
  
},
  
/* 코스 상세 바텀시트 */
  
sheetWrapper: {
    
flex: 1,
    
justifyContent: 'flex-end',
  
},
  
sheetBackdrop: {
    
position: 'absolute',
    
top: 0,
    
left: 0,
    
right: 0,
    
bottom: 0,
    
backgroundColor: 'rgba(0,0,0,0.35)',
  
},
  
sheet: {
    
paddingHorizontal: 20,
    
paddingTop: 10,
    
paddingBottom: 34,
    
borderTopLeftRadius: 24,
    
borderTopRightRadius: 24,
    
backgroundColor: '#FFFFFF',
  
},
  
sheetHandle: {
    
alignSelf: 'center',
    
width: 40,
    
height: 4,
    
borderRadius: 2,
    
marginBottom: 18,
    
backgroundColor: '#DDDDDD',
  
},
  
sheetLabel: {
    
marginBottom: 10,
    
fontSize: 14,
    
fontWeight: 'bold',
    
color: '#444444',
  
},
  
titleEditRow: {
    
flexDirection: 'row',
    
alignItems: 'center',
    
gap: 8,
  
},
  
titleSaveButton: {
    
height: 48,
    
paddingHorizontal: 18,
    
borderRadius: 10,
    
backgroundColor: '#5EB1BF',
    
justifyContent: 'center',
    
alignItems: 'center',
  
},
  
titleSaveButtonDisabled: {
    
backgroundColor: '#B8DCE2',
  
},
  
titleSaveText: {
    
fontSize: 14,
    
fontWeight: 'bold',
    
color: '#FFFFFF',
  
},
  
orderBadge: {
    
width: 24,
    
height: 24,
    
marginRight: 10,
    
borderRadius: 12,
    
backgroundColor: '#5EB1BF',
    
justifyContent: 'center',
    
alignItems: 'center',
  
},
  
orderBadgeText: {
    
fontSize: 12,
    
fontWeight: 'bold',
    
color: '#FFFFFF',
  
},
  
orderButton: {
    
paddingHorizontal: 6,
  
},
  
orderButtonText: {
    
fontSize: 13,
    
color: '#5EB1BF',
  
},
  
orderButtonDisabled: {
    
color: '#CCCCCC',
  
},
  
removeText: {
    
marginLeft: 8,
    
fontSize: 13,
    
color: '#E5484D',
  
},
  
emptyBox: {
    
paddingVertical: 24,
    
borderRadius: 10,
    
backgroundColor: '#F7F7F7',
    
alignItems: 'center',
  
},
  
emptyText: {
    
fontSize: 13,
    
color: '#888888',
  
},
  
closeButton: {
    
height: 50,
    
marginTop: 18,
    
borderRadius: 12,
    
backgroundColor: '#F2F6F7',
    
justifyContent: 'center',
    
alignItems: 'center',
  
},
  
closeButtonText: {
    
fontSize: 15,
    
fontWeight: '600',
    
color: '#555555',
  
},
  
/* 코스 만들기 팝업 */
  
createWrapper: {
    
flex: 1,
    
paddingHorizontal: 28,
    
justifyContent: 'center',
  
},
  
createCard: {
    
padding: 22,
    
borderRadius: 20,
    
backgroundColor: '#FFFFFF',
    
shadowColor: '#000000',
    
shadowOpacity: 0.15,
    
shadowRadius: 16,
    
shadowOffset: { width: 0, height: 6 },
    
elevation: 8,
  
},
  
createTitle: {
    
fontSize: 20,
    
fontWeight: 'bold',
    
color: '#222222',
  
},
  
createDescription: {
    
marginTop: 6,
    
marginBottom: 18,
    
fontSize: 13,
    
color: '#888888',
  
},
  
createCounter: {
    
marginTop: 6,
    
alignSelf: 'flex-end',
    
fontSize: 12,
    
color: '#AAAAAA',
  
},
  
createButtonRow: {
    
marginTop: 16,
    
flexDirection: 'row',
    
gap: 10,
  
},
  
createCancelButton: {
    
flex: 1,
    
height: 50,
    
borderRadius: 12,
    
backgroundColor: '#F2F6F7',
    
justifyContent: 'center',
    
alignItems: 'center',
  
},
  
createCancelText: {
    
fontSize: 15,
    
fontWeight: '600',
    
color: '#555555',
  
},
  
createConfirmButton: {
    
flex: 1,
    
height: 50,
    
borderRadius: 12,
    
backgroundColor: '#5EB1BF',
    
justifyContent: 'center',
    
alignItems: 'center',
  
},
  
createConfirmText: {
    
fontSize: 15,
    
fontWeight: 'bold',
    
color: '#FFFFFF',
  
},
  
/* 케밥 메뉴 */
  
menuBackdrop: {
    
flex: 1,
    
paddingHorizontal: 40,
    
backgroundColor: 'rgba(0,0,0,0.35)',
    
justifyContent: 'center',
  
},
  
menuBox: {
    
borderRadius: 16,
    
backgroundColor: '#FFFFFF',
    
overflow: 'hidden',
  
},
  
menuTitle: {
    
paddingHorizontal: 20,
    
paddingTop: 18,
    
paddingBottom: 12,
    
fontSize: 15,
    
fontWeight: 'bold',
    
color: '#222222',
    
textAlign: 'center',
  
},
  
menuItem: {
    
height: 52,
    
borderTopWidth: 1,
    
borderTopColor: '#EEEEEE',
    
justifyContent: 'center',
    
alignItems: 'center',
  
},
  
menuDeleteText: {
    
fontSize: 15,
    
fontWeight: '600',
    
color: '#E5484D',
  
},
  
menuCancelText: {
    
fontSize: 15,
    
color: '#555555',
  
},
=======
    container: {
        flex: 1,
        backgroundColor: '#FFFFFF',
    },
    content: {
        paddingHorizontal: 20,
        paddingTop: 70,
        paddingBottom: 100,
    },
    /* 페이지 */
    title: {
        fontSize: 28,
        fontWeight: 'bold',
        color: '#222222',
    },
    pageDescription: {
        marginTop: 8,
        fontSize: 14,
        color: '#777777',
    },
    section: {
        marginTop: 30,
    },
    sectionTitle: {
        fontSize: 20,
        fontWeight: 'bold',
        color: '#222222',
        marginBottom: 12,
    },
    description: {
        fontSize: 13,
        color: '#888888',
        marginBottom: 14,
    },
    /* 여행지 추천 배너 */
    recommendBanner: {
        marginTop: 20,
        padding: 18,
        borderRadius: 16,
        borderWidth: 1,
        borderColor: '#E1EAEC',
        backgroundColor: '#F2F6F7',
        flexDirection: 'row',
        alignItems: 'center',
    },
    recommendBannerText: {
        flex: 1,
    },
    recommendBannerTitle: {
        fontSize: 17,
        fontWeight: 'bold',
        color: '#222222',
    },
    recommendBannerDesc: {
        marginTop: 5,
        fontSize: 13,
        color: '#888888',
    },
    recommendBannerArrow: {
        width: 42,
        height: 42,
        marginLeft: 12,
        borderRadius: 21,
        backgroundColor: '#5EB1BF',
        justifyContent: 'center',
        alignItems: 'center',
    },
    recommendBannerArrowText: {
        fontSize: 20,
        color: '#FFFFFF',
    },
    /* 여행지 추천 */
    recommendHeader: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    recommendHeaderText: {
        flex: 1,
    },
    recommendTitle: {
        fontSize: 19,
        fontWeight: 'bold',
        color: '#222222',
    },
    recommendDescription: {
        marginTop: 5,
        fontSize: 13,
        color: '#888888',
    },
    openButton: {
        width: 42,
        height: 42,
        marginLeft: 12,
        borderRadius: 21,
        backgroundColor: '#EAF4F5',
        justifyContent: 'center',
        alignItems: 'center',
    },
    openButtonText: {
        fontSize: 25,
        fontWeight: '300',
        color: '#5EB1BF',
    },
    findTravelContent: {
        marginTop: 18,
    },
    /* 여행 스타일 */
    filterSection: {
        marginBottom: 24,
    },
    filterTitle: {
        fontSize: 17,
        fontWeight: 'bold',
        color: '#222222',
        marginBottom: 14,
    },
    preferenceGroup: {
        marginBottom: 18,
    },
    categoryTitle: {
        fontSize: 14,
        fontWeight: '600',
        color: '#666666',
        marginBottom: 10,
    },
    loadingText: {
        fontSize: 13,
        color: '#999999',
        marginBottom: 10,
    },
    tagContainer: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 8,
    },
    tag: {
        paddingHorizontal: 18,
        paddingVertical: 10,
        borderRadius: 22,
        backgroundColor: '#F2F6F7',
        borderWidth: 1,
        borderColor: '#E1EAEC',
    },
    tagText: {
        fontSize: 14,
        color: '#4C8F99',
        fontWeight: '500',
    },
    selectedTag: {
        backgroundColor: '#5EB1BF',
        borderColor: '#5EB1BF',
    },
    selectedTagText: {
        color: '#FFFFFF',
        fontWeight: 'bold',
    },
    /* 추천받기 */
    recommendButton: {
        alignSelf: 'center',
        alignItems: 'center',
        marginTop: 20,
    },
    recommendIcon: {
        width: 52,
        height: 52,
        borderRadius: 26,
        backgroundColor: '#5EB1BF',
        padding: 14,
        tintColor: '#FFFFFF',
    },
    recommendButtonText: {
        marginTop: 5,
        fontSize: 11,
        color: '#555555',
    },
    /* 추천 결과 */
    recommendResult: {
        marginTop: 24,
        paddingTop: 20,
        borderTopWidth: 1,
        borderTopColor: '#EEEEEE',
    },
    resultHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'flex-start',
        marginBottom: 14,
    },
    resultTitle: {
        fontSize: 17,
        fontWeight: 'bold',
        color: '#222222',
    },
    resultDescription: {
        marginTop: 4,
        fontSize: 12,
        color: '#888888',
    },
    resetText: {
        fontSize: 12,
        color: '#999999',
        textDecorationLine: 'underline',
    },
    /* 추천 여행지 카드 */
    destinationList: {
        gap: 12,
    },
    destinationCard: {
        width: 170,
        padding: 10,
        borderWidth: 1,
        borderColor: '#EEEEEE',
        borderRadius: 16,
        backgroundColor: '#FFFFFF',
    },
    destinationImage: {
        height: 100,
        borderRadius: 10,
        backgroundColor: '#E8F3F5',
        justifyContent: 'center',
        alignItems: 'center',
    },
    imageText: {
        fontSize: 13,
        color: '#9AAEB2',
    },
    destinationName: {
        marginTop: 10,
        fontSize: 17,
        fontWeight: 'bold',
        color: '#222222',
    },
    destinationDescription: {
        marginTop: 5,
        fontSize: 12,
        lineHeight: 17,
        color: '#777777',
    },
    addDestinationButton: {
        marginTop: 10,
        paddingVertical: 8,
        borderRadius: 8,
        backgroundColor: '#5EB1BF',
        alignItems: 'center',
    },
    addDestinationText: {
        fontSize: 12,
        fontWeight: 'bold',
        color: '#FFFFFF',
    },
    /* 내 코스 */
    inputLabel: {
        marginTop: 18,
        marginBottom: 8,
        fontSize: 14,
        fontWeight: 'bold',
        color: '#444444',
    },
    input: {
        height: 48,
        paddingHorizontal: 14,
        borderWidth: 1,
        borderColor: '#DDDDDD',
        borderRadius: 10,
        fontSize: 14,
        color: '#222222',
    },
    dateRow: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    dateBox: {
        flex: 1,
        height: 48,
        paddingHorizontal: 14,
        borderWidth: 1,
        borderColor: '#DDDDDD',
        borderRadius: 10,
        justifyContent: 'center',
    },
    dateText: {
        fontSize: 14,
        color: '#444444',
    },
    dateSeparator: {
        marginHorizontal: 10,
        color: '#777777',
    },
    placeList: {
        gap: 8,
    },
    placeItem: {
        height: 50,
        marginBottom: 8,
        paddingHorizontal: 14,
        borderRadius: 10,
        backgroundColor: '#F7F7F7',
        flexDirection: 'row',
        alignItems: 'center',
    },
    placeNumber: {
        width: 25,
        fontSize: 14,
        fontWeight: 'bold',
        color: '#5EB1BF',
    },
    placeName: {
        flex: 1,
        fontSize: 14,
        color: '#333333',
    },
    dragIcon: {
        fontSize: 16,
        color: '#AAAAAA',
    },
    addPlaceButton: {
        height: 48,
        marginTop: 12,
        borderWidth: 1,
        borderColor: '#5EB1BF',
        borderRadius: 10,
        justifyContent: 'center',
        alignItems: 'center',
    },
    addPlaceText: {
        fontSize: 14,
        fontWeight: 'bold',
        color: '#5EB1BF',
    },
    saveButton: {
        height: 52,
        marginTop: 12,
        borderRadius: 12,
        backgroundColor: '#5EB1BF',
        justifyContent: 'center',
        alignItems: 'center',
    },
    saveButtonText: {
        fontSize: 15,
        fontWeight: 'bold',
        color: '#FFFFFF',
    },
    /* 내 여행 */
    savedTravelCard: {
        marginTop: 12,
        padding: 16,
        borderWidth: 1,
        borderColor: '#EEEEEE',
        borderRadius: 16,
        flexDirection: 'row',
        alignItems: 'center',
    },
    savedTravelInfo: {
        flex: 1,
    },
    savedTravelTitle: {
        fontSize: 17,
        fontWeight: 'bold',
        color: '#222222',
    },
    savedTravelDate: {
        marginTop: 5,
        fontSize: 13,
        color: '#777777',
    },
    savedTravelPlaces: {
        marginTop: 8,
        fontSize: 13,
        color: '#555555',
    },
    editText: {
        fontSize: 13,
        fontWeight: 'bold',
        color: '#5EB1BF',
    },
    kebabButton: {
        width: 32,
        height: 32,
        marginLeft: 8,
        borderRadius: 16,
        justifyContent: 'center',
        alignItems: 'center',
    },
    kebabText: {
        fontSize: 20,
        fontWeight: 'bold',
        color: '#999999',
    },
    /* 코스 상세 바텀시트 */
    sheetBackdrop: {
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        backgroundColor: 'rgba(0,0,0,0.35)',
    },
    titleSaveButtonDisabled: {
        backgroundColor: '#B8DCE2',
    },

    /* 코스 만들기 팝업 */
    createWrapper: {
        flex: 1,
        paddingHorizontal: 28,
        justifyContent: 'center',
    },
    createCard: {
        padding: 22,
        borderRadius: 20,
        backgroundColor: '#FFFFFF',
        shadowColor: '#000000',
        shadowOpacity: 0.15,
        shadowRadius: 16,
        shadowOffset: { width: 0, height: 6 },
        elevation: 8,
    },
    createTitle: {
        fontSize: 20,
        fontWeight: 'bold',
        color: '#222222',
    },
    createDescription: {
        marginTop: 6,
        marginBottom: 18,
        fontSize: 13,
        color: '#888888',
    },
    createCounter: {
        marginTop: 6,
        alignSelf: 'flex-end',
        fontSize: 12,
        color: '#AAAAAA',
    },
    createButtonRow: {
        marginTop: 16,
        flexDirection: 'row',
        gap: 10,
    },
    createCancelButton: {
        flex: 1,
        height: 50,
        borderRadius: 12,
        backgroundColor: '#F2F6F7',
        justifyContent: 'center',
        alignItems: 'center',
    },
    createCancelText: {
        fontSize: 15,
        fontWeight: '600',
        color: '#555555',
    },
    createConfirmButton: {
        flex: 1,
        height: 50,
        borderRadius: 12,
        backgroundColor: '#5EB1BF',
        justifyContent: 'center',
        alignItems: 'center',
    },
    createConfirmText: {
        fontSize: 15,
        fontWeight: 'bold',
        color: '#FFFFFF',
    },
    /* 케밥 메뉴 */
    menuBackdrop: {
        flex: 1,
        paddingHorizontal: 40,
        backgroundColor: 'rgba(0,0,0,0.35)',
        justifyContent: 'center',
    },
    menuBox: {
        borderRadius: 16,
        backgroundColor: '#FFFFFF',
        overflow: 'hidden',
    },
    menuTitle: {
        paddingHorizontal: 20,
        paddingTop: 18,
        paddingBottom: 12,
        fontSize: 15,
        fontWeight: 'bold',
        color: '#222222',
        textAlign: 'center',
    },
    menuItem: {
        height: 52,
        borderTopWidth: 1,
        borderTopColor: '#EEEEEE',
        justifyContent: 'center',
        alignItems: 'center',
    },
    menuDeleteText: {
        fontSize: 15,
        fontWeight: '600',
        color: '#E5484D',
    },
    menuCancelText: {
        fontSize: 15,
        color: '#555555',
    },
>>>>>>> Stashed changes
});
