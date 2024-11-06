package com.example.dr.StockApi.Service;

import com.example.dr.StockApi.Entity.Product;
import com.example.dr.StockApi.Repository.ProductRepository;
import lombok.AllArgsConstructor;
import org.springframework.stereotype.Service;

import java.util.List;

@AllArgsConstructor
@Service
public class ProductService {

    private final ProductRepository productRepository;

    public Iterable<Product> findAll() {

        return productRepository.findAll();
    }

    public Product findById(Integer id){
        return productRepository.
                findById(id).
                orElse(null);
    }

    public Product createProduct(Product product){
        return productRepository.save(product);
    }

    public Product updateProduct(Integer id, Product form){
        Product productFromDb = findById(id);

        if (productFromDb == null) {
            throw new RuntimeException("Producto no encontrado");  // O maneja el error de otra manera
        }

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

    public void updateProductsBatch(List<Product> products) {
        for (Product updatedProduct : products) {
            Product existingProduct = findById(updatedProduct.getId());

            if (existingProduct != null) {
                existingProduct.setStockAmount(updatedProduct.getStockAmount());
                existingProduct.setName(updatedProduct.getName());
                existingProduct.setDescription(updatedProduct.getDescription());
                existingProduct.setPrice(updatedProduct.getPrice());
                existingProduct.setCategory(updatedProduct.getCategory());
                existingProduct.setProvider(updatedProduct.getProvider());

                productRepository.save(existingProduct); // Guarda cada producto actualizado
            }
        }
    }

}
