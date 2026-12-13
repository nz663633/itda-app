package ITDA_backend.route;

// 하버사인 공식: 위경도로 지구 위 두 점 사이의 직선(대원) 거리를 구한다
public class HaversineDistance implements DistanceProvider {

    private static final double EARTH_RADIUS_KM = 6371.0;

    @Override
    public double distanceKm(GeoPoint a, GeoPoint b) {
        double lat1 = Math.toRadians(a.latitude());
        double lat2 = Math.toRadians(b.latitude());
        double dLat = lat2 - lat1;
        double dLon = Math.toRadians(b.longitude() - a.longitude());

        double h = Math.sin(dLat / 2) * Math.sin(dLat / 2)
                + Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
        return 2 * EARTH_RADIUS_KM * Math.asin(Math.sqrt(Math.min(1.0, h)));
    }
}
