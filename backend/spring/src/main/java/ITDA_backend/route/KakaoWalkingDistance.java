package ITDA_backend.route;

import java.io.IOException;
import java.io.UncheckedIOException;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.StandardOpenOption;
import java.time.Duration;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.HashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * 카카오맵 도보 경로 조회 API로 두 지점 사이의 실제 도보 거리(km)를 구한다. (Spring 없이 쓰는 순수 자바)
 *
 * - 같은 출발→도착은 한 번만 호출한다. 결과는 캐시 파일(CSV)에 저장해 다음 실행에서도 재사용한다.
 * - A→B와 B→A는 따로 조회한다 (도보 경로는 방향에 따라 다를 수 있음). 그래서 symmetric()은 false.
 * - 하루 호출 수가 dailyLimit(기본 1,000)에 닿으면 더 부르지 않고 DailyLimitExceededException을 던진다.
 *   캐시 파일에 날짜를 같이 적어 두어서, 프로그램을 다시 켜도 오늘 쓴 횟수를 이어서 센다.
 * - 경로를 못 찾으면(TOO_FAR_AWAY 등) RouteNotFoundException을 던진다 → 실험에서는 그 코스를 건너뛰면 된다.
 *   실패한 쌍도 캐시에 남겨서 같은 쌍을 다시 부르지 않는다 (실패한 호출도 카카오 쿼터에서 빠지므로).
 *
 * 사용 예 (실험 코드):
 *   KakaoWalkingDistance walk = KakaoWalkingDistance.fromEnv("kakao-walk-cache.csv");
 *   double[][] d = DistanceMatrix.of(points, walk);
 *   int[] order = RouteOptimizer.heldKarp(d);
 */
public class KakaoWalkingDistance implements DistanceProvider {

    public static final int DEFAULT_DAILY_LIMIT = 1000;
    private static final String DEFAULT_ENDPOINT = "https://dapi.kakao.com/v2/routing/walk";
    private static final ZoneId KST = ZoneId.of("Asia/Seoul");   // 카카오 일간 쿼터 기준
    private static final String KEY_ARROW = "->";                  // 캐시 키의 출발→도착 구분자

    private static final Pattern STATUS = Pattern.compile("\"status\"\\s*:\\s*\"([A-Z_]+)\"");
    private static final Pattern TOTAL_DISTANCE = Pattern.compile("\"totalDistance\"\\s*:\\s*(\\d+)");

