package com.example.dr.StockApi.Entity;

import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDateTime;

// Getters and setters
@Getter
@Setter

@Entity // Represent a table in a database
@RequiredArgsConstructor // Constructor with args
@NoArgsConstructor // Empty constructor
@Table(name = "account") // Name of the table in the database
public class Account {

    // Declaration of variables

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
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
