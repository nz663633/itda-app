package ITDA_backend.repository;

import ITDA_backend.entity.Destination;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import java.util.Collection;
import java.util.List;

public interface DestinationRepository extends JpaRepository<Destination, Integer> {
    @Query(value = """
            SELECT d.* FROM destination d
            JOIN course_destination cd ON d.destination_id = cd.destination_id
            WHERE cd.course_id = :courseId
            ORDER BY cd.visit_order
            """, nativeQuery = true)
    List<Destination> findByCourseId(@Param("courseId") Integer courseId);

    // 추천 순위: 내 취향과 겹치는 태그가 많은 순. 개수가 같으면 무작위로 섞음(호출할 때마다 다른 여행지)
    // 결과 행 = [destination_id, matched_count]
    @Query(value = """
            SELECT dp.destination_id, COUNT(*) AS matched_count
            FROM destination_preference dp
            WHERE dp.option_id IN (:optionIds)
            GROUP BY dp.destination_id
            ORDER BY COUNT(*) DESC, RANDOM()
            LIMIT :size
            """, nativeQuery = true)
    List<Object[]> findRecommendations(@Param("optionIds") Collection<Integer> optionIds,
                                       @Param("size") int size);

    // 같은 순위인데 지역(region_id)으로 좁힌 버전. destination → sigungu → region
    @Query(value = """
            SELECT dp.destination_id, COUNT(*) AS matched_count
            FROM destination_preference dp
            JOIN destination d ON d.destination_id = dp.destination_id
            JOIN sigungu s ON s.sigungu_id = d.sigungu_id
            WHERE dp.option_id IN (:optionIds)
              AND s.region_id = :regionId
            GROUP BY dp.destination_id
            ORDER BY COUNT(*) DESC, RANDOM()
            LIMIT :size
            """, nativeQuery = true)
    List<Object[]> findRecommendationsByRegion(@Param("optionIds") Collection<Integer> optionIds,
                                               @Param("regionId") Integer regionId,
                                               @Param("size") int size);
}