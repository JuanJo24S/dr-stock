package com.example.dr.StockApi.Entity;

import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import lombok.*;

@Getter
@Setter

@Entity
@AllArgsConstructor
@NoArgsConstructor
public class Business {

    @Id
    private Integer id = 1;

    @NonNull
    private String businessName;

    @NonNull
    private String address;

    @NonNull
    private Integer phone;

    @NonNull
    private String city;

    @NonNull
    private String state;


}
