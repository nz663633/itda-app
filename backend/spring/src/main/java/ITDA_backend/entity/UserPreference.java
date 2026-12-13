package ITDA_backend.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;

@Entity
@Table(name = "user_preference")
@IdClass(UserPreferenceId.class)
@Getter
@NoArgsConstructor
public class UserPreference {

    @Id
    private Integer userId;

    @Id
    private Integer optionId;

    public UserPreference(Integer userId, Integer optionId) {
        this.userId = userId;
        this.optionId = optionId;
    }
}
