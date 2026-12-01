package ITDA_backend.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;

@Entity
@Table(name = "destination")
@Getter
@NoArgsConstructor
public class Destination {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Integer destinationId;
    private String destinationName;
    private Double latitude;
    private Double longitude;
    private String address;
    private String imageUrl;
    private String description;
    private Integer sigunguId;
}