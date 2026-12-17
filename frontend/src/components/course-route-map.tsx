// 코스 경로 지도 (카카오맵 WebView)
// - 실제 도로 경로를 못 받으면 직선으로 그림
import { useEffect, useImperativeHandle, useMemo, useRef, useState, type Ref } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import WebView, { type WebViewMessageEvent } from 'react-native-webview';
import { getRoadLegs, type RoadLegs } from '@/api/road-route';
export type RoutePoint = {
  
order: number; // 1부터
  
name: string;
  
latitude: number;
  
longitude: number;
};

export type RouteSelection = {
  
pending: number | null; // 첫 번째로 누른 여행지
  
range: [number, number] | null; // 재생 중인 구간
};
// 바깥(여행지 목록)에서 쓰는 기능
export type CourseRouteMapHandle = {
  
selectStop: (order: number) => void;
};
type Props = {
  
points: RoutePoint[];
  
color?: string;
  
animate?: boolean; // 처음 열 때 경로가 그려지는 애니메이션 (최적화 미리보기용)
  
onMapPress?: () => void; // 지도를 탭했을 때 (드래그·확대 제외)
  
onSelectionChange?: (selection: RouteSelection) => void;
  
ref?: Ref<CourseRouteMapHandle>;
};
// 길찾기를 이 시간까지만 기다리고, 넘으면 직선으로
const ROAD_TIMEOUT_MS = 8000;
const EMPTY_SELECTION: RouteSelection = { pending: null, range: null };
export default function CourseRouteMap({
  
points,
  
color = '#5EB1BF',
  
animate = false,
  
onMapPress,
  
onSelectionChange,
  
ref,
}: Props) {
  
const webRef = useRef<WebView>(null);
  
// 준비가 끝난 지도의 html (html이 바뀌면 다시 기다림)
  
const [readyHtml, setReadyHtml] = useState<string | null>(null);
  
// 도로 경로. key가 지금 여행지와 다르면 아직 불러오는 중
  
const [route, setRoute] = useState<{
    
key: string;
    
legs: RoadLegs | null;
  
} | null>(null);
  
const pointsKey = useMemo(
    
() => points.map((p) => `${p.latitude},${p.longitude}`).join('|'),
    
[points]
  
);
  
useImperativeHandle(ref, () => ({
    
selectStop: (order: number) => {
      
webRef.current?.injectJavaScript(
        
`window.selectByOrder && window.selectByOrder(${Number(order)}); true;`
      
);
    
},
  
}));
  
// 여행지가 바뀌면 도로 경로 다시 받기
  
useEffect(() => {
    
if (points.length < 2) return;
    
let cancelled = false;
    
const controller = new AbortController();
    
const timer = setTimeout(() => controller.abort(), ROAD_TIMEOUT_MS);
    
getRoadLegs(points, controller.signal).then((legs) => {
      
clearTimeout(timer);
      
if (!cancelled) setRoute({ key: pointsKey, legs });
    
});
    
return () => {
      
cancelled = true;
      
clearTimeout(timer);
      
controller.abort();
    
};
    
// 좌표가 같으면 다시 부르지 않음
    
// eslint-disable-next-line react-hooks/exhaustive-deps
  
}, [pointsKey]);
  
const html = useMemo(
    
() => `
    
<!DOCTYPE html>
    
<html>
      
<head>
        
<meta charset="utf-8">
        
<meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1">
        
<script src="https://dapi.kakao.com/v2/maps/sdk.js?appkey=${process.env.EXPO_PUBLIC_KAKAO_MAP_KEY}&autoload=false"></script>
        
<style>
          
html, body, #map { width: 100%; height: 100%; margin: 0; padding: 0; }
          
.pin {
            
width: 26px; height: 26px; border-radius: 13px;
            
background: ${color}; color: #fff; border: 3px solid #fff;
            
font: bold 13px sans-serif; display: flex; align-items: center; justify-content: center;
            
box-shadow: 0 1px 4px rgba(0,0,0,0.3);
            
transition: transform 0.25s ease-out, opacity 0.25s ease-out;
          
}
          
.pin.hidden { opacity: 0; transform: scale(0.3); }
          
.pin.dim { opacity: 0.35; }
          
.pin.sel { transform: scale(1.3); background: #1A1D1F; }
          
.head {
            
width: 14px; height: 14px; border-radius: 7px;
            
background: #fff; border: 4px solid ${color};
            
box-shadow: 0 0 0 4px rgba(0,0,0,0.08);
          
}
          
/* 확대/축소: 위쪽 ‹ ⋮ 버튼, 아래쪽 '크게 보기'와 안 겹치게 */
          
.zoom {
            
position: absolute; right: 12px; top: 100px; z-index: 10;
            
display: flex; flex-direction: column;
            
background: #fff; border-radius: 10px; overflow: hidden;
            
box-shadow: 0 1px 4px rgba(0,0,0,0.25);
          
}
          
.zoom button {
            
width: 40px; height: 40px; border: none; background: #fff;
            
font: bold 20px sans-serif; color: #1A1D1F;
          
}
          
.zoom button + button { border-top: 1px solid #EEF0F2; }
          
/* 마커 위 말풍선 */
          
.bubble {
            
margin-bottom: 4px; padding: 8px 10px; border-radius: 12px; background: #fff;
            
box-shadow: 0 2px 8px rgba(0,0,0,0.25); text-align: center;
          
}
          
.bubble .name {
            
max-width: 180px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
            
font: 600 13px sans-serif; color: #1A1D1F;
          
}
          
.bubble button {
            
margin-top: 6px; padding: 6px 10px; border: none; border-radius: 8px;
            
background: ${color}; color: #fff; font: 600 12px sans-serif;
          
}
          
/* 안내 문구: 위쪽 ‹ ⋮ 버튼 사이 */
          
.toast {
            
position: absolute; left: 50%; top: 54px; z-index: 10; display: none;
            
transform: translateX(-50%); white-space: nowrap;
            
padding: 7px 12px; border-radius: 16px; background: rgba(26,29,31,0.85);
            
font: 600 12px sans-serif; color: #fff;
          
}
          
/* 전체 보기: 왼쪽 아래 ('크게 보기'는 오른쪽 아래) */
          
.ctrl { position: absolute; left: 12px; bottom: 32px; z-index: 10; display: flex; gap: 6px; }
          
.ctrl button {
            
display: none; padding: 8px 12px; border: none; border-radius: 10px; background: #fff;
            
font: 600 13px sans-serif; color: #1A1D1F;
            
box-shadow: 0 1px 4px rgba(0,0,0,0.25);
          
}
        
</style>
      
</head>
      
<body>
        
<div id="map"></div>
        
<div class="zoom">
          
<button onclick="zoomIn()" aria-label="확대">+</button>
          
<button onclick="zoomOut()" aria-label="축소">−</button>
        
</div>
        
<div id="toast" class="toast"></div>
        
<div class="ctrl">
          
<button id="all" onclick="showAll()">전체 보기</button>
        
</div>
        
<script>
          
var points = ${JSON.stringify(points)};
          
var map, bounds, path = [], pins = [];
          
var legs = [];      // 구간별 좌표
          
var drawn = [];     // 색칠된 선
          
var base = [];      // 구간 재생 때 깔아두는 회색 선
          
var head = null;    // 선 맨 앞의 점
          
var animId = null;
          
var focus = null;      // 말풍선이 떠 있는 마커
          
var bubble = null;     // 말풍선
          
var selStart = null;   // '여기서 경로 보기'를 누른 마커 (끝 지점 기다리는 중)
          
var range = null;      // 재생 중인 구간 [시작, 끝]
          
var viewBounds = null; // 지금 맞춰 보는 범위
          
var pinTouchedAt = 0;
          
function send(msg) {
            
window.ReactNativeWebView && window.ReactNativeWebView.postMessage(msg);
          
}
          
// 선택 상태를 앱에 알려줌 (여행지 목록 표시용)
          
function notify() {
            
send('SEL:' + JSON.stringify({
              
pending: selStart !== null ? points[selStart].order
                
: focus !== null ? points[focus].order : null,
              
range: range ? [points[range[0]].order, points[range[1]].order] : null
            
}));
          
}
          
function fit() {
            
if (!map || path.length === 0) return;
            
map.relayout();
            
if (path.length === 1) {
              
map.setCenter(path[0]);
              
map.setLevel(5);
            
} else {
              
map.setBounds(viewBounds || bounds, 50, 40, 50, 40);
            
}
          
}
          
function zoomIn() {
            
if (map) map.setLevel(map.getLevel() - 1, { animate: true });
          
}
          
function zoomOut() {
            
if (map) map.setLevel(map.getLevel() + 1, { animate: true });
          
}
          
function line(p, c, w) {
            
return new kakao.maps.Polyline({
              
map: map, path: p, strokeWeight: w || 5, strokeColor: c || '${color}',
              
strokeOpacity: 0.9, strokeStyle: 'solid'
            
});
          
}
          
// 두 좌표 사이 대략적인 거리 (애니메이션 속도 계산용)
          
function dist(a, b) {
            
var dy = a.getLat() - b.getLat();
            
var dx = (a.getLng() - b.getLng()) * Math.cos(a.getLat() * Math.PI / 180);
            
return Math.sqrt(dx * dx + dy * dy);
          
}
          
// 구간을 t(0~1)만큼 지나갔을 때까지의 좌표
          
function partial(leg, t) {
            
var target = leg.len * t, acc = 0, out = [leg.pts[0]];
            
for (var i = 1; i < leg.pts.length; i++) {
              
var d = leg.seg[i - 1];
              
if (acc + d >= target) {
                
var r = d === 0 ? 1 : (target - acc) / d;
                
var a = leg.pts[i - 1], b = leg.pts[i];
                
out.push(new kakao.maps.LatLng(
                  
a.getLat() + (b.getLat() - a.getLat()) * r,
                  
a.getLng() + (b.getLng() - a.getLng()) * r
                
));
                
return out;
              
}
              
acc += d;
              
out.push(leg.pts[i]);
            
}
            
return out;
          
}
          
function clearLines() {
            
if (animId) cancelAnimationFrame(animId);
            
animId = null;
            
drawn.concat(base).forEach(function (l) { l.setMap(null); });
            
drawn = [];
            
base = [];
            
if (head) head.setMap(null);
          
}
          
function showAllButton(show) {
            
document.getElementById('all').style.display = show ? 'block' : 'none';
          
}
          
function toast(text) {
            
var el = document.getElementById('toast');
            
el.textContent = text || '';
            
el.style.display = text ? 'block' : 'none';
          
}
          
function markPins() {
            
pins.forEach(function (el, i) {
              
el.classList.toggle('sel', i === selStart || i === focus);
              
el.classList.toggle('dim', !!range && (i < range[0] || i > range[1]));
            
});
          
}
          
// from번째 구간부터 to번째 구간 전까지 차례로 그리기
          
function animate(from, to, times) {
            
var k = from, legStart = null;
            
var active = line([legs[k].pts[0]]);
            
drawn.push(active);
            
head.setPosition(legs[k].pts[0]);
            
head.setMap(map);
            
function frame(now) {
              
if (legStart === null) legStart = now;
              
var t = Math.min(1, (now - legStart) / times[k - from]);
              
var p = partial(legs[k], t);
              
active.setPath(p);
              
head.setPosition(p[p.length - 1]);
              
if (t >= 1) {
                
pins[k + 1].classList.remove('hidden'); // 도착한 마커 보이기
                
k++;
                
if (k >= to) {
                  
head.setMap(null);
                  
animId = null;
                  
return;
                
}
                
legStart = now;
                
active = line([legs[k].pts[0]]);
                
drawn.push(active);
              
}
              
animId = requestAnimationFrame(frame);
            
}
            
animId = requestAnimationFrame(frame);
          
}
          
// 전체 경로 재생 (짧은 구간도 0.5초는 보이게, 전체 약 4~5초)
          
function play() {
            
clearLines();
            
showAllButton(false);
            
range = null;
            
viewBounds = null;
            
markPins();
            
pins.forEach(function (el, i) { el.classList.toggle('hidden', i > 0); });
            
if (legs.length === 0) {
              
pins.forEach(function (el) { el.classList.remove('hidden'); });
              
return;
            
}
            
var total = legs.reduce(function (s, l) { return s + l.len; }, 0) || 1;
            
animate(0, legs.length, legs.map(function (l) { return 500 + 3500 * (l.len / total); }));
          
}
          
// a번 마커부터 b번 마커까지만: 그 구간으로 확대하고 천천히 재생
          
function playRange(a, b) {
            
clearLines();
            
showAllButton(true);
            
range = [a, b];
            
selStart = null;
            
closeBubble();
            
toast('');
            
notify();
            
legs.forEach(function (l) { base.push(line(l.pts, '#B8C2CC', 4)); });
            
markPins();
            
pins.forEach(function (el, i) { el.classList.toggle('hidden', i > a && i <= b); });
            
viewBounds = new kakao.maps.LatLngBounds();
            
for (var i = a; i < b; i++) {
              
legs[i].pts.forEach(function (p) { viewBounds.extend(p); });
            
}
            
fit();
            
var times = [];
            
for (var j = a; j < b; j++) times.push(2200); // 구간 하나에 2.2초
            
animate(a, b, times);
          
}
          
// 처음 상태로: 전체 경로 다 그려두고 전체 범위로
          
function showAll() {
            
clearSelection();
            
viewBounds = null;
            
fit();
            
showAllButton(false);
          
}
          
// 선택 다 풀기: 전체 경로를 다시 칠하고 마커도 원래대로 (화면 위치는 그대로)
          
function clearSelection() {
            
clearLines();
            
range = null;
            
selStart = null;
            
closeBubble();
            
toast('');
            
notify();
            
markPins();
            
pins.forEach(function (el) { el.classList.remove('hidden'); });
            
legs.forEach(function (l) { drawn.push(line(l.pts)); });
          
}
          
// 그려지는 중에 누르면 그 자리에서 멈춤 (안 보이던 마커는 다 보이게)
          
function stopIfPlaying() {
            
if (!animId) return false;
            
cancelAnimationFrame(animId);
            
animId = null;
            
if (head) head.setMap(null);
            
pins.forEach(function (el) { el.classList.remove('hidden'); });
            
showAllButton(true);
            
return true;
          
}
          
// 말풍선 열기 / 닫기
          
function openBubble(i) {
            
closeBubble();
            
focus = i;
            
var box = document.createElement('div');
            
box.className = 'bubble';
            
var name = document.createElement('div');
            
name.className = 'name';
            
name.textContent = points[i].order + '. ' + points[i].name;
            
box.appendChild(name);
            
if (legs.length > 0) {
              
var btn = document.createElement('button');
              
btn.textContent = '여기서 경로 보기 ▶';
              
btn.addEventListener('click', function () { startPick(i); });
              
box.appendChild(btn);
            
}
            
bubble = new kakao.maps.CustomOverlay({
              
map: map, position: path[i], content: box, yAnchor: 1.35, zIndex: 5, clickable: true
            
});
          
}
          
function closeBubble() {
            
if (bubble) bubble.setMap(null);
            
bubble = null;
            
focus = null;
          
}
          
// 말풍선의 '여기서 경로 보기'
          
function startPick(i) {
            
closeBubble();
            
selStart = i;
            
toast('끝 지점을 눌러주세요');
            
markPins();
            
notify();
          
}
          
// 마커(또는 목록)를 눌렀을 때
          
function selectPin(i) {
            
if (stopIfPlaying()) return;
            
// 끝 지점 고르는 중
            
if (selStart !== null) {
              
if (selStart === i) {
                
selStart = null; // 같은 걸 다시 누르면 취소
                
toast('');
                
markPins();
                
notify();
              
} else {
                
playRange(Math.min(selStart, i), Math.max(selStart, i));
              
}
              
return;
            
}
            
// 구간을 본 뒤 다른 마커를 누르면 구간 선택은 풀기
            
if (range) clearSelection();
            
// 말풍선 떠 있는 마커를 다시 누르면 닫기
            
if (focus === i) {
              
closeBubble();
            
} else {
              
openBubble(i);
              
// 그 장소 쪽으로 확대 (이미 가까이 보고 있으면 이동만)
              
if (map.getLevel() > 6) map.setLevel(6);
              
map.panTo(path[i]);
              
showAllButton(true);
            
}
            
markPins();
            
notify();
          
}
          
window.selectByOrder = function (order) {
            
for (var i = 0; i < points.length; i++) {
              
if (points[i].order === order) return selectPin(i);
            
}
          
};
          
// 앱에서 호출: roadLegs = 도로 좌표(구간별) 또는 null(직선)
          
window.startRoute = function (roadLegs, animate) {
            
if (!map || path.length < 2) {
              
pins.forEach(function (el) { el.classList.remove('hidden'); });
              
return;
            
}
            
var raw = roadLegs && roadLegs.length === path.length - 1
              
? roadLegs.map(function (leg) {
                  
return leg.map(function (c) { return new kakao.maps.LatLng(c.latitude, c.longitude); });
                
})
              
: path.slice(1).map(function (p, i) { return [path[i], p]; });
            
legs = raw.map(function (pts) {
              
var seg = [], len = 0;
              
for (var i = 1; i < pts.length; i++) { var d = dist(pts[i - 1], pts[i]); seg.push(d); len += d; }
              
return { pts: pts, seg: seg, len: len };
            
});
            
selStart = null;
            
toast('');
            
notify();
            
if (animate) play();
            
else showAll();
          
};
          
kakao.maps.load(function () {
            
map = new kakao.maps.Map(document.getElementById('map'), {
              
center: new kakao.maps.LatLng(36.5, 127.8),
              
level: 13
            
});
            
map.setZoomable(true);
            
map.setDraggable(true);
            
// 마커를 누른 건 지도 탭으로 치지 않음
            
kakao.maps.event.addListener(map, 'click', function () {
              
if (Date.now() - pinTouchedAt < 500) return;
              
if (stopIfPlaying()) return;
              
// 빈 곳 누르면 선택 풀기
              
if (focus !== null || selStart !== null || range) {
                
clearSelection();
                
return;
              
}
              
send('MAP_PRESS');
            
});
            
bounds = new kakao.maps.LatLngBounds();
            
points.forEach(function (p, i) {
              
var pos = new kakao.maps.LatLng(Number(p.latitude), Number(p.longitude));
              
path.push(pos);
              
bounds.extend(pos);
              
var el = document.createElement('div');
              
el.className = 'pin';
              
el.textContent = p.order;
              
var touched = function () { pinTouchedAt = Date.now(); };
              
el.addEventListener('touchstart', touched);
              
el.addEventListener('mousedown', touched);
              
el.addEventListener('click', function () { selectPin(i); });
              
pins.push(el);
              
new kakao.maps.CustomOverlay({ map: map, position: pos, content: el, yAnchor: 0.5, zIndex: 3, clickable: true });
            
});
            
var headEl = document.createElement('div');
            
headEl.className = 'head';
            
head = new kakao.maps.CustomOverlay({
              
content: headEl, position: path[0] || map.getCenter(), yAnchor: 0.5, zIndex: 4
            
});
            
// 처음에 WebView 크기가 0으로 잡힐 때가 있어서 한 번 더 맞춤
            
fit();
            
setTimeout(fit, 300);
            
send('READY');
          
});
          
// 지도 크기가 바뀌면(크게 보기/접기) 다시 맞춤
          
window.addEventListener('resize', function () {
            
setTimeout(fit, 50);
          
});
        
</script>
      
</body>
    
</html>
  
`,
    
[points, color]
  
);
  
// 지도 + 경로가 다 준비되면 그리기 (여행지 1곳이면 마커만)
  
const ready = readyHtml === html;
  
const routeLegs = points.length < 2 ? null : route?.key === pointsKey ? route.legs : undefined;
  
useEffect(() => {
    
if (!ready || routeLegs === undefined) return;
    
webRef.current?.injectJavaScript(
      
`window.startRoute && window.startRoute(${JSON.stringify(routeLegs)}, ${animate}); true;`
    
);
    
// animate는 지도를 새로 열 때만 보면 돼서 뺌
    
// eslint-disable-next-line react-hooks/exhaustive-deps
  
}, [ready, routeLegs]);
  
if (points.length === 0) {
    
return (
      
<View style={[styles.container, styles.empty]}>
        
<Text style={styles.emptyText}>지도에 표시할 위치 정보가 없어요</Text>
      
</View>
    
);
  
}
  
return (
    
<View style={styles.container}>
      
<WebView
        
ref={webRef}
        
source={{ html, baseUrl: 'http://localhost' }}
        
originWhitelist={['*']}
        
javaScriptEnabled
        
domStorageEnabled
        
onMessage={(event: WebViewMessageEvent) => {
          
const data = event.nativeEvent.data;
          
if (data === 'MAP_PRESS') onMapPress?.();
          
if (data === 'READY') {
            
setReadyHtml(html);
            
onSelectionChange?.(EMPTY_SELECTION);
          
}
          
if (data.startsWith('SEL:')) {
            
try {
              
onSelectionChange?.(JSON.parse(data.slice(4)));
            
} catch {
              
// 무시
            
}
          
}
        
}}
        
style={styles.webview}
      
/>
    
</View>
  
);
}
const styles = StyleSheet.create({
  
container: {
    
flex: 1,
    
backgroundColor: '#E4EEEA',
  
},
  
webview: {
    
flex: 1,
    
backgroundColor: 'transparent',
  
},
  
empty: {
    
justifyContent: 'center',
    
alignItems: 'center',
  
},
  
emptyText: {
    
fontSize: 13,
    
color: '#5B6470',
  
},
});
