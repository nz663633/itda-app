package ITDA_backend.experiment;

import ITDA_backend.experiment.ExperimentSupport.Place;
import ITDA_backend.route.DistanceMatrix;
import ITDA_backend.route.GeoPoint;
import ITDA_backend.route.HaversineDistance;
import ITDA_backend.route.KakaoWalkingDistance;
import ITDA_backend.route.RouteOptimizer;

import java.io.IOException;
import java.io.PrintWriter;
import java.nio.file.Path;
import java.util.*;

/**
 * 실험 2: 직선거리로 정한 순서 vs 실제 도보 거리로 정한 순서 (카카오 도보 API).
 * 코스 100개 = 서울 50 + 경주 25 + 제주 25, 여행지 3~10개 고르게, 중심 여행지 반경 1.5km 안에서 뽑음.
 *
 * 매일 한 번 실행하면 된다.
 *  - 하루 1,000건에 닿으면 멈추고, 거기까지 결과를 저장한다.
 *  - 다음 날 실행하면 같은 시드로 같은 100개 코스를 만들고, 이미 받은 거리는 캐시에서 꺼내 새 쌍만 호출한다.
 *  - 결과는 매번 처음부터 다시 쓴다 (experiment_data/walking/, 폴더 이름 고정).
 */
public class WalkingExperiment {

    static final long SEED = 2026;
    static final double RADIUS_KM = 1.5;                // 걸어 다닐 수 있는 범위
    static final int MIN_SIZE = 3, MAX_SIZE = 10;       // 양방향 호출이라 10개까지 (10개짜리 = 90건)
    static final Map<String, Integer> PLAN = new LinkedHashMap<>();
    static {
        PLAN.put("서울", 50);
        PLAN.put("경주", 25);
        PLAN.put("제주", 25);
    }

    record Course(int no, String area, List<Place> places) {}

    public static void main(String[] args) throws IOException {
        List<Place> all = ExperimentSupport.loadPlaces();
        HaversineDistance line = new HaversineDistance();

        // ① 코스 100개를 API 호출 전에 미리 전부 만든다 (시드 고정 → 매일 같은 코스)
        List<Course> courses = makeCourses(all, line);

        // ② 코스마다 직선·도보 거리표를 만들어 비교
        KakaoWalkingDistance walk = KakaoWalkingDistance.fromEnv("kakao-walk-cache.csv");
        Path runDir = ExperimentSupport.fixedRunDir("walking");
        ExperimentSupport.copyInput("destinations.csv", runDir);

        int done = 0, skipped = 0;
        boolean stoppedByLimit = false;
        try (PrintWriter sum = ExperimentSupport.csvWriter(runDir.resolve("walking_summary.csv"));
             PrintWriter det = ExperimentSupport.csvWriter(runDir.resolve("walking_detail.csv"))) {
            sum.println("course_no,area,n,line_order_walk_km,walk_order_walk_km,loss_pct,same_order,"
                    + "line_order_line_km,walk_line_ratio");
            det.println("course_no,area,n,position,destination_id,latitude,longitude,input_order,line_order,walk_order");

            for (Course course : courses) {
                List<GeoPoint> points = course.places().stream().map(Place::point).toList();
                double[][] lineD = DistanceMatrix.of(points, line);
                double[][] walkD;
                try {
                    walkD = DistanceMatrix.of(points, walk);
                } catch (KakaoWalkingDistance.RouteNotFoundException e) {
                    skipped++;                                  // 걸어서 못 가는 쌍이 있으면 이 코스는 제외
                    continue;
                } catch (KakaoWalkingDistance.DailyLimitExceededException e) {
                    System.out.println(e.getMessage());
                    stoppedByLimit = true;
                    break;                                      // 오늘은 여기까지, 내일 다시 실행
                }

                int[] byLine = RouteOptimizer.heldKarp(lineD);  // 직선으로 정한 최적 순서
                int[] byWalk = RouteOptimizer.heldKarp(walkD);  // 도보로 정한 최적 순서
                double a = RouteOptimizer.pathLength(byLine, walkD);   // 직선 순서로 실제로 걸은 거리
                double b = RouteOptimizer.pathLength(byWalk, walkD);   // 도보 순서로 실제로 걸은 거리 (최적)
                double lineKm = RouteOptimizer.pathLength(byLine, lineD);

                sum.printf(Locale.ROOT, "%d,%s,%d,%.4f,%.4f,%.4f,%b,%.4f,%.4f%n",
                        course.no(), course.area(), points.size(), a, b, (a / b - 1) * 100,
                        Arrays.equals(byLine, byWalk), lineKm, a / lineKm);

                int[] lineRank = ExperimentSupport.visitRank(byLine);
                int[] walkRank = ExperimentSupport.visitRank(byWalk);
                for (int i = 0; i < points.size(); i++) {
                    Place p = course.places().get(i);
                    det.printf(Locale.ROOT, "%d,%s,%d,%d,%d,%.6f,%.6f,%d,%d,%d%n",
                            course.no(), course.area(), points.size(), i + 1, p.id(), p.lat(), p.lon(),
                            i + 1, lineRank[i], walkRank[i]);
                }
                done++;
            }
        }

        // 받아온 도보 거리 원본도 결과 폴더에 복사 (API를 다시 안 부르고 재계산할 수 있게)
        ExperimentSupport.copyInput("kakao-walk-cache.csv", runDir);

        String status = stoppedByLimit ? "진행 중 (오늘 호출 한도 도달, 내일 다시 실행)"
                : (done + skipped == courses.size() ? "완료" : "진행 중");
        String info = "실험 2: 직선 순서 vs 도보 순서 (카카오 도보 API)\n"
                + "마지막 실행: " + ExperimentSupport.now() + '\n'
                + "코드 커밋: " + ExperimentSupport.gitCommit() + '\n'
                + "시드: " + SEED + ", 반경: " + RADIUS_KM + "km, 여행지 수: " + MIN_SIZE + "~" + MAX_SIZE + '\n'
                + "계획: " + PLAN + '\n'
                + "상태: " + status + '\n'
                + "완료 코스: " + done + " / " + courses.size() + ", 제외(경로 없음): " + skipped + '\n'
                + "오늘 호출: " + walk.callsToday() + "건, 남은 호출: " + walk.remainingToday() + "건, 캐시: "
                + walk.cachedPairs() + "쌍\n";
        ExperimentSupport.write(runDir.resolve("run_info.txt"), info);
        ExperimentSupport.write(runDir.resolve("README.md"), README);
        System.out.print(info);
        System.out.println("결과 폴더: " + runDir);
    }

