package ITDA_backend.repository;

import ITDA_backend.entity.PreferenceOption;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Collection;
import java.util.List;

public interface PreferenceOptionRepository extends JpaRepository<PreferenceOption, Integer> {
    List<PreferenceOption> findAllByOrderByOptionIdAsc();

    // 여행지에 붙은 태그 이름들
    @Query(value = """
            SELECT o.option_name FROM destination_preference dp
            JOIN preference_option o ON o.option_id = dp.option_id
            WHERE dp.destination_id = :destinationId
            ORDER BY o.option_id
            """, nativeQuery = true)
    List<String> findNamesByDestinationId(@Param("destinationId") Integer destinationId);

    // 여러 여행지의 태그를 한 번에. 결과 행 = [destination_id, option_id, option_name]
    @Query(value = """
            SELECT dp.destination_id, dp.option_id, o.option_name
            FROM destination_preference dp
            JOIN preference_option o ON o.option_id = dp.option_id
            WHERE dp.destination_id IN (:destinationIds)
            ORDER BY dp.destination_id, o.option_id
            """, nativeQuery = true)
    List<Object[]> findTagsByDestinationIds(@Param("destinationIds") Collection<Integer> destinationIds);
}
