package com.drstock;

import com.drstock.account.application.AccountService;
import com.drstock.account.application.AuthService;
import com.drstock.account.domain.Account;
import com.drstock.account.domain.Role;
import com.drstock.support.PostgresTestcontainer;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.jayway.jsonpath.JsonPath;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.annotation.Import;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.test.context.TestPropertySource;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;

import java.util.List;
import java.util.Map;
import java.util.UUID;

import static org.hamcrest.Matchers.containsString;
import static org.hamcrest.Matchers.hasItems;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.options;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/**
 * Recorre la API completa contra PostgreSQL real: migraciones, permisos, ventas y sesiones. Cada
 * prueba crea sus propias cuentas y productos para no depender del orden de ejecución.
 */
@SpringBootTest
@AutoConfigureMockMvc
@Import(PostgresTestcontainer.class)
@TestPropertySource(properties = {
        "app.security.jwt.secret=integration-tests-secret-with-enough-length-0123456789",
        "app.security.login-throttle.max-attempts=3",
        "app.security.cors.allowed-origins=http://localhost:4200"
})
class ApiIntegrationTest {

    private static final String FINAL_PASSWORD = "Definitiva-123"; // secret-scan:allow (dato de prueba)

    @Autowired
    private MockMvc mvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private AccountService accountService;

    @Autowired
    private AuthService authService;

    // --- Estado y seguridad general ------------------------------------------------------

