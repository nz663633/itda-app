package ITDA_backend.experiment;

import ITDA_backend.experiment.ExperimentSupport.Place;
import ITDA_backend.route.DistanceMatrix;
import ITDA_backend.route.GeoPoint;
import ITDA_backend.route.HaversineDistance;
import ITDA_backend.route.RouteOptimizer;

import java.io.IOException;
import java.io.PrintWriter;
import java.nio.file.Path;
import java.util.*;
import java.util.function.Predicate;
import java.util.stream.Collectors;
import java.util.stream.IntStream;

/**
 * 실험 1: 방문 순서 최적화 성능 (직선거리). 논문 표 1·2의 원시 데이터를 만든다.
 *
 * 시나리오(코스를 어디서 뽑나)
 *  - 시군구 : 같은 시군구 안에서 뽑음 (일반적인 하루 여행)
 *  - 서울   : 서울특별시 전체에서 뽑음 (대도시)
 *  - 경주   : 경주시에서 뽑음 (관광지가 모여 있는 도시)
 *  - 제주   : 제주특별자치도 전체에서 뽑음 (섬 일주)
 *  - 전국   : 전국에서 뽑음 (전국 투어)
 *
 * 구간(여행지 수)
 *  - 정밀 구간 3~20개 : 최적해(Held-Karp)까지 구해서 "최적해 대비 몇 %"를 잰다 → 표 1·2
 *  - 확장 구간 30·50·100개 : 최적해는 너무 오래 걸려 못 구함 → 담은 순서 대비 감소율과 계산 시간만 → 확장성 표
 *
 * 결과: backend/spring/experiment_data/{실행시각}_optimization/
 *  - {시나리오}_summary.csv : 코스 1개 = 1줄 (거리, 시간)       예: sigungu_summary.csv
 *  - {시나리오}_detail.csv  : 코스×여행지 1개 = 1줄 (좌표, 각 방식의 방문 순서) → 전후 경로 그림
 *  (파일 이름은 영어 시나리오 id, 파일 안의 scenario 열은 한글 이름)
 *  - destinations.csv, run_info.txt, README.md
 */
public class OptimizationExperiment {

    // ---- 실험 설정 (여기 숫자만 바꾸면 됨) ----
    static final long SEED = 2026;                              // 무작위 시작값 고정 → 다시 돌려도 같은 코스
    static final int COURSES_PER_SIZE = 125;                    // 여행지 수 하나당 코스 수
    static final int[] EXACT_SIZES = IntStream.rangeClosed(3, 20).toArray();   // 정밀 구간
    static final int[] SCALE_SIZES = {30, 50, 100};             // 확장 구간
    record Scenario(String id, String label) {}               // id = 파일 이름용(영어), label = 결과에 적는 한글 이름
    static final List<Scenario> SCENARIOS = List.of(
            new Scenario("sigungu", "시군구"),
            new Scenario("seoul", "서울"),
            new Scenario("gyeongju", "경주"),
            new Scenario("jeju", "제주"),
            new Scenario("nationwide", "전국"));

    public static void main(String[] args) throws IOException {
        long start = System.currentTimeMillis();
        List<Place> all = ExperimentSupport.loadPlaces();
        Path runDir = ExperimentSupport.newRunDir("optimization");
        ExperimentSupport.copyInput("destinations.csv", runDir);
        System.out.println("결과 폴더: " + runDir);

        StringBuilder info = new StringBuilder();
        info.append("실험 1: 방문 순서 최적화 (직선거리)\n")
            .append("실행 시각: ").append(ExperimentSupport.now()).append('\n')
            .append("코드 커밋: ").append(ExperimentSupport.gitCommit()).append('\n')
            .append("Java: ").append(System.getProperty("java.version")).append('\n')
            .append("시드: ").append(SEED).append('\n')
            .append("여행지 수별 코스 수: ").append(COURSES_PER_SIZE).append('\n')
            .append("정밀 구간: ").append(Arrays.toString(EXACT_SIZES)).append('\n')
            .append("확장 구간: ").append(Arrays.toString(SCALE_SIZES)).append('\n')
            .append("전체 여행지 수: ").append(all.size()).append("\n\n");

        for (Scenario scenario : SCENARIOS) {
            int courses = runScenario(scenario, all, runDir, info);
            System.out.printf("[%s] 완료: 코스 %d개%n", scenario.label(), courses);
        }

        info.append("\n총 실행 시간: ").append((System.currentTimeMillis() - start) / 1000).append("초\n");
        ExperimentSupport.write(runDir.resolve("run_info.txt"), info.toString());
        ExperimentSupport.write(runDir.resolve("README.md"), README);
        System.out.println("전체 완료 → " + runDir);
    }

