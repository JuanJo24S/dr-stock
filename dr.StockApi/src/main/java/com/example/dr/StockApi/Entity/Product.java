//Entity product class

package com.example.dr.StockApi.Entity;

import jakarta.persistence.*;
import lombok.*;

//Getters and setters
@Getter
@Setter

@Entity //Represent a table in a database
@RequiredArgsConstructor //Represent a constructor with args
@NoArgsConstructor //Represent an empty constructor
@Table(name = "product")
public class Product {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Integer id ;

    @NonNull
    private String name;

    @NonNull
    private String description;

    @NonNull
    private Integer price;

    @NonNull
    private Integer stockAmount;

    @NonNull
    private String category;

    @NonNull
    private String provider;




}
