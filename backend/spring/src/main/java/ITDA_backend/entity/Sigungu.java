package ITDA_backend.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;

@Entity
@Table(name = "sigungu")
@Getter
@NoArgsConstructor
public class Sigungu {
    @Id
    private Integer sigunguId;
    private Integer regionId;
}
