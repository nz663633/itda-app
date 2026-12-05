package ITDA_backend.repository;

import ITDA_backend.entity.TravelBoardImage;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface TravelBoardImageRepository extends JpaRepository<TravelBoardImage, Integer> {

    List<TravelBoardImage> findByBoardIdOrderByImageIdAsc(Integer boardId);

    long countByBoardId(Integer boardId);

    Optional<TravelBoardImage> findByImageIdAndBoardId(Integer imageId, Integer boardId);
}
