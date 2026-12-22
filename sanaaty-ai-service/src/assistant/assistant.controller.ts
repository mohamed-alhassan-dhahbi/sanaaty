import { Body, Controller, HttpCode, HttpStatus, Post } from '@nestjs/common';
import {
  AssistantService,
  type AssistantSearchResponse,
} from './assistant.service';
import { AssistantSearchRequestDto } from './dto/assistant-search-request.dto';

@Controller('api/assistant')
export class AssistantController {
  constructor(private readonly assistantService: AssistantService) {}

  @Post('search')
  @HttpCode(HttpStatus.OK)
  search(@Body() request: AssistantSearchRequestDto): Promise<AssistantSearchResponse> {
    return this.assistantService.search(request);
  }
}
