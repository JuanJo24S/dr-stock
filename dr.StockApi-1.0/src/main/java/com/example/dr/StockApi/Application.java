package com.example.dr.StockApi;

import com.example.dr.StockApi.Entity.Account;
import com.example.dr.StockApi.Repository.AccountRepository;
import org.springframework.boot.CommandLineRunner;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.context.annotation.Bean;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;

@SpringBootApplication
public class Application {

	public static void main(String[] args) {
		SpringApplication.run(Application.class, args);
	}

	@Bean
	CommandLineRunner runner(AccountRepository accountRepository){
		return new CommandLineRunner() {
			@Override
			public void run(String... args) throws Exception {
				List<Account> accounts = Arrays.asList(
						new Account("Juan", "Admin", "dsadasdsa", LocalDateTime.now()),
						new Account("Carlos", "Admin","dsadasdsa", LocalDateTime.now()),
						new Account("Jose", "Admin", "dsadasdsa", LocalDateTime.now()),
						new Account("Manuel", "Usuario", "dsadasdsa", LocalDateTime.now()),
						new Account("Camilo", "Usuario", "dsadasdsa", LocalDateTime.now())

				);
				accountRepository.saveAll(accounts);
			}
		};
	};
}
