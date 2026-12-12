package ITDA_backend.experiment;

import ITDA_backend.route.GeoPoint;

import java.io.IOException;
import java.io.PrintWriter;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.StandardCopyOption;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.TimeUnit;

/**
 * 실험 1·2가 같이 쓰는 도구: 여행지 CSV 읽기, 결과 폴더 만들기, 실행 정보 기록.
 * 결과는 backend/spring/experiment_data/ 아래에 실행마다 새 폴더로 저장한다 (.gitignore로 커밋 제외).
 */
public final class ExperimentSupport {

    private ExperimentSupport() {}

    // destinations.csv 한 줄 = 여행지 하나
    public record Place(int id, double lat, double lon, int sigunguId, String sigunguName, String regionName) {
        public GeoPoint point() {
            return new GeoPoint(lat, lon);
        }
    }

    /**
     * 기준 폴더 = backend/spring.
     * IntelliJ에서 실행 폴더가 itda-app(맨 위)로 잡혀도 backend/spring을 찾아간다.
     */
    public static Path baseDir() {
        Path cwd = Path.of("").toAbsolutePath();
        Path spring = cwd.resolve("backend").resolve("spring");
        return Files.isDirectory(spring) ? spring : cwd;
    }

    // destinations.csv: destination_id,latitude,longitude,sigungu_id,sigungu_name,region_name (첫 줄은 헤더)
    public static List<Place> loadPlaces() throws IOException {
        Path file = baseDir().resolve("destinations.csv");
        if (!Files.exists(file)) {
            throw new IllegalStateException("destinations.csv가 없습니다: " + file + " (가이드 3장 SQL로 내보내 주세요)");
        }
        List<Place> list = new ArrayList<>();
        List<String> lines = Files.readAllLines(file, StandardCharsets.UTF_8);
        for (String line : lines.subList(1, lines.size())) {
            if (line.isBlank()) continue;   // 첫 줄(헤더)은 건너뜀
            String[] f = line.replace("\uFEFF", "").replace("\"", "").split(",");
            list.add(new Place(Integer.parseInt(f[0].trim()), Double.parseDouble(f[1].trim()),
                    Double.parseDouble(f[2].trim()), Integer.parseInt(f[3].trim()), f[4].trim(), f[5].trim()));
        }
        return list;
    }

    // experiment_data/2026-12-16_1530_시군구 처럼 실행 시각이 붙은 새 폴더 (예전 결과를 덮어쓰지 않음)
    public static Path newRunDir(String name) throws IOException {
        String stamp = LocalDateTime.now(ZoneId.of("Asia/Seoul")).format(DateTimeFormatter.ofPattern("yyyy-MM-dd_HHmm"));
        return makeDir(stamp + "_" + name);
    }

    // 이름이 고정된 폴더 (실험 2처럼 며칠에 걸쳐 같은 결과를 이어서 만들 때)
    public static Path fixedRunDir(String name) throws IOException {
        return makeDir(name);
    }

    private static Path makeDir(String name) throws IOException {
        Path dir = baseDir().resolve("experiment_data").resolve(name);
        Files.createDirectories(dir);
        return dir;
    }

    // 실험에 쓴 입력 파일을 결과 폴더에 그대로 복사 (나중에 DB가 바뀌어도 같은 입력으로 재현하려고)
    public static void copyInput(String fileName, Path runDir) throws IOException {
        Path src = baseDir().resolve(fileName);
        if (Files.exists(src)) {
            Files.copy(src, runDir.resolve(fileName), StandardCopyOption.REPLACE_EXISTING);
        }
    }

    public static String now() {
        return LocalDateTime.now(ZoneId.of("Asia/Seoul")).format(DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm:ss"));
    }

    // 지금 코드의 깃 커밋 번호 (어떤 코드로 돌린 결과인지 기록). 못 읽으면 unknown
    public static String gitCommit() {
        try {
            Process p = new ProcessBuilder("git", "rev-parse", "--short", "HEAD")
                    .directory(baseDir().toFile()).redirectErrorStream(true).start();
            String out = new String(p.getInputStream().readAllBytes(), StandardCharsets.UTF_8).trim();
            if (!p.waitFor(5, TimeUnit.SECONDS) || p.exitValue() != 0 || out.isEmpty()) return "unknown";
            return out;
        } catch (Exception e) {
            return "unknown";
        }
    }

    public static void write(Path file, String content) throws IOException {
        Files.writeString(file, content, StandardCharsets.UTF_8);
    }

    // 결과 CSV 쓰기. 맨 앞에 BOM을 넣어서 엑셀로 열어도 한글이 안 깨지게 함
    public static PrintWriter csvWriter(Path file) throws IOException {
        PrintWriter w = new PrintWriter(Files.newBufferedWriter(file, StandardCharsets.UTF_8));
        w.print('\uFEFF');
        return w;
    }

    // 순서 배열 [0, 2, 1] → 지점별 방문 번호 [1, 3, 2] (지점 i가 몇 번째로 방문되는지, 1부터)
    public static int[] visitRank(int[] order) {
        int[] rank = new int[order.length];
        for (int pos = 0; pos < order.length; pos++) {
            rank[order[pos]] = pos + 1;
        }
        return rank;
    }
}
