package ITDA_backend.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;

@Entity
@Table(name = "travel_board_image")
@Getter
@NoArgsConstructor
public class TravelBoardImage {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Integer imageId;

    private Integer boardId; // 보드가 삭제되면 사진 행도 같이 삭제됨 (DB CASCADE)

    private String imageUrl; // Firebase Storage에 올린 파일의 주소

    public TravelBoardImage(Integer boardId, String imageUrl) {
        this.boardId = boardId;
        this.imageUrl = imageUrl;
    }
}
