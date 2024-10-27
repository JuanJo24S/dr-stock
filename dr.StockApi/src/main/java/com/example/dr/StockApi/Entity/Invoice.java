package com.example.dr.StockApi.Entity;

import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import lombok.*;

import java.time.LocalDateTime;

@Getter
@Setter

@Entity
@AllArgsConstructor
@NoArgsConstructor
public class Invoice {

    @Id
    @GeneratedValue(strategy = GenerationType.SEQUENCE)
    private Long id;

    @NonNull
    private String productName;

    @NonNull
    private Integer cant;

    @NonNull
    private Integer price;

    @NonNull
    private Integer total;

    @NonNull
    private LocalDateTime invoiceDate;
    


}
