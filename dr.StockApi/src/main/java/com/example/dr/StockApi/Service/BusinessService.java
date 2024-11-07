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

    public Business getBusiness() {
        return businessRepository.findById(1).orElse(null);
    }

    @Transactional
    public Business createBusiness(Business business) {
        // Solo permitimos crear el negocio si no existe
        if (businessRepository.existsById(1)) {
            throw new UnsupportedOperationException("El negocio ya ha sido creado.");
        }
        return businessRepository.save(business);  // No es necesario setId(1)
    }

    @Transactional
    public Business updateBusiness(Business business) {
        // Verificamos que el negocio ya exista
        if (!businessRepository.existsById(1)) {
            throw new IllegalStateException("El negocio no existe. Primero debes crearlo.");
        }
        return businessRepository.save(business);  // No es necesario setId(1)
    }
}
