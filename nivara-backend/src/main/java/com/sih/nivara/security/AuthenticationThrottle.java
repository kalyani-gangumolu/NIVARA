package com.sih.nivara.security;

import jakarta.servlet.*;
import jakarta.servlet.http.*;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;
import java.io.IOException;
import java.util.HashMap;
import java.util.Map;

/** Per-server, per-source failure budget. Never trust caller-supplied forwarding headers. */
@Component
public class AuthenticationThrottle extends OncePerRequestFilter {
    private static final int LIMIT = 10;
    private final Map<String,Budget> budgets = new HashMap<>();
    private static class Budget {
        long until;
        int used;
        Budget(long now) { until = now + 60000; }
    }

    @Override
    protected boolean shouldNotFilter(HttpServletRequest request) {
        return !"POST".equals(request.getMethod()) || !request.getServletPath().matches("/api/auth/(login|device/pair)");
    }

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response,
                                    FilterChain chain) throws IOException, ServletException {
        String key = request.getRemoteAddr() + request.getServletPath();
        Budget budget;
        synchronized (budgets) {
            long now = System.currentTimeMillis();
            budgets.values().removeIf(b -> b.until <= now);
            budget = budgets.computeIfAbsent(key, ignored -> new Budget(now));
            if (budget.used >= LIMIT) {
                response.setStatus(429);
                response.setHeader("Retry-After", Long.toString((budget.until - now + 999) / 1000));
                response.setContentType("application/json");
                response.getWriter().write("{\"status\":429,\"message\":\"Too many attempts. Try again in a minute.\"}");
                return;
            }
            budget.used++;
        }
        chain.doFilter(request, response);
        if (response.getStatus() < 400) {
            synchronized (budgets) { budget.used--; }
        }
    }
}
