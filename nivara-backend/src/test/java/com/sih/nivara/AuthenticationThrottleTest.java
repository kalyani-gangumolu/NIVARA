package com.sih.nivara;

import com.sih.nivara.security.AuthenticationThrottle;
import org.junit.jupiter.api.Test;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.mock.web.MockHttpServletResponse;
import static org.junit.jupiter.api.Assertions.assertEquals;

class AuthenticationThrottleTest {
    @Test
    void failedAttemptsAreLimitedSeparately() throws Exception {
        var throttle = new AuthenticationThrottle();
        for (String path : new String[]{"/api/auth/login","/api/auth/device/pair"}) {
            for (int i=0; i<11; i++) {
                var request = new MockHttpServletRequest("POST",path);
                request.setServletPath(path);
                var response = new MockHttpServletResponse();
                throttle.doFilter(request,response,(req,res) -> response.setStatus(401));
                assertEquals(i<10 ? 401 : 429,response.getStatus());
            }
        }
    }
}
