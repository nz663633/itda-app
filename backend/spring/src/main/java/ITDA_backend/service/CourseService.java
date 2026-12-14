package ITDA_backend.service;

import ITDA_backend.dto.CourseRequest;
import ITDA_backend.dto.CourseResponse;
import ITDA_backend.entity.Course;
import ITDA_backend.entity.CourseDestination;
import ITDA_backend.entity.Destination;
import ITDA_backend.repository.CourseDestinationRepository;
import ITDA_backend.repository.CourseRepository;
import ITDA_backend.repository.DestinationRepository;
import ITDA_backend.route.DistanceMatrix;
import ITDA_backend.route.DistanceProvider;
import ITDA_backend.route.GeoPoint;
import ITDA_backend.route.HaversineDistance;
import ITDA_backend.route.RouteOptimizer;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class CourseService {

    private final CourseRepository courseRepository;
    private final CourseDestinationRepository courseDestinationRepository;
    private final DestinationRepository destinationRepository;

    // 동선 최적화 거리 계산: 위경도 직선거리(하버사인)
    private static final DistanceProvider STRAIGHT_DISTANCE = new HaversineDistance();

    // 코스 생성
    @Transactional
    public CourseResponse.Create create(Integer userId, CourseRequest.Create request) {
        Course saved = courseRepository.save(new Course(userId, validTitle(request.courseTitle())));
        return CourseResponse.Create.from(saved);
    }

    // 내 코스 목록
    @Transactional(readOnly = true)
    public CourseResponse.ListResponse getMyCourses(Integer userId) {
        List<CourseResponse.ListItem> items = courseRepository.findByUserIdOrderByCourseIdDesc(userId)
                .stream()
                .map(course -> new CourseResponse.ListItem(
                        course.getCourseId(),
                        course.getCourseTitle(),
                        courseDestinationRepository.countByCourseId(course.getCourseId())))
                .toList();
        return new CourseResponse.ListResponse(items);
    }

    // 코스 상세
    @Transactional(readOnly = true)
    public CourseResponse.Detail getCourse(Integer userId, Integer courseId) {
        Course course = findMyCourse(userId, courseId);
        List<CourseDestination> courseDestinations =
                courseDestinationRepository.findByCourseIdOrderByVisitOrderAsc(courseId);

        // 여행지 이름을 한 번에 가져와서 id → Destination 으로 정리
        List<Integer> destinationIds = courseDestinations.stream()
                .map(CourseDestination::getDestinationId)
                .toList();
        Map<Integer, Destination> destinationMap = destinationRepository.findAllById(destinationIds)
                .stream()
                .collect(Collectors.toMap(Destination::getDestinationId, d -> d));

        List<CourseResponse.DestinationItem> items = courseDestinations.stream()
                .map(cd -> {
                    Destination d = destinationMap.get(cd.getDestinationId());
                    return new CourseResponse.DestinationItem(
                            cd.getDestinationId(),
                            d.getDestinationName(),
                            cd.getVisitOrder(),
                            d.getLatitude(),
                            d.getLongitude());
                })
                .toList();

        return new CourseResponse.Detail(course.getCourseId(), course.getCourseTitle(), items);
    }

    // 코스 제목 수정
    @Transactional
    public CourseResponse.Update updateTitle(Integer userId, Integer courseId, CourseRequest.Update request) {
        Course course = findMyCourse(userId, courseId);
        course.changeTitle(validTitle(request.courseTitle()));
        return new CourseResponse.Update(course.getCourseId(), course.getCourseTitle());
    }

    // 코스에 여행지 추가 (맨 뒤 순서)
    @Transactional
    public CourseResponse.AddDestination addDestination(Integer userId, Integer courseId,
                                                        CourseRequest.AddDestination request) {
        findMyCourse(userId, courseId);

        Integer destinationId = request.destinationId();
        if (destinationId == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "여행지를 선택해주세요");
        }
        if (!destinationRepository.existsById(destinationId)) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "여행지를 찾을 수 없습니다");
        }
        if (courseDestinationRepository.existsByCourseIdAndDestinationId(courseId, destinationId)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "이미 코스에 있는 여행지입니다");
        }

        int nextOrder = courseDestinationRepository.findMaxVisitOrder(courseId) + 1;
        courseDestinationRepository.save(new CourseDestination(courseId, destinationId, nextOrder));
        return new CourseResponse.AddDestination(courseId, destinationId, nextOrder);
    }

    // 코스 내 순서 변경
    @Transactional
    public void reorder(Integer userId, Integer courseId, CourseRequest.Reorder request) {
        findMyCourse(userId, courseId);

        List<Integer> newOrder = request.destinationIds();
        List<CourseDestination> current = courseDestinationRepository.findByCourseIdOrderByVisitOrderAsc(courseId);
        Set<Integer> currentIds = current.stream()
                .map(CourseDestination::getDestinationId)
                .collect(Collectors.toSet());

        // 개수가 같고, 들어있는 여행지가 똑같아야 함 (빠짐·추가·중복 X)
        if (newOrder == null || newOrder.size() != current.size()
                || !currentIds.equals(new HashSet<>(newOrder))) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "코스의 여행지 목록과 일치하지 않습니다");
        }

        Map<Integer, CourseDestination> byId = current.stream()
                .collect(Collectors.toMap(CourseDestination::getDestinationId, cd -> cd));
        for (int i = 0; i < newOrder.size(); i++) {
            byId.get(newOrder.get(i)).changeVisitOrder(i + 1);
        }
    }

    // 동선 최적화 (첫 여행지 출발 고정, 돌아오지 않는 경로). 결과만 돌려주고 저장은 하지 않음
    @Transactional(readOnly = true)
    public CourseResponse.Optimize optimize(Integer userId, Integer courseId) {
        findMyCourse(userId, courseId);

        List<CourseDestination> current = courseDestinationRepository.findByCourseIdOrderByVisitOrderAsc(courseId);
        if (current.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "코스에 여행지가 없습니다");
        }

        List<Integer> currentIds = current.stream().map(CourseDestination::getDestinationId).toList();
        Map<Integer, Destination> destinationMap = destinationRepository.findAllById(currentIds).stream()
                .collect(Collectors.toMap(Destination::getDestinationId, d -> d));

        // 지금 담긴 순서대로 좌표 목록 만들기 (0번 = 첫 여행지 = 출발점)
        List<Destination> ordered = currentIds.stream().map(destinationMap::get).toList();
        List<GeoPoint> points = new ArrayList<>();
        for (Destination d : ordered) {
            if (!hasValidLocation(d)) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                        "위치 정보가 없는 여행지가 있어 동선을 계산할 수 없습니다: " + d.getDestinationName());
            }
            points.add(new GeoPoint(d.getLatitude(), d.getLongitude()));
        }

        double[][] dist = DistanceMatrix.of(points, STRAIGHT_DISTANCE);
        int[] before = RouteOptimizer.identity(points.size());

        // 제안 방식(최근접 이웃 + 2-opt)과, 지금 순서에서 2-opt만 한 결과 중 더 짧은 쪽
        // → 최적화 후 거리가 지금보다 길어지는 일이 없도록
        int[] proposed = RouteOptimizer.optimize(dist);
        int[] fromCurrent = RouteOptimizer.twoOpt(before, dist);
        int[] best = RouteOptimizer.pathLength(proposed, dist) <= RouteOptimizer.pathLength(fromCurrent, dist)
                ? proposed : fromCurrent;

        List<Integer> newIds = new ArrayList<>();
        List<CourseResponse.OptimizedDestination> items = new ArrayList<>();
        for (int i = 0; i < best.length; i++) {
            Destination d = ordered.get(best[i]);
            newIds.add(d.getDestinationId());
            items.add(new CourseResponse.OptimizedDestination(
                    d.getDestinationId(), d.getDestinationName(), i + 1, d.getLatitude(), d.getLongitude()));
        }

        return new CourseResponse.Optimize(
                courseId,
                newIds,
                items,
                roundKm(RouteOptimizer.pathLength(before, dist)),
                roundKm(RouteOptimizer.pathLength(best, dist)),
                !newIds.equals(currentIds));
    }

    // 코스에서 여행지 제거
    @Transactional
    public void removeDestination(Integer userId, Integer courseId, Integer destinationId) {
        findMyCourse(userId, courseId);

        CourseDestination target = courseDestinationRepository
                .findByCourseIdAndDestinationId(courseId, destinationId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "코스에 없는 여행지입니다"));

        int removedOrder = target.getVisitOrder();
        courseDestinationRepository.delete(target);
        courseDestinationRepository.pullForward(courseId, removedOrder);
    }

    // 코스 삭제
    @Transactional
    public void delete(Integer userId, Integer courseId) {
        courseRepository.delete(findMyCourse(userId, courseId));
    }

    // ---- 공통 ----

    private Course findMyCourse(Integer userId, Integer courseId) {
        Course course = courseRepository.findById(courseId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "코스를 찾을 수 없습니다"));
        if (!course.getUserId().equals(userId)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "내 코스만 사용할 수 있습니다");
        }
        return course;
    }

    // 좌표가 비었거나 한국 범위를 벗어나면(예: 0,0) 위치 정보 없음으로 봄
    private boolean hasValidLocation(Destination d) {
        Double lat = d.getLatitude();
        Double lon = d.getLongitude();
        return lat != null && lon != null
                && lat >= 33.0 && lat <= 39.0
                && lon >= 124.0 && lon <= 132.0;
    }

    private double roundKm(double km) {
        return Math.round(km * 100) / 100.0;
    }

    private String validTitle(String title) {
        if (title == null || title.isBlank()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "코스 제목을 입력해주세요");
        }
        return title.trim();
    }
}