package com.example.dr.StockApi;

import com.example.dr.StockApi.Entity.Account;
import com.example.dr.StockApi.Entity.Product;
import com.example.dr.StockApi.Repository.AccountRepository;
import com.example.dr.StockApi.Repository.ProductRepository;
import org.springframework.boot.CommandLineRunner;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.context.annotation.Bean;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.time.LocalDateTime;
import java.util.Arrays;
import java.util.List;

@SpringBootApplication
public class Application {

	public static void main(String[] args) {
		SpringApplication.run(Application.class, args);
	}

					

	@Bean
	CommandLineRunner runner(AccountRepository accountRepository, ProductRepository productRepository) {
		return args -> {
			BCryptPasswordEncoder passwordEncoder = new BCryptPasswordEncoder();

			List<Account> accounts = Arrays.asList(
					new Account("juan", "Admin", passwordEncoder.encode("juan"), LocalDateTime.now()),
					new Account("Juan", "Admin", passwordEncoder.encode("AdminJuan123!"), LocalDateTime.now())
			);

			List<Product> products = Arrays.asList(

					new Product("Laptop X200", "High-performance laptop with 16GB RAM", 1200, 50, "Electronics", "TechCorp"),
					new Product("Wireless Headphones", "Noise-cancelling over-ear headphones", 200, 150, "Accessories", "SoundMax"),
					new Product("Wireless Headphones", "Noise-cancelling over-ear headphones", 200, 150, "Accessories", "SoundMax"),
					new Product("Wireless Headphones", "Noise-cancelling over-ear headphones", 200, 150, "Accessories", "SoundMax"),
					new Product("Wireless Headphones", "Noise-cancelling over-ear headphones", 200, 150, "Accessories", "SoundMax"),
					new Product("Wireless Headphones", "Noise-cancelling over-ear headphones", 200, 150, "Accessories", "SoundMax"),
					new Product("Wireless Headphones", "Noise-cancelling over-ear headphones", 200, 150, "Accessories", "SoundMax"),
					new Product("Wireless Headphones", "Noise-cancelling over-ear headphones", 200, 150, "Accessories", "SoundMax"),
					new Product("Wireless Headphones", "Noise-cancelling over-ear headphones", 200, 150, "Accessories", "SoundMax"),
					new Product("Wireless Headphones", "Noise-cancelling over-ear headphones", 200, 150, "Accessories", "SoundMax"),
					new Product("Laptop X200", "High-performance laptop with 16GB RAM", 1200, 50, "Electronics", "TechCorp"),
					new Product("Wireless Headphones", "Noise-cancelling over-ear headphones", 200, 150, "Accessories", "SoundMax"),
					new Product("Wireless Headphones", "Noise-cancelling over-ear headphones", 200, 150, "Accessories", "SoundMax"),
					new Product("Wireless Headphones", "Noise-cancelling over-ear headphones", 200, 150, "Accessories", "SoundMax"),
					new Product("Wireless Headphones", "Noise-cancelling over-ear headphones", 200, 150, "Accessories", "SoundMax"),
					new Product("Wireless Headphones", "Noise-cancelling over-ear headphones", 200, 150, "Accessories", "SoundMax"),
					new Product("Wireless Headphones", "Noise-cancelling over-ear headphones", 200, 150, "Accessories", "SoundMax"),
					new Product("Wireless Headphones", "Noise-cancelling over-ear headphones", 200, 150, "Accessories", "SoundMax"),
					new Product("Wireless Headphones", "Noise-cancelling over-ear headphones", 200, 150, "Accessories", "SoundMax"),
					new Product("Wireless Headphones", "Noise-cancelling over-ear headphones", 200, 150, "Accessories", "SoundMax"),
					new Product("Laptop X200", "High-performance laptop with 16GB RAM", 1200, 50, "Electronics", "TechCorp"),
					new Product("Wireless Headphones", "Noise-cancelling over-ear headphones", 200, 150, "Accessories", "SoundMax"),
					new Product("Wireless Headphones", "Noise-cancelling over-ear headphones", 200, 150, "Accessories", "SoundMax"),
					new Product("Wireless Headphones", "Noise-cancelling over-ear headphones", 200, 150, "Accessories", "SoundMax"),
					new Product("Wireless Headphones", "Noise-cancelling over-ear headphones", 200, 150, "Accessories", "SoundMax"),
					new Product("Wireless Headphones", "Noise-cancelling over-ear headphones", 200, 150, "Accessories", "SoundMax"),
					new Product("Wireless Headphones", "Noise-cancelling over-ear headphones", 200, 150, "Accessories", "SoundMax"),
					new Product("Wireless Headphones", "Noise-cancelling over-ear headphones", 200, 150, "Accessories", "SoundMax"),
					new Product("Wireless Headphones", "Noise-cancelling over-ear headphones", 200, 150, "Accessories", "SoundMax"),
					new Product("Wireless Headphones", "Noise-cancelling over-ear headphones", 200, 150, "Accessories", "SoundMax"),
					new Product("Laptop X200", "High-performance laptop with 16GB RAM", 1200, 50, "Electronics", "TechCorp"),
					new Product("Wireless Headphones", "Noise-cancelling over-ear headphones", 200, 150, "Accessories", "SoundMax"),
					new Product("Wireless Headphones", "Noise-cancelling over-ear headphones", 200, 150, "Accessories", "SoundMax"),
					new Product("Wireless Headphones", "Noise-cancelling over-ear headphones", 200, 150, "Accessories", "SoundMax"),
					new Product("Wireless Headphones", "Noise-cancelling over-ear headphones", 200, 150, "Accessories", "SoundMax"),
					new Product("Wireless Headphones", "Noise-cancelling over-ear headphones", 200, 150, "Accessories", "SoundMax"),
					new Product("Wireless Headphones", "Noise-cancelling over-ear headphones", 200, 150, "Accessories", "SoundMax"),
					new Product("Wireless Headphones", "Noise-cancelling over-ear headphones", 200, 150, "Accessories", "SoundMax"),
					new Product("Wireless Headphones", "Noise-cancelling over-ear headphones", 200, 150, "Accessories", "SoundMax"),
					new Product("Wireless Headphones", "Noise-cancelling over-ear headphones", 200, 150, "Accessories", "SoundMax"),
					new Product("Laptop X200", "High-performance laptop with 16GB RAM", 1200, 50, "Electronics", "TechCorp"),
					new Product("Wireless Headphones", "Noise-cancelling over-ear headphones", 200, 150, "Accessories", "SoundMax"),
					new Product("Wireless Headphones", "Noise-cancelling over-ear headphones", 200, 150, "Accessories", "SoundMax"),
					new Product("Wireless Headphones", "Noise-cancelling over-ear headphones", 200, 150, "Accessories", "SoundMax"),
					new Product("Wireless Headphones", "Noise-cancelling over-ear headphones", 200, 150, "Accessories", "SoundMax"),
					new Product("Wireless Headphones", "Noise-cancelling over-ear headphones", 200, 150, "Accessories", "SoundMax"),
					new Product("Wireless Headphones", "Noise-cancelling over-ear headphones", 200, 150, "Accessories", "SoundMax"),
					new Product("Wireless Headphones", "Noise-cancelling over-ear headphones", 200, 150, "Accessories", "SoundMax"),
					new Product("Wireless Headphones", "Noise-cancelling over-ear headphones", 200, 150, "Accessories", "SoundMax"),
					new Product("Wireless Headphones", "Noise-cancelling over-ear headphones", 200, 150, "Accessories", "SoundMax"),
					new Product("Laptop X200", "High-performance laptop with 16GB RAM", 1200, 50, "Electronics", "TechCorp"),
					new Product("Wireless Headphones", "Noise-cancelling over-ear headphones", 200, 150, "Accessories", "SoundMax"),
					new Product("Wireless Headphones", "Noise-cancelling over-ear headphones", 200, 150, "Accessories", "SoundMax"),
					new Product("Wireless Headphones", "Noise-cancelling over-ear headphones", 200, 150, "Accessories", "SoundMax"),
					new Product("Wireless Headphones", "Noise-cancelling over-ear headphones", 200, 150, "Accessories", "SoundMax"),
					new Product("Wireless Headphones", "Noise-cancelling over-ear headphones", 200, 150, "Accessories", "SoundMax"),
					new Product("Wireless Headphones", "Noise-cancelling over-ear headphones", 200, 150, "Accessories", "SoundMax"),
					new Product("Wireless Headphones", "Noise-cancelling over-ear headphones", 200, 150, "Accessories", "SoundMax"),
					new Product("Wireless Headphones", "Noise-cancelling over-ear headphones", 200, 150, "Accessories", "SoundMax"),
					new Product("Wireless Headphones", "Noise-cancelling over-ear headphones", 200, 150, "Accessories", "SoundMax"),
					new Product("Laptop X200", "High-performance laptop with 16GB RAM", 1200, 50, "Electronics", "TechCorp"),
					new Product("Wireless Headphones", "Noise-cancelling over-ear headphones", 200, 150, "Accessories", "SoundMax"),
					new Product("Wireless Headphones", "Noise-cancelling over-ear headphones", 200, 150, "Accessories", "SoundMax"),
					new Product("Wireless Headphones", "Noise-cancelling over-ear headphones", 200, 150, "Accessories", "SoundMax"),
					new Product("Wireless Headphones", "Noise-cancelling over-ear headphones", 200, 150, "Accessories", "SoundMax"),
					new Product("Wireless Headphones", "Noise-cancelling over-ear headphones", 200, 150, "Accessories", "SoundMax"),
					new Product("Wireless Headphones", "Noise-cancelling over-ear headphones", 200, 150, "Accessories", "SoundMax"),
					new Product("Wireless Headphones", "Noise-cancelling over-ear headphones", 200, 150, "Accessories", "SoundMax"),
					new Product("Wireless Headphones", "Noise-cancelling over-ear headphones", 200, 150, "Accessories", "SoundMax"),
					new Product("Wireless Headphones", "Noise-cancelling over-ear headphones", 200, 150, "Accessories", "SoundMax"),
					new Product("Laptop X200", "High-performance laptop with 16GB RAM", 1200, 50, "Electronics", "TechCorp"),
					new Product("Wireless Headphones", "Noise-cancelling over-ear headphones", 200, 150, "Accessories", "SoundMax"),
					new Product("Wireless Headphones", "Noise-cancelling over-ear headphones", 200, 150, "Accessories", "SoundMax"),
					new Product("Wireless Headphones", "Noise-cancelling over-ear headphones", 200, 150, "Accessories", "SoundMax"),
					new Product("Wireless Headphones", "Noise-cancelling over-ear headphones", 200, 150, "Accessories", "SoundMax"),
					new Product("Wireless Headphones", "Noise-cancelling over-ear headphones", 200, 150, "Accessories", "SoundMax"),
					new Product("Wireless Headphones", "Noise-cancelling over-ear headphones", 200, 150, "Accessories", "SoundMax"),
					new Product("Wireless Headphones", "Noise-cancelling over-ear headphones", 200, 150, "Accessories", "SoundMax"),
					new Product("Wireless Headphones", "Noise-cancelling over-ear headphones", 200, 150, "Accessories", "SoundMax"),
					new Product("Wireless Headphones", "Noise-cancelling over-ear headphones", 200, 150, "Accessories", "SoundMax"),
					new Product("Laptop X200", "High-performance laptop with 16GB RAM", 1200, 50, "Electronics", "TechCorp"),
					new Product("Wireless Headphones", "Noise-cancelling over-ear headphones", 200, 150, "Accessories", "SoundMax"),
					new Product("Wireless Headphones", "Noise-cancelling over-ear headphones", 200, 150, "Accessories", "SoundMax"),
					new Product("Wireless Headphones", "Noise-cancelling over-ear headphones", 200, 150, "Accessories", "SoundMax"),
					new Product("Wireless Headphones", "Noise-cancelling over-ear headphones", 200, 150, "Accessories", "SoundMax"),
					new Product("Wireless Headphones", "Noise-cancelling over-ear headphones", 200, 150, "Accessories", "SoundMax"),
					new Product("Wireless Headphones", "Noise-cancelling over-ear headphones", 200, 150, "Accessories", "SoundMax"),
					new Product("Wireless Headphones", "Noise-cancelling over-ear headphones", 200, 150, "Accessories", "SoundMax"),
					new Product("Wireless Headphones", "Noise-cancelling over-ear headphones", 200, 150, "Accessories", "SoundMax"),
					new Product("Wireless Headphones", "Noise-cancelling over-ear headphones", 200, 150, "Accessories", "SoundMax"),
					new Product("Laptop X200", "High-performance laptop with 16GB RAM", 1200, 50, "Electronics", "TechCorp"),
					new Product("Wireless Headphones", "Noise-cancelling over-ear headphones", 200, 150, "Accessories", "SoundMax"),
					new Product("Wireless Headphones", "Noise-cancelling over-ear headphones", 200, 150, "Accessories", "SoundMax"),
					new Product("Wireless Headphones", "Noise-cancelling over-ear headphones", 200, 150, "Accessories", "SoundMax"),
					new Product("Wireless Headphones", "Noise-cancelling over-ear headphones", 200, 150, "Accessories", "SoundMax"),
					new Product("Wireless Headphones", "Noise-cancelling over-ear headphones", 200, 150, "Accessories", "SoundMax"),
					new Product("Wireless Headphones", "Noise-cancelling over-ear headphones", 200, 150, "Accessories", "SoundMax"),
					new Product("Wireless Headphones", "Noise-cancelling over-ear headphones", 200, 150, "Accessories", "SoundMax"),
					new Product("Wireless Headphones", "Noise-cancelling over-ear headphones", 200, 150, "Accessories", "SoundMax"),
					new Product("Wireless Headphones", "Noise-cancelling over-ear headphones", 200, 150, "Accessories", "SoundMax"),
					new Product("Laptop X200", "High-performance laptop with 16GB RAM", 1200, 50, "Electronics", "TechCorp"),
					new Product("Wireless Headphones", "Noise-cancelling over-ear headphones", 200, 150, "Accessories", "SoundMax"),
					new Product("Wireless Headphones", "Noise-cancelling over-ear headphones", 200, 150, "Accessories", "SoundMax"),
					new Product("Wireless Headphones", "Noise-cancelling over-ear headphones", 200, 150, "Accessories", "SoundMax"),
					new Product("Wireless Headphones", "Noise-cancelling over-ear headphones", 200, 150, "Accessories", "SoundMax"),
					new Product("Wireless Headphones", "Noise-cancelling over-ear headphones", 200, 150, "Accessories", "SoundMax"),
					new Product("Wireless Headphones", "Noise-cancelling over-ear headphones", 200, 150, "Accessories", "SoundMax"),
					new Product("Wireless Headphones", "Noise-cancelling over-ear headphones", 200, 150, "Accessories", "SoundMax"),
					new Product("Wireless Headphones", "Noise-cancelling over-ear headphones", 200, 150, "Accessories", "SoundMax"),
					new Product("Wireless Headphones", "Noise-cancelling over-ear headphones", 200, 150, "Accessories", "SoundMax")


			);
			productRepository.saveAll(products);
			accountRepository.saveAll(accounts);
		};
	}
}
