package com.example.dr.StockApi.Service;

import com.example.dr.StockApi.Entity.Product;
import com.example.dr.StockApi.Repository.ProductRepository;
import lombok.AllArgsConstructor;
import org.springframework.stereotype.Service;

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

    public Product findByName(String name){
        return productRepository.
                findByName(name).
                orElse(null);
    }

    public Product createProduct(Product product){
        product.setName(product.getName());
        product.setDescription(product.getDescription());
        product.setPrice(product.getPrice());
        product.setStockAmount(product.getStockAmount());
        product.setCategory(product.getCategory());
        product.setProvider(product.getProvider());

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

}
