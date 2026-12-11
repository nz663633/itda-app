//트래블 보드 화면.
import AppTabs from '@/components/app-tabs';
import { useState, useEffect } from 'react';
import {
  
Pressable,
  
ScrollView,
  
StyleSheet,
  
Text,
  
TextInput,
  
View,
  
Alert,
  
Image,
  
Modal,
  
ActivityIndicator,
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import {
  
getBoards,
  
getBoardDetail,
  
updateBoard,
  
deleteBoard,
  
createBoard,
  
deleteBoardPhoto,
  
type Board,
  
type BoardDetail,
  
type BoardPhoto,
} from '@/api/board';
import { uploadBoardPhoto, MAX_BOARD_PHOTOS } from '@/api/board-photo';
import { getCourses, type Course } from '@/api/course';
export default function BoardScreen() {
  
// 선택한 여행
  
const [selectedTravel, setSelectedTravel] = useState<number | null>(null);
  
const [activeTab, setActiveTab] = useState('이미지');
  
const [boards, setBoards] = useState<Board[]>([]);
  
const [selectedBoard, setSelectedBoard] = useState<BoardDetail | null>(null);
  
const [loading, setLoading] = useState(false);
  
const [editing, setEditing] = useState(false);
  
const [boardTitle, setBoardTitle] = useState('');
  
const [boardContext, setBoardContext] = useState('');
  
const [visitedAt, setVisitedAt] = useState('');
  
const [courses, setCourses] = useState<Course[]>([]);
  
const [showCourseSelect, setShowCourseSelect] = useState(false);
  
const [memoEditing, setMemoEditing] = useState(false);
  
// [추가] 사진 업로드 상태 / 크게 보기
  
const [uploading, setUploading] = useState(false);
  
const [previewPhoto, setPreviewPhoto] = useState<BoardPhoto | null>(null);
  
// [추가] 새 보드 만들기 (코스 선택 → 이름/날짜 입력)
  
const [selectedCourse, setSelectedCourse] = useState<Course | null>(null);
  
const [newTitle, setNewTitle] = useState('');
  
const [newDate, setNewDate] = useState('');
  
// [추가] 오늘 날짜 (YYYY-MM-DD)
  
const getToday = () => {
    
const d = new Date();
    
return [
      
d.getFullYear(),
      
String(d.getMonth() + 1).padStart(2, '0'),
      
String(d.getDate()).padStart(2, '0'),
    
].join('-');
  
};
  
// [추가] YYYY-MM-DD 형식 + 실제 존재하는 날짜인지 검사
  
const isValidDate = (value: string) => {
    
if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
    
const [y, m, d] = value.split('-').map(Number);
    
const date = new Date(y, m - 1, d);
    
return (
      
date.getFullYear() === y &&
      
date.getMonth() === m - 1 &&
      
date.getDate() === d
    
);
  
};
  
// 내 보드 목록 불러오기
  
const loadBoards = async () => {
    
try {
      
setLoading(true);
      
const data = await getBoards();
      
setBoards(data);
    
} catch (error) {
      
console.error('보드 목록 조회 실패:', error);
      
Alert.alert('오류', '보드 목록을 불러오지 못했습니다.');
    
} finally {
      
setLoading(false);
    
}
  
};
  
const loadCourses = async () => {
    
try {
      
const data = await getCourses();
      
setCourses(data);
    
} catch (error) {
      
console.error('코스 목록 조회 실패:', error);
      
Alert.alert('오류', '코스 목록을 불러오지 못했습니다.');
    
}
  
};
  
// 화면 진입 시 보드 목록 조회
  
useEffect(() => {
    
loadBoards();
    
loadCourses();
  
}, []);
  
//  코스 선택 (바로 생성하지 않고 이름/날짜 입력 폼으로 이동)
  
const handleSelectCourse = async (course: Course) => {
    
// 이미 보드가 있는 코스면 기존 보드 열기
    
const existingBoard = boards.find(
      
(board) => board.course_id === course.course_id
    
);
    
if (existingBoard) {
      
await handleBoardDetail(existingBoard.board_id);
      
return;
    
}
    
setSelectedCourse(course);
    
setNewTitle(course.course_title); // 기본값: 코스 이름, 오늘
    
setNewDate(getToday());          
  
};
  
// 이름/날짜 입력 후 생성
  
const handleCreateBoard = async () => {
    
if (!selectedCourse) return;
    
if (!newTitle.trim()) {
      
Alert.alert('알림', '트래블보드 이름을 입력해주세요.');
      
return;
    
}
    
if (!isValidDate(newDate)) {
      
Alert.alert('알림', '날짜를 YYYY-MM-DD 형식으로 입력해주세요.\n예: 2026-12-02');
      
return;
    
}
    
try {
      
setLoading(true);
      
const created = await createBoard({
        
course_id: selectedCourse.course_id,
        
board_title: newTitle.trim(),
        
board_context: `${selectedCourse.course_title} 여행 기록`,
        
visited_at: newDate,
      
});
      
console.log('보드 생성 응답:', created);
      
// 목록 갱신 (뒤로가기 시 최신 목록)
      
const updatedBoards = await getBoards();
      
setBoards(updatedBoards);
      
setSelectedCourse(null);
      
setShowCourseSelect(false);
      
// 생성 응답의 board_id로 바로 상세 진입
      
await handleBoardDetail(created.board_id);
    
} catch (error: any) {
      
console.error('보드 생성 실패:', error.response?.data || error);
      
Alert.alert(
        
'오류',
        
error.response?.data?.error || '보드 생성에 실패했습니다.'
      
);
    
} finally {
      
setLoading(false);
    
}
  
};
  
// 보드 상세 조회
  
const handleBoardDetail = async (boardId: number) => {
    
try {
      
const data = await getBoardDetail(boardId);
      
setSelectedBoard(data);
      
setSelectedTravel(boardId);
      
setBoardTitle(data.board_title);
      
setBoardContext(data.board_context ?? '');
      
setVisitedAt(data.visited_at);
      
setActiveTab('이미지');
      
setEditing(false);
      
setMemoEditing(false); // 다른 보드를 열 때 메모 편집 상태 초기화
    
} catch (error) {
      
console.error('보드 상세 조회 실패:', error);
      
Alert.alert('오류', '보드 상세 정보를 불러오지 못했습니다.');
    
}
  
};
  
// 보드 수정
  
const handleUpdateBoard = async () => {
    
if (!selectedTravel) return;
    
// [추가] 서버 400 방지용 검증
    
if (!boardTitle.trim()) {
      
Alert.alert('알림', '보드 이름을 입력해주세요.');
      
return;
    
}
    
if (!isValidDate(visitedAt)) {
      
Alert.alert('알림', '날짜를 YYYY-MM-DD 형식으로 입력해주세요.');
      
return;
    
}
    
try {
      
await updateBoard(selectedTravel, {
        
board_title: boardTitle.trim(),
        
visited_at: visitedAt,
      
});
      
const updatedBoard = await getBoardDetail(selectedTravel);
      
setSelectedBoard(updatedBoard);
      
setEditing(false);
      
await loadBoards();
      
Alert.alert('완료', '보드가 수정되었습니다.');
    
} catch (error) {
      
console.error('보드 수정 실패:', error);
      
Alert.alert('오류', '보드 수정에 실패했습니다.');
    
}
  
};
  
// [추가] 사진 추가 (갤러리 선택 → 업로드 → 서버 등록)
  
const handleAddPhoto = async () => {
    
if (!selectedTravel || !selectedBoard || uploading) return;
    
const currentCount = selectedBoard.photos?.length ?? 0;
    
const remaining = MAX_BOARD_PHOTOS - currentCount;
    
if (remaining <= 0) {
      
Alert.alert('알림', `사진은 보드당 최대 ${MAX_BOARD_PHOTOS}장까지 올릴 수 있어요.`);
      
return;
    
}
    
const result = await ImagePicker.launchImageLibraryAsync({
      
mediaTypes: ['images'],
      
allowsMultipleSelection: true,
      
selectionLimit: remaining,
      
quality: 1,
    
});
    
if (result.canceled || result.assets.length === 0) return;
    
// 혹시 남은 장수보다 많이 고른 경우 잘라냄
    
const assets = result.assets.slice(0, remaining);
    
const boardId = selectedTravel;
    
let successCount = 0;
    
try {
      
setUploading(true);
      
// 순서 유지를 위해 한 장씩 순서대로 업로드
      
for (const asset of assets) {
        
await uploadBoardPhoto(boardId, asset);
        
successCount += 1;
      
}
    
} catch (error: any) {
      
console.error('사진 업로드 실패:', error.response?.data || error);
      
Alert.alert(
        
'오류',
        
error.response?.data?.error ||
          
`사진 업로드에 실패했습니다. (${successCount}/${assets.length}장 완료)`
      
);
    
} finally {
      
// 성공한 사진까지는 화면에 반영
      
try {
        
const updatedBoard = await getBoardDetail(boardId);
        
setSelectedBoard(updatedBoard);
      
} catch (error) {
        
console.error('보드 상세 재조회 실패:', error);
      
}
      
setUploading(false);
    
}
  
};
  
// 사진 삭제 
  
const handleDeletePhoto = (photo: BoardPhoto) => {
    
if (!selectedTravel) return;
    
const boardId = selectedTravel;
    
Alert.alert('사진 삭제', '이 사진을 삭제할까요?', [
      
{ text: '취소', style: 'cancel' },
      
{
        
text: '삭제',
        
style: 'destructive',
        
onPress: async () => {
          
try {
            
await deleteBoardPhoto(boardId, photo.image_id);
            
setPreviewPhoto(null);
            
setSelectedBoard((prev) =>
              
prev
                
? {
                    
...prev,
                    
photos: (prev.photos ?? []).filter(
                      
(p) => p.image_id !== photo.image_id
                    
),
                  
}
                
: prev
            
);
          
} catch (error: any) {
            
console.error('사진 삭제 실패:', error.response?.data || error);
            
Alert.alert(
              
'오류',
              
error.response?.data?.error || '사진 삭제에 실패했습니다.'
            
);
          
}
        
},
      
},
    
]);
  
};
  
// 보드 삭제
  
const handleDeleteBoard = () => {
    
if (!selectedTravel) return;
    
Alert.alert('보드 삭제', '이 보드를 삭제할까요?', [
      
{ text: '취소', style: 'cancel' },
      
{
        
text: '삭제',
        
style: 'destructive',
        
onPress: async () => {
          
try {
            
await deleteBoard(selectedTravel);
            
setSelectedTravel(null);
            
setSelectedBoard(null);
            
await loadBoards();
            
Alert.alert('완료', '보드가 삭제되었습니다.');
          
} catch (error) {
            
console.error('보드 삭제 실패:', error);
            
Alert.alert('오류', '보드 삭제에 실패했습니다.');
          
}
        
},
      
},
    
]);
  
};
  
// 여행 상세 화면
  
if (selectedTravel !== null && selectedBoard !== null) {
    
return (
      
<View style={styles.container}>
        
<ScrollView
          
showsVerticalScrollIndicator={false}
          
contentContainerStyle={styles.content}
        
>
          
{/* 뒤로가기 */}
          
<Pressable
            
style={styles.backButton}
            
onPress={() => setSelectedTravel(null)}
          
>
            
<Text style={styles.backText}>‹</Text>
            
<Text style={styles.backLabel}>트래블보드</Text>
          
</Pressable>
          
{/* 여행 정보 */}
          
<Text style={styles.title}>{selectedBoard?.board_title}</Text>
          
<Text style={styles.date}>{selectedBoard?.visited_at}</Text>
          
<Text style={styles.places}>{selectedBoard?.course_title}</Text>
          
{editing ? (
            
<>
              
<TextInput
                
style={styles.expenseInput}
                
value={boardTitle}
                
onChangeText={setBoardTitle}
                
placeholder="보드 제목"
              
/>
              
<TextInput
                
style={styles.expenseInput}
                
value={visitedAt}
                
onChangeText={setVisitedAt}
                
placeholder="방문일 (YYYY-MM-DD)"
                
maxLength={10}
              
/>
              
<Pressable style={styles.saveButton} onPress={handleUpdateBoard}>
                
<Text style={styles.saveButtonText}>수정 저장</Text>
              
</Pressable>
              
{/* [추가] 수정 취소 */}
              
<Pressable
                
style={[styles.editButton, { alignSelf: 'flex-end', marginTop: 8 }]}
                
onPress={() => {
                  
setBoardTitle(selectedBoard.board_title);
                  
setVisitedAt(selectedBoard.visited_at);
                  
setEditing(false);
                
}}
              
>
                
<Text style={styles.editButtonText}>취소</Text>
              
</Pressable>
            
</>
          
) : (
            
<>
              
<View style={styles.buttonContainer}>
                
                
<Pressable
                  
style={styles.editButton}
                  
onPress={() => setEditing(true)}
                
>
                  
<Text style={styles.editButtonText}>이름 수정</Text>
                
</Pressable>
                
<Pressable
                  
style={styles.deleteButton}
                  
onPress={handleDeleteBoard}
                
>
                  
<Text style={styles.deleteButtonText}>보드 삭제</Text>
                
</Pressable>
              
</View>
            
</>
          
)}
          
{/* 탭바 */}
          
<View style={styles.tabBar}>
            
{['이미지', '메모', '가계부'].map((tab) => (
              
<Pressable
                
key={tab}
                
style={[
                  
styles.tab,
                  
activeTab === tab && styles.activeTab,
                
]}
                
onPress={() => setActiveTab(tab)}
              
>
                
<Text
                  
style={[
                    
styles.tabText,
                    
activeTab === tab && styles.activeTabText,
                  
]}
                
>
                  
{tab}
                
</Text>
              
</Pressable>
            
))}
          
</View>
          
{/* 사진 기록 */}
          
{activeTab === '이미지' && (
            
<View style={styles.tabContent}>
              
<Text style={styles.sectionTitle}>
                
여행 사진 ({selectedBoard.photos?.length ?? 0}/{MAX_BOARD_PHOTOS})
              
</Text>
              
<Text style={styles.description}>
                
{(selectedBoard.photos?.length ?? 0) >= MAX_BOARD_PHOTOS
                  
? `사진은 최대 ${MAX_BOARD_PHOTOS}장까지 올릴 수 있어요.`
                  
: '여행에서 찍은 사진을 저장해보세요.'}
              
</Text>
              
<View style={styles.imageGrid}>
                
{/* 20장 미만일 때만 추가 버튼 표시 */}
                
{(selectedBoard.photos?.length ?? 0) < MAX_BOARD_PHOTOS && (
                  
<Pressable
                    
style={[styles.addImage, uploading && { opacity: 0.6 }]}
                    
onPress={handleAddPhoto}
                    
disabled={uploading}
                  
>
                    
{uploading ? (
                      
<>
                        
<ActivityIndicator color="#5EB1BF" />
                        
<Text style={styles.addText}>업로드 중...</Text>
                      
</>
                    
) : (
                      
<>
                        
<Text style={styles.plus}>+</Text>
                        
<Text style={styles.addText}>이미지 추가</Text>
                      
</>
                    
)}
                  
</Pressable>
                
)}
                
{/* 등록된 사진 */}
                
{(selectedBoard.photos ?? []).map((photo) => (
                  
<Pressable
                    
key={photo.image_id}
                    
style={styles.photoItem}
                    
onPress={() => setPreviewPhoto(photo)}
                    
onLongPress={() => handleDeletePhoto(photo)}
                  
>
                    
<Image
                      
source={{ uri: photo.image_url }}
                      
style={styles.photoImage}
                    
/>
                    
<Pressable
                      
style={styles.photoDelete}
                      
onPress={() => handleDeletePhoto(photo)}
                      
hitSlop={8}
                    
>
                      
<Text style={styles.photoDeleteText}>✕</Text>
                    
</Pressable>
                  
</Pressable>
                
))}
              
</View>
            
</View>
          
)}
          
{/* 메모 */}
          
{activeTab === '메모' && (
            
<View style={styles.tabContent}>
              
<Text style={styles.sectionTitle}>여행 기록</Text>
              
{memoEditing ? (
                
<>
                  
<TextInput
                    
style={styles.memoInput}
                    
value={boardContext}
                    
onChangeText={setBoardContext}
                    
placeholder="메모를 작성해보세요."
                    
placeholderTextColor="#AAAAAA"
                    
multiline
                    
textAlignVertical="top"
                  
/>
                  
<Pressable
                    
style={styles.saveButton}
                    
onPress={async () => {
                      
if (!selectedTravel) return;
                      
try {
                        
                        
await updateBoard(selectedTravel, {
                          
board_context: boardContext,
                        
});
                        
const updatedBoard = await getBoardDetail(selectedTravel);
                        
setSelectedBoard(updatedBoard);
                        
setBoardContext(updatedBoard.board_context ?? '');
                        
setMemoEditing(false);
                        
Alert.alert('완료', '메모가 저장되었습니다.');
                      
} catch (error) {
                        
console.error('메모 저장 실패:', error);
                        
Alert.alert('오류', '메모 저장에 실패했습니다.');
                      
}
                    
}}
                  
>
                    
<Text style={styles.saveButtonText}>메모 저장</Text>
                  
</Pressable>
                
</>
              
) : (
                
<>
                  
<Text style={styles.description}>
                    
{selectedBoard?.board_context || '작성된 메모가 없습니다.'}
                  
</Text>
                  
<Pressable
                    
style={styles.saveButton}
                    
onPress={() => setMemoEditing(true)}
                  
>
                    
<Text style={styles.saveButtonText}>
                      
{boardContext ? '메모 수정' : '메모 작성'}
                    
</Text>
                  
</Pressable>
                
</>
              
)}
            
</View>
          
)}
          
{/* 가계부 */}
          
{activeTab === '가계부' && (
            
<View style={styles.tabContent}>
              
<Text style={styles.sectionTitle}>여행 가계부</Text>
              
<Text style={styles.description}>
                
여행 중 사용한 금액을 기록해보세요.
              
</Text>
              
<View style={styles.expenseBox}>
                
<Text style={styles.expenseLabel}>항목</Text>
                
<TextInput
                  
style={styles.expenseInput}
                  
placeholder="예: 식비"
                  
placeholderTextColor="#AAAAAA"
                
/>
                
<Text style={styles.expenseLabel}>금액</Text>
                
<TextInput
                  
style={styles.expenseInput}
                  
placeholder="금액을 입력하세요."
                  
placeholderTextColor="#AAAAAA"
                  
keyboardType="number-pad"
                
/>
              
</View>
              
<Pressable style={styles.saveButton}>
                
<Text style={styles.saveButtonText}>
                  
지출 추가
                
</Text>
              
</Pressable>
            
</View>
          
)}
        
</ScrollView>
        
{/* 사진 크게 보기 */}
        
<Modal
          
visible={previewPhoto !== null}
          
transparent
          
animationType="fade"
          
onRequestClose={() => setPreviewPhoto(null)}
        
>
          
<Pressable
            
style={styles.previewBackdrop}
            
onPress={() => setPreviewPhoto(null)}
          
>
            
{previewPhoto && (
              
<Image
                
source={{ uri: previewPhoto.image_url }}
                
style={styles.previewImage}
                
resizeMode="contain"
              
/>
            
)}
            
{previewPhoto && (
              
<Pressable
                
style={styles.previewDeleteButton}
                
onPress={() => handleDeletePhoto(previewPhoto)}
              
>
                
<Text style={styles.previewDeleteText}>사진 삭제</Text>
              
</Pressable>
            
)}
          
</Pressable>
        
</Modal>
        
<AppTabs />
      
</View>
    
);
  
}
  
// 기본 트래블보드 화면
  
return (
    
<View style={styles.container}>
      
<ScrollView
        
showsVerticalScrollIndicator={false}
        
contentContainerStyle={styles.content}
      
>
        
<Text style={styles.title}>트래블보드</Text>
        
<View style={styles.section}>
          
<Text style={styles.sectionTitle}>내 트래블보드</Text>
          
{loading ? (
            
<Text>보드 목록을 불러오는 중...</Text>
          
) : boards.length === 0 ? (
            
<Text style={styles.description}>
              
아직 생성한 트래블보드가 없습니다.
            
</Text>
          
) : (
            
boards.map((board) => (
              
<Pressable
                
key={board.board_id}
                
style={styles.travelCard}
                
onPress={() => handleBoardDetail(board.board_id)}
              
>
                
<View style={styles.travelInfo}>
                  
<Text style={styles.travelTitle}>
                    
{board.board_title}
                  
</Text>
                  
<Text style={styles.travelPlaces}>
                    
{board.course_title}
                  
</Text>
                  
<Text style={styles.travelDate}>
                    
{board.visited_at}
                  
</Text>
                
</View>
                
<Text style={styles.arrow}>›</Text>
              
</Pressable>
            
))
          
)}
        
</View>
        
{/* 코스 선택 → 이름/날짜 입력 → 생성 */}
        
<View style={styles.section}>
          
<Pressable
            
style={styles.saveButton}
            
onPress={() => {
              
setShowCourseSelect(!showCourseSelect);
              
setSelectedCourse(null);
            
}}
          
>
            
<Text style={styles.saveButtonText}>
              
{showCourseSelect ? '만들기 닫기' : '트래블보드 만들기'}
            
</Text>
          
</Pressable>
          
{showCourseSelect && (
            
<View style={{ marginTop: 20 }}>
              
{selectedCourse === null ? (
                
<>
                  
{/* 1단계: 코스 선택 */}
                  
<Text style={styles.sectionTitle}>코스를 선택하세요</Text>
                  
{courses.length === 0 ? (
                    
<Text style={styles.description}>
                      
생성한 코스가 없습니다.
                    
</Text>
                  
) : (
                    
courses.map((course) => (
                      
<Pressable
                        
key={course.course_id}
                        
style={styles.travelCard}
                        
onPress={() => handleSelectCourse(course)}
                      
>
                        
<View style={styles.travelInfo}>
                          
<Text style={styles.travelTitle}>
                            
{course.course_title}
                          
</Text>
                          
<Text style={styles.travelPlaces}>
                            
여행지 {course.destination_count}곳
                          
</Text>
                        
</View>
                        
<Text style={styles.arrow}>›</Text>
                      
</Pressable>
                    
))
                  
)}
                
</>
              
) : (
                
<>
                  
{/* 2단계: 이름 / 날짜 입력 */}
                  
<Pressable
                    
style={styles.backButton}
                    
onPress={() => setSelectedCourse(null)}
                  
>
                    
<Text style={styles.backText}>‹</Text>
                    
<Text style={styles.backLabel}>코스 다시 선택</Text>
                  
</Pressable>
                  
<Text style={styles.sectionTitle}>
                    
{selectedCourse.course_title}
                  
</Text>
                  
<View style={styles.expenseBox}>
                    
<Text style={styles.expenseLabel}>트래블보드 이름</Text>
                    
<TextInput
                      
style={styles.expenseInput}
                      
value={newTitle}
                      
onChangeText={setNewTitle}
                      
placeholder="보드 이름을 입력하세요."
                      
placeholderTextColor="#AAAAAA"
                    
/>
                    
<Text style={styles.expenseLabel}>여행 날짜</Text>
                    
<TextInput
                      
style={styles.expenseInput}
                      
value={newDate}
                      
onChangeText={setNewDate}
                      
placeholder="YYYY-MM-DD (예: 2026-12-02)"
                      
placeholderTextColor="#AAAAAA"
                      
keyboardType="numbers-and-punctuation"
                      
maxLength={10}
                    
/>
                  
</View>
                  
<Pressable
                    
style={styles.saveButton}
                    
onPress={handleCreateBoard}
                  
>
                    
<Text style={styles.saveButtonText}>트래블보드 생성</Text>
                  
</Pressable>
                
</>
              
)}
            
</View>
          
)}
        
</View>
      
</ScrollView>
      
<AppTabs />
    
</View>
  
);
}
const styles = StyleSheet.create({
  
container: {
    
flex: 1,
    
backgroundColor: '#FEFEFE',
  
},
  
content: {
    
paddingHorizontal: 20,
    
paddingTop: 70,
    
paddingBottom: 110,
  
},
  
/* 기본 화면 */
  
title: {
    
fontSize: 28,
    
fontWeight: 'bold',
    
color: '#222222',
  
},
  
section: {
    
marginTop: 30,
  
},
  
sectionTitle: {
    
fontSize: 19,
    
fontWeight: 'bold',
    
color: '#222222',
    
marginBottom: 12,
  
},
  
travelCard: {
    
minHeight: 120,
    
marginBottom: 14,
    
padding: 12,
    
borderWidth: 1,
    
borderColor: '#EEEEEE',
    
borderRadius: 18,
    
backgroundColor: '#e8f3f5',
    
flexDirection: 'row',
    
alignItems: 'center',
  
},
  
travelImage: {
    
width: 90,
    
height: 90,
    
borderRadius: 12,
    
backgroundColor: '#E8F3F5',
    
justifyContent: 'center',
    
alignItems: 'center',
  
},
  
imagePlaceholder: {
    
fontSize: 12,
    
color: '#9AAEB2',
  
},
  
travelInfo: {
    
flex: 1,
  
},
  
travelTitle: {
    
fontSize: 17,
    
fontWeight: 'bold',
    
color: '#222222',
  
},
  
travelDate: {
    
marginTop: 6,
    
fontSize: 12,
    
color: '#777777',
  
},
  
travelPlaces: {
    
marginTop: 7,
    
fontSize: 12,
    
color: '#555555',
  
},
  
arrow: {
    
marginLeft: 8,
    
fontSize: 25,
    
color: '#AAAAAA',
  
},
  
/* 상세 화면 */
  
backButton: {
    
flexDirection: 'row',
    
alignItems: 'center',
    
marginBottom: 22,
  
},
  
backText: {
    
fontSize: 32,
    
color: '#555555',
    
marginRight: 5,
  
},
  
backLabel: {
    
fontSize: 14,
    
color: '#666666',
  
},
  
buttonContainer: {
    
flexDirection: 'row',
    
justifyContent: 'flex-end',
    
gap: 8,
    
marginTop: 10,
  
},
  
editButton: {
    
paddingHorizontal: 14,
    
paddingVertical: 6,
    
borderRadius: 8,
    
backgroundColor: '#EAF4F5',
  
},
  
editButtonText: {
    
fontSize: 12,
    
color: '#5EB1BF',
    
fontWeight: '600',
  
},
  
deleteButton: {
    
paddingHorizontal: 14,
    
paddingVertical: 6,
    
borderRadius: 8,
    
backgroundColor: '#F5F5F5',
  
},
  
deleteButtonText: {
    
fontSize: 12,
    
color: '#888888',
    
fontWeight: '600',
  
},
  
date: {
    
marginTop: 6,
    
fontSize: 13,
    
color: '#777777',
  
},
  
places: {
    
marginTop: 5,
    
fontSize: 13,
    
color: '#555555',
  
},
  
/* 탭바 */
  
tabBar: {
    
height: 52,
    
marginTop: 28,
    
padding: 5,
    
borderRadius: 26,
    
backgroundColor: '#EAF4F5',
    
flexDirection: 'row',
  
},
  
tab: {
    
flex: 1,
    
borderRadius: 22,
    
justifyContent: 'center',
    
alignItems: 'center',
  
},
  
activeTab: {
    
backgroundColor: '#5EB1BF',
  
},
  
tabText: {
    
fontSize: 13,
    
color: '#5B8F96',
  
},
  
activeTabText: {
    
color: '#FFFFFF',
    
fontWeight: 'bold',
  
},
  
/* 탭 내용 */
  
tabContent: {
    
marginTop: 30,
  
},
  
description: {
    
marginTop: -4,
    
marginBottom: 18,
    
fontSize: 13,
    
color: '#888888',
  
},
  
/* 이미지 */
  
imageGrid: {
    
flexDirection: 'row',
    
flexWrap: 'wrap',
    
gap: 10,
  
},
  
addImage: {
    
width: '48%',
    
aspectRatio: 1,
    
borderRadius: 14,
    
borderWidth: 1,
    
borderColor: '#DDDDDD',
    
borderStyle: 'dashed',
    
justifyContent: 'center',
    
alignItems: 'center',
  
},
  
plus: {
    
fontSize: 30,
    
fontWeight: '300',
    
color: '#5EB1BF',
  
},
  
addText: {
    
marginTop: 5,
    
fontSize: 12,
    
color: '#777777',
  
},
  
emptyImage: {
    
width: 150,
    
height: 150,
    
borderRadius: 14,
    
backgroundColor: '#F4F8F8',
  
},
  
/* [추가] 등록된 사진 */
  
photoItem: {
    
width: '48%',
    
aspectRatio: 1,
    
borderRadius: 14,
    
overflow: 'hidden',
    
backgroundColor: '#F4F8F8',
  
},
  
photoImage: {
    
width: '100%',
    
height: '100%',
  
},
  
photoDelete: {
    
position: 'absolute',
    
top: 6,
    
right: 6,
    
width: 26,
    
height: 26,
    
borderRadius: 13,
    
backgroundColor: 'rgba(0, 0, 0, 0.45)',
    
justifyContent: 'center',
    
alignItems: 'center',
  
},
  
photoDeleteText: {
    
fontSize: 13,
    
color: '#FFFFFF',
    
fontWeight: 'bold',
  
},
  
previewBackdrop: {
    
flex: 1,
    
backgroundColor: 'rgba(0, 0, 0, 0.9)',
    
justifyContent: 'center',
    
alignItems: 'center',
  
},
  
previewImage: {
    
width: '100%',
    
height: '75%',
  
},
  
previewDeleteButton: {
    
marginTop: 20,
    
paddingHorizontal: 18,
    
paddingVertical: 10,
    
borderRadius: 10,
    
backgroundColor: 'rgba(255, 255, 255, 0.15)',
  
},
  
previewDeleteText: {
    
fontSize: 14,
    
color: '#FFFFFF',
    
fontWeight: '600',
  
},
  
/* 메모 */
  
memoInput: {
    
height: 180,
    
padding: 14,
    
borderWidth: 1,
    
borderColor: '#DDDDDD',
    
borderRadius: 14,
    
fontSize: 14,
    
color: '#333333',
    
backgroundColor: '#FFFFFF',
  
},
  
/* 가계부 */
  
expenseBox: {
    
padding: 16,
    
borderRadius: 14,
    
backgroundColor: '#F7FAFA',
  
},
  
expenseLabel: {
    
marginBottom: 7,
    
fontSize: 13,
    
fontWeight: 'bold',
    
color: '#555555',
  
},
  
expenseInput: {
    
height: 45,
    
marginBottom: 16,
    
paddingHorizontal: 12,
    
borderWidth: 1,
    
borderColor: '#DDDDDD',
    
borderRadius: 9,
    
backgroundColor: '#FFFFFF',
    
fontSize: 13,
  
},
  
/* 버튼 */
  
saveButton: {
    
height: 48,
    
marginTop: 14,
    
borderRadius: 10,
    
backgroundColor: '#5EB1BF',
    
justifyContent: 'center',
    
alignItems: 'center',
  
},
  
saveButtonText: {
    
fontSize: 14,
    
fontWeight: 'bold',
    
color: '#FFFFFF',
  
},
});