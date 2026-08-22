package com.example.dr.StockApi.Service;

import com.example.dr.StockApi.Entity.Business;
import com.example.dr.StockApi.Repository.BusinessRepository;
import jakarta.persistence.EntityNotFoundException;
import lombok.AllArgsConstructor;
import org.springframework.stereotype.Service;

@Service
@AllArgsConstructor
public class BusinessService {

    private static final Integer SINGLETON_ID = 1;

    private BusinessRepository businessRepository;

    public Business getBusiness() {
        return businessRepository.findById(SINGLETON_ID)
                .orElseThrow(() -> new EntityNotFoundException("El negocio aún no ha sido creado"));
    }

    public Business createBusiness(Business business) {
        if (businessRepository.existsById(SINGLETON_ID)) {
            throw new UnsupportedOperationException("El negocio ya ha sido creado.");
        }
        business.setId(SINGLETON_ID);
        return businessRepository.save(business);
    }

    public Business updateBusiness(Business business) {
        if (!businessRepository.existsById(SINGLETON_ID)) {
            throw new IllegalStateException("El negocio no existe. Primero debes crearlo.");
        }
        business.setId(SINGLETON_ID);
        return businessRepository.save(business);
    }
}
