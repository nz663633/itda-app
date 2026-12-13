package ITDA_backend.repository;

import ITDA_backend.entity.PreferenceCategory;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface PreferenceCategoryRepository extends JpaRepository<PreferenceCategory, Integer> {
    List<PreferenceCategory> findAllByOrderByCategoryIdAsc();
}
