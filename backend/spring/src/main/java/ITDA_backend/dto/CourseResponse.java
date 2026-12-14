package ITDA_backend.dto;

import ITDA_backend.entity.Course;

import java.util.List;

public class CourseResponse {

    public record Create(Integer courseId, String courseTitle) {
        public static Create from(Course course) {
            return new Create(course.getCourseId(), course.getCourseTitle());
        }
    }

    public record ListItem(Integer courseId, String courseTitle, Long destinationCount) {}

    public record ListResponse(List<ListItem> courses) {}

    public record DestinationItem(Integer destinationId, String destinationName, Integer visitOrder,
                                  Double latitude, Double longitude) {}

    public record Detail(Integer courseId, String courseTitle, List<DestinationItem> destinations) {}

    public record Update(Integer courseId, String courseTitle) {}

    public record AddDestination(Integer courseId, Integer destinationId, Integer visitOrder) {}

    // 동선 최적화 결과 (저장은 하지 않음. 앱이 확인 후 destination_ids로 순서 변경 API 호출)
    public record OptimizedDestination(Integer destinationId, String destinationName, Integer visitOrder,
                                       Double latitude, Double longitude) {}

    public record Optimize(Integer courseId,
                           List<Integer> destinationIds,
                           List<OptimizedDestination> destinations,
                           Double beforeDistanceKm,
                           Double afterDistanceKm,
                           Boolean changed) {}
}