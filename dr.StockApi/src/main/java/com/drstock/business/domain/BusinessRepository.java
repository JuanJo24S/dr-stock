package com.drstock.business.domain;

import java.util.Optional;

/** Puerto de persistencia de los datos del negocio. */
public interface BusinessRepository {

    Optional<Business> find();

    Business save(Business business);
}
