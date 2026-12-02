package com.drstock.business.application;

import com.drstock.business.domain.Business;
import com.drstock.business.domain.BusinessRepository;
import com.drstock.shared.domain.NotFoundException;
import org.springframework.transaction.annotation.Transactional;

public class BusinessService {

    private final BusinessRepository repository;

    public BusinessService(BusinessRepository repository) {
        this.repository = repository;
    }

    @Transactional(readOnly = true)
    public Business get() {
        return repository.find()
                .orElseThrow(() -> new NotFoundException("Los datos del negocio aún no están configurados"));
    }

    /** Crea o reemplaza los datos: es una sola ficha, no hace falta distinguir alta de edición. */
    @Transactional
    public Business save(Business business) {
        return repository.save(business);
    }
}
