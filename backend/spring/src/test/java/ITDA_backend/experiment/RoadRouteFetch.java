package ITDA_backend.experiment;

import java.io.IOException;
import java.io.PrintWriter;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.List;
import java.util.Locale;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * 논문 그림 3용: 시군구 시나리오 코스 894 (강화군, 여행지 10개)의 실제 도로 경로를 받는다.
 * 카카오모빌리티 자동차 길찾기 API로 구간마다 경로 좌표(vertexes)와 도로 거리를 받아 CSV로 저장한다.
 *
 * - 구간 수: 최적화 전 9 + 최적화 후 9 = 최대 18건 호출 (겹치는 구간은 한 번만 호출)
 * - 받은 응답은 raw/ 폴더에 저장해 두고, 다시 실행하면 API를 부르지 않고 그 파일을 쓴다.
 * - 키: backend/spring/.env 의 KAKAO_REST_API_KEY (실험 2와 같은 키)
 * - 결과: backend/spring/experiment_data/road_route_894/  (legs.csv, vertexes.csv, raw/)
 */
public class RoadRouteFetch {

    record Place(int pos, int id, double lat, double lon) {}

    // sigungu_detail.csv, course_no=894, n=10 (position 순서 = 담은 순서)
    static final List<Place> PLACES = List.of(
            new Place(1, 18950, 37.718476, 126.360412),
            new Place(2, 19206, 37.631433, 126.486437),
            new Place(3, 19039, 37.763008, 126.290937),
            new Place(4, 19018, 37.774912, 126.317061),
            new Place(5, 19188, 37.700603, 126.406486),
            new Place(6, 19075, 37.610940, 126.456384),
            new Place(7, 19242, 37.728166, 126.287688),
            new Place(8, 19280, 37.745825, 126.482261),
            new Place(9, 19224, 37.638592, 126.468496),
            new Place(10, 19131, 37.597707, 126.495621));

    // 방문 순서 (position 번호). INPUT = 담은 순서, PROPOSED = 제안 방식 (= 최적해)
    static final int[] INPUT = {1, 2, 3, 4, 5, 6, 7, 8, 9, 10};
    static final int[] PROPOSED = {1, 7, 3, 4, 5, 8, 9, 2, 6, 10};

    static final HttpClient HTTP = HttpClient.newHttpClient();
    static int calls = 0;

    public static void main(String[] args) throws Exception {
        Path base = springDir();
        String key = readKey(base.resolve(".env"));
        Path out = base.resolve("experiment_data").resolve("road_route_894");
        Path raw = out.resolve("raw");
        Files.createDirectories(raw);

        try (PrintWriter legs = ExperimentSupport.csvWriter(out.resolve("legs.csv"));
             PrintWriter vtx = ExperimentSupport.csvWriter(out.resolve("vertexes.csv"))) {
            legs.println("order_type,leg,from_pos,to_pos,road_distance_m,duration_s");
            vtx.println("order_type,leg,seq,longitude,latitude");

            for (String type : List.of("input", "proposed")) {
                int[] order = type.equals("input") ? INPUT : PROPOSED;
                long totalM = 0;
                for (int leg = 1; leg < order.length; leg++) {
                    Place a = PLACES.get(order[leg - 1] - 1);
                    Place b = PLACES.get(order[leg] - 1);
                    String body = getRoute(a, b, key, raw);
                    int code = Integer.parseInt(first(body, "\"result_code\"\\s*:\\s*(-?\\d+)", 0));
                    if (code != 0) {
                        throw new IllegalStateException("길찾기 실패 " + a.pos() + "->" + b.pos() + ": "
                                + first(body, "\"result_msg\"\\s*:\\s*\"([^\"]*)\"", 0));
                    }
                    int sum = body.indexOf("\"summary\"");               // summary 안의 첫 distance/duration = 구간 전체 값
                    long dist = Long.parseLong(first(body, "\"distance\"\\s*:\\s*(\\d+)", sum));
                    long dur = Long.parseLong(first(body, "\"duration\"\\s*:\\s*(\\d+)", sum));
                    totalM += dist;
                    legs.printf(Locale.ROOT, "%s,%d,%d,%d,%d,%d%n", type, leg, a.pos(), b.pos(), dist, dur);

                    int seq = 0;
                    Matcher vm = VERTEXES.matcher(body);                   // [x1, y1, x2, y2, ...] = [경도, 위도, ...]
                    while (vm.find()) {
                        String[] v = vm.group(1).split(",");
                        for (int i = 0; i + 1 < v.length; i += 2) {
                            vtx.printf(Locale.ROOT, "%s,%d,%d,%.6f,%.6f%n", type, leg, ++seq,
                                    Double.parseDouble(v[i].trim()), Double.parseDouble(v[i + 1].trim()));
                        }
                    }
                }
                System.out.printf(Locale.ROOT, "[%s] 실제 도로 거리 합계: %.1f km%n", type, totalM / 1000.0);
            }
        }
        System.out.println("이번 실행 API 호출: " + calls + "건");
        System.out.println("결과 폴더: " + out);
    }

