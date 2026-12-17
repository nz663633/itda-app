import api from '@/api/axios';

// 코스 타입
export type Course = {
  course_id: number;
  course_title: string;
  destination_count: number;
};

// 코스 내 여행지 타입
export type CourseDestination = {
  destination_id: number;
  destination_name: string;
  visit_order: number;
  latitude?: number | null;
  longitude?: number | null;
};

// 코스 생성
export const createCourse = async (course_title: string) => {
  const response = await api.post('/courses', { course_title });
  return response.data;
};

// 내 코스 목록 조회
export const getCourses = async () => {
  const response = await api.get('/courses');
  return response.data.courses as Course[];
};

// 코스 상세 조회
export const getCourseDetail = async (courseId: number) => {
  const response = await api.get(`/courses/${courseId}`);
  return response.data;
};

// 코스 제목 수정
export const updateCourse = async (
  courseId: number,
  course_title: string
) => {
  const response = await api.patch(`/courses/${courseId}`, {
    course_title,
  });
  return response.data;
};

// 코스 삭제
export const deleteCourse = async (courseId: number) => {
  const response = await api.delete(`/courses/${courseId}`);
  return response.data;
};

// 코스에 여행지 추가
export const addDestinationToCourse = async (
  courseId: number,
  destinationId: number
) => {
  const response = await api.post(
    `/courses/${courseId}/destinations`,
    { destination_id: destinationId }
  );
  return response.data;
};

// 코스에서 여행지 제거
export const removeDestinationFromCourse = async (
  courseId: number,
  destinationId: number
) => {
  const response = await api.delete(
    `/courses/${courseId}/destinations/${destinationId}`
  );
  return response.data;
};

// 코스 내 여행지 순서 변경
export const updateCourseDestinationOrder = async (
  courseId: number,
  destinationIds: number[]
) => {
  const response = await api.patch(
    `/courses/${courseId}/destinations/order`,
    {
      destination_ids: destinationIds,
    }
  );

  return response.data;
};

//동선 최적화 결과 여행지
export type OptimizedDestination = {
  destination_id: number;
  destination_name: string;
  visit_order: number;
  latitude: number;
  longitude: number;
};

// 동선 최적화 결과
export type CourseOptimizeResult = {
  course_id: number;
  destination_ids: number[];
  destinations: OptimizedDestination[];
  before_distance_km: number;
  after_distance_km: number;
  changed: boolean;
};

//동선 최적화
export const optimizeCourse = async (courseId: number) => {
  const response = await api.post(`/courses/${courseId}/optimize`);
  return response.data as CourseOptimizeResult;
};