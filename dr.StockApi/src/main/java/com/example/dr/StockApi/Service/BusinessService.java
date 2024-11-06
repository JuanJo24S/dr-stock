package com.example.dr.StockApi.Service;

import com.example.dr.StockApi.Entity.Business;
import com.example.dr.StockApi.Repository.BusinessRepository;
import lombok.AllArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Optional;

@Service
@AllArgsConstructor
public class BusinessService {

    private BusinessRepository businessRepository;

    public Business getBusiness(){
        return businessRepository.findById(1).orElse(null);
    }

    @Transactional
    public Business createBusiness(Business business) {
        if (businessRepository.existsById(1)) {
            throw new UnsupportedOperationException("El negocio ya ha sido creado.");
        }
        business.setId(1);  // Fijamos el ID como 1
        return businessRepository.save(business);
    }

    @Transactional
    public Business updateBusiness(Business business) {
        if (!businessRepository.existsById(1)) {
            throw new IllegalStateException("El negocio no existe. Primero debes crearlo.");
        }
        business.setId(1);  // Asegura que el ID sea siempre 1
        return businessRepository.save(business);
    }
}
