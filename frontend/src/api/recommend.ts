import api from '@/api/axios';

// 지역 타입
export type Region = {
  region_id: number;
  region_name: string;
};

// 추천 결과 타입
export type Recommendation = {
  destination_id: number;
  destination_name: string;
  region: {
    region_id: number;
    region_name: string;
  };
  matched_count: number;
  matched_options: string[];
};

// 여행지 상세 정보 타입
export type DestinationDetail = {
  destination_id: number;
  destination_name: string;
  region: {
    region_id: number;
    region_name: string;
  };
  address: string | null;
  latitude: number;
  longitude: number;
  image_url: string | null;
  description: string | null;
  tags: string[];
};

// 지역 목록 조회
export const getRegions = async () => {
  const response = await api.get('/regions');
  return response.data.regions as Region[];
};

// 여행지 추천
export const getRecommendations = async (
  regionId: number | null
) => {
  const response = await api.get('/destinations/recommendations', {
    params: {
      limit: 10,
      ...(regionId !== null && {
        region_id: regionId,
      }),
    },
  });

  return response.data.destinations as Recommendation[];
};

// 여행지 상세 조회
export const getDestinationDetail = async (
  destinationId: number
) => {
  const response = await api.get(`/destinations/${destinationId}`);
  return response.data as DestinationDetail;
};