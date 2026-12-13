package ITDA_backend.dto;

import java.util.List;

public class DestinationResponse {

    public record RegionInfo(Integer regionId, String regionName) {}

    // 여행지 상세 (좌표는 지도 마커용이라 여기엔 안 넣음)
    public record Detail(Integer destinationId, String destinationName, RegionInfo region,
                         String address, String imageUrl, String description,
                         List<String> tags) {}

    // 추천 한 건 (좌표는 지도 마커용이라 뺌). matched_*는 내 취향과 겹친 정보
    public record RecommendationItem(Integer destinationId, String destinationName, RegionInfo region,
                                     String address, String imageUrl, String description,
                                     List<String> tags, Integer matchedCount,
                                     List<String> matchedOptions) {}

    public record RecommendationResponse(List<RecommendationItem> destinations) {}
}
