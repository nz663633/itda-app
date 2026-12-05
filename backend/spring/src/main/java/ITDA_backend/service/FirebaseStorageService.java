package ITDA_backend.service;

import com.google.auth.oauth2.GoogleCredentials;
import com.google.auth.oauth2.ServiceAccountCredentials;
import com.google.cloud.storage.BlobId;
import com.google.cloud.storage.Storage;
import com.google.cloud.storage.StorageOptions;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.io.ByteArrayInputStream;
import java.net.URLDecoder;
import java.nio.charset.StandardCharsets;
import java.util.Base64;

/**
 * Firebase Storage 파일 삭제 담당.
 * - 키가 설정 안 된 환경(팀원 로컬 등)에서는 삭제를 건너뛰고 서버는 정상 실행됨
 * - 삭제가 실패해도 예외를 던지지 않고 로그만 남김 (DB 삭제는 이미 성공한 상태이기 때문)
 */
@Slf4j
@Service
public class FirebaseStorageService {

    private final Storage storage; // 설정이 없으면 null
    private final String bucket;

    public FirebaseStorageService(
            @Value("${firebase.service-account-base64:}") String serviceAccountBase64,
            @Value("${firebase.storage-bucket:}") String bucket) {
        this.bucket = bucket == null ? "" : bucket.trim();
        this.storage = createStorage(serviceAccountBase64, this.bucket);
    }

    private Storage createStorage(String serviceAccountBase64, String bucket) {
        if (serviceAccountBase64 == null || serviceAccountBase64.isBlank() || bucket.isBlank()) {
            log.warn("Firebase Storage 설정이 없어 사진 파일 삭제를 건너뜁니다 (DB 기록만 삭제됨)");
            return null;
        }
        try {
            byte[] json = Base64.getDecoder().decode(serviceAccountBase64.trim());
            GoogleCredentials credentials = GoogleCredentials.fromStream(new ByteArrayInputStream(json));
            StorageOptions.Builder builder = StorageOptions.newBuilder().setCredentials(credentials);
            if (credentials instanceof ServiceAccountCredentials sac && sac.getProjectId() != null) {
                builder.setProjectId(sac.getProjectId());
            }
            return builder.build().getService();
        } catch (Exception e) {
            log.error("Firebase Storage 초기화 실패 - 사진 파일 삭제를 건너뜁니다: {}", e.getClass().getSimpleName());
            return null;
        }
    }

    /** 다운로드 주소로 Storage 파일을 삭제. 실패해도 예외를 던지지 않음. */
    public void deleteByUrl(String imageUrl) {
        if (storage == null || imageUrl == null || imageUrl.isBlank()) {
            return;
        }
        try {
            String path = extractObjectPath(imageUrl);
            if (path == null) {
                log.warn("Firebase Storage 주소 형식이 아니라 파일 삭제를 건너뜁니다");
                return;
            }
            boolean deleted = storage.delete(BlobId.of(bucket, path));
            if (!deleted) {
                log.warn("Storage에 해당 파일이 없습니다: {}", path);
            }
        } catch (Exception e) {
            log.warn("Storage 파일 삭제 실패: {}", e.getMessage());
        }
    }

    // 예: https://firebasestorage.googleapis.com/v0/b/{버킷}/o/{인코딩된경로}?alt=media&token=...
    // 우리 버킷의 주소일 때만 경로를 꺼내고, 아니면 null (다른 버킷 파일은 건드리지 않음)
    private String extractObjectPath(String imageUrl) {
        String marker = "/v0/b/" + bucket + "/o/";
        int start = imageUrl.indexOf(marker);
        if (start < 0) {
            return null;
        }
        String rest = imageUrl.substring(start + marker.length());
        int query = rest.indexOf('?');
        String encoded = (query >= 0) ? rest.substring(0, query) : rest;
        if (encoded.isBlank()) {
            return null;
        }
        return URLDecoder.decode(encoded, StandardCharsets.UTF_8);
    }
}
