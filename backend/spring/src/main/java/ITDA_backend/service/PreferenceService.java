package ITDA_backend.service;

import ITDA_backend.dto.PreferenceRequest;
import ITDA_backend.dto.PreferenceResponse;
import ITDA_backend.entity.PreferenceOption;
import ITDA_backend.entity.UserPreference;
import ITDA_backend.repository.PreferenceCategoryRepository;
import ITDA_backend.repository.PreferenceOptionRepository;
import ITDA_backend.repository.UserPreferenceRepository;
import ITDA_backend.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class PreferenceService {

    private final PreferenceCategoryRepository categoryRepository;
    private final PreferenceOptionRepository optionRepository;
    private final UserPreferenceRepository userPreferenceRepository;
    private final UserRepository userRepository;

    // 취향 질문 목록 (카테고리별 옵션). 옵션이 하나도 없는 카테고리는 뺌
    @Transactional(readOnly = true)
    public PreferenceResponse.OptionsResponse getOptions() {
        Map<Integer, List<PreferenceOption>> optionsByCategory = optionRepository.findAllByOrderByOptionIdAsc()
                .stream()
                .collect(Collectors.groupingBy(PreferenceOption::getCategoryId));

        List<PreferenceResponse.Category> categories = categoryRepository.findAllByOrderByCategoryIdAsc()
                .stream()
                .filter(c -> optionsByCategory.containsKey(c.getCategoryId()))
                .map(c -> new PreferenceResponse.Category(
                        c.getCategoryId(),
                        c.getCategoryName(),
                        optionsByCategory.get(c.getCategoryId()).stream()
                                .map(o -> new PreferenceResponse.Option(o.getOptionId(), o.getOptionName()))
                                .toList()))
                .toList();
        return new PreferenceResponse.OptionsResponse(categories);
    }

    // 내 취향 조회
    @Transactional(readOnly = true)
    public PreferenceResponse.MyPreferences getMyPreferences(Integer userId) {
        return new PreferenceResponse.MyPreferences(optionIdsOf(userId));
    }

    // 내 취향 저장 (전체 교체)
    @Transactional
    public PreferenceResponse.MyPreferences updateMyPreferences(Integer userId, PreferenceRequest.Update req) {
        if (req.optionIds() == null || req.optionIds().stream().anyMatch(Objects::isNull)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "option_ids를 보내주세요");
        }
        if (!userRepository.existsById(userId)) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "다시 로그인해주세요");
        }

        List<Integer> ids = req.optionIds().stream().distinct().toList();
        if (optionRepository.findAllById(ids).size() != ids.size()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "존재하지 않는 취향 옵션입니다");
        }

        userPreferenceRepository.deleteByUserId(userId);
        userPreferenceRepository.saveAll(
                ids.stream().map(id -> new UserPreference(userId, id)).toList());
        return new PreferenceResponse.MyPreferences(optionIdsOf(userId));
    }

    private List<Integer> optionIdsOf(Integer userId) {
        return userPreferenceRepository.findByUserIdOrderByOptionIdAsc(userId).stream()
                .map(UserPreference::getOptionId)
                .toList();
    }
}
