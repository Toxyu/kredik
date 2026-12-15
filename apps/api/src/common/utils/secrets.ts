import { InternalServerErrorException } from "@nestjs/common";

export function requiredSecret(name: string): string {
  const secret = process.env[name];
  if (!secret || secret.length < 32) {
    throw new InternalServerErrorException(`${name} must be configured with at least 32 characters.`);
  }
  return secret;
}