    private final String apiKey;
    private final String endpoint;
    private final int dailyLimit;
    private final Path cacheFile;           // null이면 메모리에만 캐시
    private final HttpClient http = HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(10)).build();

    private final Map<String, Double> cacheMeters = new HashMap<>();
    private final Map<String, String> cacheNotFound = new HashMap<>();   // 키 → 실패 status
    private LocalDate countDate;
    private int callsToday;

    public KakaoWalkingDistance(String apiKey, Path cacheFile) {
        this(apiKey, cacheFile, DEFAULT_DAILY_LIMIT, DEFAULT_ENDPOINT);
    }

    public KakaoWalkingDistance(String apiKey, Path cacheFile, int dailyLimit) {
        this(apiKey, cacheFile, dailyLimit, DEFAULT_ENDPOINT);
    }

    // endpoint는 테스트용으로만 바꾼다
    KakaoWalkingDistance(String apiKey, Path cacheFile, int dailyLimit, String endpoint) {
        if (apiKey == null || apiKey.isBlank()) {
            throw new IllegalArgumentException("KAKAO_REST_API_KEY가 없습니다. "
                    + "backend/spring/.env에 키가 있는지 확인하세요 (찾아본 위치: " + envCandidates() + ")");
        }
        this.apiKey = apiKey.trim();
        this.cacheFile = cacheFile;
        this.dailyLimit = dailyLimit;
        this.endpoint = endpoint;
        this.countDate = LocalDate.now(KST);
        loadCache();
    }

    /**
     * 키를 찾아서 만든다. 환경변수 KAKAO_REST_API_KEY → 없으면 .env 파일에서 읽는다.
     * .env는 실행 폴더가 backend/spring이든 itda-app(맨 위)이든 찾도록 두 곳을 본다.
     * 캐시 파일은 .env가 있는 폴더(backend/spring)에 만든다 → .gitignore가 적용되는 위치
     */
    public static KakaoWalkingDistance fromEnv(String cacheFileName) {
        Path baseDir = null;
        String key = System.getenv("KAKAO_REST_API_KEY");
        for (Path env : envCandidates()) {
            String fromFile = readDotEnv(env, "KAKAO_REST_API_KEY");
            if (fromFile != null && !fromFile.isBlank()) {
                baseDir = env.toAbsolutePath().getParent();
                if (key == null || key.isBlank()) key = fromFile;
                break;
            }
        }
        if (baseDir == null) baseDir = Path.of("").toAbsolutePath();
        return new KakaoWalkingDistance(key, baseDir.resolve(cacheFileName));
    }

    private static List<Path> envCandidates() {
        Path cwd = Path.of("").toAbsolutePath();
        return List.of(cwd.resolve(".env"), cwd.resolve("backend").resolve("spring").resolve(".env"));
    }

    @Override
    public boolean symmetric() {
        return false;
    }

    @Override
    public synchronized double distanceKm(GeoPoint a, GeoPoint b) {
        String key = pairKey(a, b);
        String[] keyParts = key.split(KEY_ARROW);
        if (keyParts[0].equals(keyParts[1])) return 0.0;    // 같은 지점은 호출하지 않음

        Double cached = cacheMeters.get(key);
        if (cached != null) return cached / 1000.0;
        String failed = cacheNotFound.get(key);
        if (failed != null) throw new RouteNotFoundException(failed);

        rollDateIfNeeded();
        if (callsToday >= dailyLimit) {
            throw new DailyLimitExceededException(
                    "오늘 카카오 도보 API 호출 한도(" + dailyLimit + "건)에 도달했습니다. 내일 이어서 실행하세요");
        }

        String body = request(a, b);
        callsToday++;                                       // 응답을 받았으면 성공·실패 모두 쿼터에서 빠짐
        try {
            double meters = parseMeters(body);
            cacheMeters.put(key, meters);
            appendCache(key, String.valueOf((long) meters));
            return meters / 1000.0;
        } catch (RouteNotFoundException e) {
            cacheNotFound.put(key, e.getStatus());
            appendCache(key, e.getStatus());
            throw e;
        }
    }

    public synchronized int callsToday() {
        rollDateIfNeeded();
        return callsToday;
    }

    public synchronized int remainingToday() {
        return Math.max(0, dailyLimit - callsToday());
    }

    // 캐시에 있는 쌍 수 (경로 못 찾은 쌍 포함)
    public synchronized int cachedPairs() {
        return cacheMeters.size() + cacheNotFound.size();
    }

    // ---- 카카오 API 호출 ----

    // 200 응답 본문을 돌려준다. 429는 쿼터 소진, 그 외 오류는 예외
    private String request(GeoPoint a, GeoPoint b) {
        // WGS84 기준 x = 경도, y = 위도
        String url = endpoint
                + "?start_x=" + coord(a.longitude()) + "&start_y=" + coord(a.latitude())
                + "&end_x=" + coord(b.longitude()) + "&end_y=" + coord(b.latitude());
        HttpRequest request = HttpRequest.newBuilder(URI.create(url))
                .header("Authorization", "KakaoAK " + apiKey)
                .timeout(Duration.ofSeconds(15))
                .GET()
                .build();

        HttpResponse<String> response;
        try {
            response = http.send(request, HttpResponse.BodyHandlers.ofString(StandardCharsets.UTF_8));
        } catch (IOException e) {
            throw new UncheckedIOException("카카오 도보 API 호출 실패", e);
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
            throw new IllegalStateException("카카오 도보 API 호출이 중단되었습니다", e);
        }

        int code = response.statusCode();
        String body = response.body();
        if (code == 429) {
            callsToday = dailyLimit;   // 카카오 쪽 쿼터 소진 → 오늘은 더 부르지 않음
            throw new DailyLimitExceededException("카카오 쿼터를 모두 사용했습니다(429). 내일 이어서 실행하세요");
        }
        if (code != 200) {
            throw new IllegalStateException("카카오 도보 API 오류 HTTP " + code + ": " + body);
        }
        return body;
    }

    // 응답에서 status와 route.properties.totalDistance(미터)만 꺼낸다 (외부 JSON 라이브러리 없이)
    static double parseMeters(String body) {
        Matcher status = STATUS.matcher(body);
        String s = status.find() ? status.group(1) : "UNKNOWN";
        if ("SAME_POINT".equals(s)) return 0.0;
        if (!"OK".equals(s)) {
            throw new RouteNotFoundException(s);
        }
        Matcher distance = TOTAL_DISTANCE.matcher(body);
        if (!distance.find()) {
            throw new IllegalStateException("응답에 totalDistance가 없습니다: " + body);
        }
        return Double.parseDouble(distance.group(1));
    }

    // ---- 캐시 (CSV: 날짜,키,미터 또는 실패 status) ----

    // 출발→도착 방향 키. 좌표는 소수점 6자리(약 10cm)로 맞춰서 계산 오차로 키가 달라지지 않게 함
    // 예: "37.579617:126.976889->37.571648:126.976952"
    static String pairKey(GeoPoint from, GeoPoint to) {
        return coord(from.latitude()) + ":" + coord(from.longitude())
                + KEY_ARROW
                + coord(to.latitude()) + ":" + coord(to.longitude());
    }

    private static String coord(double v) {
        return String.format(Locale.ROOT, "%.6f", v);
    }

    private void rollDateIfNeeded() {
        LocalDate today = LocalDate.now(KST);
        if (!today.equals(countDate)) {
            countDate = today;
            callsToday = 0;
        }
    }

    private void loadCache() {
        if (cacheFile == null || !Files.exists(cacheFile)) return;
        try {
            List<String> lines = Files.readAllLines(cacheFile, StandardCharsets.UTF_8);
            String today = countDate.toString();
            for (String line : lines) {
                String[] parts = line.split(",");
                if (parts.length != 3) continue;
                if (parts[0].equals(today)) callsToday++;           // 오늘 쓴 호출 수 (예전 형식 줄도 쿼터는 썼으므로 셈)
                if (!parts[1].contains(KEY_ARROW)) continue;        // 예전(방향 없는) 키는 재사용하지 않음
                if (parts[2].matches("\\d+")) cacheMeters.put(parts[1], Double.parseDouble(parts[2]));
                else cacheNotFound.put(parts[1], parts[2]);
            }
        } catch (IOException e) {
            throw new UncheckedIOException("캐시 파일을 읽지 못했습니다: " + cacheFile, e);
        }
    }

    private void appendCache(String key, String value) {
        if (cacheFile == null) return;
        String line = LocalDate.now(KST) + "," + key + "," + value + System.lineSeparator();
        try {
            Files.writeString(cacheFile, line, StandardCharsets.UTF_8,
                    StandardOpenOption.CREATE, StandardOpenOption.APPEND);
        } catch (IOException e) {
            throw new UncheckedIOException("캐시 파일에 쓰지 못했습니다: " + cacheFile, e);
        }
    }

    private static String readDotEnv(Path file, String name) {
        if (!Files.exists(file)) return null;
        try {
            for (String line : Files.readAllLines(file, StandardCharsets.UTF_8)) {
                String t = line.trim();
                if (t.startsWith(name + "=")) return t.substring(name.length() + 1).trim();
            }
            return null;
        } catch (IOException e) {
            throw new UncheckedIOException(".env 파일을 읽지 못했습니다", e);
        }
    }

    // 하루 호출 한도 도달
    public static class DailyLimitExceededException extends RuntimeException {
        public DailyLimitExceededException(String message) { super(message); }
    }

    // 카카오가 경로를 못 찾음 (status: TOO_FAR_AWAY, START_LINK_NOT_FOUND 등)
    public static class RouteNotFoundException extends RuntimeException {
        private final String status;
        public RouteNotFoundException(String status) {
            super("도보 경로를 찾지 못했습니다: " + status);
            this.status = status;
        }
        public String getStatus() { return status; }
    }
}
