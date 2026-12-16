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
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
class ProjectTaskWorkflowIntegrationTest {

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
        MvcResult result = mockMvc.perform(post("/api/auth/login")
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                    {
                      "identifier": "%s",
                      "password": "%s"
                    }
                    """.formatted(identifier, password)))
            .andExpect(status().isOk())
            .andReturn();

        JsonNode json = objectMapper.readTree(result.getResponse().getContentAsString());
        return json.get("token").asText();
    }

    @Test
    void projectManagerAndEmployeeCompleteFullProjectTaskAndArchiveLifecycle() throws Exception {
        String pmToken = loginAndGetToken("k.hoffmann@it-projecthub.de", "demo1234");
        String empToken = loginAndGetToken("t.neumann@it-projecthub.de", "demo1234");

        // 1. Projektleitung legt neues Projekt an
        MvcResult createProjectResult = mockMvc.perform(post("/api/projects")
                .header("Authorization", "Bearer " + pmToken)
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                    {
                      "title": "API-Monitoring & Telemetrie Plattform",
                      "description": "Zentrales OpenTelemetry-Tracing für Microservices",
                      "customerName": "Bergmann Industrie GmbH",
                      "memberIds": ["usr-emp-1"],
                      "startDate": "2026-11-01",
                      "targetDate": "2027-04-30"
                    }
                    """))
            .andExpect(status().isCreated())
            .andExpect(jsonPath("$.status").value("AKTIV"))
            .andReturn();

        String projectId = objectMapper.readTree(createProjectResult.getResponse().getContentAsString())
            .get("id")
            .asText();

        // 2. Projektleitung weist weiteren Mitarbeiter (usr-emp-4 = Tim Neumann) zu
        mockMvc.perform(put("/api/projects/" + projectId + "/members")
                .header("Authorization", "Bearer " + pmToken)
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                    {
                      "memberIds": ["usr-emp-1", "usr-emp-4"]
                    }
                    """))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.memberIds", hasItem("usr-emp-4")));

        // 3. Zugeordneter Mitarbeiter legt Aufgabe an und wechselt Status OFFEN -> IN_BEARBEITUNG -> ERLEDIGT
        MvcResult createTaskResult = mockMvc.perform(post("/api/projects/" + projectId + "/tasks")
                .header("Authorization", "Bearer " + empToken)
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                    {
                      "projectId": "%s",
                      "title": "OpenTelemetry Collector konfigurieren",
                      "description": "Exporter für Prometheus und Jaeger einrichten",
                      "priority": "HOCH",
                      "status": "OFFEN",
                      "dueDate": "2027-01-15",
                      "assigneeId": "usr-emp-4"
                    }
                    """.formatted(projectId)))
            .andExpect(status().isCreated())
            .andExpect(jsonPath("$.status").value("OFFEN"))
            .andReturn();

        String taskId = objectMapper.readTree(createTaskResult.getResponse().getContentAsString())
            .get("id")
            .asText();

        mockMvc.perform(get("/api/projects/" + projectId + "/tasks")
                .header("Authorization", "Bearer " + empToken))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$[0].id").value(taskId));

        mockMvc.perform(patch("/api/tasks/" + taskId + "/status")
                .header("Authorization", "Bearer " + empToken)
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                    { "status": "IN_BEARBEITUNG" }
                    """))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.status").value("IN_BEARBEITUNG"));

        mockMvc.perform(patch("/api/tasks/" + taskId + "/status")
                .header("Authorization", "Bearer " + empToken)
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                    { "status": "ERLEDIGT" }
                    """))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.status").value("ERLEDIGT"));

        // 4. Projektleitung archiviert das Projekt -> danach 409 CONFLICT bei Schreibversuchen auf Aufgaben
        mockMvc.perform(patch("/api/projects/" + projectId + "/archive")
                .header("Authorization", "Bearer " + pmToken)
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                    { "archived": true }
                    """))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.archived").value(true))
            .andExpect(jsonPath("$.status").value("ARCHIVIERT"));

        mockMvc.perform(patch("/api/tasks/" + taskId + "/status")
                .header("Authorization", "Bearer " + empToken)
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                    { "status": "OFFEN" }
                    """))
            .andExpect(status().isConflict())
            .andExpect(jsonPath("$.code").value("PROJECT_ARCHIVED"));

        // 5. Demo-Reset stellt Ausgangszustand wieder her
        mockMvc.perform(post("/api/demo/reset")
                .header("Authorization", "Bearer " + pmToken))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.user.email").value("k.hoffmann@it-projecthub.de"));
    }
}
