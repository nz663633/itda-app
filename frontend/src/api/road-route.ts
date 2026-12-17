// 실제 도로 경로 (카카오모빌리티 다중 경유지 길찾기)
//   실패한 구간만 직선으로 그림. 키가 없거나 다 실패하면 null → 전부 직선

export type LatLng = { latitude: number; longitude: number };
// legs[i] = i번째 여행지 → i+1번째 여행지 구간의 좌표들 (처음/끝은 여행지 좌표 그대로)
export type RoadLegs = LatLng[][];
const REST_KEY = process.env.EXPO_PUBLIC_KAKAO_REST_API_KEY;
const URL = 'https://apis-navi.kakaomobility.com/v1/waypoints/directions';
const LEG_URL = 'https://apis-navi.kakaomobility.com/v1/directions';
// 요청 1번에 출발 + 경유지 30 + 도착 = 최대 32곳
const MAX_POINTS_PER_REQUEST = 32;
// 같은 좌표 목록은 다시 부르지 않음 (최적화 미리보기를 켰다 껐다 할 때 등)
const cache = new Map<string, RoadLegs>();
const keyOf = (points: LatLng[]) =>
  
points.map((p) => `${p.latitude.toFixed(6)},${p.longitude.toFixed(6)}`).join('|');
// 32곳씩 끊어서 요청 (앞 묶음의 마지막 = 다음 묶음의 첫 여행지)
async function fetchChunk(points: LatLng[], signal?: AbortSignal): Promise<RoadLegs> {
const toXY = (p: LatLng) => ({ x: p.longitude, y: p.latitude });
const res = await fetch(URL, {
    
method: 'POST',
    
headers: {
Authorization: `KakaoAK ${REST_KEY}`,
'Content-Type': 'application/json',
},
    
body: JSON.stringify({     
origin: toXY(points[0]),
destination: toXY(points[points.length - 1]),
waypoints: points.slice(1, -1).map(toXY),
priority: 'RECOMMEND',
}),
    
signal,
});
  
if (!res.ok) throw new Error(`길찾기 HTTP ${res.status}`);
const data = await res.json();
const route = data?.routes?.[0];
  
if (!route || route.result_code !== 0) {
throw new Error(`길찾기 실패: ${route?.result_msg ?? '응답 없음'}`);
}
  
const sections: any[] = route.sections ?? [];
if (sections.length !== points.length - 1) {
throw new Error('길찾기 구간 수가 여행지 수와 안 맞음');
}
  
return sections.map((section, i) => toLeg(section, points[i], points[i + 1]));
}
// 구간(section) 하나를 좌표 목록으로. roads[].vertexes = [경도, 위도, 경도, 위도, ...]
function toLeg(section: any, from: LatLng, to: LatLng): LatLng[] {
  
const leg: LatLng[] = [from];
  
(section.roads ?? []).forEach((road: any) => {
    
const v: number[] = road.vertexes ?? [];
    
for (let j = 0; j + 1 < v.length; j += 2) {
leg.push({ latitude: v[j + 1], longitude: v[j] });
}
});
  
leg.push(to);
  
return leg;
}
// 두 장소 사이 한 구간만 받기. 실패하면 null
async function fetchLeg(from: LatLng, to: LatLng, signal?: AbortSignal): Promise<LatLng[] | null> {
  
try {
    
const query = `origin=${from.longitude},${from.latitude}&destination=${to.longitude},${to.latitude}&priority=RECOMMEND`;  
const res = await fetch(`${LEG_URL}?${query}`, {
      
headers: { Authorization: `KakaoAK ${REST_KEY}` },
signal,
});
    
if (!res.ok) return null;
    
const data = await res.json();
const route = data?.routes?.[0];
    
if (!route || route.result_code !== 0 || !route.sections?.[0]) return null; 
return toLeg(route.sections[0], from, to);
  
} catch {
return null;
}
}
// 구간마다 따로 받기 (동시에). 실패한 구간은 두 장소를 잇는 직선
async function fetchEachLeg(points: LatLng[], signal?: AbortSignal): Promise<RoadLegs | null> {
const results = await Promise.all(
points.slice(1).map((to, i) => fetchLeg(points[i], to, signal))
);
  
if (results.every((leg) => leg === null)) return null;
const failed = results.filter((leg) => leg === null).length;
if (failed > 0) console.warn(`도로 경로: ${failed}개 구간은 직선으로 표시`);
return results.map((leg, i) => leg ?? [points[i], points[i + 1]]);
}
export async function getRoadLegs(

points: LatLng[],
signal?: AbortSignal
): Promise<RoadLegs | null> {
if (!REST_KEY || points.length < 2) return null;

const key = keyOf(points);
const cached = cache.get(key);
  
if (cached) return cached;
try {
    
const legs: RoadLegs = [];
for (let start = 0; start < points.length - 1; start += MAX_POINTS_PER_REQUEST - 1) {
const chunk = points.slice(start, start + MAX_POINTS_PER_REQUEST);
legs.push(...(await fetchChunk(chunk, signal)));
}
    
cache.set(key, legs);
return legs;
  
} catch (error: any) {
if (error?.name === 'AbortError' || signal?.aborted) return null;
    
console.warn('도로 경로 한 번에 받기 실패, 구간별로 다시 시도:', error?.message ?? error);
}
  
const legs = await fetchEachLeg(points, signal);
if (signal?.aborted) return legs; // 시간 초과로 일부만 받은 건 저장 안 함
if (legs) cache.set(key, legs);
else console.warn('도로 경로 불러오기 실패, 전부 직선으로 표시');
return legs;
}