    static final Pattern VERTEXES = Pattern.compile("\"vertexes\"\\s*:\\s*\\[([^\\]]*)\\]");

    static String first(String body, String regex, int from) {
        Matcher m = Pattern.compile(regex).matcher(body);
        if (!m.find(Math.max(from, 0))) throw new IllegalStateException("응답에서 찾지 못함: " + regex);
        return m.group(1);
    }

    /** raw/에 저장된 응답이 있으면 그걸 쓰고, 없으면 API를 부르고 저장한다. */
    static String getRoute(Place a, Place b, String key, Path raw) throws IOException, InterruptedException {
        Path file = raw.resolve(a.pos() + "-" + b.pos() + ".json");
        if (Files.exists(file)) {
            return Files.readString(file, StandardCharsets.UTF_8);
        }
        String url = String.format(Locale.ROOT,
                "https://apis-navi.kakaomobility.com/v1/directions?origin=%.6f,%.6f&destination=%.6f,%.6f&priority=RECOMMEND",
                a.lon(), a.lat(), b.lon(), b.lat());
        HttpRequest req = HttpRequest.newBuilder(URI.create(url))
                .header("Authorization", "KakaoAK " + key)
                .GET().build();
        HttpResponse<String> res = HTTP.send(req, HttpResponse.BodyHandlers.ofString(StandardCharsets.UTF_8));
        calls++;
        if (res.statusCode() != 200) {
            throw new IllegalStateException("HTTP " + res.statusCode() + " (" + a.pos() + "->" + b.pos() + "): " + res.body());
        }
        Files.writeString(file, res.body(), StandardCharsets.UTF_8);
        Thread.sleep(200);
        return res.body();
    }

    /** 실행 폴더가 itda-app, backend, backend/spring 중 어디여도 backend/spring을 찾는다. */
    static Path springDir() {
        Path cwd = Path.of("").toAbsolutePath();
        for (Path p : List.of(cwd, cwd.resolve("spring"), cwd.resolve("backend").resolve("spring"))) {
            if (Files.exists(p.resolve("build.gradle")) || Files.exists(p.resolve("build.gradle.kts"))) return p;
        }
        throw new IllegalStateException("backend/spring 폴더를 찾지 못했습니다. 실행 폴더: " + cwd);
    }

    static String readKey(Path env) throws IOException {
        if (!Files.exists(env)) throw new IllegalStateException(".env가 없습니다: " + env);
        for (String line : Files.readAllLines(env, StandardCharsets.UTF_8)) {
            String s = line.trim();
            if (s.startsWith("KAKAO_REST_API_KEY=")) {
                return s.substring("KAKAO_REST_API_KEY=".length()).trim().replace("\"", "");
            }
        }
        throw new IllegalStateException(".env에 KAKAO_REST_API_KEY가 없습니다");
    }
}