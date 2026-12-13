package ITDA_backend.route;

// 두 지점 사이 거리(km)를 구하는 방법. 하버사인(직선거리)이나 카카오 도보 거리로 바꿔 끼울 수 있게 인터페이스로 분리
public interface DistanceProvider {

    // a → b 방향의 거리(km)
    double distanceKm(GeoPoint a, GeoPoint b);

    // a→b와 b→a가 항상 같은지. true면 거리표를 만들 때 한 쌍당 한 번만 계산한다
    // (직선거리는 true, 카카오 도보는 방향마다 따로 조회하므로 false)
    default boolean symmetric() {
        return true;
    }
}
