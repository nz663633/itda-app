package ITDA_backend.repository;

import ITDA_backend.entity.UserPreference;
import ITDA_backend.entity.UserPreferenceId;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;

public interface UserPreferenceRepository extends JpaRepository<UserPreference, UserPreferenceId> {

    List<UserPreference> findByUserIdOrderByOptionIdAsc(Integer userId);

    // 전체 교체용: 내 취향을 전부 지움
    @Modifying(flushAutomatically = true, clearAutomatically = true)
    @Query("DELETE FROM UserPreference up WHERE up.userId = :userId")
    void deleteByUserId(@Param("userId") Integer userId);
}
