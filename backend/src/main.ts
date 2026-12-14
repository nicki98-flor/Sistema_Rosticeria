import { NestFactory } from '@nestjs/core';
import { ValidationPipe, Logger } from '@nestjs/common';
import { SwaggerModule, DocumentBuilder } from '@nestjs/swagger';
import { AppModule } from './app.module';
import { AllExceptionsFilter } from './common/filters/http-exception.filter';

async function bootstrap() {
  const logger = new Logger('Bootstrap');
  const app = await NestFactory.create(AppModule);

  // Prefijo global de versión de API
  app.setGlobalPrefix('api/v1');

  // Filtro global de excepciones
  app.useGlobalFilters(new AllExceptionsFilter());

  // Validación global estricta con class-validator
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );

  // Configuración de CORS para comunicación segura con el frontend
  const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:3000';
  const configuredOrigins = frontendUrl
    .split(',')
    .map((origin) => origin.trim().replace(/\/+$/, ''))
    .filter(Boolean);
  app.enableCors({
    origin: Array.from(
      new Set([...configuredOrigins, 'http://localhost:3000', 'http://127.0.0.1:3000']),
    ),
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With', 'x-idempotency-key'],
  });

  // Configuración de documentación interactiva Swagger
  const config = new DocumentBuilder()
    .setTitle('Broaster Express - API REST')
    .setDescription(
      'Documentación de la API de gestión comercial, POS, inventario, compras, caja y auditoría para Broaster Express.',
    )
    .setVersion('1.0')
    .addTag('Salud del Sistema')
    .addBearerAuth()
    .build();

  const document = SwaggerModule.createDocument(app, config);
  SwaggerModule.setup('api/docs', app, document);

  const port = process.env.PORT || 3001;
  await app.listen(port, '0.0.0.0');

  logger.log(`=======================================================`);
  logger.log(`🍗 Servidor Broaster Express API corriendo en: http://localhost:${port}`);
  logger.log(`📄 Documentación Swagger disponible en: http://localhost:${port}/api/docs`);
  logger.log(`🩺 Endpoint de salud disponible en: http://localhost:${port}/api/v1/health`);
  logger.log(`🌐 CORS autorizado para: ${frontendUrl}`);
  logger.log(`=======================================================`);
}

bootstrap();
