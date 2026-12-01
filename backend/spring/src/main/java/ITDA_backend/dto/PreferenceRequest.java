package ITDA_backend.dto;

import java.util.List;

public class PreferenceRequest {
    public record Update(List<Integer> optionIds) {}
}
