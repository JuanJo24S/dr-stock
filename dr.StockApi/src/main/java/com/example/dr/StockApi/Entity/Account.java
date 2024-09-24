//Entity account class

package com.example.dr.StockApi.Entity;

import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import lombok.*;

import java.time.LocalDateTime;

//Getters and setters
@Getter
@Setter

@Entity //Represent a table in a database
@RequiredArgsConstructor //Represent a constructor with args
@NoArgsConstructor //Represent an empty constructor
public class Account {

    //Declaration of variables

    @Id //Represent a PK in a Db
    @GeneratedValue(strategy = GenerationType.AUTO) //Automatically generates an id
    private Integer id;

    @NonNull
    private String userName;

    @NonNull
    private String role;

    @NonNull
    private String password;

    @NonNull
    private LocalDateTime createdAt;
}
