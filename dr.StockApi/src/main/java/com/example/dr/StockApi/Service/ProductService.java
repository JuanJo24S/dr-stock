package com.example.dr.StockApi.Service;

import com.example.dr.StockApi.Controller.dto.ProductBatchItem;
import com.example.dr.StockApi.Entity.Product;
import com.example.dr.StockApi.Repository.ProductRepository;
import jakarta.persistence.EntityNotFoundException;
import lombok.AllArgsConstructor;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.Optional;

@AllArgsConstructor
@Service
public class ProductService {

    private final ProductRepository productRepository;

    public Iterable<Product> findAll() {
        return productRepository.findAll();
    }

    public Product findById(Integer id) {
        return productRepository.findById(id)
                .orElseThrow(() -> new EntityNotFoundException("Producto no encontrado: " + id));
    }

    public Product createProduct(Product product){
        return productRepository.save(product);
    }

    public Product updateProduct(Integer id, Product form){
        Product productFromDb = findById(id);

        productFromDb.setName(form.getName());
        productFromDb.setDescription(form.getDescription());
        productFromDb.setPrice(form.getPrice());
        productFromDb.setStockAmount(form.getStockAmount());
        productFromDb.setCategory(form.getCategory());
        productFromDb.setProvider(form.getProvider());

        return productRepository.save(productFromDb);
    }


    public void deleteProduct(Integer id) {
        Product productFromDb = findById(id);
        productRepository.delete(productFromDb);
    }

    public void updateProductsBatch(List<ProductBatchItem> products) {
        for (ProductBatchItem updatedProduct : products) {
            Optional<Product> existingProduct = productRepository.findById(updatedProduct.id());

            existingProduct.ifPresent(product -> {
                product.setStockAmount(updatedProduct.stockAmount());
                product.setName(updatedProduct.name());
                product.setDescription(updatedProduct.description());
                product.setPrice(updatedProduct.price());
                product.setCategory(updatedProduct.category());
                product.setProvider(updatedProduct.provider());

                productRepository.save(product);
            });
        }
    }

}
