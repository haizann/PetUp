package com.example.petup.config;

import lombok.RequiredArgsConstructor;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.servlet.config.annotation.InterceptorRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;

@Configuration
@RequiredArgsConstructor
public class WebMvcSyncConfig implements WebMvcConfigurer {

    private final DataMutationBroadcastInterceptor dataMutationBroadcastInterceptor;

    @Override
    public void addInterceptors(InterceptorRegistry registry) {
        registry.addInterceptor(dataMutationBroadcastInterceptor)
                .addPathPatterns("/api/**")
                .excludePathPatterns("/api/realtime/**", "/api/chat/stream");
    }
}
