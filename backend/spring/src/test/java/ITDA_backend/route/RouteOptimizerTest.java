package ITDA_backend.route;

import org.junit.jupiter.api.Test;

import java.util.ArrayList;
import java.util.List;
import java.util.Random;

import static org.junit.jupiter.api.Assertions.*;

class RouteOptimizerTest {

    private final HaversineDistance haversine = new HaversineDistance();

    @Test
    void 하버사인_서울시청_부산시청_약325km() {
        double km = haversine.distanceKm(new GeoPoint(37.5663, 126.9779), new GeoPoint(35.1796, 129.0756));
        assertEquals(325, km, 2);
    }

    @Test
    void HeldKarp와_전수탐색은_같은_최적거리_제안방식은_그보다_짧을수없음() {
        Random random = new Random(42);
        for (int n = 1; n <= 10; n++) {
            for (int t = 0; t < 50; t++) {
                double[][] d = DistanceMatrix.of(randomPoints(random, n), haversine);

                int[] proposed = RouteOptimizer.optimize(d);
                int[] brute = RouteOptimizer.bruteForce(d);
                int[] heldKarp = RouteOptimizer.heldKarp(d);

                assertValidOrder(proposed, n);
                assertValidOrder(brute, n);
                assertValidOrder(heldKarp, n);

                double best = RouteOptimizer.pathLength(brute, d);
                assertEquals(best, RouteOptimizer.pathLength(heldKarp, d), 1e-9);
                assertTrue(RouteOptimizer.pathLength(proposed, d) >= best - 1e-9);
                assertTrue(RouteOptimizer.pathLength(proposed, d)
                        <= RouteOptimizer.pathLength(RouteOptimizer.nearestNeighbor(d), d) + 1e-9);
            }
        }
    }

    @Test
    void 비대칭_거리표에서도_HeldKarp와_전수탐색이_같고_제안방식은_최근접이웃보다_나쁘지않음() {
        Random random = new Random(7);
        for (int n = 1; n <= 10; n++) {
            for (int t = 0; t < 50; t++) {
                double[][] d = DistanceMatrix.of(randomPoints(random, n), haversine);
                for (int i = 0; i < n; i++) {          // 도보처럼 방향마다 0~30% 다르게
                    for (int j = 0; j < n; j++) {
                        d[i][j] *= 1 + random.nextDouble() * 0.3;
                    }
                }

                int[] proposed = RouteOptimizer.optimize(d);
                int[] brute = RouteOptimizer.bruteForce(d);
                int[] heldKarp = RouteOptimizer.heldKarp(d);

                assertValidOrder(proposed, n);
                assertValidOrder(heldKarp, n);

                double best = RouteOptimizer.pathLength(brute, d);
                assertEquals(best, RouteOptimizer.pathLength(heldKarp, d), 1e-9);
                assertTrue(RouteOptimizer.pathLength(proposed, d) >= best - 1e-9);
                assertTrue(RouteOptimizer.pathLength(proposed, d)
                        <= RouteOptimizer.pathLength(RouteOptimizer.nearestNeighbor(d), d) + 1e-9);
            }
        }
    }

    // 항상 0번(첫 여행지)으로 시작하고, 모든 지점을 한 번씩만 방문
    private void assertValidOrder(int[] order, int n) {
        assertEquals(n, order.length);
        if (n > 0) assertEquals(0, order[0]);
        boolean[] seen = new boolean[n];
        for (int x : order) {
            assertFalse(seen[x]);
            seen[x] = true;
        }
    }

    private List<GeoPoint> randomPoints(Random random, int n) {
        List<GeoPoint> points = new ArrayList<>();
        for (int i = 0; i < n; i++) {
            points.add(new GeoPoint(37.4 + random.nextDouble() * 0.3, 126.8 + random.nextDouble() * 0.4));
        }
        return points;
    }
}
