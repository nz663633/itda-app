package ITDA_backend.controller;

import ITDA_backend.dto.DestinationResponse;
import ITDA_backend.service.DestinationService;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestAttribute;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/destinations")
@RequiredArgsConstructor
public class DestinationController {

    private final DestinationService destinationService;

    @GetMapping("/recommendations")
    public DestinationResponse.RecommendationResponse getRecommendations(
            @RequestAttribute("userId") Integer userId,
            @RequestParam(name = "region_id", required = false) Integer regionId,
            @RequestParam(name = "limit", defaultValue = "10") Integer limit) {
        return destinationService.getRecommendations(userId, regionId, limit);
    }

    @GetMapping("/{id}")
    public DestinationResponse.Detail getDetail(@PathVariable Integer id) {
        return destinationService.getDetail(id);
    }
}
