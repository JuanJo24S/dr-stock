package com.example.dr.StockApi.DTO;


import lombok.*;

import java.time.LocalDateTime;

@Getter
@Setter
@RequiredArgsConstructor
@NoArgsConstructor

public class SingUp {

    @NonNull
    private String userName;

    @NonNull
    private String password;


}