    static List<Course> makeCourses(List<Place> all, HaversineDistance line) {
        Random rnd = new Random(SEED);
        List<Course> courses = new ArrayList<>();
        for (Map.Entry<String, Integer> e : PLAN.entrySet()) {
            List<Place> area = all.stream().filter(p -> inArea(p, e.getKey())).toList();
            for (int c = 0; c < e.getValue(); c++) {
                int n = MIN_SIZE + c % (MAX_SIZE - MIN_SIZE + 1);      // 3,4,...,10,3,4,... 고르게
                List<Place> course = null;
                for (int tries = 0; course == null; tries++) {
                    if (tries > 10_000) {
                        throw new IllegalStateException(e.getKey() + "에서 " + n + "개짜리 코스를 만들 수 없습니다");
                    }
                    Place center = area.get(rnd.nextInt(area.size()));
                    List<Place> near = new ArrayList<>(area.stream()
                            .filter(p -> p.id() != center.id())
                            .filter(p -> line.distanceKm(center.point(), p.point()) <= RADIUS_KM)
                            .toList());
                    if (near.size() < n - 1) continue;          // 주변 여행지가 모자라면 다른 중심으로
                    Collections.shuffle(near, rnd);
                    course = new ArrayList<>();
                    course.add(center);                         // 중심 여행지가 출발지
                    course.addAll(near.subList(0, n - 1));
                }
                courses.add(new Course(courses.size() + 1, e.getKey(), course));
            }
        }
        return courses;
    }

    static boolean inArea(Place p, String area) {
        return switch (area) {
            case "서울" -> p.regionName().equals("서울특별시");
            case "경주" -> p.sigunguName().equals("경주시");
            case "제주" -> p.regionName().equals("제주특별자치도");
            default -> false;
        };
    }

    static final String README = """
            # 실험 2 원시 데이터 (직선 순서 vs 도보 순서)

            ## 파일
            - `walking_summary.csv` : 코스 1개 = 1줄
            - `walking_detail.csv` : 코스×여행지 1개 = 1줄 (좌표, 두 방식의 방문 순서)
            - `kakao-walk-cache.csv` : 카카오에서 받은 도보 거리 원본 (날짜, 출발->도착 좌표, 미터 또는 실패 사유)
            - `destinations.csv`, `run_info.txt` (진행 상태 포함)

            ## summary 열
            | 열 | 의미 |
            |---|---|
            | course_no, area, n | 코스 번호, 지역(서울/경주/제주), 여행지 수 |
            | line_order_walk_km | 직선거리로 정한 최적 순서로 실제로 걸은 거리 |
            | walk_order_walk_km | 도보 거리로 정한 최적 순서로 실제로 걸은 거리 (실제 최적) |
            | loss_pct | 직선 순서를 쓰면 몇 % 더 걷는지 |
            | same_order | 두 순서가 같은지 |
            | line_order_line_km | 직선 순서의 직선거리 합 |
            | walk_line_ratio | 같은 순서에서 실제 도보 거리 ÷ 직선거리 |

            ## detail 열
            | 열 | 의미 |
            |---|---|
            | position, input_order | 담은 순서에서 몇 번째 (첫 번째 = 중심 여행지 = 출발지) |
            | line_order / walk_order | 직선 기준 / 도보 기준 최적 순서에서 몇 번째로 방문하는지 |

            도보 거리는 출발→도착 방향마다 따로 조회했다(A→B와 B→A가 다를 수 있음). 최적 순서는 둘 다 Held-Karp로 구했다.
            """;
}
