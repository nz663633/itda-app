// 여행지 추천 화면
import { useEffect, useState } from 'react';
import { useRouter } from 'expo-router';
import {
  ActivityIndicator,
  Alert,
  Image,
  Modal,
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

const PRIMARY = '#5EB1BF';

export default function RecommendScreen() {
  const router = useRouter();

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
    setSelectedRegionId(null);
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
    } catch (error: any) {
      console.log('추천 API 오류 상태:', error.response?.status);
      console.log('추천 API 오류 내용:', error.response?.data);
      Alert.alert('오류', '여행지를 추천받지 못했습니다. 잠시 후 다시 시도해 주세요.');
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
    } catch (error) {
      console.error('여행지 상세 조회 실패:', error);
      Alert.alert('오류', '여행지 상세 정보를 불러오지 못했습니다.');
    } finally {
      setLoadingDetail(false);
    }
  };

  // 코스 선택 열기
  const openCourseSelect = (destinationId: number) => {
    setSelectedDestinationId(destinationId);
    setShowCourseSelect(true);
  };

  // 바텀시트 닫기
  const closeSheet = () => {
    setShowCourseSelect(false);
    setSelectedDestination(null);
  };

  // 코스에 여행지 추가
  const handleAddToCourse = async (courseId: number) => {
    if (selectedDestinationId === null) return;

    try {
      setAddingDestination(true);
      await addDestinationToCourse(courseId, selectedDestinationId);

      closeSheet();
      loadCourses();

      Alert.alert('완료', '코스에 여행지를 추가했습니다.', [
        { text: '코스 확인하기', onPress: () => router.replace('/course') },
        { text: '계속 추천받기', style: 'cancel' },
      ]);
    } catch (error) {
      Alert.alert('오류', '여행지를 추가하지 못했습니다.');
    } finally {
      setAddingDestination(false);
    }
  };

  const sheetVisible = showCourseSelect || selectedDestination !== null;

  return (
    <View style={styles.container}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.content}
      >
        {/* 헤더 */}
        <View style={styles.header}>
          <Pressable
            style={styles.backButton}
            onPress={() => (router.canGoBack() ? router.back() : router.replace('/course'))}
            hitSlop={8}
          >
            <Text style={styles.backButtonText}>‹</Text>
          </Pressable>
          <Text style={styles.headerTitle}>여행지 추천</Text>
          <View style={styles.backButton} />
        </View>

        <Text style={styles.title}>어떤 여행을{'\n'}떠나고 싶으세요?</Text>
        <Text style={styles.pageDescription}>
          취향과 지역을 고르면 딱 맞는 여행지를 찾아드려요.
        </Text>

        {/* STEP 1. 여행 스타일 */}
        <View style={styles.card}>
          <View style={styles.stepHeader}>
            <View style={styles.stepBadge}>
              <Text style={styles.stepBadgeText}>1</Text>
            </View>
            <Text style={styles.cardTitle}>여행 스타일</Text>
            {selectedStyles.length > 0 && (
              <Text style={styles.selectedCount}>
                {selectedStyles.length}개 선택
              </Text>
            )}
          </View>

          {loadingPreferences ? (
            <ActivityIndicator color={PRIMARY} style={{ marginVertical: 16 }} />
          ) : preferenceOptions.length === 0 ? (
            <Text style={styles.emptyText}>등록된 여행 스타일이 없습니다.</Text>
          ) : (
            preferenceOptions.map((category, index) => (
              <View
                key={category.category_id}
                style={[styles.preferenceGroup, index === 0 && { marginTop: 0 }]}
              >
                <Text style={styles.categoryTitle}>{category.category_name}</Text>
                <View style={styles.chipContainer}>
                  {category.options.map((option) => (
                    <Chip
                      key={option.option_id}
                      label={option.option_name}
                      selected={selectedStyles.includes(option.option_id)}
                      onPress={() => toggleStyle(option.option_id)}
                    />
                  ))}
                </View>
              </View>
            ))
          )}
        </View>

        {/* STEP 2. 여행 지역 */}
        <View style={styles.card}>
          <View style={styles.stepHeader}>
            <View style={styles.stepBadge}>
              <Text style={styles.stepBadgeText}>2</Text>
            </View>
            <Text style={styles.cardTitle}>여행 지역</Text>
          </View>

          <View style={styles.chipContainer}>
            <Chip
              label="전체"
              selected={selectedRegionId === null}
              onPress={() => setSelectedRegionId(null)}
            />
            {regions.map((region) => (
              <Chip
                key={region.region_id}
                label={region.region_name}
                selected={selectedRegionId === region.region_id}
                onPress={() => setSelectedRegionId(region.region_id)}
              />
            ))}
          </View>
        </View>

        {/* 추천받기 */}
        <Pressable
          style={({ pressed }) => [
            styles.recommendButton,
            selectedStyles.length === 0 && styles.recommendButtonDisabled,
            pressed && { opacity: 0.85 },
          ]}
          onPress={handleRecommend}
          disabled={loadingRecommendations}
        >
          {loadingRecommendations ? (
            <ActivityIndicator color="#FFFFFF" />
          ) : (
            <Text style={styles.recommendButtonText}>
              {selectedStyles.length === 0
                ? '취향을 선택해 주세요'
                : '추천받기'}
            </Text>
          )}
        </Pressable>

        {/* 추천 결과 */}
        {showRecommendations && (
          <View style={styles.resultSection}>
            <View style={styles.resultHeader}>
              <View style={{ flex: 1 }}>
                <Text style={styles.resultTitle}>
                  추천 여행지{' '}
                  <Text style={styles.resultCount}>{recommendations.length}</Text>
                </Text>
                <Text style={styles.resultDescription}>
                  선택한 취향과 잘 맞는 여행지예요.
                </Text>
              </View>
              <Pressable style={styles.resetButton} onPress={resetRecommendation}>
                <Text style={styles.resetText}>초기화</Text>
              </Pressable>
            </View>

            {recommendations.length === 0 ? (
              <View style={styles.emptyBox}>
                <Text style={styles.emptyTitle}>조건에 맞는 여행지가 없어요</Text>
                <Text style={styles.emptyText}>
                  다른 지역이나 취향을 선택해 보세요.
                </Text>
              </View>
            ) : (
              <View style={styles.destinationList}>
                {recommendations.map((destination, index) => (
                  <DestinationCard
                    key={destination.destination_id}
                    rank={index + 1}
                    destination={destination}
                    onAdd={() => openCourseSelect(destination.destination_id)}
                    onDetail={() =>
                      handleDestinationDetail(destination.destination_id)
                    }
                  />
                ))}
              </View>
            )}
          </View>
        )}
      </ScrollView>

      {/* 상세 정보 로딩 */}
      {loadingDetail && (
        <View style={styles.loadingOverlay}>
          <ActivityIndicator size="large" color={PRIMARY} />
        </View>
      )}

      {/* 바텀시트: 여행지 상세 / 코스 선택 */}
      <Modal
        visible={sheetVisible}
        transparent
        animationType="slide"
        onRequestClose={closeSheet}
      >
        <Pressable style={styles.sheetBackdrop} onPress={closeSheet} />
        <View style={styles.sheet}>
          <View style={styles.sheetHandle} />

          {showCourseSelect ? (
            <>
              <Text style={styles.sheetTitle}>어느 코스에 담을까요?</Text>
              <Text style={styles.sheetSubtitle}>
                여행지를 추가할 코스를 선택하세요.
              </Text>

              {courses.length === 0 ? (
                <View style={styles.emptyBox}>
                  <Text style={styles.emptyTitle}>아직 만든 코스가 없어요</Text>
                  <Pressable
                    style={[styles.primaryButton, { marginTop: 14, alignSelf: 'stretch' }]}
                    onPress={() => {
                      closeSheet();
                      router.replace('/course');
                    }}
                  >
                    <Text style={styles.primaryButtonText}>코스 만들러 가기</Text>
                  </Pressable>
                </View>
              ) : (
                <ScrollView style={{ maxHeight: 320 }}>
                  {courses.map((course) => (
                    <Pressable
                      key={course.course_id}
                      style={({ pressed }) => [
                        styles.courseItem,
                        pressed && { backgroundColor: '#EAF4F5' },
                      ]}
                      onPress={() => handleAddToCourse(course.course_id)}
                      disabled={addingDestination}
                    >
                      <View style={{ flex: 1 }}>
                        <Text style={styles.courseTitle} numberOfLines={1}>
                          {course.course_title}
                        </Text>
                        <Text style={styles.courseMeta}>
                          여행지 {course.destination_count}곳
                        </Text>
                      </View>
                      <Text style={styles.courseAdd}>＋</Text>
                    </Pressable>
                  ))}
                </ScrollView>
              )}

              <Pressable
                style={styles.secondaryButton}
                onPress={() =>
                  selectedDestination ? setShowCourseSelect(false) : closeSheet()
                }
              >
                <Text style={styles.secondaryButtonText}>
                  {selectedDestination ? '뒤로' : '취소'}
                </Text>
              </Pressable>
            </>
          ) : (
            selectedDestination && (
              <>
                <ScrollView style={{ maxHeight: 460 }} showsVerticalScrollIndicator={false}>
                  {selectedDestination.image_url ? (
                    <Image
                      source={{ uri: selectedDestination.image_url }}
                      style={styles.detailImage}
                      resizeMode="cover"
                    />
                  ) : (
                    <View style={[styles.detailImage, styles.imagePlaceholder]}>
                      <Text style={styles.imageText}>사진 없음</Text>
                    </View>
                  )}

                  <Text style={styles.regionLabel}>
                    {selectedDestination.region?.region_name}
                  </Text>
                  <Text style={styles.detailName}>
                    {selectedDestination.destination_name}
                  </Text>

                  <View style={styles.addressRow}>
                    <Text style={styles.addressText}>
                      {selectedDestination.address ?? '주소 정보 없음'}
                    </Text>
                  </View>

                  <Text style={styles.detailDescription}>
                    {selectedDestination.description ?? '소개 정보가 아직 없어요.'}
                  </Text>

                  {selectedDestination.tags?.length > 0 && (
                    <View style={[styles.chipContainer, { marginTop: 14 }]}>
                      {selectedDestination.tags.map((tag) => (
                        <View key={tag} style={styles.smallTag}>
                          <Text style={styles.smallTagText}>#{tag}</Text>
                        </View>
                      ))}
                    </View>
                  )}
                </ScrollView>

                <View style={styles.sheetActions}>
                  <Pressable
                    style={[styles.secondaryButton, { flex: 1, marginTop: 0 }]}
                    onPress={closeSheet}
                  >
                    <Text style={styles.secondaryButtonText}>닫기</Text>
                  </Pressable>
                  <Pressable
                    style={[styles.primaryButton, { flex: 2 }]}
                    onPress={() =>
                      openCourseSelect(selectedDestination.destination_id)
                    }
                  >
                    <Text style={styles.primaryButtonText}>＋ 코스에 담기</Text>
                  </Pressable>
                </View>
              </>
            )
          )}
        </View>
      </Modal>

      <AppTabs />
    </View>
  );
}

