import { INestApplication, ValidationPipe } from "@nestjs/common";
import cookieParser from "cookie-parser";
import { NextFunction, Request, Response } from "express";
import helmet from "helmet";

/** Platform healthchecks arrive over plain HTTP inside the private network. */
const HEALTH_PATHS = new Set(["/api/health", "/api/ready"]);

export function configureApp(app: INestApplication) {
  app.getHttpAdapter().getInstance().set("trust proxy", 1);
  app.setGlobalPrefix("api");
  app.use(helmet());
  app.use((req: Request, res: Response, next: NextFunction) => {
    if (process.env.NODE_ENV === "production" && !req.secure && !HEALTH_PATHS.has(req.path)) {
      res.status(400).json({ message: "HTTPS is required." });
      return;
    }
    next();
  });
  app.use(cookieParser());
  app.enableCors({
    origin: (process.env.WEB_ORIGIN ?? "http://localhost:3000").split(",").map((origin) => origin.trim()),
    credentials: false,
  });
  app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true, forbidNonWhitelisted: true }));
}
