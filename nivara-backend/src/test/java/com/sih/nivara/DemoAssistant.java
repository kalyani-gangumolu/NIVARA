package com.sih.nivara;

import com.sih.nivara.assistant.llm.*;
import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Primary;
import tools.jackson.databind.json.JsonMapper;
import java.util.*;

/** Only installed by LocalDemo. Access checks stay in the regular tool executor. */
@TestConfiguration
public class DemoAssistant {
    @Bean
    @Primary
    LlmClient localGuide(JsonMapper mapper) {
        return request -> {
            var message = request.messages().getLast();
            if (message instanceof LlmMessage.ToolResult result) {
                var data = mapper.readTree(result.content()).path("data");
                var lines = new ArrayList<String>();
                for (var item : data.path("reminders"))
                    lines.add(item.path("reminderTitle").asString() + " · "
                            + item.path("responseStatus").asString().toLowerCase(Locale.ROOT));
                for (var item : data.path("people"))
                    lines.add(item.path("fullName").asString() + " · "
                            + item.path("relationship").asString().toLowerCase(Locale.ROOT).replace('_',' '));
                for (var item : data.path("memories"))
                    lines.add(item.path("title").asString() + " · " + item.path("occurredOn").asString());
                for (var item : data.path("summaryLines")) lines.add(item.asString());
                for (var item : data.path("alerts")) lines.add(item.path("title").asString());
                return new LlmResponse.FinalText(lines.isEmpty() ? "I couldn't find any entries for that here."
                        : String.join("\n", lines.stream().limit(8).toList()), "local-demo");
            }
            String question = ((LlmMessage.User) message).content().toLowerCase(Locale.ROOT);
            String tool = question.matches("(?s).*(who|people|family|friend|relative).*") ? "get_people"
                    : question.matches("(?s).*(memor|event|visit).*") ? "search_memories"
                    : question.contains("alert") ? "get_alerts"
                    : question.matches("(?s).*(schedule|remind|activity|activities|next).*") ? "get_today_reminders"
                    : question.matches("(?s).*(summary|today|progress).*") ? "get_daily_summary" : "";
            if (request.tools().stream().noneMatch(t -> t.name().equals(tool)))
                return new LlmResponse.FinalText("I can look up today's reminders, familiar people and past events. Try “Show my reminders”.", "local-demo");
            return new LlmResponse.ToolCalls(List.of(new ToolCall("local", tool, "{}")), null, "local-demo");
        };
    }
}
