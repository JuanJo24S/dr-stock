package com.drstock.business.interfaces;

import com.drstock.business.application.BusinessService;
import com.drstock.business.domain.Business;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/** Datos del negocio. Leerlos es para cualquier sesión (van en el recibo); editarlos, solo ADMIN. */
@RestController
@RequestMapping("/api/business")
class BusinessController {

    private final BusinessService businessService;

    BusinessController(BusinessService businessService) {
        this.businessService = businessService;
    }

    @GetMapping
    BusinessPayload get() {
        return BusinessPayload.from(businessService.get());
    }

    @PutMapping
    BusinessPayload save(@Valid @RequestBody BusinessPayload request) {
        return BusinessPayload.from(businessService.save(request.toDomain()));
    }

    record BusinessPayload(
            @NotBlank(message = "El nombre es obligatorio") @Size(max = 120) String name,
            @NotBlank(message = "La dirección es obligatoria") @Size(max = 200) String address,
            @NotBlank(message = "El teléfono es obligatorio") @Size(max = 30) String phone,
            @NotBlank(message = "La ciudad es obligatoria") @Size(max = 80) String city,
            @NotBlank(message = "El departamento es obligatorio") @Size(max = 80) String state
    ) {
        static BusinessPayload from(Business business) {
            return new BusinessPayload(business.name(), business.address(), business.phone(), business.city(),
                    business.state());
        }

        Business toDomain() {
            return new Business(name, address, phone, city, state);
        }
    }
}
