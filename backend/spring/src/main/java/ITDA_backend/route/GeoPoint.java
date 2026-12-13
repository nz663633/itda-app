package ITDA_backend.route;

// 위도·경도 한 점. Spring 없이 쓰는 순수 자바 클래스 (실험 코드에서도 그대로 사용)
public record GeoPoint(double latitude, double longitude) {}