    @Test
    void healthIsPublicAndReportsTheDatabase() throws Exception {
        mvc.perform(get("/api/health"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("online"))
                .andExpect(jsonPath("$.database").value("connected"))
                .andExpect(jsonPath("$.uptimeMs").isNumber())
                .andExpect(jsonPath("$.timestamp").isString())
                .andExpect(header().string("Content-Security-Policy", containsString("default-src 'none'")))
                .andExpect(header().string("X-Content-Type-Options", "nosniff"));
    }

    @Test
    void protectedEndpointsRequireAValidToken() throws Exception {
        mvc.perform(get("/api/products"))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.code").value("UNAUTHENTICATED"));
        mvc.perform(get("/api/products").header(HttpHeaders.AUTHORIZATION, "Bearer no-es-un-token"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void corsAllowsOnlyTheConfiguredOrigin() throws Exception {
        mvc.perform(options("/api/products")
                        .header(HttpHeaders.ORIGIN, "http://localhost:4200")
                        .header(HttpHeaders.ACCESS_CONTROL_REQUEST_METHOD, "GET"))
                .andExpect(status().isOk())
                .andExpect(header().string(HttpHeaders.ACCESS_CONTROL_ALLOW_ORIGIN, "http://localhost:4200"));
        mvc.perform(options("/api/products")
                        .header(HttpHeaders.ORIGIN, "https://sitio-ajeno.example")
                        .header(HttpHeaders.ACCESS_CONTROL_REQUEST_METHOD, "GET"))
                .andExpect(status().isForbidden());
    }

    // --- Sesión ---------------------------------------------------------------------------

    @Test
    void seededAdminMustChangeThePasswordBeforeUsingTheApp() throws Exception {
        String firstToken = token(mvc.perform(login("admin", "admin123"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.user.role").value("ADMIN"))
                .andExpect(jsonPath("$.user.mustChangePassword").value(true)));

        mvc.perform(get("/api/products").header(HttpHeaders.AUTHORIZATION, bearer(firstToken)))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.code").value("PASSWORD_CHANGE_REQUIRED"));
        mvc.perform(get("/api/auth/me").header(HttpHeaders.AUTHORIZATION, bearer(firstToken)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.username").value("admin"));

        String newToken = token(mvc.perform(put("/api/auth/password")
                        .header(HttpHeaders.AUTHORIZATION, bearer(firstToken))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json(Map.of("currentPassword", "admin123", "newPassword", FINAL_PASSWORD))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.user.mustChangePassword").value(false)));

        mvc.perform(get("/api/products").header(HttpHeaders.AUTHORIZATION, bearer(newToken)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].stockLevel").exists());
        // El token anterior quedó revocado con el cambio de contraseña.
        mvc.perform(get("/api/auth/me").header(HttpHeaders.AUTHORIZATION, bearer(firstToken)))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void wrongPasswordAndUnknownUserGetTheSameAnswer() throws Exception {
        for (String username : List.of("admin", "cuenta-que-no-existe")) {
            mvc.perform(login(username, "clave-incorrecta"))
                    .andExpect(status().isUnauthorized())
                    .andExpect(jsonPath("$.code").value("INVALID_CREDENTIALS"))
                    .andExpect(jsonPath("$.message").value("Usuario o contraseña incorrectos"));
        }
    }

    @Test
    void repeatedFailedLoginsAreThrottled() throws Exception {
        for (int i = 0; i < 3; i++) {
            mvc.perform(login("victima", "clave-incorrecta").with(fromIp("203.0.113.7")))
                    .andExpect(status().isUnauthorized());
        }

        mvc.perform(login("victima", "clave-incorrecta").with(fromIp("203.0.113.7")))
                .andExpect(status().isTooManyRequests())
                .andExpect(header().exists(HttpHeaders.RETRY_AFTER))
                .andExpect(jsonPath("$.code").value("TOO_MANY_ATTEMPTS"));
    }

    // --- Permisos -------------------------------------------------------------------------

    @Test
    void regularUsersCannotUseAdminOperations() throws Exception {
        String admin = sessionToken(Role.ADMIN);
        String user = sessionToken(Role.USER);
        int productId = createProduct(admin, "Producto protegido", 1_000, 5);

        mvc.perform(get("/api/users").header(HttpHeaders.AUTHORIZATION, bearer(user)))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.code").value("FORBIDDEN"));
        mvc.perform(delete("/api/products/" + productId).header(HttpHeaders.AUTHORIZATION, bearer(user)))
                .andExpect(status().isForbidden());
        mvc.perform(put("/api/business").header(HttpHeaders.AUTHORIZATION, bearer(user))
                        .contentType(MediaType.APPLICATION_JSON).content(json(business("Intento"))))
                .andExpect(status().isForbidden());

        mvc.perform(get("/api/products/" + productId).header(HttpHeaders.AUTHORIZATION, bearer(user)))
                .andExpect(status().isOk());
        mvc.perform(get("/api/business").header(HttpHeaders.AUTHORIZATION, bearer(user)))
                .andExpect(status().isOk());
    }

    @Test
    void adminCreatedUsersMustChangeTheirPassword() throws Exception {
        String admin = sessionToken(Role.ADMIN);
        String username = uniqueName("nuevo");

        mvc.perform(post("/api/users").header(HttpHeaders.AUTHORIZATION, bearer(admin))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json(Map.of("username", username, "role", "USER", "password", "Temporal-123"))))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.mustChangePassword").value(true));

        mvc.perform(login(username, "Temporal-123"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.user.mustChangePassword").value(true));
    }

    @Test
    void adminsCanEditTheBusiness() throws Exception {
        String admin = sessionToken(Role.ADMIN);

        mvc.perform(put("/api/business").header(HttpHeaders.AUTHORIZATION, bearer(admin))
                        .contentType(MediaType.APPLICATION_JSON).content(json(business("Tienda Central"))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.name").value("Tienda Central"));
        mvc.perform(get("/api/business").header(HttpHeaders.AUTHORIZATION, bearer(admin)))
                .andExpect(jsonPath("$.name").value("Tienda Central"));
    }

    // --- Productos ------------------------------------------------------------------------

    @Test
    void productInputIsValidated() throws Exception {
        String admin = sessionToken(Role.ADMIN);

        mvc.perform(post("/api/products").header(HttpHeaders.AUTHORIZATION, bearer(admin))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json(Map.of("name", "", "price", -1, "stock", 1, "minStock", 0))))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("VALIDATION_ERROR"))
                .andExpect(jsonPath("$.fieldErrors[*].field", hasItems("name", "price")));
    }

    @Test
    void productLifecycle() throws Exception {
        String admin = sessionToken(Role.ADMIN);
        int id = createProduct(admin, "Monitor temporal", 650_000, 3);

        mvc.perform(put("/api/products/" + id).header(HttpHeaders.AUTHORIZATION, bearer(admin))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json(product("Monitor 27", 700_000, 0))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.name").value("Monitor 27"))
                .andExpect(jsonPath("$.stockLevel").value("OUT"));

        mvc.perform(delete("/api/products/" + id).header(HttpHeaders.AUTHORIZATION, bearer(admin)))
                .andExpect(status().isNoContent());
        mvc.perform(get("/api/products/" + id).header(HttpHeaders.AUTHORIZATION, bearer(admin)))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.code").value("NOT_FOUND"));
    }

    // --- Ventas ---------------------------------------------------------------------------

    @Test
    void saleDecrementsStockAndRejectsOverselling() throws Exception {
        String admin = sessionToken(Role.ADMIN);
        String seller = sessionToken(Role.USER);
        int productId = createProduct(admin, "Teclado venta", 180_000, 5);

        mvc.perform(sale(seller, null, Map.of(
                        "customer", Map.of("name", "Ana", "email", "ana@example.com"),
                        "items", List.of(item(productId, 1), item(productId, 1)))))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.total").value(360_000))
                .andExpect(jsonPath("$.items.length()").value(1))
                .andExpect(jsonPath("$.items[0].quantity").value(2))
                .andExpect(jsonPath("$.customer.name").value("Ana"));

        mvc.perform(get("/api/products/" + productId).header(HttpHeaders.AUTHORIZATION, bearer(admin)))
                .andExpect(jsonPath("$.stock").value(3));

        mvc.perform(sale(seller, null, Map.of("items", List.of(item(productId, 4)))))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("INSUFFICIENT_STOCK"))
                .andExpect(jsonPath("$.details.available").value(3));

        mvc.perform(get("/api/products/" + productId).header(HttpHeaders.AUTHORIZATION, bearer(admin)))
                .andExpect(jsonPath("$.stock").value(3));
    }

    @Test
    void retriedSaleWithTheSameKeyIsRecordedOnce() throws Exception {
        String admin = sessionToken(Role.ADMIN);
        String seller = sessionToken(Role.USER);
        int productId = createProduct(admin, "Mouse idempotente", 60_000, 5);
        String key = UUID.randomUUID().toString();
        Map<String, Object> body = Map.of("items", List.of(item(productId, 2)));

        int firstId = JsonPath.read(mvc.perform(sale(seller, key, body))
                .andExpect(status().isCreated()).andReturn().getResponse().getContentAsString(), "$.id");
        mvc.perform(sale(seller, key, body))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(firstId));

        mvc.perform(get("/api/products/" + productId).header(HttpHeaders.AUTHORIZATION, bearer(admin)))
                .andExpect(jsonPath("$.stock").value(3));
        mvc.perform(get("/api/sales/" + firstId).header(HttpHeaders.AUTHORIZATION, bearer(seller)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.total").value(120_000));
    }

    @Test
    void saleInputIsValidated() throws Exception {
        String seller = sessionToken(Role.USER);

        mvc.perform(sale(seller, null, Map.of("items", List.of())))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("VALIDATION_ERROR"));
        mvc.perform(sale(seller, null, Map.of(
                        "customer", Map.of("email", "no-es-correo"),
                        "items", List.of(item(1, 0)))))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.fieldErrors[*].field", hasItems("customer.email", "items[0].quantity")));
    }

    // --- Utilidades -----------------------------------------------------------------------

    /** Crea una cuenta lista para usar (ya con su contraseña definitiva) y devuelve su token. */
    private String sessionToken(Role role) {
        Account account = accountService.create(uniqueName(role.name().toLowerCase()), role, "Temporal-123");
        return authService.changeOwnPassword(account.id(), "Temporal-123", FINAL_PASSWORD).token().value();
    }

    private int createProduct(String adminToken, String name, int price, int stock) throws Exception {
        String body = mvc.perform(post("/api/products").header(HttpHeaders.AUTHORIZATION, bearer(adminToken))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json(product(name, price, stock))))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.stockLevel").exists())
                .andReturn().getResponse().getContentAsString();
        return JsonPath.read(body, "$.id");
    }

    private static Map<String, Object> product(String name, int price, int stock) {
        return Map.of("name", name, "price", price, "stock", stock, "minStock", 2, "category", "Pruebas");
    }

    private static Map<String, Object> business(String name) {
        return Map.of("name", name, "address", "Calle 1 # 2-3", "phone", "300 000 0000", "city", "Neiva",
                "state", "Huila");
    }

    private static Map<String, Object> item(int productId, int quantity) {
        return Map.of("productId", productId, "quantity", quantity);
    }

    private MockHttpServletRequestBuilder sale(String token, String idempotencyKey, Map<String, Object> body)
            throws Exception {
        MockHttpServletRequestBuilder request = post("/api/sales")
                .header(HttpHeaders.AUTHORIZATION, bearer(token))
                .contentType(MediaType.APPLICATION_JSON)
                .content(json(body));
        return idempotencyKey == null ? request : request.header("Idempotency-Key", idempotencyKey);
    }

    private MockHttpServletRequestBuilder login(String username, String password) throws Exception {
        return post("/api/auth/login").contentType(MediaType.APPLICATION_JSON)
                .content(json(Map.of("username", username, "password", password)));
    }

    private static org.springframework.test.web.servlet.request.RequestPostProcessor fromIp(String ip) {
        return request -> {
            request.setRemoteAddr(ip);
            return request;
        };
    }

    private static String token(ResultActions result) throws Exception {
        MvcResult mvcResult = result.andReturn();
        return JsonPath.read(mvcResult.getResponse().getContentAsString(), "$.token");
    }

    private static String bearer(String token) {
        return "Bearer " + token;
    }

    private static String uniqueName(String prefix) {
        return prefix + "-" + UUID.randomUUID().toString().substring(0, 8);
    }

    private String json(Object value) throws Exception {
        return objectMapper.writeValueAsString(value);
    }
}
