package ITDA_backend.controller;

import ITDA_backend.dto.PreferenceRequest;
import ITDA_backend.dto.PreferenceResponse;
import ITDA_backend.service.PreferenceService;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;

@RestController
@RequiredArgsConstructor
public class PreferenceController {

    private final PreferenceService preferenceService;

    @GetMapping("/api/preferences/options")
    public PreferenceResponse.OptionsResponse getOptions() {
        return preferenceService.getOptions();
    }

    @GetMapping("/api/users/me/preferences")
    public PreferenceResponse.MyPreferences getMyPreferences(@RequestAttribute("userId") Integer userId) {
        return preferenceService.getMyPreferences(userId);
    }

    @PutMapping("/api/users/me/preferences")
    public PreferenceResponse.MyPreferences updateMyPreferences(@RequestAttribute("userId") Integer userId,
                                                                @RequestBody PreferenceRequest.Update request) {
        return preferenceService.updateMyPreferences(userId, request);
    }
}
