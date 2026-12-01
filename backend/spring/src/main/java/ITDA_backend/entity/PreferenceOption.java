package ITDA_backend.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;

@Entity
@Table(name = "preference_option")
@Getter
@NoArgsConstructor
public class PreferenceOption {
    @Id
    private Integer optionId;
    private Integer categoryId;
    private String optionName;
}
