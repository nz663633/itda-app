// 내 코스 화면
import { useEffect, useState } from 'react';
import {
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';
import AppTabs from '@/components/app-tabs';
import {
  getCourses,
  createCourse,
  getCourseDetail,
  removeDestinationFromCourse,
  updateCourse,
  deleteCourse,
  updateCourseDestinationOrder,
  type Course,
  type CourseDestination,
} from '@/api/course';

export default function CourseScreen() {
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
        <Pressable onPress={() => router.push('/recommend')}>
          <Text>여행지 추천받기</Text>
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

          {/* 코스 생성 입력창 */}
          {showCreateCourse && (
            <View style={styles.destinationCard}>
              <Text style={styles.sectionTitle}>
                새 코스 만들기
              </Text>

              <TextInput
                style={styles.input}
                placeholder="코스 제목을 입력하세요."
                value={courseTitle}
                onChangeText={setCourseTitle}
                maxLength={50}
              />

              <View style={{ flexDirection: 'row', gap: 10, }}>
                <Pressable
                  style={styles.addDestinationButton}
                  onPress={() => {
                    setShowCreateCourse(false);
                    setCourseTitle('');
                  }}
                >
                  <Text style={styles.addDestinationText}>취소</Text>
                </Pressable>

                <Pressable
                  style={styles.addDestinationButton}
                  onPress={handleCreateCourse}
                  disabled={creatingCourse}
                >
                  <Text style={styles.addDestinationText}>
                    {creatingCourse ? '생성 중...' : '생성하기'}
                  </Text>
                </Pressable>
              </View>
            </View>
          )}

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
                onPress={() => handleCourseDetail(course.course_id)}
              />
            ))
          )}

          {/* 코스 상세 정보 */}
          {selectedCourse && (
            <View style={styles.destinationCard}>
              <Text style={styles.sectionTitle}>
                코스 상세 정보
              </Text>

              {/* 코스 제목 수정 */}
              <TextInput
                style={styles.input}
                value={editingCourseTitle}
                onChangeText={setEditingCourseTitle}
                placeholder="코스 제목"
                maxLength={50}
              />

              <Pressable
                style={styles.addDestinationButton}
                onPress={handleUpdateCourse}
              >
                <Text style={styles.addDestinationText}>
                  제목 수정
                </Text>
              </Pressable>

              {/* 여행지 목록 */}
              <Text>
                선택한 여행지 {selectedCourse.destinations.length}곳
              </Text>

              {selectedCourse.destinations.length === 0 ? (
                <Text>아직 담긴 여행지가 없습니다.</Text>
              ) : (
                selectedCourse.destinations.map((destination, index) => (
                  <View
                    key={destination.destination_id}
                    style={{
                      flexDirection: 'row',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      marginVertical: 8,
                    }}
                  >
                    <Text>
                      {destination.visit_order}. {destination.destination_name}
                    </Text>

                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                      {/* 위로 이동 */}
                      <Pressable
                        disabled={index === 0}
                        onPress={() =>
                          handleChangeDestinationOrder(
                            destination.destination_id,
                            'up'
                          )
                        }
                      >
                        <Text style={{ color: index === 0 ? '#ccc' : '#5EB1BF' }}>
                          ▲
                        </Text>
                      </Pressable>

                      {/* 아래로 이동 */}
                      <Pressable
                        disabled={index === selectedCourse.destinations.length - 1}
                        onPress={() =>
                          handleChangeDestinationOrder(
                            destination.destination_id,
                            'down'
                          )
                        }
                      >
                        <Text
                          style={{
                            color:
                              index === selectedCourse.destinations.length - 1
                                ? '#ccc'
                                : '#5EB1BF',
                          }}
                        >
                          ▼
                        </Text>
                      </Pressable>

                      {/* 삭제 */}
                      <Pressable
                        onPress={() =>
                          handleRemoveDestination(destination.destination_id)
                        }
                      >
                        <Text style={{ color: 'red' }}>삭제</Text>
                      </Pressable>
                    </View>
                  </View>
                ))
              )}

              {/* 코스 삭제 */}
              <Pressable
                style={styles.addDestinationButton}
                onPress={() => handleDeleteCourse(selectedCourse.course_id)}
              >
                <Text style={{ color: 'red' }}>코스 삭제</Text>
              </Pressable>

              {/* 상세 정보 닫기 */}
              <Pressable onPress={() => setSelectedCourse(null)}>
                <Text>상세 정보 닫기</Text>
              </Pressable>
            </View>
          )}

        </View>
      </ScrollView>
      <AppTabs />
    </View>
  );
}

/* 저장한 코스 */
function SavedTravelCard({
  title,
  destinationCount,
  onPress,
}: {
  title: string;
  destinationCount: number;
  onPress: () => void;
}) {
  return (
    <Pressable
      style={styles.savedTravelCard}
      onPress={onPress}
    >
      <View style={styles.savedTravelInfo}>
        <Text style={styles.savedTravelTitle}>
          {title}
        </Text>

        <Text style={styles.savedTravelPlaces}>
          여행지 {destinationCount}곳
        </Text>
      </View>

      <Text style={styles.editText}>
        상세 보기 →
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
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
});
