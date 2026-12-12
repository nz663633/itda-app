package ITDA_backend.route;

/**
 * 카카오 도보 API가 실제로 되는지 한 번 확인하는 실행용 클래스 (자동 테스트 아님, 호출 2건 사용: 갈 때·올 때).
 * IntelliJ에서 main 옆 ▶ 실행. backend/spring/.env의 키를 쓰고, 캐시는 backend/spring에 생긴다.
 */
public class KakaoWalkingManualCheck {

    public static void main(String[] args) {
        KakaoWalkingDistance walk = KakaoWalkingDistance.fromEnv("kakao-walk-cache.csv");

        GeoPoint gyeongbokgung = new GeoPoint(37.579617, 126.976889);   // 경복궁
        GeoPoint gwanghwamun = new GeoPoint(37.571648, 126.976952);     // 광화문광장

        double goKm = walk.distanceKm(gyeongbokgung, gwanghwamun);     // 경복궁 → 광화문
        double backKm = walk.distanceKm(gwanghwamun, gyeongbokgung);   // 광화문 → 경복궁
        double straightKm = new HaversineDistance().distanceKm(gyeongbokgung, gwanghwamun);

        System.out.printf("도보 갈 때 %.3f km / 올 때 %.3f km / 직선 %.3f km%n", goKm, backKm, straightKm);
        System.out.printf("오늘 호출 %d건, 남은 호출 %d건, 캐시 %d쌍%n",
                walk.callsToday(), walk.remainingToday(), walk.cachedPairs());
    }
}
