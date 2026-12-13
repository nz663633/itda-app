package ITDA_backend.dto;

import java.util.List;

public class PreferenceResponse {

    public record Option(Integer optionId, String optionName) {}

    public record Category(Integer categoryId, String categoryName, List<Option> options) {}

    public record OptionsResponse(List<Category> categories) {}

    public record MyPreferences(List<Integer> optionIds) {}
}
