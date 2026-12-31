import 'reflect-metadata';
import { ValidationPipe } from '@nestjs/common';
import { HttpAdapterHost, NestFactory } from '@nestjs/core';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { AppModule } from './app.module';
import { AccountingErrors } from './interfaces/http/errors';

export async function createApp() {
  const app = await NestFactory.create(AppModule);
  app.useGlobalPipes(new ValidationPipe({ transform: true, whitelist: true, forbidNonWhitelisted: true }));
  app.useGlobalFilters(new AccountingErrors(app.get(HttpAdapterHost)));
  app.enableShutdownHooks();
  const config = new DocumentBuilder()
    .setTitle('EXPIM')
    .setDescription(
      'Суммы в копейках. Даты включительно. Для повторов используйте тот же UUID и тело операции.',
    )
    .setVersion('1.0')
    .build();
  SwaggerModule.setup('docs', app, SwaggerModule.createDocument(app, config));
  return app;
}

if (require.main === module) {
  const host = process.env.EXPIM_API_HOST ?? '127.0.0.1';
  void createApp().then((app) => app.listen(Number(process.env.PORT ?? 3001), host));
}