    static int runScenario(Scenario sc, List<Place> all, Path runDir, StringBuilder info) throws IOException {
        String scenario = sc.label();
        Random rnd = new Random(SEED);              // 시나리오마다 같은 시드 → 시나리오별로 따로 재현 가능
        HaversineDistance line = new HaversineDistance();
        List<List<Place>> pools = pools(scenario, all);
        int poolPlaces = pools.stream().mapToInt(List::size).sum();
        info.append("[").append(scenario).append("] 후보 여행지 ").append(poolPlaces)
            .append("곳, 묶음 ").append(pools.size()).append("개\n");

        int no = 0;
        try (PrintWriter sum = ExperimentSupport.csvWriter(runDir.resolve(sc.id() + "_summary.csv"));
             PrintWriter det = ExperimentSupport.csvWriter(runDir.resolve(sc.id() + "_detail.csv"))) {
            sum.println("course_no,scenario,tier,n,area,input_km,nn_km,proposed_km,optimal_km,"
                    + "reduction_pct,gap_pct,same_as_optimal,nn_ms,proposed_ms,optimal_ms");
            det.println("course_no,scenario,n,position,destination_id,latitude,longitude,"
                    + "input_order,nn_order,proposed_order,optimal_order");

            for (String tier : List.of("exact", "scale")) {
                int[] sizes = tier.equals("exact") ? EXACT_SIZES : SCALE_SIZES;
                for (int n : sizes) {
                    final int size = n;
                    List<List<Place>> usable = pools.stream().filter(p -> p.size() >= size).toList();
                    if (usable.isEmpty()) {
                        info.append("  - ").append(n).append("개: 여행지가 모자라 건너뜀\n");
                        continue;
                    }
                    for (int c = 0; c < COURSES_PER_SIZE; c++) {
                        // ① 묶음 하나를 고르고 ② 섞어서 ③ 앞에서 n개 → 이 순서가 "담은 순서"
                        List<Place> pool = new ArrayList<>(usable.get(rnd.nextInt(usable.size())));
                        Collections.shuffle(pool, rnd);
                        List<Place> course = pool.subList(0, n);
                        no++;
                        writeCourse(no, scenario, tier, course, line, sum, det);
                    }
                    System.out.printf("[%s] %s %d개 완료%n", scenario, tier, n);
                }
            }
        }
        info.append("  - 코스 ").append(no).append("개\n");
        return no;
    }

    static void writeCourse(int no, String scenario, String tier, List<Place> course,
                            HaversineDistance line, PrintWriter sum, PrintWriter det) {
        int n = course.size();
        List<GeoPoint> points = course.stream().map(Place::point).toList();
        double[][] d = DistanceMatrix.of(points, line);

        int[] input = RouteOptimizer.identity(n);

        long t0 = System.nanoTime();
        int[] nn = RouteOptimizer.nearestNeighbor(d);
        long t1 = System.nanoTime();
        int[] proposed = RouteOptimizer.optimize(d);
        long t2 = System.nanoTime();
        int[] optimal = null;
        if (tier.equals("exact")) optimal = RouteOptimizer.heldKarp(d);
        long t3 = System.nanoTime();

        double inputKm = RouteOptimizer.pathLength(input, d);
        double nnKm = RouteOptimizer.pathLength(nn, d);
        double propKm = RouteOptimizer.pathLength(proposed, d);
        double reduction = inputKm == 0 ? 0 : (1 - propKm / inputKm) * 100;

        String optKm = "", gap = "", same = "", optMs = "";
        if (optimal != null) {
            double o = RouteOptimizer.pathLength(optimal, d);
            optKm = fmt(o);
            gap = o == 0 ? "0.0000" : fmt((propKm / o - 1) * 100);
            same = String.valueOf(Math.abs(propKm - o) < 1e-6);
            optMs = fmt((t3 - t2) / 1e6);
        }

        sum.printf(Locale.ROOT, "%d,%s,%s,%d,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s%n",
                no, scenario, tier, n, area(course), fmt(inputKm), fmt(nnKm), fmt(propKm), optKm,
                fmt(reduction), gap, same, fmt((t1 - t0) / 1e6), fmt((t2 - t1) / 1e6), optMs);

        int[] nnRank = ExperimentSupport.visitRank(nn);
        int[] propRank = ExperimentSupport.visitRank(proposed);
        int[] optRank = optimal == null ? null : ExperimentSupport.visitRank(optimal);
        for (int i = 0; i < n; i++) {
            Place p = course.get(i);
            det.printf(Locale.ROOT, "%d,%s,%d,%d,%d,%.6f,%.6f,%d,%d,%d,%s%n",
                    no, scenario, n, i + 1, p.id(), p.lat(), p.lon(),
                    i + 1, nnRank[i], propRank[i], optRank == null ? "" : String.valueOf(optRank[i]));
        }
    }

