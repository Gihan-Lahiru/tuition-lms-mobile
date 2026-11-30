import {
  Controller,
  Get,
  Post,
  UploadedFile,
  UseInterceptors,
  Body,
  Res,
  BadRequestException,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { memoryStorage } from 'multer';
import type { Response } from 'express';
import { BrandingService, BrandingConfig } from './branding.service';

@Controller('api/branding')
export class BrandingController {
  constructor(private readonly brandingService: BrandingService) {}

  @Get()
  getBranding(): BrandingConfig {
    return this.brandingService.getBranding();
  }

  @Get('manifest.webmanifest')
  getManifest(@Res() res: Response): void {
    const manifest = this.brandingService.getDynamicManifest();
    res.setHeader('Content-Type', 'application/manifest+json; charset=utf-8');
    res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
    res.setHeader('Pragma', 'no-cache');
    res.setHeader('Expires', '0');
    res.status(200).json(manifest);
  }

  @Post('logo')
  @UseInterceptors(
    FileInterceptor('logo', {
      storage: memoryStorage(),
      limits: { fileSize: 10 * 1024 * 1024 }, // 10MB max
    }),
  )
  async updateLogo(
    @UploadedFile() file: Express.Multer.File,
    @Body('appName') appName?: string,
    @Body('shortName') shortName?: string,
  ): Promise<{ success: boolean; message: string; branding: BrandingConfig }> {
    if (!file) {
      throw new BadRequestException('Image file is required (field: logo)');
    }

    const allowedMimeTypes = ['image/png', 'image/jpeg', 'image/webp', 'image/svg+xml'];
    if (!allowedMimeTypes.includes(file.mimetype)) {
      throw new BadRequestException('Unsupported image format. Allowed: PNG, JPEG, WebP, SVG');
    }

    const updated = await this.brandingService.updateLogo(file.buffer, appName, shortName);

    return {
      success: true,
      message: 'PWA application logo and manifest icons successfully updated across all platforms!',
      branding: updated,
    };
  }
}
