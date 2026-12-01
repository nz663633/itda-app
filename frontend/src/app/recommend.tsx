// 여행지 추천 화면
import { useEffect, useState } from 'react';
import { useRouter } from 'expo-router';
import {
  Alert,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import AppTabs from '@/components/app-tabs';
import {
  getPreferences,
  savePreferences,
  type PreferenceCategory,
} from '@/api/preference';
import {
  getRegions,
  getRecommendations,
  getDestinationDetail,
  type Region,
  type Recommendation,
  type DestinationDetail,
} from '@/api/recommend';
import {
  getCourses,
  addDestinationToCourse,
  type Course,
} from '@/api/course';

export default function RecommendScreen() {
  // 여행지 추천 영역 열기/닫기
  const [showTravelFinder, setShowTravelFinder] = useState(false);

  // 추천 결과 표시
  const [showRecommendations, setShowRecommendations] = useState(false);

  // 선택한 여행 스타일
  const [selectedStyles, setSelectedStyles] = useState<number[]>([]);

  // 서버에서 가져온 취향 질문
  const [preferenceOptions, setPreferenceOptions] =
    useState<PreferenceCategory[]>([]);
  const [recommendations, setRecommendations] = useState<Recommendation[]>([]);
  const [loadingRecommendations, setLoadingRecommendations] = useState(false);
  const [loadingPreferences, setLoadingPreferences] = useState(false);

  // 지역 상태
  const [regions, setRegions] = useState<Region[]>([]);
  const [selectedRegionId, setSelectedRegionId] = useState<number | null>(null);

  // 추천 여행지 상세 정보 상태
  const [selectedDestination, setSelectedDestination] =
    useState<DestinationDetail | null>(null);
  const [loadingDetail, setLoadingDetail] = useState(false);

  // 내 코스 목록 (추천 여행지를 코스에 담을 때 사용)
  const [courses, setCourses] = useState<Course[]>([]);

  // 여행지를 담을 코스 선택
  const [showCourseSelect, setShowCourseSelect] = useState(false);
  const [selectedDestinationId, setSelectedDestinationId] =
    useState<number | null>(null);
  const [addingDestination, setAddingDestination] = useState(false);

  // 취향 질문 조회
  const loadPreferences = async () => {
    try {
      setLoadingPreferences(true);
      const data = await getPreferences();
      setPreferenceOptions(data);
      console.log('취향 질문 조회 성공:', data);
    } catch (error) {
      console.error('취향 질문 조회 실패:', error);
      Alert.alert('오류', '취향 옵션을 불러오지 못했습니다.');
    } finally {
      setLoadingPreferences(false);
    }
  };

  // 지역 목록 조회
  const loadRegions = async () => {
    try {
      const data = await getRegions();
      setRegions(data);
      console.log('지역 목록 조회 성공:', data);
    } catch (error) {
      console.error('지역 목록 조회 실패:', error);
      Alert.alert('오류', '지역 목록을 불러오지 못했습니다.');
    }
  };

  // 내 코스 목록 조회
  const loadCourses = async () => {
    try {
      const data = await getCourses();
      setCourses(data);
      console.log('내 코스 조회 성공:', data);
    } catch (error) {
      console.error('내 코스 조회 실패:', error);
      Alert.alert('오류', '코스 목록을 불러오지 못했습니다.');
    }
  };

  useEffect(() => {
    loadPreferences();
    loadRegions();
    loadCourses();
  }, []);

  // 여행 스타일 선택
  const toggleStyle = (optionId: number) => {
    setSelectedStyles((prev) =>
      prev.includes(optionId)
        ? prev.filter((id) => id !== optionId)
        : [...prev, optionId]
    );
  };

  // 추천 초기화
  const resetRecommendation = () => {
    setSelectedStyles([]);
    setRecommendations([]);
    setShowRecommendations(false);
  };

  // 여행지 추천
  const handleRecommend = async () => {
    if (selectedStyles.length === 0) {
      Alert.alert('알림', '취향을 하나 이상 선택해 주세요.');
      return;
    }

    try {
      setLoadingRecommendations(true);
      setShowRecommendations(false);
      setRecommendations([]);

      await savePreferences(selectedStyles);
      const result = await getRecommendations(selectedRegionId);

      setRecommendations(result);
      setShowRecommendations(true);
    } catch (error) {
      console.error('여행지 추천 실패:', error);
      Alert.alert('추천 실패', '추천을 불러오지 못했습니다.');
    } finally {
      setLoadingRecommendations(false);
    }
  };

  // 여행지 상세 정보 조회
  const handleDestinationDetail = async (destinationId: number) => {
    try {
      setLoadingDetail(true);
      const data = await getDestinationDetail(destinationId);
      setSelectedDestination(data);
      console.log('여행지 상세 조회 성공:', data);
    } catch (error) {
      console.error('여행지 상세 조회 실패:', error);
      Alert.alert('오류', '여행지 상세 정보를 불러오지 못했습니다.');
    } finally {
      setLoadingDetail(false);
    }
  };

  // 코스 선택
  const openCourseSelect = (destinationId: number) => {
    setSelectedDestinationId(destinationId);
    setShowCourseSelect(true);
  };

  // 코스에 여행지 추가
  const handleAddToCourse = async (courseId: number) => {
    if (!selectedDestination) return;

    try {
      setAddingDestination(true);

      await addDestinationToCourse(
        courseId,
        selectedDestination.destination_id
      );

      setShowCourseSelect(false);

      Alert.alert('완료', '코스에 여행지를 추가했습니다.', [
        {
          text: '코스 확인하기',
          onPress: () => router.replace('/course'),
        },
        {
          text: '계속 추천받기',
          style: 'cancel',
        },
      ]);
    } catch (error) {
      Alert.alert('오류', '여행지를 추가하지 못했습니다.');
    } finally {
      setAddingDestination(false);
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

        {/* 여행지 추천 */}
        <View style={styles.section}>
          <View style={styles.recommendHeader}>
            <View style={styles.recommendHeaderText}>
              <Text style={styles.recommendTitle}>
                여행지 추천
              </Text>

              {!showTravelFinder && (
                <Text style={styles.recommendDescription}>
                  원하는 여행지를 추천받아보세요.
                </Text>
              )}
            </View>

            {/* 열기 / 닫기 */}
            <Pressable
              style={styles.openButton}
              onPress={() => {
                setShowTravelFinder(!showTravelFinder);

                // 닫을 때 추천 결과도 닫기
                if (showTravelFinder) {
                  setShowRecommendations(false);
                }
              }}
            >
              <Text style={styles.openButtonText}>
                {showTravelFinder ? '×' : '→'}
              </Text>
            </Pressable>
          </View>

          {/* 추천 영역 */}
          {showTravelFinder && (
            <View style={styles.findTravelContent}>
              {/* 여행 스타일 */}
              <View style={styles.filterSection}>
                <Text style={styles.filterTitle}>여행 스타일</Text>

                {loadingPreferences ? (
                  <Text style={styles.loadingText}>취향 옵션을 불러오는 중...</Text>
                ) : preferenceOptions.length === 0 ? (
                  <Text style={styles.loadingText}>
                    등록된 여행 스타일이 없습니다.
                  </Text>
                ) : (
                  preferenceOptions.map((category) => (
                    <View key={category.category_id} style={styles.preferenceGroup}>
                      <Text style={styles.categoryTitle}>
                        {category.category_name}
                      </Text>

                      <View style={styles.tagContainer}>
                        {category.options.map((option) => (
                          <Pressable
                            key={option.option_id}
                            style={[
                              styles.tag,
                              selectedStyles.includes(option.option_id) &&
                              styles.selectedTag,
                            ]}
                            onPress={() => toggleStyle(option.option_id)}
                          >
                            <Text
                              style={[
                                styles.tagText,
                                selectedStyles.includes(option.option_id) &&
                                styles.selectedTagText,
                              ]}
                            >
                              {option.option_name}
                            </Text>
                          </Pressable>
                        ))}
                      </View>
                    </View>
                  ))
                )}
              </View>

              {/* 여행 지역 선택 */}
              <View style={styles.filterSection}>
                <Text style={styles.filterTitle}>여행 지역 선택</Text>

                <View style={styles.tagContainer}>
                  <Pressable
                    style={[
                      styles.tag,
                      selectedRegionId === null && styles.selectedTag,
                    ]}
                    onPress={() => setSelectedRegionId(null)}
                  >
                    <Text
                      style={[
                        styles.tagText,
                        selectedRegionId === null && styles.selectedTagText,
                      ]}
                    >
                      전체
                    </Text>
                  </Pressable>

                  {regions.map((region) => (
                    <Pressable
                      key={region.region_id}
                      style={[
                        styles.tag,
                        selectedRegionId === region.region_id && styles.selectedTag,
                      ]}
                      onPress={() => setSelectedRegionId(region.region_id)}
                    >
                      <Text
                        style={[
                          styles.tagText,
                          selectedRegionId === region.region_id &&
                          styles.selectedTagText,
                        ]}
                      >
                        {region.region_name}
                      </Text>
                    </Pressable>
                  ))}
                </View>
              </View>



              {/* 추천받기 */}
              <Pressable
                style={styles.recommendButton}
                onPress={handleRecommend}
                disabled={loadingRecommendations}
              >
                <Image
                  source={require('../../assets/images/tabIcons/recommend.png')}
                  style={styles.recommendIcon}
                />

                <Text style={styles.recommendButtonText}>
                  {loadingRecommendations ? '추천하는 중...' : '추천받기'}
                </Text>
              </Pressable>

              {/* 추천 결과 */}
              {showRecommendations && (
                <View style={styles.recommendResult}>
                  <View style={styles.resultHeader}>
                    <View>
                      <Text style={styles.resultTitle}>
                        추천 여행지
                      </Text>

                      <Text style={styles.resultDescription}>
                        선택한 취향과 잘 맞는 여행지예요.
                      </Text>
                    </View>

                    <Pressable onPress={resetRecommendation}>
                      <Text style={styles.resetText}>
                        초기화
                      </Text>
                    </Pressable>
                  </View>

                  {recommendations.length === 0 ? (
                    <Text style={styles.description}>
                      조건에 맞는 추천 여행지가 없습니다.
                      다른 지역이나 취향을 선택해 보세요.
                    </Text>
                  ) : (
                    <ScrollView
                      horizontal
                      showsHorizontalScrollIndicator={false}
                      contentContainerStyle={styles.destinationList}
                    >
                      {recommendations.map((destination) => (
                        <View key={destination.destination_id}>
                          <DestinationCard
                            name={destination.destination_name}
                            description={destination.region?.region_name ?? ''}
                            onAdd={() =>
                              openCourseSelect(destination.destination_id)
                            }
                            onDetail={() =>
                              handleDestinationDetail(destination.destination_id)
                            }
                          />
                        </View>
                      ))}
                    </ScrollView>
                  )}
                </View>
              )}

              {loadingDetail && (
                <Text>상세 정보를 불러오는 중...</Text>
              )}

              {selectedDestination && (
                <View style={styles.destinationCard}>
                  {/* 여행지 사진 */}
                  {selectedDestination.image_url && (
                    <Image
                      source={{ uri: selectedDestination.image_url }}
                      style={{ width: '100%', height: 200, borderRadius: 12 }}
                      resizeMode="cover"
                    />
                  )}

                  {/* 여행지 이름 */}
                  <Text style={styles.destinationName}>
                    {selectedDestination.destination_name}
                  </Text>

                  {/* 지역 및 주소 */}
                  <Text style={styles.destinationDescription}>
                    {selectedDestination.region?.region_name}
                  </Text>

                  <Text>
                    {selectedDestination.address ?? '주소 정보 없음'}
                  </Text>

                  {/* 여행지 설명 */}
                  <Text>
                    {selectedDestination.description ?? '소개 정보 없음'}
                  </Text>

                  {/* 태그 */}
                  <View style={styles.tagContainer}>
                    {selectedDestination.tags?.map((tag: string) => (
                      <View key={tag} style={styles.tag}>
                        <Text style={styles.tagText}>{tag}</Text>
                      </View>
                    ))}
                  </View>

                  {/* 닫기 */}
                  <Pressable
                    onPress={() => setSelectedDestination(null)}
                  >
                    <Text>닫기</Text>
                  </Pressable>
                </View>
              )}

            </View>
          )}
        </View>
      </ScrollView>

      {/* 코스 선택 */}
      {showCourseSelect && (
        <View style={styles.destinationCard}>
          <Text style={styles.sectionTitle}>
            여행지를 담을 코스를 선택하세요.
          </Text>

          {courses.length === 0 ? (
            <Text>먼저 코스를 만들어 주세요.</Text>
          ) : (
            courses.map((course) => (
              <Pressable
                key={course.course_id}
                style={styles.addDestinationButton}
                onPress={() => handleAddToCourse(course.course_id)}
                disabled={addingDestination}
              >
                <Text style={styles.addDestinationText}>
                  {course.course_title}
                  {' '}({course.destination_count}곳)
                </Text>
              </Pressable>
            ))
          )}

          <Pressable
            onPress={() => setShowCourseSelect(false)}
          >
            <Text>취소</Text>
          </Pressable>
        </View>
      )}

      <AppTabs />
    </View>
  );
}

/* 추천 여행지 카드 */
function DestinationCard({
  name,
  description,
  onAdd,
  onDetail,
}: {
  name: string;
  description: string;
  onAdd: () => void;
  onDetail: () => void;
}) {
  return (
    <View style={styles.destinationCard}>
      <Pressable onPress={onDetail}>
        <View style={styles.destinationImage}>
          <Text style={styles.imageText}>사진</Text>
        </View>

        <Text style={styles.destinationName}>{name}</Text>

        <Text style={styles.destinationDescription}>
          {description}
        </Text>
      </Pressable>

      <Pressable
        style={styles.addDestinationButton}
        onPress={onAdd}
      >
        <Text style={styles.addDestinationText}>
          ＋ 코스에 담기
        </Text>
      </Pressable>
    </View>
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
