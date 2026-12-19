package com.sih.nivara.controller;

import com.sih.nivara.security.CurrentPatientProvider;
import com.sih.nivara.service.AlertService;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RestController;
import java.util.UUID;

@RestController
public class PatientHelpController {
    private final CurrentPatientProvider identity;
    private final AlertService alerts;

    public PatientHelpController(CurrentPatientProvider identity, AlertService alerts) {
        this.identity=identity;
        this.alerts=alerts;
    }

    public record HelpResponse(UUID alertUuid) {}

    @PostMapping("/api/me/help")
    public HelpResponse requestHelp() {
        return new HelpResponse(alerts.requestHelp(identity.requirePatient()));
    }
}
