import { Module } from '@nestjs/common';
import { AssistantController } from './assistant.controller';
import { AssistantService } from './assistant.service';
import { SpringBootSearchClient } from './clients/spring-boot-search.client';
import { AI_INTENT_PROVIDER } from './providers/ai-intent.provider';
import { GeminiIntentProvider } from './providers/gemini-intent.provider';

@Module({
  controllers: [AssistantController],
  providers: [
    AssistantService,
    SpringBootSearchClient,
    {
      provide: AI_INTENT_PROVIDER,
      useClass: GeminiIntentProvider,
    },
  ],
})
export class AssistantModule {}
