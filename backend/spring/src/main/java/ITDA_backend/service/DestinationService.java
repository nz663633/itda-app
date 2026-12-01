package ITDA_backend.service;

import ITDA_backend.dto.DestinationResponse;
import ITDA_backend.entity.Destination;
import ITDA_backend.repository.DestinationRepository;
import ITDA_backend.repository.PreferenceOptionRepository;
import ITDA_backend.repository.RegionRepository;
import ITDA_backend.repository.SigunguRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
@RequiredArgsConstructor
public class DestinationService {

    private final DestinationRepository destinationRepository;
    private final SigunguRepository sigunguRepository;
    private final RegionRepository regionRepository;
    private final PreferenceOptionRepository preferenceOptionRepository;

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

    // destination → sigungu → region. 연결이 없으면 null
    private DestinationResponse.RegionInfo regionOf(Destination d) {
        if (d.getSigunguId() == null) return null;
        return sigunguRepository.findById(d.getSigunguId())
                .flatMap(s -> regionRepository.findById(s.getRegionId()))
                .map(r -> new DestinationResponse.RegionInfo(r.getRegionId(), r.getRegionShortName()))
                .orElse(null);
    }
}
