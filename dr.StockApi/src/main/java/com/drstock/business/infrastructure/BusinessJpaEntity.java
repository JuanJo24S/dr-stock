package com.drstock.business.infrastructure;

import com.drstock.business.domain.Business;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

/** Ficha única del negocio: siempre la fila con id 1. */
@Entity
@Table(name = "business")
class BusinessJpaEntity {

    static final int SINGLETON_ID = 1;

    @Id
    private Integer id;

    @Column(name = "business_name", nullable = false)
    private String name;

    @Column(nullable = false)
    private String address;

    @Column(nullable = false)
    private String phone;

    @Column(nullable = false)
    private String city;

    @Column(nullable = false)
    private String state;

    protected BusinessJpaEntity() {
    }

    static BusinessJpaEntity from(Business business) {
        BusinessJpaEntity entity = new BusinessJpaEntity();
        entity.id = SINGLETON_ID;
        entity.name = business.name();
        entity.address = business.address();
        entity.phone = business.phone();
        entity.city = business.city();
        entity.state = business.state();
        return entity;
    }

    Business toDomain() {
        return new Business(name, address, phone, city, state);
    }
}
