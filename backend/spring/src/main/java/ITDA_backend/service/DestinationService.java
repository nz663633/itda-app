package ITDA_backend.service;

import ITDA_backend.dto.DestinationResponse;
import ITDA_backend.entity.Destination;
import ITDA_backend.entity.Region;
import ITDA_backend.entity.Sigungu;
import ITDA_backend.entity.UserPreference;
import ITDA_backend.repository.DestinationRepository;
import ITDA_backend.repository.PreferenceOptionRepository;
import ITDA_backend.repository.RegionRepository;
import ITDA_backend.repository.SigunguRepository;
import ITDA_backend.repository.UserPreferenceRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.util.ArrayList;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Set;
import java.util.function.Function;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class DestinationService {

    private static final int DEFAULT_LIMIT = 10;
    private static final int MAX_LIMIT = 50;

    private final DestinationRepository destinationRepository;
    private final SigunguRepository sigunguRepository;
    private final RegionRepository regionRepository;
    private final PreferenceOptionRepository preferenceOptionRepository;
    private final UserPreferenceRepository userPreferenceRepository;

    @Transactional(readOnly = true)
    public DestinationResponse.Detail getDetail(Integer destinationId) {
        Destination d = destinationRepository.findById(destinationId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "여행지를 찾을 수 없습니다"));

        return new DestinationResponse.Detail(
                d.getDestinationId(),
                d.getDestinationName(),
                regionOf(d),
                d.getAddress(),
                d.getImageUrl(),
                d.getDescription(), // 지금은 전부 null (소개는 나중에 채움)
                preferenceOptionRepository.findNamesByDestinationId(destinationId));
    }

    // 내 취향과 겹치는 태그가 많은 여행지 순으로 추천 (지역은 선택)
    @Transactional(readOnly = true)
    public DestinationResponse.RecommendationResponse getRecommendations(Integer userId, Integer regionId, Integer limit) {
        List<Integer> myOptionIds = userPreferenceRepository.findByUserIdOrderByOptionIdAsc(userId).stream()
                .map(UserPreference::getOptionId)
                .toList();
        if (myOptionIds.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "저장된 취향이 없습니다. 먼저 취향을 저장해주세요");
        }

        int size = Math.min(Math.max(limit == null ? DEFAULT_LIMIT : limit, 1), MAX_LIMIT);

        // 1. 순위: [destination_id, matched_count]
        List<Object[]> ranked = (regionId == null)
                ? destinationRepository.findRecommendations(myOptionIds, size)
                : destinationRepository.findRecommendationsByRegion(myOptionIds, regionId, size);
        if (ranked.isEmpty()) {
            return new DestinationResponse.RecommendationResponse(List.of());
        }
        List<Integer> ids = ranked.stream().map(r -> ((Number) r[0]).intValue()).toList();

        // 2. 여행지 정보를 한 번에 가져오기
        Map<Integer, Destination> destinations = destinationRepository.findAllById(ids).stream()
                .collect(Collectors.toMap(Destination::getDestinationId, Function.identity()));

        // 3. 태그 전체 + 내 취향과 겹친 태그
        Set<Integer> mine = new HashSet<>(myOptionIds);
        Map<Integer, List<String>> tags = new HashMap<>();
        Map<Integer, List<String>> matched = new HashMap<>();
        for (Object[] row : preferenceOptionRepository.findTagsByDestinationIds(ids)) {
            Integer destinationId = ((Number) row[0]).intValue();
            Integer optionId = ((Number) row[1]).intValue();
            String optionName = (String) row[2];
            tags.computeIfAbsent(destinationId, k -> new ArrayList<>()).add(optionName);
            if (mine.contains(optionId)) {
                matched.computeIfAbsent(destinationId, k -> new ArrayList<>()).add(optionName);
            }
        }

        // 4. 지역: destination → sigungu → region
        Set<Integer> sigunguIds = destinations.values().stream()
                .map(Destination::getSigunguId)
                .filter(Objects::nonNull)
                .collect(Collectors.toSet());
        Map<Integer, Integer> regionIdBySigungu = sigunguRepository.findAllById(sigunguIds).stream()
                .collect(Collectors.toMap(Sigungu::getSigunguId, Sigungu::getRegionId));
        Map<Integer, Region> regions = regionRepository.findAllById(new HashSet<>(regionIdBySigungu.values())).stream()
                .collect(Collectors.toMap(Region::getRegionId, Function.identity()));

        // 5. 순위 순서대로 응답 만들기
        List<DestinationResponse.RecommendationItem> items = new ArrayList<>();
        for (Object[] row : ranked) {
            Integer destinationId = ((Number) row[0]).intValue();
            int matchedCount = ((Number) row[1]).intValue();
            Destination d = destinations.get(destinationId);
            if (d == null) continue;

            Region region = (d.getSigunguId() == null) ? null
                    : regions.get(regionIdBySigungu.get(d.getSigunguId()));
            DestinationResponse.RegionInfo regionInfo = (region == null) ? null
                    : new DestinationResponse.RegionInfo(region.getRegionId(), region.getRegionShortName());

            items.add(new DestinationResponse.RecommendationItem(
                    d.getDestinationId(),
                    d.getDestinationName(),
                    regionInfo,
                    d.getAddress(),
                    d.getImageUrl(),
                    d.getDescription(), // 지금은 전부 null
                    tags.getOrDefault(destinationId, List.of()),
                    matchedCount,
                    matched.getOrDefault(destinationId, List.of())));
        }
        return new DestinationResponse.RecommendationResponse(items);
    }

    // destination → sigungu → region. 연결이 없으면 null
    private DestinationResponse.RegionInfo regionOf(Destination d) {
        if (d.getSigunguId() == null) return null;
        return sigunguRepository.findById(d.getSigunguId())
                .flatMap(s -> regionRepository.findById(s.getRegionId()))
                .map(r -> new DestinationResponse.RegionInfo(r.getRegionId(), r.getRegionShortName()))
                .orElse(null);
    }
}
