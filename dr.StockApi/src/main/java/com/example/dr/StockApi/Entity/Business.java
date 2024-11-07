package com.example.dr.StockApi.Entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import lombok.*;

@Getter
@Setter

@Entity
@AllArgsConstructor
@NoArgsConstructor
@Table(name = "business")
public class Business {

    @Id
    @Column(name = "id")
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
