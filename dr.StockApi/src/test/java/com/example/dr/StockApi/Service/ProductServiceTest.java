package com.example.dr.StockApi.Service;

import com.example.dr.StockApi.Entity.Product;
import com.example.dr.StockApi.Repository.ProductRepository;
import jakarta.persistence.EntityNotFoundException;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class ProductServiceTest {

    @Mock
    private ProductRepository productRepository;

    private ProductService productService;

    @org.junit.jupiter.api.BeforeEach
    void setUp() {
        productService = new ProductService(productRepository);
    }

    @Test
    void findByIdThrowsWhenProductDoesNotExist() {
        when(productRepository.findById(99)).thenReturn(Optional.empty());

        assertThrows(EntityNotFoundException.class, () -> productService.findById(99));
    }

    @Test
    void findByIdReturnsProductWhenItExists() {
        Product product = new Product("Mouse", "Mouse inalámbrico", 50, 10, "Accesorios", "Logitech");
        when(productRepository.findById(1)).thenReturn(Optional.of(product));

        Product result = productService.findById(1);

        assertEquals("Mouse", result.getName());
    }

    @Test
    void updateProductOverwritesFieldsAndSaves() {
        Product existing = new Product("Mouse", "Viejo", 50, 10, "Accesorios", "Logitech");
        Product form = new Product("Mouse Pro", "Nuevo", 80, 5, "Accesorios", "Razer");

        when(productRepository.findById(1)).thenReturn(Optional.of(existing));
        when(productRepository.save(any(Product.class))).thenAnswer(invocation -> invocation.getArgument(0));

        Product result = productService.updateProduct(1, form);

        assertEquals("Mouse Pro", result.getName());
        assertEquals(80, result.getPrice());
        assertEquals("Razer", result.getProvider());
        verify(productRepository).save(existing);
    }

    @Test
    void deleteProductThrowsWhenProductDoesNotExist() {
        when(productRepository.findById(99)).thenReturn(Optional.empty());

        assertThrows(EntityNotFoundException.class, () -> productService.deleteProduct(99));
        verify(productRepository, never()).delete(any());
    }
}
