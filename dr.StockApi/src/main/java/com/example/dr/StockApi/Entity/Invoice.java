package com.example.dr.StockApi.Entity;

import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDateTime;

@Getter
@Setter

@Entity
@AllArgsConstructor
@NoArgsConstructor
@Table(name = "invoice")
public class Invoice {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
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
