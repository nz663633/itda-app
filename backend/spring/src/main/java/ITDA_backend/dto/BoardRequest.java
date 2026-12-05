package ITDA_backend.dto;

import java.time.LocalDate;

public class BoardRequest {
    public record Create(Integer courseId, String boardTitle,
                         String boardContext, LocalDate visitedAt) {}

    public record Update(String boardTitle, String boardContext, LocalDate visitedAt) {}

    // 사진 등록: 앱이 Firebase Storage에 올린 뒤 받은 주소만 보냄
    public record AddPhoto(String imageUrl) {}
}