/* 선택 칩 */
function Chip({
  label,
  selected,
  onPress,
}: {
  label: string;
  selected: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      style={({ pressed }) => [
        styles.chip,
        selected && styles.chipSelected,
        pressed && { opacity: 0.7 },
      ]}
      onPress={onPress}
    >
      <Text style={[styles.chipText, selected && styles.chipTextSelected]}>
        {label}
      </Text>
    </Pressable>
  );
}

/* 추천 여행지 카드 */
function DestinationCard({
  rank,
  destination,
  onAdd,
  onDetail,
}: {
  rank: number;
  destination: Recommendation;
  onAdd: () => void;
  onDetail: () => void;
}) {
  return (
    <Pressable
      style={({ pressed }) => [
        styles.destinationCard,
        pressed && { opacity: 0.7 },
      ]}
      onPress={onDetail}
    >
      <View style={styles.rankBadge}>
        <Text style={styles.rankText}>{rank}</Text>
      </View>

      <View style={{ flex: 1 }}>
        <Text style={styles.regionLabel}>{destination.region?.region_name}</Text>
        <Text style={styles.destinationName} numberOfLines={1}>
          {destination.destination_name}
        </Text>

        {destination.matched_options?.length > 0 && (
          <View style={styles.matchedRow}>
            {destination.matched_options.slice(0, 3).map((option) => (
              <View key={option} style={styles.smallTag}>
                <Text style={styles.smallTagText}>#{option}</Text>
              </View>
            ))}
          </View>
        )}
      </View>

      <Pressable
        style={({ pressed }) => [
          styles.addButton,
          pressed && { opacity: 0.8 },
        ]}
        onPress={onAdd}
        hitSlop={6}
      >
        <Text style={styles.addButtonText}>＋</Text>
      </Pressable>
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
    paddingTop: 56,
    paddingBottom: 110,
  },

  /* 헤더 */
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 20,
  },

  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },

  backButtonText: {
    fontSize: 32,
    lineHeight: 34,
    color: '#333333',
  },

  headerTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333333',
  },

  title: {
    fontSize: 26,
    lineHeight: 34,
    fontWeight: 'bold',
    color: '#222222',
  },

  pageDescription: {
    marginTop: 8,
    marginBottom: 20,
    fontSize: 14,
    color: '#7A8A8D',
  },

  /* 카드 */
  card: {
    marginBottom: 14,
    padding: 18,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#EEEEEE',
    backgroundColor: '#FFFFFF',
  },

  stepHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 14,
  },

  stepBadge: {
    width: 22,
    height: 22,
    borderRadius: 11,
    marginRight: 8,
    backgroundColor: PRIMARY,
    justifyContent: 'center',
    alignItems: 'center',
  },

  stepBadgeText: {
    fontSize: 12,
    fontWeight: 'bold',
    color: '#FFFFFF',
  },

  cardTitle: {
    flex: 1,
    fontSize: 16,
    fontWeight: 'bold',
    color: '#222222',
  },

  selectedCount: {
    fontSize: 12,
    fontWeight: '600',
    color: PRIMARY,
  },

  preferenceGroup: {
    marginTop: 16,
  },

  categoryTitle: {
    fontSize: 13,
    fontWeight: '600',
    color: '#8A9A9D',
    marginBottom: 8,
  },

  /* 칩 */
  chipContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },

  chip: {
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 22,
    backgroundColor: '#F2F6F7',
    borderWidth: 1,
    borderColor: '#E1EAEC',
  },

  chipSelected: {
    backgroundColor: PRIMARY,
    borderColor: PRIMARY,
  },

  chipText: {
    fontSize: 14,
    color: '#4C8F99',
    fontWeight: '500',
  },

  chipTextSelected: {
    color: '#FFFFFF',
    fontWeight: 'bold',
  },

  /* 추천받기 버튼 */
  recommendButton: {
    height: 56,
    marginTop: 6,
    borderRadius: 16,
    backgroundColor: PRIMARY,
    justifyContent: 'center',
    alignItems: 'center',
  },

  recommendButtonDisabled: {
    backgroundColor: '#B8DCE2',
  },

  recommendButtonText: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#FFFFFF',
  },

  /* 추천 결과 */
  resultSection: {
    marginTop: 32,
  },

  resultHeader: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    marginBottom: 14,
  },

  resultTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#222222',
  },

  resultCount: {
    color: PRIMARY,
  },

  resultDescription: {
    marginTop: 4,
    fontSize: 13,
    color: '#7A8A8D',
  },

  resetButton: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 14,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E3ECEE',
  },

  resetText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#7A8A8D',
  },

  destinationList: {
    gap: 10,
  },

  destinationCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#EEEEEE',
    backgroundColor: '#FFFFFF',
  },

  rankBadge: {
    width: 44,
    height: 44,
    marginRight: 14,
    borderRadius: 14,
    backgroundColor: '#EAF6F8',
    justifyContent: 'center',
    alignItems: 'center',
  },

  rankText: {
    fontSize: 17,
    fontWeight: 'bold',
    color: PRIMARY,
  },

  regionLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: PRIMARY,
  },

  destinationName: {
    marginTop: 2,
    fontSize: 16,
    fontWeight: 'bold',
    color: '#222222',
  },

  matchedRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 5,
    marginTop: 8,
  },

  smallTag: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
    backgroundColor: '#F2F6F7',
  },

  smallTagText: {
    fontSize: 11,
    color: '#6B7C7F',
  },

  addButton: {
    width: 36,
    height: 36,
    marginLeft: 10,
    borderRadius: 18,
    backgroundColor: PRIMARY,
    justifyContent: 'center',
    alignItems: 'center',
  },

  addButtonText: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#FFFFFF',
  },

  /* 빈 상태 */
  emptyBox: {
    alignItems: 'center',
    paddingVertical: 28,
    paddingHorizontal: 20,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#EEEEEE',
    backgroundColor: '#FFFFFF',
  },

  emptyTitle: {
    fontSize: 15,
    fontWeight: 'bold',
    color: '#444444',
    marginBottom: 4,
  },

  emptyText: {
    fontSize: 13,
    color: '#8A9A9D',
  },

  loadingOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(255,255,255,0.6)',
    justifyContent: 'center',
    alignItems: 'center',
  },

  /* 바텀시트 */
  sheetBackdrop: {
    flex: 1,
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
    marginBottom: 16,
    backgroundColor: '#DDE4E6',
  },

  sheetTitle: {
    fontSize: 19,
    fontWeight: 'bold',
    color: '#222222',
  },

  sheetSubtitle: {
    marginTop: 4,
    marginBottom: 14,
    fontSize: 13,
    color: '#7A8A8D',
  },

  sheetActions: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 18,
  },

  /* 상세 */
  detailImage: {
    width: '100%',
    height: 190,
    borderRadius: 16,
    marginBottom: 16,
  },

  imagePlaceholder: {
    backgroundColor: '#E8F3F5',
    justifyContent: 'center',
    alignItems: 'center',
  },

  imageText: {
    fontSize: 13,
    color: '#9AAEB2',
  },

  detailName: {
    marginTop: 2,
    fontSize: 22,
    fontWeight: 'bold',
    color: '#222222',
  },

  addressRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginTop: 8,
  },

  addressText: {
    flex: 1,
    fontSize: 13,
    color: '#6B7C7F',
  },

  detailDescription: {
    marginTop: 14,
    fontSize: 14,
    lineHeight: 22,
    color: '#444444',
  },

  /* 코스 선택 */
  courseItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 14,
    marginBottom: 8,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#EEEEEE',
    backgroundColor: '#FFFFFF',
  },

  courseTitle: {
    fontSize: 15,
    fontWeight: 'bold',
    color: '#222222',
  },

  courseMeta: {
    marginTop: 2,
    fontSize: 12,
    color: '#8A9A9D',
  },

  courseAdd: {
    fontSize: 20,
    color: PRIMARY,
    fontWeight: 'bold',
  },

  /* 버튼 */
  primaryButton: {
    height: 50,
    borderRadius: 14,
    backgroundColor: PRIMARY,
    justifyContent: 'center',
    alignItems: 'center',
  },

  primaryButtonText: {
    fontSize: 15,
    fontWeight: 'bold',
    color: '#FFFFFF',
  },

  secondaryButton: {
    height: 50,
    marginTop: 10,
    borderRadius: 14,
    backgroundColor: '#F2F6F7',
    justifyContent: 'center',
    alignItems: 'center',
  },

  secondaryButtonText: {
    fontSize: 15,
    fontWeight: '600',
    color: '#556669',
  },
});
