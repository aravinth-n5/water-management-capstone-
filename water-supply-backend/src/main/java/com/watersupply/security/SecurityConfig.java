package com.watersupply.security;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.AuthenticationProvider;
import org.springframework.security.authentication.dao.DaoAuthenticationProvider;
import org.springframework.security.config.annotation.authentication.configuration.AuthenticationConfiguration;
import org.springframework.security.config.annotation.method.configuration.EnableMethodSecurity;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;
import java.util.Arrays;


@Configuration
@EnableMethodSecurity
public class SecurityConfig {

    private final JwtAuthenticationFilter jwtFilter;
    private final CustomUserDetailsService userDetailsService;

    public SecurityConfig(JwtAuthenticationFilter jwtFilter,
                          CustomUserDetailsService userDetailsService) {
        this.jwtFilter = jwtFilter;
        this.userDetailsService = userDetailsService;
    }

    @Bean
    public SecurityFilterChain securityFilterChain(HttpSecurity http) throws Exception {

        http.csrf(csrf -> csrf.disable())
            .cors(org.springframework.security.config.Customizer.withDefaults())
            .authorizeHttpRequests(auth -> auth

                // ✅ PUBLIC
                .requestMatchers("/api/auth/**", "/api/notifications/subscribe").permitAll()

                // ✅ ADMIN ONLY
                .requestMatchers("/api/admin/**", "/api/dashboard/**").hasRole("ADMIN")

                // ✅ granular method-based paths for ADMIN-only commands:
                // Zone creation / modifications
                .requestMatchers(HttpMethod.POST, "/api/zones/**").hasRole("ADMIN")
                .requestMatchers(HttpMethod.PUT, "/api/zones/**").hasRole("ADMIN")
                .requestMatchers(HttpMethod.DELETE, "/api/zones/**").hasRole("ADMIN")

                // Maintenance scheduling / modifications
                .requestMatchers(HttpMethod.POST, "/api/maintenance/**").hasRole("ADMIN")
                .requestMatchers(HttpMethod.PUT, "/api/maintenance/**").hasRole("ADMIN")
                .requestMatchers(HttpMethod.DELETE, "/api/maintenance/**").hasRole("ADMIN")

                // Leakage detection triggering
                .requestMatchers(HttpMethod.POST, "/api/leakages/detect").hasRole("ADMIN")
                
                // Bills generation
                .requestMatchers(HttpMethod.POST, "/api/bills").hasRole("ADMIN")
                .requestMatchers(HttpMethod.DELETE, "/api/bills/**").hasRole("ADMIN")

                // Consumer admin management
                .requestMatchers(HttpMethod.DELETE, "/api/consumers/**").hasRole("ADMIN")

                // Complaint state updates
                .requestMatchers(HttpMethod.PUT, "/api/complaints/*/status").hasRole("ADMIN")

                // ✅ USER ONLY
                .requestMatchers("/api/user/**").hasRole("USER")

                // ✅ BOTH (Authenticated) - viewing, self details, raising complaints, chatbot
                .requestMatchers("/api/zones/**", "/api/leakages/**", "/api/consumers/**", "/api/maintenance/**", "/api/bills/**", "/api/complaints/**", "/api/usage/**", "/api/predictions/**", "/api/chatbot/**").authenticated()

                .anyRequest().authenticated()
            )
            .sessionManagement(session ->
                session.sessionCreationPolicy(SessionCreationPolicy.STATELESS)
            )
            .authenticationProvider(authenticationProvider())
            .addFilterBefore(jwtFilter, UsernamePasswordAuthenticationFilter.class);

        return http.build();
    }

    @Bean
    public CorsConfigurationSource corsConfigurationSource() {
        CorsConfiguration configuration = new CorsConfiguration();
        configuration.setAllowedOrigins(Arrays.asList("http://localhost:3000", "http://127.0.0.1:3000", "http://localhost:5173"));
        configuration.setAllowedMethods(Arrays.asList("GET", "POST", "PUT", "DELETE", "OPTIONS", "PATCH"));
        configuration.setAllowedHeaders(Arrays.asList("Authorization", "Content-Type", "X-Requested-With", "Accept", "Origin", "Access-Control-Request-Method", "Access-Control-Request-Headers"));
        configuration.setAllowCredentials(true);
        configuration.setExposedHeaders(Arrays.asList("Authorization"));
        UrlBasedCorsConfigurationSource source = new UrlBasedCorsConfigurationSource();
        source.registerCorsConfiguration("/**", configuration);
        return source;
    }

    @Bean
    public AuthenticationProvider authenticationProvider() {
        DaoAuthenticationProvider provider = new DaoAuthenticationProvider();
        provider.setUserDetailsService(userDetailsService);
        provider.setPasswordEncoder(passwordEncoder());
        return provider;
    }

    @Bean
    public PasswordEncoder passwordEncoder() {
        return new BCryptPasswordEncoder();
    }

    @Bean
    public AuthenticationManager authenticationManager(
            AuthenticationConfiguration config) throws Exception {
        return config.getAuthenticationManager();
    }
}