    // 시나리오별로 "코스를 뽑을 묶음" 목록. 시군구는 시군구마다 한 묶음, 나머지는 지역 전체가 한 묶음
    static List<List<Place>> pools(String scenario, List<Place> all) {
        if (scenario.equals("시군구")) {
            return new ArrayList<>(all.stream()
                    .collect(Collectors.groupingBy(Place::sigunguId, TreeMap::new, Collectors.toList()))
                    .values());
        }
        Predicate<Place> filter = switch (scenario) {
            case "서울" -> p -> p.regionName().equals("서울특별시");
            case "경주" -> p -> p.sigunguName().equals("경주시");
            case "제주" -> p -> p.regionName().equals("제주특별자치도");
            case "전국" -> p -> true;
            default -> throw new IllegalArgumentException("모르는 시나리오: " + scenario);
        };
        return List.of(all.stream().filter(filter).toList());
    }

    // 코스가 속한 지역 이름 (summary의 area 열)
    static String area(List<Place> course) {
        Set<String> sg = course.stream().map(Place::sigunguName).collect(Collectors.toSet());
        if (sg.size() == 1) return sg.iterator().next();
        Set<String> rg = course.stream().map(Place::regionName).collect(Collectors.toSet());
        return rg.size() == 1 ? rg.iterator().next() : "여러 시도(" + rg.size() + ")";
    }

    static String fmt(double v) {
        return String.format(Locale.ROOT, "%.4f", v);
    }

    static final String README = """
            # 실험 1 원시 데이터 (방문 순서 최적화, 직선거리)

            ## 파일
            - `{시나리오}_summary.csv` : 코스 1개 = 1줄. 표 1·2, 확장성 표, 감소율 그래프
            - `{시나리오}_detail.csv` : 코스×여행지 1개 = 1줄. 코스 하나의 최적화 전후 경로 그림
            - 시나리오 파일 이름: sigungu(시군구), seoul(서울), gyeongju(경주), jeju(제주), nationwide(전국)
            - CSV는 UTF-8(BOM 포함)이라 엑셀에서 바로 열어도 한글이 깨지지 않는다
            - `destinations.csv` : 실험에 쓴 여행지 목록 (DB에서 내보낸 그대로)
            - `run_info.txt` : 실행 시각, 코드 커밋, 시드, 설정

            ## summary 열
            | 열 | 의미 |
            |---|---|
            | course_no | 코스 번호 (detail과 연결) |
            | scenario | 시군구 / 서울 / 경주 / 제주 / 전국 |
            | tier | exact = 3~20개(최적해 있음), scale = 30·50·100개(최적해 없음) |
            | n | 여행지 수 |
            | area | 코스가 속한 시군구 또는 시도 |
            | input_km | 담은 순서 그대로 다닐 때 총 거리 |
            | nn_km | 최근접 이웃 순서 총 거리 |
            | proposed_km | 제안 방식(최근접 이웃 + 2-opt) 총 거리 |
            | optimal_km | 최적해(Held-Karp) 총 거리 (scale은 빈칸) |
            | reduction_pct | 담은 순서 대비 감소율 = (1 - proposed/input) × 100 |
            | gap_pct | 최적해 대비 차이 = (proposed/optimal - 1) × 100 (scale은 빈칸) |
            | same_as_optimal | 제안 방식 = 최적해 여부 (scale은 빈칸) |
            | nn_ms, proposed_ms, optimal_ms | 각 방식 계산 시간(ms) |

            ## detail 열
            | 열 | 의미 |
            |---|---|
            | course_no, scenario, n | summary와 같음 |
            | position | 담은 순서에서 몇 번째 여행지인지 (1부터) |
            | destination_id, latitude, longitude | 여행지와 좌표 |
            | input_order / nn_order / proposed_order / optimal_order | 각 방식에서 이 여행지를 몇 번째로 방문하는지 (1 = 출발지) |

            경로 그림: 같은 course_no의 행을 proposed_order 순으로 정렬해 좌표를 선으로 이으면 최적화 후 경로,
            input_order 순으로 이으면 최적화 전 경로가 된다.

            모든 경로는 첫 여행지에서 출발하고 출발지로 돌아오지 않는다(열린 경로). 거리는 위경도 직선거리(하버사인, km).
            """;
}
