package com.watersupply.water_supply_backend;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.boot.autoconfigure.domain.EntityScan;
import org.springframework.data.jpa.repository.config.EnableJpaRepositories;
import org.springframework.scheduling.annotation.EnableScheduling;

@SpringBootApplication(scanBasePackages = "com.watersupply")
@EnableJpaRepositories(basePackages = "com.watersupply.repository")
@EntityScan(basePackages = "com.watersupply.entity")
@EnableScheduling
public class WaterSupplyBackendApplication {

	public static void main(String[] args) {
		SpringApplication.run(WaterSupplyBackendApplication.class, args);
	}

}
