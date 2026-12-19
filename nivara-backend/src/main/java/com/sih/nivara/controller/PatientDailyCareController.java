package com.sih.nivara.controller;

import com.sih.nivara.dto.mapper.ReminderMapper;
import com.sih.nivara.dto.request.ReminderResponseRequest;
import com.sih.nivara.dto.response.ReminderOccurrenceResponse;
import com.sih.nivara.entity.ReminderOccurrence;
import com.sih.nivara.security.CurrentPatientProvider;
import com.sih.nivara.service.ReminderSchedule;
import com.sih.nivara.service.ReminderService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/me/daily-care")
@Transactional
public class PatientDailyCareController {
    private final CurrentPatientProvider identity;
    private final ReminderService reminders;

    public PatientDailyCareController(CurrentPatientProvider identity, ReminderService reminders) {
        this.identity = identity;
        this.reminders = reminders;
    }

    private List<ReminderOccurrence> today(Instant now) {
        var patient = identity.requirePatient();
        return reminders.dailyCare(patient, ReminderSchedule.localDate(patient, now)).stream()
                .filter(o -> o.getReminder().isActive() && o.getReminder().getDeletedAt() == null)
                .toList();
    }

    @GetMapping
    public List<ReminderOccurrenceResponse> list() {
        return today(Instant.now()).stream().map(ReminderMapper::toOccurrenceResponse).toList();
    }

    @PostMapping("/{uuid}/respond")
    public ReminderOccurrenceResponse answer(@PathVariable UUID uuid, @Valid @RequestBody ReminderResponseRequest request) {
        var now = Instant.now();
        var occurrence = today(now).stream().filter(o -> o.getUuid().equals(uuid)).findFirst()
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND));
        if ((request.scheduledAt() != null && !request.scheduledAt().equals(occurrence.getScheduledAt()))
                || occurrence.getScheduledAt().isAfter(now)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT);
        }
        if (occurrence.getResponseType() == request.responseType()
                && (occurrence.getNotifiedAt() == null || !occurrence.getRespondedAt().isBefore(occurrence.getNotifiedAt()))) {
            return ReminderMapper.toOccurrenceResponse(occurrence);
        }
        return ReminderMapper.toOccurrenceResponse(reminders.respond(occurrence.getReminder(),
                new ReminderResponseRequest(request.responseType(), occurrence.getScheduledAt())));
    }
}
