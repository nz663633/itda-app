package ITDA_backend.route;

import java.util.Arrays;
import java.util.List;

/**
 * 코스 방문 순서 최적화 (Spring 없이 쓰는 순수 자바 클래스).
 *
 * 문제 설정
 *  - 0번 지점(코스의 첫 여행지)에서 출발하도록 고정한다.
 *  - 마지막 여행지에서 출발지로 돌아오지 않는 열린 경로(open path)로 푼다.
 *  - 입력은 거리표 d[i][j] (i→j 방향, 대칭이 아니어도 됨), 출력은 방문 순서(지점 번호 배열, 항상 0으로 시작).
 *
 * 제공 알고리즘
 *  - nearestNeighbor : 최근접 이웃 (초기 순서)
 *  - twoOpt          : 2-opt 개선 (구간 뒤집기)
 *  - optimize        : 최근접 이웃 + 2-opt (제안 방식)
 *  - bruteForce      : 전수 탐색 (비교용 최적해, 지점 11개 이하)
 *  - heldKarp        : Held-Karp 동적 계획법 (비교용 최적해, 지점 20개 이하)
 */
public final class RouteOptimizer {

    public static final int MAX_BRUTE_FORCE = 11;
    public static final int MAX_HELD_KARP = 20;   // 20개: dp 표 약 130MB, 1초 안팎
    private static final double EPS = 1e-9;

    private RouteOptimizer() {}

    // 순서대로 이동했을 때 총 거리 (돌아오는 구간 없음)
    public static double pathLength(int[] order, double[][] d) {
        double total = 0;
        for (int i = 0; i + 1 < order.length; i++) {
            total += d[order[i]][order[i + 1]];
        }
        return total;
    }

    // 지금 담긴 순서 그대로: [0, 1, 2, ..., n-1]
    public static int[] identity(int n) {
        int[] order = new int[n];
        for (int i = 0; i < n; i++) order[i] = i;
        return order;
    }

    // 최근접 이웃: 현재 위치에서 아직 안 간 곳 중 가장 가까운 곳으로 이동을 반복
    public static int[] nearestNeighbor(double[][] d) {
        int n = d.length;
        if (n == 0) return new int[0];
        int[] order = new int[n];
        boolean[] visited = new boolean[n];
        order[0] = 0;
        visited[0] = true;
        for (int step = 1; step < n; step++) {
            int cur = order[step - 1];
            int next = -1;
            for (int j = 0; j < n; j++) {
                if (!visited[j] && (next == -1 || d[cur][j] < d[cur][next])) next = j;
            }
            order[step] = next;
            visited[next] = true;
        }
        return order;
    }

    // 2-opt: 경로의 한 구간(i~k)을 뒤집었을 때 총 거리가 줄면 바꾼다. 더 이상 안 줄 때까지 반복
    // 출발점(0번 자리)은 움직이지 않는다.
    // 거리표가 비대칭일 수 있으므로(도보 거리), 양 끝 간선뿐 아니라 뒤집힌 구간 안쪽의 거리도 다시 계산해 비교한다
    public static int[] twoOpt(int[] initial, double[][] d) {
        int[] order = initial.clone();
        int n = order.length;
        boolean improved = true;
        while (improved) {
            improved = false;
            for (int i = 1; i < n - 1; i++) {
                for (int k = i + 1; k < n; k++) {
                    int a = order[i - 1], b = order[i], c = order[k];
                    double before = d[a][b];
                    double after = d[a][c];
                    if (k + 1 < n) {               // 마지막 지점까지 뒤집는 경우엔 뒤쪽 간선이 없음 (열린 경로)
                        int e = order[k + 1];
                        before += d[c][e];
                        after += d[b][e];
                    }
                    for (int t = i; t < k; t++) {  // 구간 안쪽: 원래 방향 vs 뒤집힌 방향
                        before += d[order[t]][order[t + 1]];
                        after += d[order[t + 1]][order[t]];
                    }
                    if (after < before - EPS) {
                        reverse(order, i, k);
                        improved = true;
                    }
                }
            }
        }
        return order;
    }

    // 제안 방식: 최근접 이웃으로 초기 순서를 만들고 2-opt로 개선
    public static int[] optimize(double[][] d) {
        return twoOpt(nearestNeighbor(d), d);
    }

    /**
     * 위경도 목록만 넣으면 최적 방문 순서를 돌려준다 (직선거리 기준, 제안 방식).
     * 예: points = [경복궁, 인사동, 광장시장] → [0, 2, 1] 이면 경복궁 → 광장시장 → 인사동
     * 0번(목록의 첫 지점)은 항상 출발지로 고정된다.
     */
    public static int[] optimizeOrder(List<GeoPoint> points) {
        return optimizeOrder(points, new HaversineDistance());
    }

