package ITDA_backend.route;

import java.util.List;

// 모든 쌍의 거리를 미리 계산해 둔 표. d[i][j] = i번 지점 → j번 지점 거리(km)
// - 대칭 거리(직선거리): 한 쌍당 한 번만 계산해 양쪽에 같은 값을 넣는다
// - 비대칭 거리(카카오 도보): i→j와 j→i를 각각 따로 계산한다
public final class DistanceMatrix {

    private DistanceMatrix() {}

    public static double[][] of(List<GeoPoint> points, DistanceProvider provider) {
        int n = points.size();
        double[][] d = new double[n][n];
        if (provider.symmetric()) {
            for (int i = 0; i < n; i++) {
                for (int j = i + 1; j < n; j++) {
                    double km = provider.distanceKm(points.get(i), points.get(j));
                    d[i][j] = km;
                    d[j][i] = km;
                }
            }
        } else {
            for (int i = 0; i < n; i++) {
                for (int j = 0; j < n; j++) {
                    if (i != j) d[i][j] = provider.distanceKm(points.get(i), points.get(j));
                }
            }
        }
        return d;
    }
}
