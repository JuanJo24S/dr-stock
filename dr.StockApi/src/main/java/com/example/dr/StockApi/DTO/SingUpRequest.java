package com.example.dr.StockApi.DTO;


import lombok.*;

@Getter
@Setter
@RequiredArgsConstructor
@NoArgsConstructor

public class SingUpRequest {

    @NonNull
    private String userName;

    @NonNull
    private String password;


}