    // 거리 계산 방법을 바꾸고 싶을 때 (예: 카카오 도보 거리)
    public static int[] optimizeOrder(List<GeoPoint> points, DistanceProvider provider) {
        return optimize(DistanceMatrix.of(points, provider));
    }

    // 전수 탐색: 출발점을 뺀 나머지의 모든 순서를 확인 (가지치기 포함). 지점 수 n이면 (n-1)!가지
    public static int[] bruteForce(double[][] d) {
        int n = d.length;
        if (n > MAX_BRUTE_FORCE) {
            throw new IllegalArgumentException("전수 탐색은 지점 " + MAX_BRUTE_FORCE + "개 이하만 가능합니다");
        }
        if (n <= 2) return identity(n);
        int[] cur = new int[n];
        boolean[] used = new boolean[n];
        cur[0] = 0;
        used[0] = true;
        BestPath best = new BestPath(n);
        search(1, 0.0, cur, used, d, best);
        return best.order;
    }

    private static void search(int depth, double length, int[] cur, boolean[] used, double[][] d, BestPath best) {
        if (length >= best.length) return;
        int n = d.length;
        if (depth == n) {
            best.length = length;
            best.order = cur.clone();
            return;
        }
        for (int j = 1; j < n; j++) {
            if (used[j]) continue;
            used[j] = true;
            cur[depth] = j;
            search(depth + 1, length + d[cur[depth - 1]][j], cur, used, d, best);
            used[j] = false;
        }
    }

    private static final class BestPath {
        double length = Double.POSITIVE_INFINITY;
        int[] order;
        BestPath(int n) { this.order = identity(n); }
    }

    /**
     * Held-Karp (동적 계획법): 최적해를 O(2^n · n^2)에 구한다.
     * dp[mask][j] = 0번에서 출발해 mask에 있는 지점들을 모두 방문하고 j에서 끝나는 최단 거리
     * (mask의 비트 j-1 = j번 지점 방문 여부, 0번은 항상 출발점이라 mask에 넣지 않음)
     * (mask = 방문한 지점 집합 S를 비트로 나타낸 값)
     */
    public static int[] heldKarp(double[][] d) {
        int n = d.length;
        if (n > MAX_HELD_KARP) {
            throw new IllegalArgumentException("Held-Karp는 지점 " + MAX_HELD_KARP + "개 이하만 가능합니다");
        }
        if (n <= 2) return identity(n);

        int m = n - 1;                    // 출발점을 뺀 지점 수
        int full = (1 << m) - 1;
        double[][] dp = new double[1 << m][n];
        int[][] parent = new int[1 << m][n];
        for (double[] row : dp) Arrays.fill(row, Double.POSITIVE_INFINITY);

        for (int j = 1; j < n; j++) {     // 0번 → j번으로 바로 가는 경우
            dp[1 << (j - 1)][j] = d[0][j];
            parent[1 << (j - 1)][j] = 0;
        }
        for (int mask = 1; mask <= full; mask++) {
            for (int j = 1; j < n; j++) {
                int bitJ = 1 << (j - 1);
                if ((mask & bitJ) == 0 || dp[mask][j] == Double.POSITIVE_INFINITY) continue;
                for (int k = 1; k < n; k++) {               // j 다음에 k로 이동
                    int bitK = 1 << (k - 1);
                    if ((mask & bitK) != 0) continue;
                    int next = mask | bitK;
                    double cand = dp[mask][j] + d[j][k];
                    if (cand < dp[next][k]) {
                        dp[next][k] = cand;
                        parent[next][k] = j;
                    }
                }
            }
        }

        int last = 1;                     // 모두 방문했을 때 가장 짧게 끝나는 지점 (돌아오지 않으므로 그대로 비교)
        for (int j = 2; j < n; j++) {
            if (dp[full][j] < dp[full][last]) last = j;
        }

        int[] order = new int[n];         // 끝에서부터 거꾸로 따라가며 순서 복원
        int mask = full, cur = last;
        for (int pos = n - 1; pos >= 1; pos--) {
            order[pos] = cur;
            int prev = parent[mask][cur];
            mask &= ~(1 << (cur - 1));
            cur = prev;
        }
        order[0] = 0;
        return order;
    }

    private static void reverse(int[] arr, int i, int k) {
        while (i < k) {
            int t = arr[i];
            arr[i++] = arr[k];
            arr[k--] = t;
        }
    }
}
