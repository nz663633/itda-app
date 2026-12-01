import api from '@/api/axios';

// 취향 옵션 타입
export type PreferenceOption = {
  option_id: number;
  option_name: string;
};

// 취향 카테고리 타입
export type PreferenceCategory = {
  category_id: number;
  category_name: string;
  options: PreferenceOption[];
};

// 취향 카테고리 및 옵션 조회
export const getPreferences = async () => {
  const response = await api.get('/preferences/options');
  return response.data.categories as PreferenceCategory[];
};

// 선택한 취향 저장
export const savePreferences = async (optionIds: number[]) => {
  const response = await api.put('/users/me/preferences', {
    option_ids: optionIds,
  });

  return response.data;
};