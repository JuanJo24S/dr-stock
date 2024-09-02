package com.example.dr.StockApi;

import com.example.dr.StockApi.Entity.Account;
import com.example.dr.StockApi.Repository.AccountRepository;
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

	// Declarar el PasswordEncoder como un Bean
	@Bean
	public PasswordEncoder passwordEncoder() {
		return new BCryptPasswordEncoder();
	}

	@Bean
	CommandLineRunner runner(AccountRepository accountRepository) {
		return args -> {
			BCryptPasswordEncoder passwordEncoder = new BCryptPasswordEncoder();

			List<Account> accounts = Arrays.asList(
					new Account("juan", "Admin", passwordEncoder.encode("juan"), LocalDateTime.now()),
					new Account("Juan", "Admin", passwordEncoder.encode("AdminJuan123!"), LocalDateTime.now()),
					new Account("Carlos", "Admin", passwordEncoder.encode("SecureCarlos!456"), LocalDateTime.now()),
					new Account("Jose", "Admin", passwordEncoder.encode("Jose$Password78"), LocalDateTime.now()),
					new Account("Manuel", "Usuario", passwordEncoder.encode("UserManuel123!"), LocalDateTime.now()),
					new Account("Camilo", "Usuario", passwordEncoder.encode("Camilo@Secure45"), LocalDateTime.now())
			);

			accountRepository.saveAll(accounts);
		};
	}
}
