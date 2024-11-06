    package com.example.dr.StockApi.Controller;

    import com.example.dr.StockApi.Entity.Business;
    import com.example.dr.StockApi.Service.BusinessService;
    import lombok.AllArgsConstructor;
    import org.springframework.http.HttpStatus;
    import org.springframework.http.ResponseEntity;
    import org.springframework.web.bind.annotation.*;

    import java.util.Optional;

    @CrossOrigin
    @RestController
    @RequestMapping("/api/business")
    public class BusinessController {

        private final BusinessService businessService;

        public BusinessController(BusinessService businessService) {
            this.businessService = businessService;
        }

        // Endpoint para obtener la información del negocio
        // Endpoint para obtener la información del negocio
        @GetMapping
        public ResponseEntity<Business> get() {
            Business business = businessService.getBusiness(); // Obtiene el negocio
            if (business == null) {
                return ResponseEntity.status(HttpStatus.NOT_FOUND).body(null); // Negocio no encontrado
            }
            return ResponseEntity.ok(business); // Retorna el negocio si existe
        }




        // Endpoint para crear el negocio (solo debe funcionar una vez)
        @PostMapping
        public ResponseEntity<Business> create(@RequestBody Business business) {
            try {
                Business nuevoBusiness = businessService.createBusiness(business);
                return ResponseEntity.status(HttpStatus.CREATED).body(nuevoBusiness);
            } catch (UnsupportedOperationException e) {
                return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(null);  // La empresa ya existe
            }
        }

        // Endpoint para actualizar el negocio existente
        @PutMapping
        public ResponseEntity<Business> update(@RequestBody Business business) {
            try {
                Business businessUpdate = businessService.updateBusiness(business);
                return ResponseEntity.ok(businessUpdate);
            } catch (IllegalStateException e) {
                return ResponseEntity.status(HttpStatus.NOT_FOUND).body(null);  // El negocio no existe para actualizarlo
            }
        }
    }
