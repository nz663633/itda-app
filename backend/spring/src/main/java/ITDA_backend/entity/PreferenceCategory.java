package ITDA_backend.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;

@Entity
@Table(name = "preference_category")
@Getter
@NoArgsConstructor
public class PreferenceCategory {
    @Id
    private Integer categoryId;
    private String categoryName;
}
