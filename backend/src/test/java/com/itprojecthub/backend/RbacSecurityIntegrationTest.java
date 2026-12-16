package com.itprojecthub.backend;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.itprojecthub.backend.service.SeedDataService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import static org.hamcrest.Matchers.hasItem;
import static org.hamcrest.Matchers.hasSize;
import static org.hamcrest.Matchers.not;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
class RbacSecurityIntegrationTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private SeedDataService seedDataService;

    @BeforeEach
    void resetDatabase() {
        seedDataService.resetDemoData(null);
    }

    private String loginAndGetToken(String identifier, String password) throws Exception {
        String body = """
            {
              "identifier": "%s",
              "password": "%s"
            }
            """.formatted(identifier, password);

        MvcResult result = mockMvc.perform(post("/api/auth/login")
                .contentType(MediaType.APPLICATION_JSON)
                .content(body))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.token").isNotEmpty())
            .andReturn();

        JsonNode json = objectMapper.readTree(result.getResponse().getContentAsString());
        return json.get("token").asText();
    }

    @Test
    void unauthenticatedRequestsReturn401() throws Exception {
        mockMvc.perform(get("/api/users"))
            .andExpect(status().isUnauthorized())
            .andExpect(jsonPath("$.code").value("UNAUTHORIZED"));

        mockMvc.perform(get("/api/projects"))
            .andExpect(status().isUnauthorized())
            .andExpect(jsonPath("$.code").value("UNAUTHORIZED"));
    }

    @Test
    void employeeIsRejectedOnUserManagementAndProjectMutations() throws Exception {
        String employeeToken = loginAndGetToken("t.neumann@it-projecthub.de", "demo1234");

        // Spoofed X-Role header must NOT bypass server-side JWT role enforcement
        mockMvc.perform(get("/api/users")
                .header("Authorization", "Bearer " + employeeToken)
                .header("X-Role", "ADMIN"))
            .andExpect(status().isForbidden())
            .andExpect(jsonPath("$.code").value("FORBIDDEN"));

        mockMvc.perform(post("/api/users")
                .header("Authorization", "Bearer " + employeeToken)
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                    {
                      "tenantId": "tenant-nexum",
                      "fullName": "Unberechtigter Versuch",
                      "email": "unauthorized@it-projecthub.de",
                      "username": "unauth.user",
                      "password": "secret123",
                      "role": "EMPLOYEE",
                      "jobTitle": "Developer",
                      "active": true
                    }
                    """))
            .andExpect(status().isForbidden());

        mockMvc.perform(post("/api/projects")
                .header("Authorization", "Bearer " + employeeToken)
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                    {
                      "title": "Nicht erlaubtes Projekt",
                      "description": "Beschreibung",
                      "customerName": "Testkunde GmbH",
                      "memberIds": [],
                      "startDate": "2026-11-01",
                      "targetDate": "2027-01-31"
                    }
                    """))
            .andExpect(status().isForbidden());
    }

    @Test
    void employeeSeesOnlyAssignedProjectsAndCannotAccessUnassignedProjectTasks() throws Exception {
        // Tim Neumann (t.neumann) ist nur prj-zero-trust zugeordnet
        String employeeToken = loginAndGetToken("t.neumann@it-projecthub.de", "demo1234");

        mockMvc.perform(get("/api/projects")
                .header("Authorization", "Bearer " + employeeToken))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$", hasSize(1)))
            .andExpect(jsonPath("$[*].id", hasItem("prj-zero-trust")))
            .andExpect(jsonPath("$[*].id", not(hasItem("prj-erp-cloud"))));

        mockMvc.perform(get("/api/projects/prj-erp-cloud")
                .header("Authorization", "Bearer " + employeeToken))
            .andExpect(status().isForbidden());

        mockMvc.perform(get("/api/projects/prj-erp-cloud/tasks")
                .header("Authorization", "Bearer " + employeeToken))
            .andExpect(status().isForbidden());
    }

    @Test
    void adminCanManageUsersWithinOwnTenantAndCannotCrossTenants() throws Exception {
        String adminToken = loginAndGetToken("admin@it-projecthub.de", "demo1234");

        mockMvc.perform(get("/api/users")
                .header("Authorization", "Bearer " + adminToken))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$", hasSize(7)));

        // Cross-Tenant Versuch wird blockiert
        mockMvc.perform(post("/api/users")
                .header("Authorization", "Bearer " + adminToken)
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                    {
                      "tenantId": "tenant-alpencloud",
                      "fullName": "Fremdmandant Test",
                      "email": "cross@alpencloud.de",
                      "username": "cross.user",
                      "password": "secret123",
                      "role": "EMPLOYEE",
                      "jobTitle": "Consultant",
                      "active": true
                    }
                    """))
            .andExpect(status().isForbidden())
            .andExpect(jsonPath("$.code").value("CROSS_TENANT_FORBIDDEN"));

        // Neuen Benutzer im eigenen Mandanten anlegen, Rolle anpassen und deaktivieren
        MvcResult createResult = mockMvc.perform(post("/api/users")
                .header("Authorization", "Bearer " + adminToken)
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                    {
                      "tenantId": "tenant-nexum",
                      "fullName": "Lukas Hartmann",
                      "email": "l.hartmann@it-projecthub.de",
                      "username": "l.hartmann",
                      "password": "secret123",
                      "role": "EMPLOYEE",
                      "jobTitle": "Cloud Architect",
                      "active": true
                    }
                    """))
            .andExpect(status().isCreated())
            .andExpect(jsonPath("$.role").value("EMPLOYEE"))
            .andReturn();

        String createdUserId = objectMapper.readTree(createResult.getResponse().getContentAsString())
            .get("id")
            .asText();

        mockMvc.perform(put("/api/users/" + createdUserId)
                .header("Authorization", "Bearer " + adminToken)
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                    {
                      "tenantId": "tenant-nexum",
                      "fullName": "Lukas Hartmann",
                      "email": "l.hartmann@it-projecthub.de",
                      "username": "l.hartmann",
                      "role": "PROJECT_MANAGER",
                      "jobTitle": "Lead Cloud Architect",
                      "active": true
                    }
                    """))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.role").value("PROJECT_MANAGER"));

        mockMvc.perform(patch("/api/users/" + createdUserId + "/toggle-active")
                .header("Authorization", "Bearer " + adminToken))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.active").value(false));
    }
}
